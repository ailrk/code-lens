// Lua (LuaRocks does not let a web page read it): a catalog, GitHub's search,
// any repository (shared/codebases.js).
import { codebases } from '../shared/codebases.js';

export const registry = codebases({
  site: 'lua', title: 'Lua', languages: ['Lua'],
  intro: { title: 'Read Lua code as maps', text: 'Neovim plugins, game libraries and servers written in Lua, drawn by lopan in your browser. LuaRocks does not let a web page read it, so here is a catalog.' },
  catalog: {
    'Neovim': [
      ['lazy.nvim', 'A plugin manager', 'folke/lazy.nvim', '', 'lua', ['neovim']],
      ['telescope.nvim', 'A fuzzy finder', 'nvim-telescope/telescope.nvim', '', 'lua', ['neovim']],
      ['nvim-lspconfig', 'Configurations for language servers', 'neovim/nvim-lspconfig', '', '', ['neovim', 'lsp']],
      ['nvim-treesitter', 'Tree-sitter in Neovim', 'nvim-treesitter/nvim-treesitter', '', 'lua', ['neovim']],
      ['LazyVim', 'A Neovim setup', 'LazyVim/LazyVim', '', 'lua', ['neovim']],
      ['Neovim’s runtime', 'runtime/lua: vim.lsp, vim.treesitter and more', 'neovim/neovim', '', 'runtime/lua', ['neovim']],
    ],
    'Applications': [
      ['Kong', 'The API gateway, on OpenResty', 'Kong/kong', '', 'kong', ['http', 'gateway']],
      ['KOReader', 'An e-book reader', 'koreader/koreader', '', 'frontend', ['ereader']],
      ['awesome', 'The window manager’s Lua library', 'awesomeWM/awesome', '', 'lib', ['desktop']],
      ['LuaRocks', 'The package manager', 'luarocks/luarocks', '', 'src', ['packages']],
      ['ZeroBrane Studio', 'An IDE for Lua', 'pkulchenko/ZeroBraneStudio', '', 'src', ['editor']],
    ],
    'Libraries': [
      ['Penlight', 'Batteries for Lua', 'lunarmodules/Penlight', '', 'lua', ['libraries']],
      ['busted', 'Testing', 'lunarmodules/busted', '', '', ['testing']],
      ['lua-resty-core', 'OpenResty’s core API', 'openresty/lua-resty-core', '', 'lib', ['openresty', 'http']],
      ['lume', 'Functions for game development', 'rxi/lume', '', '', ['games']],
      ['json.lua', 'JSON in one file', 'rxi/json.lua', '', '', ['json']],
      ['middleclass', 'Object orientation', 'kikito/middleclass', '', '', ['oop']],
      ['inspect.lua', 'Readable tables', 'kikito/inspect.lua', '', '', ['debugging']],
    ],
  },
  style: { accent: '#000080', top: '4px solid #000080', font: 'Georgia, serif' },
});
