// A package's API, made from its source and lopan's map: every declaration
// the map has (lopan's places: id, kind, name, lines), with its signature
// and doc comment as the source has them, a file to a page. Any language
// lopan reads gets one, linked to the map both ways (shared/link.js): a
// declaration knows its place, and the map's selection finds it here.
//
//   apiDoc(source, header)   a doc for a tab of its own; header as readmeDoc's
//
// The places come once lopan has read the code: until then a page says so.
// The text is lopan's own copy, in its file system (source.dir).

import { readmePage, markdown } from './readme.js';

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---- comments, by a file's extension ---- */

const STYLE = {};
const set = (exts, s) => exts.split(' ').forEach(e => { STYLE[e] = s; });
const C = { line: ['//'], block: [['/*', '*/']] };
set('c h cc cpp cxx hpp hh hxx ino cs java kt kts scala sc rs go js mjs cjs jsx ts tsx mts cts swift zig dart groovy gradle', C);
set('php', { line: ['//', '#'], block: [['/*', '*/']] });
set('py pyi rb rake gemspec sh bash zsh ksh ex exs pl pm r jl cr nim tcl ps1 cmake toml yaml yml', { line: ['#'] });
set('nix', { line: ['#'], block: [['/*', '*/']] });
set('hs lhs hsc purs elm idr', { line: ['--'], block: [['{-', '-}']] });
set('lua', { line: ['--'], block: [['--[[', ']]']] });
set('lean', { line: ['--'], block: [['/-', '-/']] });
set('ml mli mll mly sml sig fun v', { block: [['(*', '*)']] });
set('clj cljs cljc edn lisp lsp cl asd el scm ss sls sld rkt fnl janet', { line: [';'], block: [['#|', '|#']] });
set('s asm wat', { line: [';', '#', '//'] });
set('erl hrl', { line: ['%'] });

const extOf = p => (/\.([^./]+)$/.exec(p) || [])[1] || '';
const styleOf = p => STYLE[extOf(p).toLowerCase()] || null;
const LISP = /\.(clj|cljs|cljc|lisp|lsp|cl|el|scm|ss|sls|sld|rkt|fnl|janet)$/i;

// an attribute or decorator, between a doc comment and what it is of
const ATTR = /^(#!?\[.*|@(?!doc\b|moduledoc\b|typedoc\b)\w[\w.:]*([\s(].*)?|\[[\w.:]+(\(.*\))?\]|\{-#.*#-\})$/;

function isLine(t, st) {
  for (const p of st.line || []) {
    if (!t.startsWith(p)) continue;
    if (p === '#' && /^#[!\[{]/.test(t)) return false;
    if (st.block && st.block.some(([o]) => o.startsWith(p) && t.startsWith(o))) return false;
    return true;
  }
  return false;
}

// a comment's text: its markers gone, its lines dedented
function clean(lines, st, kind) {
  let out;
  if (kind === 'block') {
    const [o, c] = st.block.find(([o]) => lines[0].trim().startsWith(o)) || st.block[0];
    out = lines.slice();
    out[0] = out[0].replace(new RegExp('^\\s*' + o.replace(/[^\w]/g, '\\$&') + '[*!|\\-^<]*'), '');
    const last = out.length - 1;
    out[last] = out[last].replace(new RegExp('\\**' + c.replace(/[^\w]/g, '\\$&') + '\\s*$'), '');
    const inner = out.slice(1).filter(l => l.trim());
    if (inner.length && inner.every(l => /^\s*\*/.test(l))) out = out.map((l, i) => i ? l.replace(/^\s*\*(?!\*) ?/, '') : l);
  } else {
    out = lines.map(l => {
      const t = l.trim(), p = (st.line || []).find(p => t.startsWith(p)) || '';
      const ch = p[p.length - 1] || '';
      let s = t.slice(p.length);
      while (ch && s[0] === ch) s = s.slice(1);
      if (p === '--') s = s.replace(/^ ?[|^$*](?=\s|$)/, '');      // Haddock's -- | and -- ^
      return s.replace(/^[!'<]/, '').replace(/^ /, '');
    });
  }
  // rules drawn with = - * … are not words
  out = out.map(l => l.replace(/^\s*[=\-*_~#+/]{4,}\s*/, m => /\S/.test(l.slice(m.length)) ? '' : '').replace(/\s*[=\-*_~#+/]{4,}\s*$/, ''));
  return dedent(out).join('\n').trim();
}

function dedent(lines) {
  const ind = Math.min(...lines.filter(l => l.trim()).map(l => /^\s*/.exec(l)[0].length), 99);
  return lines.map(l => l.slice(Math.min(ind, /^\s*/.exec(l)[0].length)));
}

const BOILER = /copyright|licen[cs]e|SPDX|all rights reserved/i;

// a comment block at lines[i] going down: { text, end } or null
function commentDown(lines, i, st) {
  if (!st) return null;
  const t = (lines[i] || '').trim();
  if (t.startsWith('{-#')) return null;                  // a pragma, not a comment
  const b = st.block && st.block.find(([o]) => t.startsWith(o));
  if (b) {
    let j = i;
    while (j < lines.length && !(j === i ? t.slice(b[0].length) : lines[j]).includes(b[1])) j++;
    return { text: clean(lines.slice(i, j + 1), st, 'block'), end: j + 1 };
  }
  if (isLine(t, st)) {
    let j = i;
    while (j < lines.length && isLine(lines[j].trim(), st)) j++;
    return { text: clean(lines.slice(i, j), st, 'line'), end: j };
  }
  return null;
}

// a comment block ending at lines[i] going up: text or ''
function commentUp(lines, i, st, path) {
  // Elixir: @doc """ … """ or @doc "…"
  if (/\.exs?$/.test(path)) {
    // past @spec and the like, which may run over lines
    for (let k = 0; i >= 0 && k < 12; k++, i--) {
      const t = lines[i].trim();
      if (!t || /^@(doc|typedoc)\b|("""|''')$|^(end|def\w*)\b/.test(t)) break;
    }
    const t = (lines[i] || '').trim();
    if (/^@(doc|typedoc)\s+false/.test(t)) return '';
    let m = /^@(?:doc|typedoc)\s+"((?:[^"\\]|\\.)*)"$/.exec(t);
    if (m) return m[1];
    if (/"""$/.test(t) || /'''$/.test(t)) {
      let j = i - 1;
      while (j >= 0 && !/@(doc|typedoc)\s+~?\w?("""|''')\s*$/.test(lines[j])) j--;
      if (j >= 0) return dedent(lines.slice(j + 1, i)).join('\n').trim();
    }
  }
  if (!st) return '';
  while (i >= 0 && ATTR.test(lines[i].trim())) i--;
  const t = (lines[i] || '').trim();
  const b = st.block && st.block.find(([, c]) => t.endsWith(c));
  if (b && !(t.startsWith(b[0]) && t.length < b[0].length + b[1].length)) {
    let j = i;
    while (j >= 0 && !lines[j].includes(b[0])) j--;
    if (j < 0) return '';
    return clean(lines.slice(j, i + 1), st, 'block');
  }
  let j = i;
  while (j >= 0 && isLine(lines[j].trim(), st)) j--;
  return j < i ? clean(lines.slice(j + 1, i + 1), st, 'line') : '';
}

// Python's docstring, or a Lisp's, inside what it documents
function docstring(lines, start, end, path) {
  if (/\.pyi?$/.test(path)) {
    let j = start;
    while (j < Math.min(end, start + 12) && !/:\s*(#.*)?$/.test(lines[j])) j++;
    j++;
    while (j < end && !lines[j].trim()) j++;
    const t = (lines[j] || '').trim(), m = /^[rRuUbB]?("""|''')/.exec(t);
    if (m) {
      const q = m[1], first = t.slice(m[0].length);
      if (first.includes(q)) return first.slice(0, first.indexOf(q)).trim();
      const body = [first];
      for (let k = j + 1; k < end + 1 && k < lines.length; k++) {
        const at = lines[k].indexOf(q);
        if (at >= 0) { body.push(lines[k].slice(0, at)); break; }
        body.push(lines[k]);
      }
      return [body[0].trim(), ...dedent(body.slice(1))].join('\n').trim();
    }
    if (/^[rRuU]?(["'])(?:(?!\1)[^\\]|\\.)*\1$/.test(t)) return t.replace(/^[rRuU]?(["'])|(["'])$/g, '');
    return '';
  }
  if (LISP.test(path)) {
    const text = lines.slice(start, Math.min(end + 1, start + 40)).join('\n');
    const m = /^\s*\(\S+\s+(?:\([^)]*\)|[^\s()"[\]]+)\s*(?:\[[^\]]*\]|\([^)]*\))?\s*"((?:[^"\\]|\\.)*)"\s*\S/.exec(text);
    if (m) return dedent(m[1].replace(/\\"/g, '"').split('\n')).join('\n').trim();
  }
  return '';
}

// a declaration's signature: its first lines, to where its body opens
function signature(lines, start, end, path) {
  const out = [];
  const lisp = LISP.test(path);
  for (let j = start; j <= end && j < lines.length && out.length < 9; j++) {
    let l = lines[j].replace(/\s+$/, '');
    if (!l.trim() && !out.length) continue;
    if (l.length > 220) l = l.slice(0, 220) + ' …';
    const t = l.trim();
    if (out.length && (!t || t === '{')) break;
    if (out.length && /\.l?hs$/.test(path) && !/^\s/.test(l)) break;     // Haskell: the type, not the equations
    if (/\{\s*$/.test(t) && !/^\{/.test(t)) { out.push(l.replace(/\s*\{\s*$/, '')); break; }
    out.push(l);
    if (lisp || start === end) break;
    if (/\bwhere$/.test(t) && /\.rs$/.test(path)) continue;       // Rust's bounds, to the body
    if (/(:|=|=>|->|\bwhere|\bdo|\bthen|\bis|\bbegin|\bas|;|\})\s*$/.test(t) || /^\s*(def|class|fn|func|function|local function)\b.*\)\s*$/.test(t)) break;
  }
  if (out.length === 9 && end > start + 8) out.push('  …');
  return dedent(out).join('\n');
}

/* ---- the places, read ---- */

const SKIP = new Set(['file', 'dir', 'text']);
const TYPEISH = /^(class|struct|enum|interface|trait|type|union|record|object|protocol|impl|instance|module|namespace|signature|structure|functor|section|mixin|extension|actor)$/;
const OTHER = /(^|\/)(tests?|spec|specs|__tests__|examples?|samples?|demos?|bench(es|marks?)?|benchmarks?|docs?|scripts?|fixtures?|testdata|vendor|third_party|e2e|tools?|ci)(\/|$)|(^|\/)(test_[^/]*|[^/]*_test\.\w+|[^/]*_spec\.\w+|[^/]*\.(test|spec)\.\w+|setup\.py|conftest\.py|build\.rs|Setup\.hs|[^/]*\.config\.\w+)$/i;

// places → { files: Map(path → [decl…]), byId: Map(id → decl) }: a declaration
// under its parent, but none inside a function
function index(places) {
  const byId = new Map(), files = new Map();
  for (const p of places.list) {
    if (SKIP.has(p.kind) || !p.name || p.name[0] === '@') continue;
    byId.set(p.id, { ...p, kids: [] });
  }
  for (const d of byId.values()) {
    const parent = byId.get(d.parent);
    if (parent) {
      if (kindClass(parent.kind) === 'fn') { d.hidden = true; continue; }     // a function's own locals
      parent.kids.push(d);
    } else {
      if (!files.has(d.path)) files.set(d.path, []);
      files.get(d.path).push(d);
    }
  }
  // a parent hidden hides its own
  const hide = d => { for (const k of d.kids) { k.hidden = true; hide(k); } };
  for (const d of byId.values()) if (d.hidden) hide(d);
  const byLine = (a, b) => a.line0 - b.line0;
  for (const list of files.values()) list.sort(byLine);
  for (const d of byId.values()) d.kids.sort(byLine);
  return { files, byId };
}

/* ---- the doc ---- */

export function apiDoc(source, header) {
  const texts = new Map();
  const linesOf = path => {
    if (!texts.has(path)) {
      let t = '';
      try { t = Module.FS.readFile(`${source.dir}/${path}`, { encoding: 'utf8' }); } catch { /* not there */ }
      texts.set(path, t.split('\n'));
    }
    return texts.get(path);
  };
  let ix = null, of = null;
  const indexed = places => { if (of !== places) { of = places; ix = index(places); } return ix; };

  // what the source says of a declaration: { doc, sig }
  const facts = new Map();
  const about = d => {
    if (facts.has(d.id)) return facts.get(d.id);
    const lines = linesOf(d.path), st = styleOf(d.path);
    let s = Math.max(0, d.line0 - 1);
    const e = Math.max(s, d.line1 - 1);
    // a doc comment inside the declaration's lines (some grammars count it in), then attributes
    let doc = '';
    for (;;) {
      const c = commentDown(lines, s, st);
      if (c && c.end <= e) { doc = c.text; s = c.end; continue; }
      if (s < e && ATTR.test((lines[s] || '').trim())) { s++; continue; }
      break;
    }
    if (!doc) doc = commentUp(lines, d.line0 - 2, st, d.path) || docstring(lines, s, e, d.path);
    // OCaml's may come after, with no blank line between
    if (!doc && /\.(mli?|sml|sig)$/.test(d.path)) {
      const after = (lines[e + 1] || '').trim().startsWith('(**') ? e + 1 : (lines[e] || '').trim().startsWith('(**') && e > s ? e : -1;
      if (after >= 0) { const c = commentDown(lines, after, st); if (c) doc = c.text; }
    }
    if (BOILER.test(doc) && d.line0 < 30) doc = '';
    const f = { doc, sig: signature(lines, s, e, d.path) };
    facts.set(d.id, f);
    return f;
  };

  const display = d => d.id.slice(d.id.indexOf('#') + 1).replace(/~\d+/g, '');
  const count = (list, f) => list.reduce((n, d) => n + (d.hidden ? 0 : f(d) + count(d.kids, f)), 0);

  function overview(x) {
    const paths = [...x.files.keys()].sort((a, b) => (a.match(/\//g) || []).length - (b.match(/\//g) || []).length || a.localeCompare(b));
    const lib = paths.filter(p => !OTHER.test(p)), other = paths.filter(p => OTHER.test(p));
    // how much is documented reads every file: not for a very big tree
    const total = paths.reduce((s, p) => s + count(x.files.get(p), () => 1), 0), cov = total <= 6000;
    const row = p => {
      const list = x.files.get(p), n = count(list, () => 1), k = cov ? count(list, d => about(d).doc ? 1 : 0) : 0;
      const cut = p.lastIndexOf('/') + 1;
      return `<a class="file" data-page="f:${esc(p)}" href="#"><span class="path"><span class="dir">${esc(p.slice(0, cut))}</span><span class="base">${esc(p.slice(cut))}</span></span>
${cov ? `<span class="cov" title="${k} of ${n} have a doc comment"><i style="width:${n ? Math.round(100 * k / n) : 0}%"></i></span>` : ''}<span class="n">${n}</span></a>`;
    };
    const all = lib.length ? lib : other;
    const n = all.reduce((s, p) => s + count(x.files.get(p), () => 1), 0);
    const k = cov ? all.reduce((s, p) => s + count(x.files.get(p), d => about(d).doc ? 1 : 0), 0) : 0;
    if (!paths.length) return '<p class="none">The map found no declarations in this package.</p>';
    return `<p class="lead"><b>${n}</b> declaration${n === 1 ? '' : 's'} in <b>${all.length}</b> file${all.length === 1 ? '' : 's'}${n && cov ? ` · <b>${Math.round(100 * k / n)}%</b> documented` : ''}</p>
<div class="files">${all.map(row).join('')}</div>
${lib.length && other.length ? `<details class="other"><summary>Tests, examples and tooling <span class="n">${other.length} files</span></summary><div class="files">${other.map(row).join('')}</div></details>` : ''}`;
  }

  function filePage(x, path) {
    const list = x.files.get(path) || [];
    const lines = linesOf(path), st = styleOf(path);
    // the file's own doc: a comment, or Python's docstring, at its top
    let top = 0;
    // past #!, coding lines, blank lines and Haskell's pragmas ({-# LANGUAGE … #-}, maybe over lines)
    const skip = () => {
      for (;;) {
        const t = (lines[top] || '').trim();
        if (top >= lines.length) return;
        if (/^#!|coding[:=]/.test(t) || !t) { top++; continue; }
        if (t.startsWith('{-#')) { while (top < lines.length && !lines[top].includes('#-}')) top++; top++; continue; }
        return;
      }
    };
    skip();
    let modDoc = '';
    const py = /\.pyi?$/.test(path);
    for (let tries = 0; tries < 3 && (skip(), top < lines.length); tries++) {
      const c = py && /^[rRuU]?("""|''')/.test(lines[top].trim()) ? { text: docstring(['x:', ...lines.slice(top)], 0, lines.length, path), end: -1 } : commentDown(lines, top, st);
      if (!c) break;
      if (list[0] && c.end >= list[0].line0 - 1) break;     // the first declaration's own
      if (!BOILER.test(c.text)) { modDoc = c.text; break; }
      if (c.end < 0) break;
      top = c.end;
      while (top < lines.length && !lines[top].trim()) top++;
    }
    const lang = extOf(path);
    const block = (d, lv) => {
      const f = about(d), name = display(d), dot = name.lastIndexOf('.');
      return `<section class="decl lv${lv}${f.doc ? '' : ' nodoc'}" id="${esc(name)}" data-id="${esc(d.id)}" data-place="${esc(d.id)}" data-path="${esc(d.path)}" data-line="${d.line0}" data-line1="${d.line1}">
<h3 class="goto" title="Show it on the map"><span class="kind k-${kindClass(d.kind)}">${esc(d.kind)}</span><code class="name">${dot > 0 ? `<span class="q">${esc(name.slice(0, dot + 1))}</span>` : ''}<b>${esc(name.slice(dot + 1))}</b></code><span class="where">${d.line0}</span></h3>
${f.sig ? `<pre class="sig lang-${esc(lang)}">${esc(f.sig)}</pre>` : ''}
${f.doc ? `<div class="doc">${docHtml(f.doc, path)}</div>` : '<p class="nodoc-note">No doc comment</p>'}
</section>${d.kids.filter(k => !k.hidden).map(k => block(k, Math.min(lv + 1, 3))).join('')}`;
    };
    const chips = list.filter(d => !d.hidden).map(d => { const f = about(d); return `<a href="#${esc(display(d))}" class="chip${f.doc ? '' : ' nodoc'}">${esc(display(d))}</a>`; }).join('');
    const cut = path.lastIndexOf('/') + 1;
    return `<p class="crumbs"><a data-page="" href="#">All files</a> / <span class="dir">${esc(path.slice(0, cut))}</span><b class="lens-name" data-file="${esc(path)}" title="Show it on the map">${esc(path.slice(cut))}</b></p>
${modDoc ? `<div class="doc moddoc">${docHtml(modDoc, path)}</div>` : ''}
${chips ? `<nav class="chips">${chips}</nav>` : ''}
${list.map(d => block(d, 1)).join('') || '<p class="none">No declarations.</p>'}`;
  }

  const page = (body, sub) => readmePage({ ...header, sub: sub || header.sub, body: `<div class="api">${body}</div>`, css: CSS, install: '' , links: [], facts: [], keywords: [] });

  return {
    label: 'API',
    api: true,
    needsPlaces: true,
    async html(p = '', places, { unlinked } = {}) {
      if (!places && unlinked) return page(`<p class="waiting">The map on this site is too old to tell the docs what it found, so there is no API to show. A newer build of the site will have it.</p>`);
      if (!places) return page(`<p class="waiting"><span class="spin"></span>Waiting for the map to read the code…</p>`);
      md = await markdown();
      const x = indexed(places);
      if (p.startsWith('f:') && x.files.has(p.slice(2))) return page(filePage(x, p.slice(2)), p.slice(2));
      return page(overview(x), 'API, from the source');
    },
    pageOf(sel, places) {
      if (!places) return null;
      const x = indexed(places);
      if (sel.kind === 'dir') return '';
      return x.files.has(sel.path) ? 'f:' + sel.path : null;
    },
    // what the source says of a place: { doc, sig }, or null (not a declaration)
    facts(sel, places) {
      if (!places || !sel || !sel.id) return null;
      const d = indexed(places).byId.get(sel.id);
      return d ? about(d) : null;
    },
  };
}

const kindClass = k => TYPEISH.test(k) ? 'type' : /^(fn|func|function|method|macro|constructor|lambda|test|proc)$/.test(k) ? 'fn' : /^(theorem|lemma|def|axiom|inductive|instance|label)$/.test(k) ? 'proof' : 'val';

// a doc comment as HTML: Markdown, but Python's and Lisp's as written (reST, mostly)
let md = null;
function docHtml(text, path) {
  if (md && !/\.(pyi?|el|lisp|cl|scm|rkt|clj)$/.test(path)) {
    // Haskell's and Javadoc's markup, near enough
    let t = text;
    // rustdoc: intra-doc links as their text, and an example's hidden lines hidden
    if (/\.rs$/.test(path)) t = t.replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1').replace(/\[(`[^`]+`)\](?![(\[])/g, '$1')
      .replace(/^```[^\n]*\n[\s\S]*?^```/gm, b => b.split('\n').filter(l => !/^\s*# |^\s*#$/.test(l)).join('\n'));
    t = t.replace(/^\s*@(param|return|returns|throws|see|since)\b/gm, '\n**@$1**');
    if (/\.l?hs$/.test(path)) t = t.replace(/'([A-Z][\w.']*)'/g, '`$1`');
    try { return md(t); } catch { /* as written */ }
  }
  // reST, near enough: roles and literals as code, a field (:param x:) a line of its own
  const t = esc(text.replace(/\\([*_`])/g, '$1'))
    .replace(/:(?:py:)?(?:class|func|meth|attr|mod|exc|obj|data|const|ref|doc):`~?([^`]+)`/g, '<code>$1</code>')
    .replace(/``([^`]+)``|`([^`]+)`/g, (_, a, b) => `<code>${a || b}</code>`)
    .replace(/^:(param|parameter|arg|key|keyword|type|raises|raise|except)\s+([^:]+):\s*/gm, '<span class="field"><b>$2</b> <i>$1</i></span> ')
    .replace(/^:(returns?|rtype|yields?):\s*/gm, '<span class="field"><b>$1</b></span> ')
    .replace(/^(Args|Arguments|Parameters|Returns|Yields|Raises|Example|Examples|Note|Notes|Attributes|See Also):?\s*$/gm, '<b class="sect">$1</b>');
  return `<div class="plain">${t}</div>`;
}

const CSS = `
.api { --k-type: #7c3aed; --k-fn: #2563eb; --k-proof: #0f8a5f; --k-val: #6b7079; }
.api .lead { color: #4b5058; font-size: 15px; margin: 18px 0 14px; }
.api .lead b { color: #1d1f23; }
.api .files { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1px; background: #eceef1; border: 1px solid #eceef1; border-radius: 6px; overflow: hidden; }
.api .file { display: flex; align-items: center; gap: 12px; padding: 7px 12px; background: #fff; text-decoration: none; color: #1d1f23; font: 13.5px var(--mono, ui-monospace, monospace); }
.api .file:hover { background: #f6f7f9; }
.api .file .path { flex: 1; min-width: 0; display: flex; white-space: nowrap; }
.api .dir { color: #8b9099; min-width: 1.5em; overflow: hidden; text-overflow: ellipsis; }
.api .file .base { flex: none; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.api .cov { flex: none; width: 56px; height: 5px; border-radius: 3px; background: #f0d9a8; overflow: hidden; }
.api .cov i { display: block; height: 100%; background: #3aa76d; }
.api .n { flex: none; min-width: 2.5em; text-align: right; color: #8b9099; font: 12px system-ui, sans-serif; }
.api details.other { margin: 18px 0 0; color: inherit; }
.api details.other summary { cursor: pointer; font-size: 14px; color: #4b5058; padding: 4px 0; }
.api details.other summary .n { display: inline; margin-left: 6px; }
.api details.other .files { margin-top: 8px; }
.api .crumbs { font: 14px var(--mono, ui-monospace, monospace); color: #8b9099; margin: 16px 0 0; }
.api .crumbs a { text-decoration: none; font-family: system-ui, sans-serif; }
.api .crumbs b { color: #1d1f23; }
.api .moddoc { margin: 12px 0 0; padding: 0 0 6px; border-bottom: 1px solid #eee; }
.api .chips { display: flex; flex-wrap: wrap; gap: 4px 6px; margin: 14px 0 6px; }
.api .chip { font: 12.5px var(--mono, ui-monospace, monospace); padding: 1px 7px; border-radius: 4px; background: #f2f3f5; color: #30343a; text-decoration: none; }
.api .chip:hover { background: #e6e8ec; }
.api .chip.nodoc { color: #8b9099; background: none; border: 1px dashed #d6d8dc; }
.api .decl { margin: 0; padding: 14px 0 12px 12px; border-left: 3px solid transparent; border-top: 1px solid #f0f1f3; scroll-margin-top: 10px; transition: border-color .3s, background-color .3s; }
.api .decl.lv2 { margin-left: 18px; padding-left: 12px; border-top-style: dashed; }
.api .decl.lv3 { margin-left: 36px; padding-left: 12px; border-top-style: dashed; }
.api .decl h3 { font: 600 15px/1.4 system-ui, sans-serif; margin: 0 0 6px; display: flex; gap: 8px; align-items: baseline; }
.api .decl h3 .name { font: 600 15px var(--mono, ui-monospace, monospace); background: none; padding: 0; min-width: 0; overflow-wrap: anywhere; }
.api .decl h3 .q { color: #8b9099; font-weight: 400; }
.api .decl h3:hover .name b { text-decoration: underline; }
.api .kind { flex: none; font: 600 10.5px/1 system-ui, sans-serif; text-transform: uppercase; letter-spacing: .04em; padding: 3px 5px; border-radius: 3px; color: var(--k-val); background: color-mix(in srgb, var(--k-val) 12%, transparent); position: relative; top: -1px; }
.api .k-type { color: var(--k-type); background: color-mix(in srgb, var(--k-type) 11%, transparent); }
.api .k-fn { color: var(--k-fn); background: color-mix(in srgb, var(--k-fn) 10%, transparent); }
.api .k-proof { color: var(--k-proof); background: color-mix(in srgb, var(--k-proof) 11%, transparent); }
.api .where { flex: none; margin-left: auto; font: 12px system-ui, sans-serif; color: #a0a4ab; }
.api .where::before { content: "line "; }
.api pre.sig { margin: 0 0 8px; padding: 8px 12px; font-size: 13px; white-space: pre-wrap; word-break: break-word; }
.api .doc { font-size: 15px; }
.api .doc > :first-child { margin-top: 0; }
.api .doc > :last-child { margin-bottom: 0; }
.api .doc .plain { white-space: pre-wrap; font-size: 14.5px; }
.api .doc .field b { font: 600 13px var(--mono, ui-monospace, monospace); }
.api .doc .field i { font-style: normal; color: #8b9099; font-size: 12px; }
.api .doc .sect { font-size: 13px; text-transform: uppercase; letter-spacing: .03em; color: #4b5058; }
.api .nodoc-note { margin: 0; font-size: 13px; color: #a0750b; display: flex; align-items: center; gap: 6px; }
.api .nodoc-note::before { content: ""; width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid currentColor; }
.api .waiting { color: #6b7079; display: flex; align-items: center; gap: 10px; margin: 24px 0; }
.api .spin { width: 14px; height: 14px; border: 2px solid #d6d8dc; border-top-color: #6b7079; border-radius: 50%; animation: api-spin .8s linear infinite; }
@keyframes api-spin { to { transform: rotate(360deg); } }
`;
