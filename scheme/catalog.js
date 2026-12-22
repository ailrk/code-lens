// Scheme and Racket (one grammar reads both): a catalog, GitHub's search,
// any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'scheme', title: 'Scheme and Racket', languages: ['Scheme', 'Racket'],
  intro: { title: 'Read Scheme and Racket as maps', text: 'Scheme compilers and libraries, and Racket, drawn by lopan in your browser.' },
  catalog: {
    'Scheme': [
      ['Chez Scheme: the compiler', 's: the compiler, in Scheme', 'cisco/ChezScheme', '', 's', ['compiler']],
      ['Chibi Scheme: lib', 'A small R7RS Scheme’s libraries', 'ashinn/chibi-scheme', '', 'lib', ['r7rs']],
      ['Gambit: lib', 'Gambit’s runtime, in Scheme', 'gambit/gambit', '', 'lib', ['runtime']],
      ['Gerbil', 'A Scheme for systems, on Gambit', 'mighty-gerbils/gerbil', '', 'src', ['systems']],
      ['Cyclone', 'A Scheme to C compiler', 'justinethier/cyclone', '', 'scheme', ['compiler']],
      ['Nanopass', 'A framework for compilers of many small passes', 'nanopass/nanopass-framework-scheme', '', '', ['compiler']],
      ['faster-miniKanren', 'Relational programming', 'michaelballantyne/faster-minikanren', '', '', ['logic']],
    ],
    'Racket': [
      ['racket/base and friends', 'racket/collects/racket', 'racket/racket', '', 'racket/collects/racket', ['racket']],
      ['Typed Racket', 'The type checker', 'racket/typed-racket', '', 'typed-racket-lib', ['racket', 'types']],
      ['DrRacket', 'The IDE', 'racket/drracket', '', 'drracket', ['racket', 'editor']],
      ['Rhombus', 'A new language, on Racket', 'racket/rhombus', '', 'rhombus-lib', ['racket']],
      ['Pollen', 'Books, as programs', 'mbutterick/pollen', '', 'pollen', ['racket', 'publishing']],
    ],
  },
  style: { accent: '#3e5ba9', top: '4px solid #3e5ba9', font: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
});
