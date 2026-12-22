{
  description = "code-lens - read any library of a language's package repository as a lopan map";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  # lopan gives its web build: the program in WebAssembly (lopan/) and the
  # script that reads a GitHub repository (src/source.js)
  inputs.lopan.url = "github:ailrk/lopan";
  inputs.lopan.inputs.nixpkgs.follows = "nixpkgs";

  outputs = { self, nixpkgs, lopan }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAll = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
      src = nixpkgs.lib.cleanSource ./.;

      # One directory per language, each a static site of its own, and the
      # grammars its lopan reads: each site gets a WebAssembly build with just
      # those, since every grammar adds to the download (C# alone is 3 MB).
      # A grammar here that lopan's own web build lacks is one its desktop
      # program reads (lang/*.scm), built in below.
      sites = {
        haskell = [ "haskell" "c" ];                   # and C, for cbits
        javascript = [ "javascript" "typescript" "tsx" ];
        python = [ "python" "c" "cpp" ];               # and the C extensions
        rust = [ "rust" "c" ];
        go = [ "go" "c" ];
        ruby = [ "ruby" "c" ];
        java = [ "java" "kotlin" "scala" ];            # Maven Central is all three
        ocaml = [ "ocaml" "ocaml_interface" "c" ];
        elixir = [ "elixir" ];
        clojure = [ "clojure" "java" ];
        php = [ "php" "javascript" ];
        csharp = [ "c_sharp" ];
        c = [ "c" "cpp" "bash" ];
      };
      languages = builtins.attrNames sites;
      everyGrammar = nixpkgs.lib.unique (builtins.concatLists (builtins.attrValues sites));
    in
    {
      packages = forAll (pkgs:
        let
          lib = pkgs.lib;
          system = pkgs.stdenv.hostPlatform.system;
          # a grammar's nixpkgs package: tsx is in typescript's, ocaml_interface in ocaml's
          pkgOf = l: { tsx = "typescript"; ocaml_interface = "ocaml"; c_sharp = "c-sharp"; }.${l} or l;
          # lopan's web build, reading these languages. Its build.sh finds a
          # grammar's parser at <package>/src; those kept deeper are told
          # where here.
          lopanFor = grammars: lopan.packages.${system}.web.overrideAttrs (old: {
            WASM_GRAMMARS = builtins.concatStringsSep " " grammars;
            postPatch = (old.postPatch or "") + ''
              sed -i 's|^\( *\)tsx) .*|&\n\1ocaml) pkg=ocaml sub=grammars/ocaml/src ;;\n\1ocaml_interface) pkg=ocaml sub=grammars/interface/src ;;\n\1php) pkg=php sub=php/src ;;|' wasm/build.sh
              grep -q 'grammars/interface/src' wasm/build.sh
            '';
          } // builtins.listToAttrs (map (l: {
            name = "GRAMMAR_SRC_${builtins.replaceStrings [ "-" ] [ "_" ] (pkgOf l)}";
            value = pkgs.tree-sitter-grammars."tree-sitter-${pkgOf l}".src;
          }) (lib.unique (map (l: if l == "tsx" then "typescript" else l) grammars))));
          lopanAll = lopanFor everyGrammar;
          # some languages' sites, with what they share, each with its lopan beside it
          # every script and stylesheet is asked for under the sources' hash
          # (?v=…), so a browser that kept an older file never puts it
          # together with a newer page
          stamp = builtins.substring 0 12 (builtins.hashString "sha256" "${src}");
          site = name: langs: pkgs.runCommand "code-lens-${name}" { nativeBuildInputs = [ pkgs.perl ]; } ''
            mkdir -p $out/shared
            cp ${src}/index.html $out/
            cp ${src}/shared/* $out/shared/
            cp ${lopanAll}/src/source.js $out/shared/source.js
            ${lib.concatMapStringsSep "\n" (l: ''
              cp -r ${src}/${l} $out/${l}
              chmod u+w $out/${l}
              mkdir -p $out/${l}/lopan
              cp ${lopanFor sites.${l}}/lopan/* $out/${l}/lopan/
            '') langs}
            chmod -R u+w $out
            find $out -path '*/lopan' -prune -o \( -name '*.js' -o -name '*.html' \) -type f -print | xargs perl -pi -e '
              s{(["\x27])(\.\.?/[^"\x27?#]+\.(?:js|css))\1}{$1$2?v=${stamp}$1}g;
              s{((?:src|href)=")((?!https?:|//)[^"?#:]+\.(?:js|css))"}{$1$2?v=${stamp}"}g;
            '
          '';
        in
        # nix build .#haskell: that language alone, with the first page
        lib.genAttrs languages (l: site l [ l ]) // {
          # nix build: every language, behind one first page
          default = site "all" languages;
          # lopan with every grammar (nix run .#dev serves it for every page)
          lopan-web = lopanAll;
        });

      apps = forAll (pkgs:
        let
          web = self.packages.${pkgs.stdenv.hostPlatform.system}.lopan-web;
          # a static server that tells the browser to keep nothing, and always
          # sends the file: files from the Nix store all say they were changed
          # in 1970, so a browser would otherwise keep them, old pages and all
          server = dir: ''
            exec ${pkgs.python3}/bin/python3 -c '
            import sys, functools, http.server
            class H(http.server.SimpleHTTPRequestHandler):
                # every file in the Nix store has the same date, so "not
                # modified since" would always be answered yes: always send it
                def send_head(self):
                    del self.headers["If-Modified-Since"]
                    del self.headers["If-None-Match"]
                    return super().send_head()
                def end_headers(self):
                    self.send_header("Cache-Control", "no-store")
                    super().end_headers()
            http.server.ThreadingHTTPServer(("", int(sys.argv[1])), functools.partial(H, directory=sys.argv[2])).serve_forever()
            ' "''${1:-8000}" ${dir}
          '';
        in {
        # nix run .#serve: the built site on http://localhost:8000
        serve = {
          type = "app";
          program = "${pkgs.writeShellScript "code-lens-serve" ''
            echo "code-lens on http://localhost:''${1:-8000}"
            ${server self.packages.${pkgs.stdenv.hostPlatform.system}.default}
          ''}";
        };
        # nix run .#dev: this directory as it is, served, so an edit shows on
        # reload. lopan (with every grammar) is linked into each language's
        # directory, and its reader into shared/ (all in .gitignore).
        dev = {
          type = "app";
          program = "${pkgs.writeShellScript "code-lens-dev" ''
            [ -f flake.nix ] && [ -d shared ] || { echo "run this at the top of code-lens" >&2; exit 1; }
            for l in ${builtins.concatStringsSep " " languages}; do ln -sfn ${web}/lopan $l/lopan; done
            ln -sf ${web}/src/source.js shared/source.js
            echo "code-lens (this directory) on http://localhost:''${1:-8000}"
            # never cached, so an edit is what the next reload gets
            ${server "."}
          ''}";
        };
        # nix run .#test: ask the real registries what the pages ask (needs the network)
        test = {
          type = "app";
          program = "${pkgs.writeShellScript "code-lens-test" ''
            [ -f flake.nix ] && [ -d shared ] || { echo "run this at the top of code-lens" >&2; exit 1; }
            ln -sf ${web}/src/source.js shared/source.js
            exec ${pkgs.nodejs}/bin/node test/live.mjs "$@"
          ''}";
        };
      });

      devShells = forAll (pkgs: {
        default = pkgs.mkShell { packages = [ pkgs.python3 pkgs.nodejs pkgs.just ]; };
      });

      formatter = forAll (pkgs: pkgs.nixfmt-rfc-style);
    };
}
