// An npm package's page, made here: npmjs.com does not let another site
// show it in a frame, so the documentation beside the map is the package's
// README (from the tarball the map is made of), rendered with marked, under
// what npm shows at the top: the name, the version, the install command,
// and where it lives. It is shown in a sandboxed frame (shared/view.js): a
// README is anyone's HTML.

const MARKED = 'https://cdn.jsdelivr.net/npm/marked@15.0.12/lib/marked.esm.js';
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const repoUrl = r => {
  const u = typeof r === 'string' ? r : r && r.url;
  if (!u) return '';
  return u.replace(/^git\+/, '').replace(/^git:\/\//, 'https://').replace(/^ssh:\/\/git@/, 'https://').replace(/\.git$/, '')
    .replace(/^github:/, 'https://github.com/').replace(/^([\w-]+\/[\w.-]+)$/, 'https://github.com/$1');
};

// meta: the version's registry document; readme: its text, or null; base: where its relative links point
export async function readmePage(meta, readme, base) {
  const { marked } = await import(MARKED);
  let weekly = null;
  try { weekly = (await (await fetch(`https://api.npmjs.org/downloads/point/last-week/${meta.name}`)).json()).downloads; } catch { /* no count */ }
  const body = readme ? marked.parse(readme, { gfm: true }) : '<p class="none">This package has no README.</p>';
  const repo = repoUrl(meta.repository);
  const facts = [
    ['Version', meta.version],
    ['License', typeof meta.license === 'string' ? meta.license : meta.license && meta.license.type],
    ['Weekly downloads', weekly != null ? count(weekly) : ''],
    ['Files', meta.dist && meta.dist.fileCount],
    ['Unpacked size', meta.dist && meta.dist.unpackedSize ? `${(meta.dist.unpackedSize / 1024).toFixed(1)} kB` : ''],
  ].filter(([, v]) => v);
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${esc(base)}" target="_blank">
<style>
:root { color-scheme: light; }
body { margin: 0; font: 16px/1.6 "Source Sans Pro", "Source Sans 3", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; color: #111; background: #fff; }
.top { border-top: 4px solid; border-image: linear-gradient(139deg, #fb8817, #ff4b01, #c12127, #e02aff) 1; padding: 22px 28px 16px; border-bottom: 1px solid #e6e6e6; }
h1.name { font-size: 26px; margin: 0; font-weight: 700; letter-spacing: -.01em; word-break: break-word; }
.sub { color: #707070; font-size: 14px; margin: 4px 0 0; }
.sub b { color: #111; }
.desc { margin: 10px 0 0; color: #333; }
.install { margin: 14px 0 0; display: flex; align-items: center; gap: 10px; font: 15px "Fira Mono", Consolas, monospace; border: 1px solid #ccc; border-radius: 5px; padding: 8px 12px; }
.install::before { content: "›"; color: #cb3837; font-weight: 700; }
.facts { display: flex; flex-wrap: wrap; gap: 8px 26px; margin: 14px 0 0; font-size: 14px; }
.facts div { display: flex; flex-direction: column; }
.facts span { color: #707070; font-size: 12.5px; }
.links { margin: 12px 0 0; font-size: 14px; display: flex; gap: 16px; flex-wrap: wrap; }
.links a { color: #cb3837; text-decoration: none; }
.kw { margin: 10px 0 0; }
.kw span { display: inline-block; background: #f2f2f2; color: #707070; font-size: 13px; padding: 0 8px; margin: 0 6px 6px 0; border-radius: 3px; }
.readme { padding: 8px 28px 48px; overflow-wrap: break-word; }
.readme h1, .readme h2 { border-bottom: 1px solid #eee; padding-bottom: .3em; }
.readme h1 { font-size: 1.7em; } .readme h2 { font-size: 1.4em; } .readme h3 { font-size: 1.15em; }
.readme a { color: #cb3837; }
.readme img { max-width: 100%; }
.readme code { font: .88em "Fira Mono", Consolas, monospace; background: #f6f6f6; padding: .15em .35em; border-radius: 3px; }
.readme pre { background: #f6f6f6; padding: 14px 16px; border-radius: 5px; overflow-x: auto; }
.readme pre code { background: none; padding: 0; }
.readme table { border-collapse: collapse; display: block; overflow-x: auto; }
.readme td, .readme th { border: 1px solid #ddd; padding: 6px 12px; }
.readme blockquote { margin: 0; padding: 0 1em; color: #666; border-left: 4px solid #ddd; }
.none { color: #707070; }
</style></head><body>
<div class="top">
  <h1 class="name">${esc(meta.name)}</h1>
  <p class="sub"><b>${esc(meta.version)}</b>${meta.license ? ' · ' + esc(typeof meta.license === 'string' ? meta.license : meta.license.type) : ''}${meta.author ? ' · ' + esc(typeof meta.author === 'string' ? meta.author : meta.author.name) : ''}</p>
  ${meta.description ? `<p class="desc">${esc(meta.description)}</p>` : ''}
  <div class="install">npm i ${esc(meta.name)}</div>
  <div class="facts">${facts.map(([k, v]) => `<div><span>${esc(k)}</span>${esc(v)}</div>`).join('')}</div>
  <div class="links">
    <a href="https://www.npmjs.com/package/${esc(meta.name)}/v/${esc(meta.version)}">npm</a>
    ${repo ? `<a href="${esc(repo)}">Repository</a>` : ''}
    ${meta.homepage ? `<a href="${esc(meta.homepage)}">Homepage</a>` : ''}
  </div>
  ${(meta.keywords || []).length ? `<div class="kw">${meta.keywords.slice(0, 12).map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}
</div>
<article class="readme">${body}</article>
</body></html>`;
}
