// Proof assistants, Lean, Agda and Rocq: a catalog, GitHub's search, any
// repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'proof', title: 'Lean, Agda and Rocq', name: 'Lean, Agda and Rocq', languages: ['Lean', 'Agda', 'Coq'],
  intro: { title: 'Read proofs as maps', text: 'Libraries of mathematics and verified software in Lean, Agda and Rocq, drawn by lopan in your browser.' },
  catalog: {
    'Lean': [
      ['Mathlib: algebra', 'Mathlib/Algebra: groups, rings, modules', 'leanprover-community/mathlib4', '', 'Mathlib/Algebra', ['lean', 'mathematics']],
      ['Mathlib: topology', 'Mathlib/Topology', 'leanprover-community/mathlib4', '', 'Mathlib/Topology', ['lean', 'mathematics']],
      ['Mathlib: order', 'Mathlib/Order: lattices, filters', 'leanprover-community/mathlib4', '', 'Mathlib/Order', ['lean', 'mathematics']],
      ['Lean: Init', 'src/Init: the prelude', 'leanprover/lean4', '', 'src/Init', ['lean', 'core']],
      ['Lean: the elaborator', 'src/Lean/Elab', 'leanprover/lean4', '', 'src/Lean/Elab', ['lean', 'compiler']],
      ['Batteries', 'The “extended standard library”', 'leanprover-community/batteries', '', 'Batteries', ['lean', 'library']],
      ['Aesop', 'A proof search tactic', 'leanprover-community/aesop', '', 'Aesop', ['lean', 'tactics']],
      ['FLT', 'Fermat’s Last Theorem, in progress', 'ImperialCollegeLondon/FLT', '', 'FLT', ['lean', 'mathematics']],
    ],
    'Agda': [
      ['The standard library', 'agda-stdlib', 'agda/agda-stdlib', '', 'src', ['agda', 'library']],
      ['Cubical', 'Cubical Agda’s library', 'agda/cubical', '', 'Cubical', ['agda', 'hott']],
      ['agda-categories', 'Category theory', 'agda/agda-categories', '', 'src', ['agda', 'mathematics']],
      ['HoTT-Agda', 'Homotopy type theory', 'HoTT/HoTT-Agda', '', '', ['agda', 'hott']],
    ],
    'Rocq': [
      ['Rocq: Corelib', 'theories: the core library', 'rocq-prover/rocq', '', 'theories', ['rocq', 'core']],
      ['Rocq: the standard library', 'theories', 'rocq-prover/stdlib', '', 'theories', ['rocq', 'library']],
      ['Mathematical Components', 'The library behind the Four Colour and Odd Order theorems', 'math-comp/math-comp', '', '', ['rocq', 'mathematics']],
      ['CompCert', 'A verified C compiler', 'AbsInt/CompCert', '', '', ['rocq', 'compiler', 'verified']],
      ['Fiat Cryptography', 'src: verified elliptic-curve code', 'mit-plv/fiat-crypto', '', 'src', ['rocq', 'crypto', 'verified']],
      ['Bedrock2', 'A low-level language, with proofs', 'mit-plv/bedrock2', '', 'bedrock2/src', ['rocq', 'verified']],
      ['Verdi', 'Verified distributed systems', 'uwplse/verdi', '', '', ['rocq', 'distributed']],
    ],
  },
  style: { accent: '#2f6690', top: '4px solid #2f6690', font: 'Georgia, "Times New Roman", serif' },
});
