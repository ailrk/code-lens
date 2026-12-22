// A package's page, made here, for registries whose own pages refuse to be
// shown in a frame (npm, PyPI, pkg.go.dev, RubyGems, Hex, Clojars,
// Packagist, NuGet): its README, rendered with marked, under a header in
// the registry's colours with what its page shows first (the name, the
// version, how to install it, where it lives). Shown in a sandboxed frame
// (shared/view.js): a README is anyone's HTML.
//
//   readmeDoc(source, header)   a doc for source.doc: the README is found
//                               among source.files (or fetched from
//                               header.readmeUrl), and rendered when shown

const MARKED = 'https://cdn.jsdelivr.net/npm/marked@15.0.12/lib/marked.esm.js';
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// the README among a package's files: at the top, Markdown first
export function findReadme(files) {
  const top = files.filter(f => !f.path.includes('/') && /^readme(\.(md|markdown|mdown|rst|txt|org|adoc))?$/i.test(f.path));
  return top.find(f => /\.(md|markdown|mdown)$/i.test(f.path)) || top[0] || null;
}

const formatOf = path => /\.(md|markdown|mdown)$/i.test(path || '') ? 'markdown' : /\.rst$/i.test(path || '') ? 'rst' : /^readme$/i.test(path || '') ? 'markdown' : 'text';

// marked's parse, or null where it cannot be had
let marked = null;
export async function markdown() {
  if (!marked) marked = import(MARKED).then(m => t => m.marked.parse(t, { gfm: true }), () => { marked = null; return null; });
  return marked;
}

// text in a format: markdown → HTML; anything else, as it is
export async function render(text, format) {
  if (format === 'markdown') { const { marked } = await import(MARKED); return marked.parse(text, { gfm: true }); }
  return `<pre class="plain">${esc(text)}</pre>`;
}

// header: { name, version, description, install, facts: [[k, v]], links: [[label, url]], keywords,
//           style: { accent, top (the header's stripe or band), font, mono }, readmeUrl, readme: { text, format },
//           css (more of it, for a page made with readmePage) }
export function readmeDoc(source, header) {
  const file = header.readme ? null : findReadme(source.files);
  return {
    label: 'README', header,
    html: async () => {
      const body = await readmeBody(file, header);
      return readmePage({ ...header, body: body || '<p class="none">This package has no README.</p>' });
    },
  };
}

// the README as HTML, or '' when there is none
export async function readmeBody(file, header) {
  let text = null, format = 'markdown';
  if (header.readme) ({ text, format } = header.readme);
  else if (file) { text = await file.read(); format = formatOf(file.path); }
  else if (header.readmeUrl) {
    for (const u of [].concat(header.readmeUrl)) {
      try { const r = await fetch(u); if (r.ok) { text = await r.text(); format = formatOf(u.slice(u.lastIndexOf('/') + 1)); break; } } catch { /* the next */ }
    }
  }
  return text ? render(text, format) : '';
}

export function readmePage(h) {
  const st = { accent: '#2f5bd3', top: '4px solid #2f5bd3', font: 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif', mono: 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace', ...(h.style || {}) };
  const facts = (h.facts || []).filter(([, v]) => v != null && v !== '');
  const links = (h.links || []).filter(([, u]) => u);
  return `<!doctype html><html><head><meta charset="utf-8">${h.base ? `<base href="${esc(h.base)}" target="_blank">` : '<base target="_blank">'}
<style>
:root { color-scheme: light; --mono: ${st.mono}; }
body { margin: 0; font: 16px/1.6 ${st.font}; color: #1d1f23; background: #fff; }
.top { border-top: ${st.top}; padding: 22px 28px 16px; border-bottom: 1px solid #e6e6e6; }
h1.name { font-size: 26px; margin: 0; font-weight: 700; letter-spacing: -.01em; word-break: break-word; }
.sub { color: #6b7079; font-size: 14px; margin: 4px 0 0; }
.sub b { color: #1d1f23; }
.desc { margin: 10px 0 0; color: #333; }
.install { margin: 14px 0 0; display: flex; align-items: center; gap: 10px; font: 14.5px ${st.mono}; border: 1px solid #d0d3d8; border-radius: 6px; padding: 8px 12px; overflow-x: auto; white-space: nowrap; }
.install::before { content: "›"; color: ${st.accent}; font-weight: 700; }
.facts { display: flex; flex-wrap: wrap; gap: 8px 26px; margin: 14px 0 0; font-size: 14px; }
.facts div { display: flex; flex-direction: column; }
.facts span { color: #6b7079; font-size: 12.5px; }
.links { margin: 12px 0 0; font-size: 14px; display: flex; gap: 16px; flex-wrap: wrap; }
.links a, .readme a { color: ${st.accent}; }
.links a { text-decoration: none; }
.kw { margin: 10px 0 0; }
.kw span { display: inline-block; background: #f2f3f5; color: #6b7079; font-size: 13px; padding: 0 8px; margin: 0 6px 6px 0; border-radius: 3px; }
.readme { padding: 8px 28px 48px; overflow-wrap: break-word; }
.readme h1, .readme h2 { border-bottom: 1px solid #eee; padding-bottom: .3em; }
.readme h1 { font-size: 1.7em; } .readme h2 { font-size: 1.4em; } .readme h3 { font-size: 1.15em; }
.readme img { max-width: 100%; }
.readme code { font: .88em ${st.mono}; background: #f5f6f7; padding: .15em .35em; border-radius: 3px; }
.readme pre { background: #f5f6f7; padding: 14px 16px; border-radius: 6px; overflow-x: auto; font: 13.5px/1.55 ${st.mono}; }
.readme pre code { background: none; padding: 0; }
.readme pre.plain { white-space: pre-wrap; font: 13.5px/1.55 ${st.mono}; }
.readme table { border-collapse: collapse; display: block; overflow-x: auto; }
.readme td, .readme th { border: 1px solid #ddd; padding: 6px 12px; }
.readme blockquote { margin: 0; padding: 0 1em; color: #666; border-left: 4px solid #ddd; }
.none { color: #6b7079; }
${h.css || ''}
</style></head><body>
<div class="top">
  <h1 class="name">${esc(h.name)}</h1>
  ${h.version || h.sub ? `<p class="sub">${h.version ? `<b>${esc(h.version)}</b>` : ''}${h.sub ? (h.version ? ' · ' : '') + esc(h.sub) : ''}</p>` : ''}
  ${h.description ? `<p class="desc">${esc(h.description)}</p>` : ''}
  ${h.install ? `<div class="install">${esc(h.install)}</div>` : ''}
  ${facts.length ? `<div class="facts">${facts.map(([k, v]) => `<div><span>${esc(k)}</span>${esc(v)}</div>`).join('')}</div>` : ''}
  ${links.length ? `<div class="links">${links.map(([l, u]) => `<a href="${esc(u)}">${esc(l)}</a>`).join('')}</div>` : ''}
  ${(h.keywords || []).length ? `<div class="kw">${h.keywords.slice(0, 12).map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}
</div>
<article class="readme">${h.body}</article>
</body></html>`;
}
