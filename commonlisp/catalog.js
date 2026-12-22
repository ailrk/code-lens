// Common Lisp: a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'commonlisp', title: 'Common Lisp', languages: ['Common Lisp'],
  intro: { title: 'Read Common Lisp as a map', text: 'Compilers, editors and libraries in Common Lisp, drawn by lopan in your browser.' },
  catalog: {
    'Implementations and tools': [
      ['SBCL: the compiler', 'src/compiler: Steel Bank Common Lisp', 'sbcl/sbcl', '', 'src/compiler', ['compiler']],
      ['SBCL: the code', 'src/code: the runtime library', 'sbcl/sbcl', '', 'src/code', ['runtime']],
      ['Quicklisp client', 'The library manager', 'quicklisp/quicklisp-client', '', '', ['packages']],
      ['Coalton', 'Static types, in Common Lisp', 'coalton-lang/coalton', '', 'src', ['types']],
    ],
    'Applications': [
      ['Lem', 'An editor', 'lem-project/lem', '', 'src', ['editor']],
      ['Nyxt', 'A keyboard-driven browser', 'atlas-engineer/nyxt', '', 'source', ['browser']],
      ['StumpWM', 'A tiling window manager', 'stumpwm/stumpwm', '', '', ['desktop']],
      ['McCLIM', 'The Common Lisp Interface Manager', 'McCLIM/McCLIM', '', 'Core', ['gui']],
    ],
    'Libraries': [
      ['Serapeum', 'Utilities', 'ruricolist/serapeum', '', '', ['utilities']],
      ['CL-PPCRE', 'Regular expressions', 'edicl/cl-ppcre', '', '', ['regex']],
      ['CFFI', 'The foreign function interface', 'cffi/cffi', '', 'src', ['ffi']],
      ['Bordeaux Threads', 'Portable threads', 'sionescu/bordeaux-threads', '', '', ['threads']],
      ['Ironclad', 'Cryptography', 'sharplispers/ironclad', '', 'src', ['crypto']],
    ],
    'Web': [
      ['Hunchentoot', 'A web server', 'edicl/hunchentoot', '', '', ['http']],
      ['Clack', 'A web application environment', 'fukamachi/clack', '', '', ['http']],
      ['Mito', 'An ORM', 'fukamachi/mito', '', 'src', ['sql']],
    ],
  },
  style: { accent: '#3e5ba9', top: '4px solid #9f1d20', font: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
});
