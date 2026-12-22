// Assembly (NASM and GNU as) and WebAssembly text: a catalog, GitHub's
// search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'asm', title: 'Assembly', name: 'assembly and WebAssembly', languages: ['Assembly', 'WebAssembly'],
  intro: { title: 'Read assembly as maps', text: 'Boot sectors, kernels’ entry code, hand-written codecs and WebAssembly text, drawn by lopan in your browser.' },
  catalog: {
    'Kernels and boot': [
      ['Linux: x86 entry', 'arch/x86/entry: system calls and interrupts', 'torvalds/linux', 'v6.12', 'arch/x86/entry', ['linux', 'x86', 'gas']],
      ['Linux: x86 boot', 'arch/x86/boot: real mode to the kernel', 'torvalds/linux', 'v6.12', 'arch/x86/boot', ['linux', 'x86', 'gas']],
      ['xv6 (x86)', 'MIT’s teaching Unix, the x86 version', 'mit-pdos/xv6-public', '', '', ['kernel', 'x86', 'gas']],
      ['bootOS', 'An operating system in a boot sector', 'nanochess/bootOS', '', '', ['x86', 'nasm']],
      ['SectorLISP', 'A Lisp in 512 bytes', 'jart/sectorlisp', '', '', ['x86', 'gas']],
      ['x86 bare metal examples', 'Small programs with no operating system', 'cirosantilli/x86-bare-metal-examples', '', '', ['x86', 'gas']],
      ['os-tutorial', 'An operating system from scratch', 'cfenollosa/os-tutorial', '', '', ['x86', 'nasm', 'teaching']],
    ],
    'Codecs and crypto': [
      ['FFmpeg: x86 codecs', 'libavcodec/x86: SIMD, in NASM', 'FFmpeg/FFmpeg', 'n7.1', 'libavcodec/x86', ['media', 'simd', 'nasm']],
      ['dav1d: x86', 'src/x86: the AV1 decoder’s SIMD', 'videolan/dav1d', '', 'src/x86', ['media', 'simd', 'nasm']],
      ['dav1d: ARM', 'src/arm: the AV1 decoder’s NEON', 'videolan/dav1d', '', 'src/arm', ['media', 'simd', 'gas']],
      ['BLAKE3', 'c: the hash, with SIMD assembly', 'BLAKE3-team/BLAKE3', '', 'c', ['crypto', 'simd']],
    ],
    'WebAssembly': [
      ['The spec tests', 'test/core: the WebAssembly test suite, in .wast', 'WebAssembly/spec', '', 'test/core', ['wasm', 'wast']],
      ['Wasmtime’s tests', 'tests/misc_testsuite', 'bytecodealliance/wasmtime', '', 'tests/misc_testsuite', ['wasm', 'wast']],
      ['MDN’s examples', 'WebAssembly text, by example', 'mdn/webassembly-examples', '', '', ['wasm', 'wat']],
    ],
  },
  style: { accent: '#654ff0', top: '4px solid #654ff0', font: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
});
