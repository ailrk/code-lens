// A Go module's API, as pkg.go.dev shows it, made here from its source
// (pkg.go.dev refuses to be shown in a frame): a page per package, with
// its overview, index, constants, variables, functions and types (their
// constructors and methods under them), and the packages below it. Each
// declaration knows its place (data-place), so shared/link.js links it to
// the map both ways.
//
//   goDoc(source, header)   a doc for source.doc; header as readmeDoc's

import { readmePage, readmeBody, findReadme } from '../shared/readme.js';

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const exported = n => /^[A-Z]/.test(n || '');

/* ---- reading Go: just the top level ---- */

// from i, past strings, runes and comments, until stop(c, depth, i) says so;
// the index where it stopped (or the end)
function scan(src, i, stop) {
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { const j = src.indexOf('\n', i); if (j < 0) return src.length; i = j - 1; continue; }
    if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); if (j < 0) return src.length; i = j + 1; continue; }
    if (c === '"' || c === "'") { for (i++; i < src.length && src[i] !== c && src[i] !== '\n'; i++) if (src[i] === '\\') i++; continue; }
    if (c === '`') { const j = src.indexOf('`', i + 1); if (j < 0) return src.length; i = j; continue; }
    if (stop(c, depth, i)) return i;
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
  }
  return src.length;
}

const firstResult = sig => {
  // after the parameters: scan to the ')' closing them
  const open = sig.indexOf('(', sig.search(/\b[A-Za-z_]\w*\s*(\[|\()/));
  if (open < 0) return '';
  const close = scan(sig, open + 1, (c, d) => c === ')' && d === 0);
  let rest = sig.slice(close + 1).trim();
  if (rest.startsWith('(')) rest = rest.slice(1, scan(rest, 1, (c, d) => (c === ',' || c === ')') && d === 0));
  const m = /^(?:[A-Za-z_]\w*\s+)?\*?([A-Za-z_]\w*)(\[.*\])?$/.exec(rest.trim());
  return m ? m[1] : '';
};

// one file: its package, package doc, and declarations { kind, name, recv, text, doc, line, names, of }
export function parseGo(src) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  const lineOf = pos => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
  const out = { pkg: '', doc: '', decls: [] };
  let pending = [], pos = 0;
  while (pos < src.length) {
    const eol = src.indexOf('\n', pos), end = eol < 0 ? src.length : eol;
    const line = src.slice(pos, end);
    if (line.startsWith('//')) { pending.push(line.replace(/^\/\/ ?/, '')); pos = end + 1; continue; }
    if (line.startsWith('/*')) {
      const close = src.indexOf('*/', pos);
      const body = src.slice(pos + 2, close < 0 ? src.length : close);
      pending.push(...body.split('\n').map(l => l.replace(/^\s?\* ?/, '')));
      pos = close < 0 ? src.length : src.indexOf('\n', close) + 1 || src.length;
      continue;
    }
    const kw = /^(package|import|func|type|const|var)\b/.exec(line);
    if (!kw) { if (!line.trim() || !/^\s/.test(line)) pending = []; pos = end + 1; continue; }
    const kind = kw[1];
    const doc = pending.filter(l => !/^go:|^\+build|^line /.test(l)).join('\n').trim();
    pending = [];
    if (kind === 'package') { out.pkg = (/^package\s+(\w+)/.exec(line) || [])[1] || ''; if (doc) out.doc = doc; pos = end + 1; continue; }
    // the declaration: to the body's '{' (a func) or the end of its line, outside brackets
    let stopAt = scan(src, pos, (c, d) => (kind === 'func' && c === '{' && d === 0) || (c === '\n' && d === 0));
    const text = src.slice(pos, stopAt).trim();
    let next = stopAt;
    if (kind === 'func' && src[stopAt] === '{') next = scan(src, stopAt, (c, d) => c === '}' && d === 1);
    const at = lineOf(pos);
    pos = src.indexOf('\n', next) + 1 || src.length;
    if (kind === 'import') continue;
    const d = { kind, text, doc, line: at };
    if (kind === 'func') {
      const m = /^func\s*(?:\(([^)]*)\))?\s*([A-Za-z_]\w*)/.exec(text);
      if (!m) continue;
      d.name = m[2];
      if (m[1] != null) d.recv = (/([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*$/.exec(m[1].replace(/\*/g, ' ')) || [])[1] || '';
      else d.result = firstResult(text);
    } else {
      // single (type T …, var a, b = …) or a group in ( … ): the names it declares
      const group = new RegExp(`^${kind}\\s*\\(`).test(text);
      if (group) {
        const inner = text.slice(text.indexOf('(') + 1, text.lastIndexOf(')'));
        d.names = [];
        let depth = 0;
        for (const l of inner.split('\n')) {
          const t = l.trim();
          if (depth === 0 && /^[A-Za-z_]/.test(t)) for (const n of t.split(/[\s=]/)[0].split(',')) if (n) d.names.push(n.trim());
          depth += (l.match(/[([{]/g) || []).length - (l.match(/[)\]}]/g) || []).length;
        }
        // grouped constants of one type go with that type (const ( A Kind = iota … ))
        if (kind !== 'type') { const first = /^\s*[A-Za-z_]\w*\s+\*?([A-Za-z_]\w*)\s*=/m.exec(inner); if (first) d.of = first[1]; }
      } else {
        const m = new RegExp(`^${kind}\\s+([A-Za-z_][\\w, ]*?)(?:\\s|=|\\[|$)`).exec(text);
        d.names = m ? m[1].split(',').map(n => n.trim()).filter(Boolean) : [];
        if (kind !== 'type') { const t = /^\w+\s+[A-Za-z_][\w, ]*\s+\*?([A-Za-z_]\w*)\s*=/.exec(text); if (t) d.of = t[1]; }
      }
      d.name = d.names[0] || '';
    }
    out.decls.push(d);
  }
  return out;
}

/* ---- a package, collected from its files ---- */

const skip = p => /(^|\/)(testdata|vendor)\//.test(p) || /(^|\/)[._]/.test(p);

async function packages(files) {
  const dirs = new Map();
  for (const f of files) {
    if (!f.path.endsWith('.go') || f.path.endsWith('_test.go') || skip(f.path)) continue;
    const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '';
    if (!dirs.has(dir)) dirs.set(dir, []);
    dirs.get(dir).push(f);
  }
  const pkgs = new Map();
  await Promise.all([...dirs].map(async ([dir, fs]) => {
    const pkg = { dir, name: '', doc: '', decls: [] };
    for (const f of fs.sort((a, b) => a.path.localeCompare(b.path))) {
      const text = await f.read();
      if (text == null) continue;
      const g = parseGo(text);
      if (g.pkg === 'main' && !pkg.name) pkg.main = true;
      if (!pkg.name || pkg.name === g.pkg) pkg.name = g.pkg;
      else if (g.pkg.endsWith('_test')) continue;
      if (g.doc && (!pkg.doc || /^doc\.go$/.test(f.path.slice(dir ? dir.length + 1 : 0)))) pkg.doc = g.doc;
      for (const d of g.decls) pkg.decls.push({ ...d, path: f.path });
    }
    if (pkg.name) pkgs.set(dir, pkg);
  }));
  return pkgs;
}

/* ---- as HTML ---- */

// a doc comment (go/doc/comment, roughly): paragraphs, code, headings, lists, [Name] links, URLs
function comment(text, anchors) {
  const blocks = [];
  let para = [], code = [], list = [];
  const flush = () => {
    if (para.length) { const t = para.join(' '); blocks.push(/^# /.test(t) && para.length === 1 ? `<h4>${inline(t.slice(2))}</h4>` : `<p>${inline(t)}</p>`); para = []; }
    if (code.length) { while (code.length && !code[code.length - 1].trim()) code.pop(); blocks.push(`<pre>${esc(code.join('\n'))}</pre>`); code = []; }
    if (list.length) { blocks.push(`<ul>${list.map(i => `<li>${inline(i)}</li>`).join('')}</ul>`); list = []; }
  };
  const inline = t => esc(t)
    .replace(/https?:\/\/[^\s<)\]]+[^\s<)\].,;:]/g, u => `<a href="${u}">${u}</a>`)
    .replace(/\[(\*?[A-Za-z_][\w.]*)\]/g, (all, n) => anchors.has(n.replace('*', '')) ? `<a href="#${n.replace('*', '')}">${n}</a>` : all);
  for (const l of text.split('\n')) {
    if (/^(\t| {2,})/.test(l) || (code.length && !l.trim())) { if (para.length || list.length) { const c = code; code = []; flush(); code = c; } code.push(l.replace(/^(\t| {1,4})/, '')); continue; }
    if (!l.trim()) { flush(); continue; }
    if (code.length) flush();
    const item = /^\s*(?:[-*•+]|\d+[.)])\s+(.*)$/.exec(l);
    if (item) { if (para.length) flush(); list.push(item[1]); continue; }
    if (list.length && /^\s/.test(l)) { list[list.length - 1] += ' ' + l.trim(); continue; }
    if (list.length) flush();
    para.push(l.trim());
  }
  flush();
  return blocks.join('');
}

const synopsis = doc => { const t = (doc || '').split(/\n\s*\n/)[0].replace(/\s+/g, ' '); const m = /^(.*?[.!?])(\s|$)/.exec(t); return m ? m[1] : t; };

function pagePkg(pkg, { mod, version, all }) {
  const anchors = new Set();
  const consts = [], vars = [], funcs = [], types = new Map();
  for (const d of pkg.decls) if (d.kind === 'type') for (const n of d.names) if (exported(n)) types.set(n, { decl: d, name: n, consts: [], vars: [], funcs: [], methods: [] });
  for (const d of pkg.decls) {
    if (d.kind === 'func') {
      if (!exported(d.name)) continue;
      if (d.recv != null) { const t = types.get(d.recv); if (t) { t.methods.push(d); anchors.add(`${d.recv}.${d.name}`); } continue; }
      const t = types.get(d.result);
      (t ? t.funcs : funcs).push(d);
      anchors.add(d.name);
    } else if (d.kind === 'const' || d.kind === 'var') {
      if (!d.names.some(exported)) continue;
      const t = d.of && types.get(d.of);
      (t ? t[d.kind === 'const' ? 'consts' : 'vars'] : d.kind === 'const' ? consts : vars).push(d);
      for (const n of d.names) anchors.add(n);
    }
  }
  for (const n of types.keys()) anchors.add(n);
  const typeNames = new Set(types.keys());
  const sig = text => esc(text).replace(/\b([A-Z]\w*)\b/g, (n, w) => typeNames.has(w) ? `<a href="#${w}">${w}</a>` : n);
  const by = (a, b) => a.name.localeCompare(b.name);
  const block = (d, id, title, level = 3) => `<div class="decl${d.doc ? '' : ' nodoc'}" id="${esc(id)}" data-place="${esc(d.path)}:${d.line}" data-path="${esc(d.path)}" data-line="${d.line}">
  <h${level} class="goto" title="Show it on the map">${title}<span class="where">${esc(d.path.slice(d.path.lastIndexOf('/') + 1))}:${d.line}</span></h${level}>
  <pre class="sig">${sig(d.text)}</pre>${d.doc ? `<div class="cmt">${comment(d.doc, anchors)}</div>` : '<p class="nodoc-note">No doc comment</p>'}</div>`;
  const valueBlock = d => block(d, d.names.find(exported) || d.name, `${d.kind} ${esc(d.names.filter(exported).join(', '))}`, 4);
  const funcTitle = d => `func ${d.recv ? `(${esc(d.recv)}) ` : ''}<b>${esc(d.name)}</b>`;
  const tlist = [...types.values()].sort(by);

  const index = [
    ...(consts.length ? ['<li><a href="#pkg-constants">Constants</a></li>'] : []),
    ...(vars.length ? ['<li><a href="#pkg-variables">Variables</a></li>'] : []),
    ...funcs.sort(by).map(d => `<li><a href="#${d.name}">${esc(d.text.replace(/^func\s*/, 'func '))}</a></li>`),
    ...tlist.map(t => `<li><a href="#${t.name}">type ${esc(t.name)}</a>${t.funcs.length || t.methods.length ? `<ul>${[...t.funcs.sort(by), ...t.methods.sort(by)].map(d =>
      `<li><a href="#${d.recv ? `${d.recv}.${d.name}` : d.name}">${esc(d.text.replace(/^func\s*/, 'func '))}</a></li>`).join('')}</ul>` : ''}</li>`),
  ];
  const below = [...all.values()].filter(p => p.dir !== pkg.dir && (pkg.dir === '' || p.dir.startsWith(pkg.dir + '/'))).sort((a, b) => a.dir.localeCompare(b.dir));
  const crumbs = pkg.dir ? `<p class="crumbs"><a data-page="" href="#">${esc(mod)}</a>${pkg.dir.split('/').map((s, i, a) => {
    const d = a.slice(0, i + 1).join('/');
    return ' / ' + (i === a.length - 1 ? `<b>${esc(s)}</b>` : all.has(d) ? `<a data-page="${esc(d)}" href="#">${esc(s)}</a>` : esc(s));
  }).join('')}</p>` : '';
  return `${crumbs}
<h2 id="pkg-overview">Overview</h2>
${pkg.doc ? comment(pkg.doc, anchors) : `<p class="none">package ${esc(pkg.name)} has no package documentation.</p>`}
${pkg.main ? '<p class="none">A command (package main).</p>' : ''}
<h2 id="pkg-index">Index</h2>
${index.length ? `<ul class="index">${index.join('')}</ul>` : '<p class="none">Nothing exported.</p>'}
${consts.length ? `<h2 id="pkg-constants">Constants</h2>${consts.map(valueBlock).join('')}` : ''}
${vars.length ? `<h2 id="pkg-variables">Variables</h2>${vars.map(valueBlock).join('')}` : ''}
${funcs.length ? `<h2 id="pkg-functions">Functions</h2>${funcs.map(d => block(d, d.name, funcTitle(d))).join('')}` : ''}
${tlist.length ? `<h2 id="pkg-types">Types</h2>${tlist.map(t => block(t.decl, t.name, `type <b>${esc(t.name)}</b>`)
    + t.consts.map(valueBlock).join('') + t.vars.map(valueBlock).join('')
    + t.funcs.map(d => block(d, d.name, funcTitle(d), 4)).join('')
    + t.methods.map(d => block(d, `${d.recv}.${d.name}`, funcTitle(d), 4)).join('')).join('')}` : ''}
${below.length ? `<h2 id="pkg-directories">Directories</h2><table class="dirs">${below.map(p =>
    `<tr><td><a data-page="${esc(p.dir)}" href="#">${esc(pkg.dir ? p.dir.slice(pkg.dir.length + 1) : p.dir)}</a></td><td>${esc(synopsis(p.doc))}</td></tr>`).join('')}</table>` : ''}`;
}

const CSS = `
.godoc h2 { margin-top: 1.6em; }
.godoc .crumbs { font-size: 14px; color: #6b7079; margin: 14px 0 0; }
.godoc .crumbs a, .godoc .dirs a { text-decoration: none; }
.godoc .index { font: 13.5px/1.7 var(--mono); padding-left: 1.2em; }
.godoc .index ul { padding-left: 1.4em; }
.godoc .index a { text-decoration: none; }
.godoc .decl { margin: 22px 0 0; }
.godoc .decl h3, .godoc .decl h4 { font: 600 16px/1.4 var(--mono); margin: 0 0 6px; display: flex; gap: 12px; align-items: baseline; }
.godoc .decl h4 { font-size: 15px; margin-left: 1.2em; }
.godoc .decl h4 ~ * { margin-left: 1.2em; }
.godoc .goto:hover b { text-decoration: underline; }
.godoc .where { font: 12px system-ui, sans-serif; color: #8b9099; margin-left: auto; }
.godoc .sig { font-size: 13.5px; white-space: pre-wrap; }
.godoc .sig a { color: inherit; text-decoration: underline dotted; }
.godoc .cmt p { margin: .5em 0; }
.godoc .decl { border-left: 3px solid transparent; padding-left: 10px; margin-left: -13px; scroll-margin-top: 12px; }
.godoc .nodoc-note { margin: 0; font-size: 13px; color: #a0750b; display: flex; align-items: center; gap: 6px; }
.godoc .nodoc-note::before { content: ""; width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid currentColor; }
.godoc .dirs { font-size: 14px; display: table; }
.godoc .dirs td:first-child { font-family: var(--mono); white-space: nowrap; padding-right: 24px; }
.godoc details.readme-in { border: 1px solid #e6e6e6; border-radius: 6px; padding: 0 16px; margin: 16px 0; }
.godoc details.readme-in summary { cursor: pointer; padding: 10px 0; font-weight: 600; }
`;

export function goDoc(source, header) {
  let pkgs = null;
  const all = async () => pkgs || (pkgs = await packages(source.files));
  return {
    label: 'Docs', api: true, header,
    async html(page = '') {
      const ps = await all();
      // the module's root package, else what is at its top: the README and the packages below
      const pkg = ps.get(page);
      const mono = (header.style && header.style.mono) || 'ui-monospace, monospace';
      let body;
      if (pkg) body = pagePkg(pkg, { mod: header.name, version: header.version, all: ps });
      else {
        const below = [...ps.values()].sort((a, b) => a.dir.localeCompare(b.dir));
        body = `<h2 id="pkg-directories">Packages</h2>${below.length ? `<table class="dirs">${below.map(p =>
          `<tr><td><a data-page="${esc(p.dir)}" href="#">${esc(p.dir || '.')}</a></td><td>${esc(synopsis(p.doc))}</td></tr>`).join('')}</table>` : '<p class="none">No Go packages.</p>'}`;
      }
      if (!page) {
        const readme = await readmeBody(findReadme(source.files), header);
        if (readme) body = (pkg ? '' : readme) + body + (pkg ? `<details class="readme-in"><summary>README</summary>${readme}</details>` : '');
      }
      const path = page ? `${header.name}/${page}` : header.name;
      return readmePage({ ...header, name: path, sub: pkg ? `package ${pkg.name}` : '', install: pkg && !pkg.main ? `import "${path}"` : header.install,
        body: `<div class="godoc" style="--mono: ${esc(mono)}">${body}</div>`, css: CSS });
    },
    // the package of a place: its directory, when that is a package
    pageOf(sel) {
      if (!pkgs) return null;
      const dir = sel.kind === 'dir' ? sel.path : sel.path.includes('/') ? sel.path.slice(0, sel.path.lastIndexOf('/')) : '';
      return pkgs.has(dir) ? dir : null;
    },
  };
}
