# code-lens: shortcuts for the flake (`just` lists them)

[private]
default:
    @just --list

# every site, behind one first page, in result/ (or one: just build haskell)
build site="default":
    nix build .#{{site}} --max-jobs 1 --cores 2

# build and serve on http://localhost:PORT
serve port="8000":
    nix run .#serve --max-jobs 1 --cores 2 -- {{port}}

# serve this directory as it is: edits show on reload
dev port="8000":
    nix run .#dev --max-jobs 1 --cores 2 -- {{port}}

# ask the real registries what the pages ask (needs the network); just test rust python: those only
test *langs:
    nix run .#test -- {{langs}}

# build against a local lopan checkout instead of the flake's (default ../lopan)
build-local lopan="../lopan" site="default":
    nix build .#{{site}} --max-jobs 1 --cores 2 --override-input lopan path:{{lopan}}

# serve this directory with a local lopan checkout's web build
dev-local lopan="../lopan" port="8000":
    nix run .#dev --max-jobs 1 --cores 2 --override-input lopan path:{{lopan}} -- {{port}}

# move lopan to its newest commit
update:
    nix flake update lopan

check:
    nix flake check

fmt:
    nix fmt flake.nix
