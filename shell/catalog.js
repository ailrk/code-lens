// Shell scripts (bash and sh): a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'shell', title: 'Shell', name: 'shell scripts', languages: ['Shell'],
  intro: { title: 'Read shell scripts as maps', text: 'Installers, version managers and whole programs written in bash and sh, drawn by lopan in your browser.' },
  catalog: {
    'Installers and version managers': [
      ['nvm', 'Node Version Manager, in POSIX sh', 'nvm-sh/nvm', '', '', ['node', 'versions']],
      ['n', 'Node.js versions, interactively', 'tj/n', '', '', ['node', 'versions']],
      ['rbenv', 'Ruby versions, by shims', 'rbenv/rbenv', '', '', ['ruby', 'versions']],
      ['pyenv', 'Python versions, by shims', 'pyenv/pyenv', '', 'libexec', ['python', 'versions']],
      ['python-build', 'pyenv’s builder of Pythons', 'pyenv/pyenv', '', 'plugins/python-build', ['python', 'build']],
      ['Homebrew installer', 'The script behind “/bin/bash -c $(curl …)”', 'Homebrew/install', '', '', ['installer', 'macos']],
      ['Docker installer', 'get.docker.com', 'docker/docker-install', '', '', ['installer', 'docker']],
    ],
    'Tools': [
      ['acme.sh', 'An ACME client for certificates, in pure shell', 'acmesh-official/acme.sh', '', '', ['tls', 'certificates']],
      ['dehydrated', 'Let’s Encrypt, in bash', 'dehydrated-io/dehydrated', '', '', ['tls', 'certificates']],
      ['wg-quick', 'WireGuard’s interface setup', 'WireGuard/wireguard-tools', '', 'src/wg-quick', ['network', 'vpn']],
      ['pass', 'The standard Unix password manager', 'zx2c4/password-store', '', 'src', ['security']],
      ['neofetch', 'System information, in bash', 'dylanaraps/neofetch', '', '', ['terminal']],
      ['fff', 'A file manager in bash', 'dylanaraps/fff', '', '', ['terminal']],
      ['nb', 'Notes and bookmarks on the command line', 'xwmx/nb', '', '', ['notes', 'cli']],
      ['dokku', 'A small Heroku, mostly bash', 'dokku/dokku', '', '', ['deploy', 'docker']],
    ],
    'Libraries and testing': [
      ['bats', 'Bash Automated Testing System', 'bats-core/bats-core', '', '', ['testing']],
      ['shUnit2', 'xUnit for shells', 'kward/shunit2', '', '', ['testing']],
      ['bash-completion', 'Programmable completion for bash', 'scop/bash-completion', '', '', ['completion']],
      ['Bash-it', 'A collection of bash commands and scripts', 'Bash-it/bash-it', '', '', ['framework']],
      ['getoptions', 'An option parser for POSIX shells', 'ko1nksm/getoptions', '', '', ['cli']],
    ],
  },
  style: { accent: '#3b8a25', top: '4px solid #293137', font: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
});
