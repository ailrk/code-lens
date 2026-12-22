// C and C++ have no package repository, so this page is a catalog: well
// known code bases, each at a release, and for the ones too big to map
// whole, the parts worth reading (Linux's scheduler, FreeBSD's kernel).
// Any GitHub repository can be opened too: paste owner/repo.
//
//   #torvalds/linux@v6.12:kernel/sched     a directory at a tag
//   #madler/zlib@v1.3.1                    the whole repository
//   #antirez/kilo                          its default branch

import { fromTree } from '../shared/repo.js';
import { readmeDoc } from '../shared/readme.js';

// [name, what, owner/repo, ref, directory, tags]
const C = (group, list) => list.map(([name, what, repo, ref, sub, tags]) => ({
  name, what, group, tags, version: ref,
  href: `${repo}@${ref}${sub ? ':' + sub : ''}`,
}));

const catalog = [
  ...C('Operating systems', [
    ['Linux: the scheduler', 'kernel/sched: CFS, EEVDF, real-time and deadline classes', 'torvalds/linux', 'v6.12', 'kernel/sched', ['linux', 'kernel']],
    ['Linux: memory', 'mm: pages, the slab allocator, reclaim, mmap', 'torvalds/linux', 'v6.12', 'mm', ['linux', 'kernel']],
    ['Linux: ext4', 'fs/ext4: the default Linux file system', 'torvalds/linux', 'v6.12', 'fs/ext4', ['linux', 'kernel', 'filesystem']],
    ['Linux: IPv4', 'net/ipv4: TCP, UDP, routing', 'torvalds/linux', 'v6.12', 'net/ipv4', ['linux', 'kernel', 'network']],
    ['Linux: IPC', 'ipc: System V messages, semaphores, shared memory', 'torvalds/linux', 'v6.12', 'ipc', ['linux', 'kernel']],
    ['Linux: block layer', 'block: I/O scheduling and requests', 'torvalds/linux', 'v6.12', 'block', ['linux', 'kernel']],
    ['FreeBSD: kernel', 'sys/kern: processes, syscalls, sockets, the VFS', 'freebsd/freebsd-src', 'release/14.1.0', 'sys/kern', ['freebsd', 'bsd', 'kernel']],
    ['FreeBSD: virtual memory', 'sys/vm: the Mach-derived VM system', 'freebsd/freebsd-src', 'release/14.1.0', 'sys/vm', ['freebsd', 'bsd', 'kernel']],
    ['FreeBSD: TCP/IP', 'sys/netinet: the network stack', 'freebsd/freebsd-src', 'release/14.1.0', 'sys/netinet', ['freebsd', 'bsd', 'network']],
    ['FreeBSD: sh', 'bin/sh: the POSIX shell', 'freebsd/freebsd-src', 'release/14.1.0', 'bin/sh', ['freebsd', 'bsd', 'shell']],
    ['OpenBSD: kernel', 'sys/kern: a small, careful kernel', 'openbsd/src', 'master', 'sys/kern', ['openbsd', 'bsd', 'kernel']],
    ['OpenBSD: doas', 'usr.bin/doas: run a command as another user', 'openbsd/src', 'master', 'usr.bin/doas', ['openbsd', 'bsd', 'security']],
    ['OpenBSD: httpd', 'usr.sbin/httpd: the web server', 'openbsd/src', 'master', 'usr.sbin/httpd', ['openbsd', 'bsd', 'network']],
    ['NetBSD: kernel', 'sys/kern: portable to everything', 'NetBSD/src', 'trunk', 'sys/kern', ['netbsd', 'bsd', 'kernel']],
    ['xv6', 'MIT’s teaching Unix, for RISC-V', 'mit-pdos/xv6-riscv', 'riscv', '', ['kernel', 'teaching']],
  ]),
  ...C('System libraries', [
    ['glibc: malloc', 'malloc: ptmalloc, arenas and bins', 'bminor/glibc', 'glibc-2.40', 'malloc', ['libc', 'gnu']],
    ['glibc: threads', 'nptl: POSIX threads', 'bminor/glibc', 'glibc-2.40', 'nptl', ['libc', 'gnu', 'threads']],
    ['musl', 'src: a small, clean C library', 'kraj/musl', 'v1.2.5', 'src', ['libc']],
    ['libuv', 'Cross-platform asynchronous I/O (Node’s event loop)', 'libuv/libuv', 'v1.49.2', '', ['async', 'io']],
    ['systemd: the service manager', 'src/core: PID 1', 'systemd/systemd', 'v256', 'src/core', ['linux', 'init']],
  ]),
  ...C('Graphics and games', [
    ['SDL', 'Simple DirectMedia Layer 3: windows, input, audio, GPU', 'libsdl-org/SDL', 'release-3.2.0', 'src', ['games', 'graphics']],
    ['raylib', 'A simple library for making games', 'raysan5/raylib', '5.5', 'src', ['games', 'graphics']],
    ['GLFW', 'Windows, contexts and input for OpenGL and Vulkan', 'glfw/glfw', '3.4', '', ['graphics']],
    ['stb', 'Single-file libraries: images, fonts, and more', 'nothings/stb', 'master', '', ['graphics', 'single-file']],
    ['FFmpeg: formats', 'libavformat: containers and protocols', 'FFmpeg/FFmpeg', 'n7.1', 'libavformat', ['media', 'video']],
  ]),
  ...C('Networking and data', [
    ['curl', 'lib: libcurl, every protocol', 'curl/curl', 'curl-8_11_0', 'lib', ['http', 'network']],
    ['nginx', 'src: the web server', 'nginx/nginx', 'release-1.27.3', 'src', ['http', 'network']],
    ['OpenSSL: TLS', 'ssl: the TLS state machines', 'openssl/openssl', 'openssl-3.4.0', 'ssl', ['crypto', 'tls']],
    ['Redis', 'src: the in-memory data store', 'redis/redis', '7.4.1', 'src', ['database']],
    ['SQLite', 'src: the database in a library', 'sqlite/sqlite', 'version-3.47.0', 'src', ['database']],
    ['PostgreSQL: the planner', 'src/backend/optimizer: query planning', 'postgres/postgres', 'REL_17_0', 'src/backend/optimizer', ['database']],
    ['PostgreSQL: storage', 'src/backend/storage: buffers, locks, files', 'postgres/postgres', 'REL_17_0', 'src/backend/storage', ['database']],
    ['zlib', 'Deflate compression', 'madler/zlib', 'v1.3.1', '', ['compression']],
    ['cJSON', 'A JSON parser in one file', 'DaveGamble/cJSON', 'v1.7.18', '', ['json']],
  ]),
  ...C('Languages and tools', [
    ['Lua', 'The Lua interpreter', 'lua/lua', 'v5.4.7', '', ['interpreter']],
    ['CPython: objects', 'Objects: lists, dicts, strings, types', 'python/cpython', 'v3.13.0', 'Objects', ['python', 'interpreter']],
    ['CPython: the interpreter', 'Python: the eval loop, the compiler, imports', 'python/cpython', 'v3.13.0', 'Python', ['python', 'interpreter']],
    ['Git', 'The version control system', 'git/git', 'v2.47.0', '', ['vcs']],
    ['libgit2', 'src: Git as a library', 'libgit2/libgit2', 'v1.8.4', 'src', ['vcs']],
    ['jq', 'src: the JSON processor', 'jqlang/jq', 'jq-1.7.1', 'src', ['json', 'cli']],
    ['tmux', 'The terminal multiplexer', 'tmux/tmux', '3.5a', '', ['terminal']],
    ['htop', 'The interactive process viewer', 'htop-dev/htop', '3.3.0', '', ['terminal']],
    ['Vim', 'src: the editor', 'vim/vim', 'v9.1.0900', 'src', ['editor']],
    ['Neovim', 'src/nvim: the editor', 'neovim/neovim', 'v0.10.2', 'src/nvim', ['editor']],
    ['kilo', 'A text editor in about a thousand lines', 'antirez/kilo', 'master', '', ['editor', 'small']],
  ]),
  ...C('C++', [
    ['Clang: semantic analysis', 'clang/lib/Sema: type checking C, C++ and Objective-C', 'llvm/llvm-project', 'llvmorg-19.1.0', 'clang/lib/Sema', ['c++', 'compiler']],
    ['LLVM: scalar optimizations', 'llvm/lib/Transforms/Scalar: GVN, LICM, SROA…', 'llvm/llvm-project', 'llvmorg-19.1.0', 'llvm/lib/Transforms/Scalar', ['c++', 'compiler']],
    ['LLD: the ELF linker', 'lld/ELF', 'llvm/llvm-project', 'llvmorg-19.1.0', 'lld/ELF', ['c++', 'linker']],
    ['Godot: core', 'core: the engine’s foundations', 'godotengine/godot', '4.3-stable', 'core', ['c++', 'games']],
    ['SerenityOS: kernel', 'Kernel: a Unix-like kernel in modern C++', 'SerenityOS/serenity', 'master', 'Kernel', ['c++', 'kernel']],
    ['Dear ImGui', 'Immediate-mode user interfaces', 'ocornut/imgui', 'v1.91.5', '', ['c++', 'graphics']],
    ['{fmt}', 'Formatting, the library std::format came from', 'fmtlib/fmt', '11.0.2', '', ['c++']],
    ['Abseil', 'absl: Google’s C++ common libraries', 'abseil/abseil-cpp', '20240722.0', 'absl', ['c++']],
    ['GoogleTest', 'The testing framework', 'google/googletest', 'v1.15.2', '', ['c++', 'testing']],
    ['Catch2', 'src: the testing framework', 'catchorg/Catch2', 'v3.7.1', 'src', ['c++', 'testing']],
    ['nlohmann/json', 'include: JSON for modern C++', 'nlohmann/json', 'v3.11.3', 'include', ['c++', 'json']],
    ['spdlog', 'Fast logging', 'gabime/spdlog', 'v1.15.0', '', ['c++']],
    ['Asio', 'asio/include/asio: asynchronous I/O', 'chriskohlhoff/asio', 'asio-1-32-0', 'asio/include/asio', ['c++', 'async']],
    ['LevelDB', 'A key-value store', 'google/leveldb', '1.23', '', ['c++', 'database']],
    ['Bitcoin Core', 'src: the reference node', 'bitcoin/bitcoin', 'v28.0', 'src', ['c++']],
    ['pybind11', 'C++ and Python, bound together', 'pybind/pybind11', 'v2.13.6', '', ['c++', 'python']],
  ]),
];

// owner/repo[@ref][:dir], or a GitHub link
function parse(r) {
  const s = r.trim().replace(/^https?:\/\//, '').replace(/^(www\.)?github\.com\//, '').replace(/\/+$/, '');
  let m = /^([\w.-]+)\/([\w.-]+?)(?:\.git)?\/tree\/([^/]+)(?:\/(.+))?$/.exec(s);
  if (m) return { owner: m[1], repo: m[2], ref: m[3], sub: m[4] || '' };
  m = /^([\w.-]+)\/([\w.-]+?)(?:@([^:]+))?(?::(.+))?$/.exec(s);
  return m && { owner: m[1], repo: m[2], ref: m[3] || '', sub: (m[4] || '').replace(/^\/+|\/+$/g, '') };
}

export const registry = {
  site: 'c', title: 'C and C++', origin: 'on GitHub', where: '',
  caption: '<b>code-lens</b><span>for C and C++</span>',
  placeholder: 'Search the catalog, or paste owner/repo',
  intro: { title: 'Read C and C++ code bases as maps', text: 'C has no package repository, so here is a catalog of well-known code at a release, and the parts worth reading of the ones too big to map whole. Or paste any GitHub repository.' },
  note: 'A link like <code>#torvalds/linux@v6.12:kernel/sched</code> opens a directory at a tag.',
  token: true,
  catalog,

  async exact(q) {
    const p = /\//.test(q) && parse(q);
    if (!p) return null;
    const href = `${p.owner}/${p.repo}${p.ref ? '@' + p.ref : ''}${p.sub ? ':' + p.sub : ''}`;
    return { name: href, href, what: 'From GitHub' };
  },

  route: {
    bad: 'write owner/repo, owner/repo@tag, or owner/repo@tag:directory.',
    parse,
    async open({ owner, repo, ref, sub }, say) {
      const known = catalog.find(i => i.href === `${owner}/${repo}@${ref}${sub ? ':' + sub : ''}`);
      const at = ref || 'HEAD';
      const title = known ? `${known.name} (${ref})` : `${owner}/${repo}${sub ? '/' + sub : ''}${ref ? ' @ ' + ref : ''}`;
      const source = await fromTree({ owner, repo, ref: at, sub }, { title, link: `https://github.com/${owner}/${repo}/tree/${ref || 'HEAD'}${sub ? '/' + sub : ''}`,
        name: sub ? sub.slice(sub.lastIndexOf('/') + 1) : repo }, say);
      // GitHub refuses to be shown in a frame: the README of the directory, else of the repository, made here
      const root = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(at)}/`;
      source.doc = readmeDoc(source, {
        name: known ? known.name : `${owner}/${repo}`, version: ref, sub: `${owner}/${repo}${sub ? ' · ' + sub : ''}`, description: known && known.what,
        install: `git clone https://github.com/${owner}/${repo}${ref ? ' --branch ' + ref : ''}`, base: source.base,
        links: [['GitHub', source.link], ['Repository', `https://github.com/${owner}/${repo}`]],
        readmeUrl: ['README.md', 'README', 'README.rst', 'README.txt', 'readme.md'].map(f => root + f),
        style: { accent: '#3f6fb5', top: '4px solid #3f6fb5', font: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
      });
      return source;
    },
  },
};
