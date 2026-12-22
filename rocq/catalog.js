// Rocq (formerly Coq): a catalog, GitHub's search, any repository
// (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'rocq', title: 'Rocq', languages: ['Rocq Prover'],
  intro: { title: 'Read Rocq as a map', text: 'Rocq’s libraries and verified software, CompCert and more, drawn by lopan in your browser.' },
  catalog: {
    'Libraries': [
      ['Rocq: Corelib', 'theories: the core library', 'rocq-prover/rocq', '', 'theories', ['core']],
      ['Rocq: the standard library', 'theories', 'rocq-prover/stdlib', '', 'theories', ['library']],
      ['Equations', 'Dependent pattern matching', 'mattam82/Coq-Equations', '', 'theories', ['library']],
      ['ExtLib', 'A library of type classes', 'rocq-community/coq-ext-lib', '', 'theories', ['library']],
      ['Interaction Trees', 'Effects and recursion, coinductively', 'DeepSpec/InteractionTrees', '', 'theories', ['semantics']],
    ],
    'Mathematics': [
      ['Mathematical Components', 'The library behind the Four Colour and Odd Order theorems', 'math-comp/math-comp', '', '', ['mathematics']],
      ['UniMath', 'Univalent mathematics', 'UniMath/UniMath', '', 'UniMath', ['hott', 'mathematics']],
      ['Coq-HoTT', 'Homotopy type theory', 'HoTT/Coq-HoTT', '', 'theories', ['hott']],
    ],
    'Verified software': [
      ['CompCert', 'A verified C compiler', 'AbsInt/CompCert', '', '', ['compiler']],
      ['CertiRocq', 'A verified compiler for Gallina', 'CertiRocq/certirocq', '', 'theories', ['compiler']],
      ['MetaRocq', 'Rocq, formalised in Rocq', 'MetaRocq/metarocq', '', '', ['metatheory']],
      ['VST', 'The Verified Software Toolchain', 'PrincetonUniversity/VST', '', '', ['separation logic']],
      ['Fiat Cryptography', 'src: verified elliptic-curve code', 'mit-plv/fiat-crypto', '', 'src', ['crypto']],
      ['Bedrock2', 'A low-level language, with proofs', 'mit-plv/bedrock2', '', 'bedrock2/src', ['systems']],
      ['Verdi', 'Verified distributed systems', 'uwplse/verdi', '', '', ['distributed']],
    ],
  },
  style: { accent: '#0b5e7a', top: '4px solid #f7a21b', font: 'Georgia, "Times New Roman", serif' },
});
