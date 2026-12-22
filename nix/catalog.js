// Nix: nixpkgs' parts and the community's flakes, GitHub's search, any
// repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'nix', title: 'Nix', languages: ['Nix'],
  intro: { title: 'Read Nix code as maps', text: 'The parts of nixpkgs worth reading and the community’s modules and flakes, drawn by lopan in your browser.' },
  catalog: {
    'nixpkgs': [
      ['lib', 'The Nix library: lists, attrsets, the module system', 'NixOS/nixpkgs', '', 'lib', ['nixpkgs', 'modules']],
      ['stdenv', 'pkgs/stdenv: the standard build environment', 'NixOS/nixpkgs', '', 'pkgs/stdenv', ['nixpkgs', 'build']],
      ['Build support', 'pkgs/build-support: fetchers, trivial builders, wrappers', 'NixOS/nixpkgs', '', 'pkgs/build-support', ['nixpkgs', 'build']],
      ['NixOS: lib', 'nixos/lib: evaluating and testing systems', 'NixOS/nixpkgs', '', 'nixos/lib', ['nixos']],
      ['NixOS: systemd', 'nixos/modules/system/boot: boot and systemd', 'NixOS/nixpkgs', '', 'nixos/modules/system/boot', ['nixos', 'modules']],
      ['NixOS: web servers', 'nixos/modules/services/web-servers', 'NixOS/nixpkgs', '', 'nixos/modules/services/web-servers', ['nixos', 'modules']],
    ],
    'Modules and systems': [
      ['Home Manager', 'modules: a user’s environment', 'nix-community/home-manager', '', 'modules', ['modules']],
      ['nix-darwin', 'modules: NixOS-style configuration for macOS', 'nix-darwin/nix-darwin', '', 'modules', ['modules', 'macos']],
      ['nixos-hardware', 'Settings for particular machines', 'NixOS/nixos-hardware', '', '', ['nixos']],
      ['disko', 'Declarative disk partitioning', 'nix-community/disko', '', '', ['nixos', 'disks']],
      ['impermanence', 'Erase your root on every boot', 'nix-community/impermanence', '', '', ['nixos']],
      ['nixvim', 'Neovim, configured with Nix', 'nix-community/nixvim', '', '', ['modules', 'neovim']],
      ['NixOS-WSL', 'NixOS on WSL', 'nix-community/NixOS-WSL', '', '', ['nixos', 'windows']],
    ],
    'Flakes and builders': [
      ['flake-parts', 'The module system, for flakes', 'hercules-ci/flake-parts', '', '', ['flakes']],
      ['flake-utils', 'Helpers for flakes', 'numtide/flake-utils', '', '', ['flakes']],
      ['crane', 'Building Rust with Nix', 'ipetkov/crane', '', 'lib', ['rust', 'build']],
      ['naersk', 'Building Rust with Nix', 'nix-community/naersk', '', '', ['rust', 'build']],
      ['poetry2nix', 'Python projects, from Poetry', 'nix-community/poetry2nix', '', '', ['python', 'build']],
    ],
  },
  style: { accent: '#5277c3', top: '4px solid #5277c3', font: '"Roboto", system-ui, -apple-system, "Segoe UI", sans-serif' },
});
