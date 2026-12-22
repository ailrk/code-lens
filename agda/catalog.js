// Agda: a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'agda', title: 'Agda', languages: ['Agda'],
  intro: { title: 'Read Agda as a map', text: 'Agda’s libraries of mathematics and programs, drawn by lopan in your browser.' },
  catalog: {
    'Libraries': [
      ['The standard library', 'agda-stdlib', 'agda/agda-stdlib', '', 'src', ['library']],
      ['The standard library: Data', 'src/Data: naturals, lists, vectors…', 'agda/agda-stdlib', '', 'src/Data', ['library']],
      ['agda-prelude', 'A programming-oriented prelude', 'UlfNorell/agda-prelude', '', 'src', ['library']],
      ['agda2hs: lib', 'Agda that compiles to readable Haskell', 'agda/agda2hs', '', 'lib', ['haskell']],
    ],
    'Mathematics': [
      ['Cubical', 'Cubical Agda’s library', 'agda/cubical', '', 'Cubical', ['hott']],
      ['agda-categories', 'Category theory', 'agda/agda-categories', '', 'src', ['categories']],
      ['HoTT-Agda', 'Homotopy type theory', 'HoTT/HoTT-Agda', '', '', ['hott']],
    ],
    'Programming languages': [
      ['generic-syntax', 'Syntaxes with binding, generically', 'gallais/generic-syntax', '', 'src', ['syntax']],
    ],
  },
  style: { accent: '#7a3e00', top: '4px solid #7a3e00', font: 'Georgia, "Times New Roman", serif' },
});
