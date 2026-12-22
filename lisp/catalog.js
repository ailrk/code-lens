// Common Lisp, Scheme and Racket: a catalog, GitHub's search, any
// repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'lisp', title: 'Lisp and Scheme', name: 'Lisp and Scheme', languages: ['Common Lisp', 'Scheme', 'Racket'],
  intro: { title: 'Read Lisp and Scheme as maps', text: 'Common Lisp, Scheme and Racket: compilers, editors and libraries, drawn by lopan in your browser.' },
  catalog: {
    'Common Lisp': [
      ['SBCL: the compiler', 'src/compiler: Steel Bank Common Lisp', 'sbcl/sbcl', '', 'src/compiler', ['common lisp', 'compiler']],
      ['SBCL: the code', 'src/code: the runtime library', 'sbcl/sbcl', '', 'src/code', ['common lisp']],
      ['Lem', 'An editor', 'lem-project/lem', '', 'src', ['common lisp', 'editor']],
      ['Nyxt', 'A keyboard-driven browser', 'atlas-engineer/nyxt', '', 'source', ['common lisp', 'browser']],
      ['StumpWM', 'A tiling window manager', 'stumpwm/stumpwm', '', '', ['common lisp', 'desktop']],
      ['Coalton', 'Static types, in Common Lisp', 'coalton-lang/coalton', '', 'src', ['common lisp', 'types']],
      ['Quicklisp client', 'The library manager', 'quicklisp/quicklisp-client', '', '', ['common lisp', 'packages']],
      ['Hunchentoot', 'A web server', 'edicl/hunchentoot', '', '', ['common lisp', 'http']],
      ['CL-PPCRE', 'Regular expressions', 'edicl/cl-ppcre', '', '', ['common lisp', 'regex']],
      ['Serapeum', 'Utilities', 'ruricolist/serapeum', '', '', ['common lisp']],
    ],
    'Scheme': [
      ['Chez Scheme: the compiler', 's: the compiler, in Scheme', 'cisco/ChezScheme', '', 's', ['scheme', 'compiler']],
      ['Chibi Scheme: lib', 'A small R7RS Scheme’s libraries', 'ashinn/chibi-scheme', '', 'lib', ['scheme', 'r7rs']],
      ['Gambit: lib', 'Gambit’s runtime, in Scheme', 'gambit/gambit', '', 'lib', ['scheme']],
      ['Nanopass', 'A framework for compilers of many small passes', 'nanopass/nanopass-framework-scheme', '', '', ['scheme', 'compiler']],
      ['faster-miniKanren', 'Relational programming', 'michaelballantyne/faster-minikanren', '', '', ['scheme', 'logic']],
    ],
    'Racket': [
      ['racket/base and friends', 'racket/collects/racket', 'racket/racket', '', 'racket/collects/racket', ['racket']],
      ['Typed Racket', 'The type checker', 'racket/typed-racket', '', 'typed-racket-lib', ['racket', 'types']],
      ['DrRacket', 'The IDE', 'racket/drracket', '', 'drracket', ['racket', 'editor']],
      ['Pollen', 'Books, as programs', 'mbutterick/pollen', '', 'pollen', ['racket', 'publishing']],
    ],
  },
  style: { accent: '#3e5ba9', top: '4px solid #9f1d20', font: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
});
