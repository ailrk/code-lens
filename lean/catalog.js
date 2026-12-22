// Lean: a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'lean', title: 'Lean', languages: ['Lean'],
  intro: { title: 'Read Lean as a map', text: 'Mathlib, Lean itself, and the proofs and tactics around them, drawn by lopan in your browser.' },
  catalog: {
    'Mathlib': [
      ['Mathlib: algebra', 'Mathlib/Algebra: groups, rings, modules', 'leanprover-community/mathlib4', '', 'Mathlib/Algebra', ['mathematics']],
      ['Mathlib: topology', 'Mathlib/Topology', 'leanprover-community/mathlib4', '', 'Mathlib/Topology', ['mathematics']],
      ['Mathlib: order', 'Mathlib/Order: lattices, filters', 'leanprover-community/mathlib4', '', 'Mathlib/Order', ['mathematics']],
      ['Mathlib: number theory', 'Mathlib/NumberTheory', 'leanprover-community/mathlib4', '', 'Mathlib/NumberTheory', ['mathematics']],
    ],
    'Lean': [
      ['Lean: Init', 'src/Init: the prelude', 'leanprover/lean4', '', 'src/Init', ['core']],
      ['Lean: the elaborator', 'src/Lean/Elab', 'leanprover/lean4', '', 'src/Lean/Elab', ['compiler']],
      ['Lake', 'src/lake: the build system', 'leanprover/lean4', '', 'src/lake', ['build']],
      ['Batteries', 'The “extended standard library”', 'leanprover-community/batteries', '', 'Batteries', ['library']],
      ['Lean CLI', 'Command line parsing', 'leanprover/lean4-cli', '', '', ['cli']],
    ],
    'Tactics and tools': [
      ['Aesop', 'A proof search tactic', 'leanprover-community/aesop', '', 'Aesop', ['tactics']],
      ['Qq', 'Typed quotations for metaprograms', 'leanprover-community/quote4', '', 'Qq', ['metaprogramming']],
      ['ProofWidgets', 'Interactive widgets in the infoview', 'leanprover-community/ProofWidgets4', '', 'ProofWidgets', ['ui']],
      ['Duper', 'A superposition prover', 'leanprover-community/duper', '', 'Duper', ['tactics']],
    ],
    'Projects': [
      ['FLT', 'Fermat’s Last Theorem, in progress', 'ImperialCollegeLondon/FLT', '', 'FLT', ['mathematics']],
      ['PFR', 'The polynomial Freiman–Ruzsa conjecture', 'teorth/pfr', '', 'PFR', ['mathematics']],
      ['Equational theories', 'Every law between magma equations, settled', 'teorth/equational_theories', '', 'equational_theories', ['mathematics']],
    ],
  },
  style: { accent: '#2f6690', top: '4px solid #2f6690', font: 'Georgia, "Times New Roman", serif' },
});
