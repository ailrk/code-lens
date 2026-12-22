# code-lens

Read any library from a language's package repository as a map you can pan
and zoom. Each language has its own static site: search the repository, pick
a package (and a version), and it opens in [lopan](https://github.com/ailrk/lopan),
compiled to WebAssembly and running in the browser.

| site | repository | search | the code |
|---|---|---|---|
| `javascript/` | npm | npm's search API, as you type | the published tarball |
| `python/` | PyPI | fuzzy, over every project name (10 MB, kept a week, in a worker); an exact name at once | the source distribution (else the wheel) |
| `rust/` | crates.io | crates.io's search API | the published `.crate` |
| `go/` | Go modules | GitHub's repository search; a module path typed whole | the module proxy's zip |
| `haskell/` | Hackage, Stackage | fuzzy, over every Hackage name or a snapshot's packages; Hoogle adds synopses | the GitHub repository at the version's tag |
| `ocaml/` | opam | fuzzy, over every package in opam-repository | the GitHub repository at the version's tag |
| `java/` `kotlin/` `scala/` | Maven Central | a list of well-known artifacts per language; an exact `group:artifact` (deps.dev) | the GitHub repository at the version's tag |
| `ruby/` | RubyGems | a list of well-known gems; an exact name (deps.dev) | the GitHub repository at the version's tag |
| `elixir/` | Hex | Hex's search API | the GitHub repository at the release's tag |
| `clojure/` | Clojars | Clojars' search API | the published jar |
| `php/` | Packagist | Packagist's search API | the GitHub repository at the release's commit |
| `csharp/` | NuGet | NuGet's search API | the GitHub repository at the commit its `.nuspec` names |
| `c/` | (none) | a catalog of well-known C and C++ code: Linux, FreeBSD, SDL, SQLite, LLVM…; GitHub's search; any repository | GitHub, at a tag, one directory of the big ones |
| `swift/` `zig/` `lua/` `nix/` `shell/` `commonlisp/` `scheme/` `sml/` `lean/` `rocq/` `asm/` | (none a page can read) | the same: a catalog each (Swift's standard library, Ghostty, Neovim plugins, nixpkgs' lib, nvm, SBCL, Chez Scheme, MLton, Mathlib, CompCert, Linux's entry code…); GitHub's search for the language; any repository | GitHub, at its default branch or a tag |

Where a registry gives its archive to a web page (npm, PyPI, crates.io, the
Go proxy, Clojars), the map shows exactly what its package manager
downloads. Where it doesn't (Hackage, RubyGems, Maven Central, opam, Hex),
the map shows the package's GitHub repository at the version's tag, or its
default branch when there is no such tag, and it says so. Packagist and
NuGet name the exact commit. LuaRocks lets no web page read it at all, and
Swift, Zig, Nix, shell, Common Lisp, Scheme, Standard ML, Lean, Rocq and
assembly have no registry to ask, so those pages, like C's, are a catalog of
well-known code (`shared/codebases.js`), GitHub's search for the language, and
any repository pasted as `owner/repo`.

Each page wears its repository's look: npm's stripe, search bar and list,
Hackage's purple bar and plain table, Stackage's dark Bootstrap navbar (the
Haskell page switches with its tab), PyPI's blue, crates.io's green and
cream, and so on (each language's `theme.css`). Each page says it is code-lens
and not affiliated with the registry. With the search box empty, a page
lists the packages opened lately (the last 12, in localStorage, each one
removable).

Beside the map is the package's documentation, linked to the map both ways
(`shared/link.js`, through lopan's web build: `Module.lopanTell` and its
`lopan-places` and `lopan-select` events). Documentation made here (a
README, or Go's API pages, which `go/godoc.js` makes from the module's
source because pkg.go.dev refuses to be framed) turns the names and files
the map has into links that show them on the map, and scrolls to what is
selected on the map. A registry's own page (docs.rs, Hackage, Stackage,
javadoc.io) can't be read from here, so only the map steers it: a place
selected on the map opens its page (docs.rs's search for a public item,
the Haddock module at the name, the Java class).

Every language but Go also has an API tab (`shared/apidoc.js`): every
declaration on the map, a file to a page, with its signature and doc
comment as the source writes them (`///`, `/** */`, `-- |`, `(** *)`,
docstrings, `@doc`…), and the ones without a doc comment marked. A pill
above the documentation says what the link did last: what the map
selected, that it has no doc comment, or that the tab shown doesn't have
it (with a way to the API tab). `nix flake check` runs `test/apidoc.mjs`.

## Running it

With `just` (in `nix develop`), or the same through nix:

```sh
just build                # every site, in result/          (just build haskell: one)
just serve                # build and serve on :8000
just dev                  # serve this directory as it is
just dev-local            # the same, with ../lopan's web build in place of the flake's
just test                 # live checks against the registries
just update               # move lopan to its newest commit
```

```sh
nix build                 # every site, behind one first page, in result/
nix build .#haskell       # one language's site alone
nix run .#serve           # build and serve on http://localhost:8000
nix run .#dev             # serve this directory as it is: edits show on reload
nix run .#test            # ask the real registries what the pages ask (needs the network)
```

lopan comes in through the flake (`inputs.lopan`): its web build, which
reads every language lopan's desktop program reads, each grammar a module
of its own (`lopan/grammars/`) that a page fetches only for a package with
that language. Every site shares that one build at `lopan/`, and lopan's
GitHub reader at `shared/source.js`. `nix run .#dev` links both into this
directory (they are in `.gitignore`). To change which lopan you get, run
`nix flake update lopan`, or for a local checkout,
`nix build --override-input lopan path:../lopan`.

lopan's WebAssembly build takes a lot of memory: `just` builds with
`--max-jobs 1 --cores 2`.

## GitHub Pages

`.github/workflows/pages.yml` builds the site with `nix build` on every push
to `master` (or by hand, from the Actions tab) and publishes `result/`. In
the repository's settings, under Pages, set the source to GitHub Actions.
Every path in the site is relative, so it works under
`https://<user>.github.io/code-lens/` as it does at a domain's root.

## Layout

```
index.html            the first page: one card per language;  shared/front.css its look
shared/site.js        a language's page, made from its registry module
shared/registry.css   that page's layout, in variables a theme sets
shared/lens.js        the loading screen, and lopan started on a package's files
shared/files.js       which files a package shows, the size limits, archives as sources
shared/repo.js        a package's code from GitHub: at a tag, at a commit, a directory
shared/codebases.js   a language with no registry: a catalog, GitHub's search, any repository
shared/depsdev.js     versions and repositories from deps.dev
shared/untar.js       .tar.gz, and shared/unzip.js .zip, unpacked in the browser
shared/fuzzy.js       fuzzy matching;  fuzzy-worker.js the same, off the page
shared/store.js       IndexedDB, for PyPI's list of names
shared/recent.js      the packages opened lately
shared/maven.js       Maven Central, for Java, Kotlin and Scala
shared/view.js        the documentation beside the map;  link.js the two linked
shared/apidoc.js      the API tab: declarations and doc comments, from the source
shared/readme.js      a README page, made here
go/godoc.js           a Go package's API page, made from its source
<language>/<registry>.js   what site.js needs to know  (no DOM: test/ runs it in node)
<language>/theme.css       its registry's look
javascript/, haskell/      pages of their own (npm.css, haskell.css)
test/live.mjs         the registries, asked (needs the network);  apidoc.mjs offline
```

Links open packages directly: `javascript/#react@18.2.0`,
`haskell/#hackage/aeson@2.2.3.0`, `python/#requests@2.32.3`,
`go/#golang.org/x/net`, `java/#com.google.guava:guava`,
`scala/#org.typelevel:cats-core_3`,
`c/#torvalds/linux@v6.12:kernel/sched`, `nix/#NixOS/nixpkgs:lib`.

## What the browser keeps

A package's code is never stored. It lives in lopan's in-memory file system
and is gone when the page closes or reloads. The browser's own HTTP cache
may keep the downloads, but the browser caps and evicts that cache itself.
What the pages store:

| what | where | for |
|---|---|---|
| packages opened lately | localStorage `lens-recent:<site>` | at most 12 per site |
| every Hackage name (~300 KB) | localStorage `lens-cache:hackage-names` | a day |
| every opam package name | localStorage `lens-cache:opam-names` | a day |
| every PyPI project name (~10 MB) | IndexedDB `code-lens` | a week; one entry, replaced |
| the Stackage snapshot names | localStorage `lens-cache:stackage-snapshots` | a day |
| a package's versions | sessionStorage `lens-cache:…-versions:<name>` | ten minutes, or until the tab closes |
| GitHub file lists (lopan's `source.js`) | sessionStorage | the tab |
| the GitHub token, chosen tab and snapshot | localStorage | until changed |

Each `lens-cache:` entry carries its age. Every write drops entries older
than a week, and if the store is full, all of them are dropped and the
write is tried once more, so the cache cannot pile up.

## Why Haskell's code comes from GitHub

Hackage and stackage.org send no CORS headers, so a page on another site
cannot read their search, their archives or their file listings. Everything
the Haskell site asks for comes from services that allow it:

- **Search**: every name on Hackage (the top-level directories of
  `all-cabal-hashes`, one GitHub request, kept a day) is matched fuzzily
  in the browser on every key (`shared/fuzzy.js`, about 5 ms for all
  20,000). Hoogle's JSON API (`is:package`) fills in synopses, and
  answers on its own if GitHub won't give the list. In Stackage mode, the
  snapshot's packages are matched the same way.
- **Snapshots**: `commercialhaskell/stackage-snapshots` on GitHub.
- **Versions and `.cabal` files**: `commercialhaskell/all-cabal-hashes`
  on GitHub, a mirror of every `.cabal` file on Hackage.
- **The code**: the repository the `.cabal` file names, at the tag
  matching the version (`2.2.3.0`, `v2.2.3.0`, `aeson-2.2.3.0`, …), listed
  and served by jsDelivr. In a repository of several packages, only the
  directory with this package's `.cabal` file is shown. Without a matching
  tag, you get the default branch, and the map says so.

The limits that follow from this:

- A package whose repository is not on GitHub cannot be opened.
- What you see is the repository at the tag, not the exact tarball (which
  may leave out tests, or include generated files).
- Version lists and the snapshot list use the GitHub API: 60 requests an
  hour without a token. A token can be entered on the page, and is kept in
  that browser only. Both lists are cached in the browser.

npm has no such limits: everything comes from registry.npmjs.org, exactly as
`npm install` gets it.

## Adding a language

Make a directory with a registry module that exports `registry` (what
`shared/site.js` asks of it is written at its top: a search, versions, and
`route.open`, which turns a package into
`{ name, title, link, notes, files: [{ path, size, read }] }`), a
`main.js` that calls `site(registry)`, a `theme.css` in the registry's look
over `shared/registry.css`, and an `index.html` that links them (copy one).
A language with no registry a page can read is a catalog: its module calls
`codebases()` from `shared/codebases.js` (see `nix/catalog.js`).
Add the directory to `languages` in `flake.nix`, a card to `index.html`,
and a test to `test/live.mjs`. Any language lopan reads works; its grammar
is fetched when a package needs it.
