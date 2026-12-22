// Zig: a catalog, GitHub's search, any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'zig', title: 'Zig', languages: ['Zig'],
  intro: { title: 'Read Zig code as maps', text: 'The standard library, the compiler and programs written in Zig, drawn by lopan in your browser.' },
  catalog: {
    'Zig itself': [
      ['The standard library', 'lib/std', 'ziglang/zig', '', 'lib/std', ['std']],
      ['The compiler', 'src: the self-hosted compiler', 'ziglang/zig', '', 'src', ['compiler']],
      ['ZLS', 'The Zig language server', 'zigtools/zls', '', 'src', ['lsp', 'tools']],
    ],
    'Programs': [
      ['Ghostty', 'A terminal emulator', 'ghostty-org/ghostty', '', 'src', ['terminal']],
      ['TigerBeetle', 'A financial transactions database', 'tigerbeetle/tigerbeetle', '', 'src', ['database']],
      ['Bun', 'The JavaScript runtime', 'oven-sh/bun', '', 'src', ['javascript', 'runtime']],
      ['Zine', 'A static site generator', 'kristoff-it/zine', '', 'src', ['web']],
    ],
    'Libraries': [
      ['libxev', 'A cross-platform event loop', 'mitchellh/libxev', '', 'src', ['async', 'io']],
      ['http.zig', 'An HTTP server', 'karlseguin/http.zig', '', 'src', ['http']],
      ['zap', 'Web apps on facil.io', 'zigzap/zap', '', 'src', ['http']],
      ['zig-clap', 'Command-line arguments', 'Hejsil/zig-clap', '', '', ['cli']],
      ['Capy', 'Native user interfaces', 'capy-ui/capy', '', 'src', ['gui']],
      ['vulkan-zig', 'Vulkan bindings, generated', 'Snektron/vulkan-zig', '', 'src', ['graphics']],
      ['known-folders', 'Where a platform keeps things', 'ziglibs/known-folders', '', '', ['filesystem']],
    ],
  },
  style: { accent: '#c47b0c', top: '4px solid #f7a41d', font: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
});
