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

      # one directory per language, each a static site of its own. They
      # share one lopan (lopan/ at the top): its WebAssembly reads every
      # language lopan's desktop program reads, each grammar a module of its
      # own, fetched only for a package that has that language.
      languages = [ "haskell" "javascript" "python" "rust" "go" "ruby" "java" "kotlin" "scala" "ocaml" "elixir" "clojure" "php" "csharp" "c"
        "swift" "zig" "lua" "nix" "shell" "commonlisp" "scheme" "sml" "lean" "rocq" "asm" ];
    in
    {
      packages = forAll (pkgs:
        let
          lib = pkgs.lib;
          system = pkgs.stdenv.hostPlatform.system;
          lopanWeb = lopan.packages.${system}.web;
          # some languages' sites, with what they share and lopan
          # every script and stylesheet is asked for under the sources' hash
          # (?v=…), so a browser that kept an older file never puts it
          # together with a newer page
          stamp = builtins.substring 0 12 (builtins.hashString "sha256" "${src}");
          site = name: langs: pkgs.runCommand "code-lens-${name}" { nativeBuildInputs = [ pkgs.perl ]; } ''
            mkdir -p $out/shared $out/lopan
            cp ${src}/index.html $out/
            cp ${src}/shared/* $out/shared/
            cp ${lopanWeb}/src/source.js $out/shared/source.js
            cp -r ${lopanWeb}/lopan/. $out/lopan/
            ${lib.concatMapStringsSep "\n" (l: "cp -r ${src}/${l} $out/${l}") langs}
            chmod -R u+w $out
            find $out -path $out/lopan -prune -o \( -name '*.js' -o -name '*.html' \) -type f -print | xargs perl -pi -e '
              s{(["\x27])(\.\.?/[^"\x27?#]+\.(?:js|css))\1}{$1$2?v=${stamp}$1}g;
              s{((?:src|href)=")((?!https?:|//)[^"?#:]+\.(?:js|css))"}{$1$2?v=${stamp}"}g;
            '
          '';
        in
        # nix build .#haskell: that language alone, with the first page
        lib.genAttrs languages (l: site l [ l ]) // {
          # nix build: every language, behind one first page
          default = site "all" languages;
          lopan-web = lopanWeb;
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
        # reload. lopan is linked in (lopan/, and its reader as
        # shared/source.js: both in .gitignore).
        dev = {
          type = "app";
          program = "${pkgs.writeShellScript "code-lens-dev" ''
            [ -f flake.nix ] && [ -d shared ] || { echo "run this at the top of code-lens" >&2; exit 1; }
            ln -sfn ${web}/lopan lopan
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

      # nix flake check: the API pages' reading of doc comments (test/apidoc.mjs, offline)
      checks = forAll (pkgs: {
        apidoc = pkgs.runCommand "code-lens-apidoc" { } ''
          cd ${src} && ${pkgs.nodejs}/bin/node test/apidoc.mjs && touch $out
        '';
      });

      devShells = forAll (pkgs: {
        default = pkgs.mkShell { packages = [ pkgs.python3 pkgs.nodejs pkgs.just ]; };
      });

      formatter = forAll (pkgs: pkgs.nixfmt-rfc-style);
    };
}
