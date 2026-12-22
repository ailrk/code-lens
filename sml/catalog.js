// Standard ML: a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'sml', title: 'Standard ML', languages: ['Standard ML'],
  intro: { title: 'Read Standard ML as maps', text: 'Compilers, theorem provers and libraries written in Standard ML, drawn by lopan in your browser.' },
  catalog: {
    'Compilers': [
      ['MLton: the compiler', 'A whole-program optimizing compiler', 'MLton/mlton', '', 'mlton', ['compiler']],
      ['MLton: the basis library', 'The Standard ML Basis, as MLton implements it', 'MLton/mlton', '', 'basis-library', ['basis']],
      ['SML/NJ: the compiler', 'Standard ML of New Jersey', 'smlnj/smlnj', '', 'compiler', ['compiler']],
      ['Poly/ML: the basis', 'Poly/ML’s basis library', 'polyml/polyml', '', 'basis', ['compiler', 'basis']],
      ['MLKit', 'Regions and garbage collection, and SMLtoJs', 'melsman/mlkit', '', 'src', ['compiler']],
      ['MaPLe', 'MPL: parallel ML, on MLton', 'MPLLang/mpl', '', 'mlton', ['compiler', 'parallel']],
    ],
    'Theorem provers': [
      ['HOL4: the kernel', 'src/thm: the logic’s kernel', 'HOL-Theorem-Prover/HOL', '', 'src/thm', ['hol', 'proof']],
      ['HOL4: the simplifier', 'src/simp', 'HOL-Theorem-Prover/HOL', '', 'src/simp', ['hol', 'proof']],
      ['CakeML: the compiler', 'compiler: a verified ML compiler, in HOL4', 'CakeML/cakeml', '', 'compiler', ['verified', 'compiler']],
      ['Isabelle: Pure', 'src/Pure: the logical framework (a mirror)', 'isabelle-prover/mirror-isabelle', '', 'src/Pure', ['isabelle', 'proof']],
    ],
    'Libraries and tools': [
      ['mltonlib', 'Libraries for MLton and other compilers', 'MLton/mltonlib', '', '', ['libraries']],
      ['smlpkg', 'A package manager for Standard ML', 'diku-dk/smlpkg', '', 'src', ['packages']],
    ],
  },
  style: { accent: '#a3271f', top: '4px solid #a3271f', font: 'Georgia, "Times New Roman", serif' },
});
