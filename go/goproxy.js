// Go modules, from the module proxy (proxy.golang.org allows a web page to
// read it): a module's versions and its zip, unpacked here, exactly what
// `go get` downloads. The proxy has no search, and pkg.go.dev does not let a
// page read it; so the search asks GitHub for Go repositories, and a module
// path typed whole (golang.org/x/net, github.com/gorilla/mux) is looked up
// on the proxy directly.
//
//   #github.com/gorilla/mux          the newest version
//   #github.com/gorilla/mux@v1.8.1   that version

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { fetchZip } from '../shared/unzip.js';
import { fromArchive } from '../shared/files.js';
import { github } from '../shared/repo.js';
import { goDoc } from './godoc.js';

const PROXY = 'https://proxy.golang.org';
// the proxy writes capitals as !lower
const esc = p => p.replace(/[A-Z]/g, c => '!' + c.toLowerCase());
const count = n => n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n);

async function latest(mod) {
  const d = await (await get(`${PROXY}/${esc(mod)}/@latest`, mod)).json();
  return d.Version;
}

export const registry = {
  site: 'go', title: 'Go modules', origin: 'on pkg.go.dev', where: '',
  caption: '<b>code-lens</b><span>for Go modules</span>',
  placeholder: 'Search Go modules, or paste a module path',
  intro: { title: 'Read a Go module as a map', text: 'Search for a Go module, pick one, and its zip from the Go module proxy is unpacked in your browser and drawn by lopan. Not affiliated with the Go project.' },
  hints: [['gorilla/mux', 'github.com/gorilla/mux'], ['golang.org/x/net', 'golang.org/x/net'], ['cobra', 'github.com/spf13/cobra'], ['bubbletea', 'github.com/charmbracelet/bubbletea']],
  note: 'Any module path works: <code>#golang.org/x/sync@v0.8.0</code>.',
  token: true,
  details: '<p>The Go module proxy has no search, and pkg.go.dev does not let a web page read it, so the search asks GitHub for Go repositories (ten searches a minute without a token). A module path typed whole is looked up on the proxy itself, wherever the module lives.</p>',

  async remote(q) {
    const items = [];
    if (/^[\w.-]+\.[a-z]{2,}\/\S+$/i.test(q)) {
      try { const v = await latest(q); items.push({ name: q, href: `${q}@${v}`, version: v, what: 'From the Go module proxy' }); } catch { /* not a module */ }
    }
    const data = await github(`/search/repositories?per_page=25&q=${encodeURIComponent(q + ' language:Go')}`, 'The search');
    for (const r of data.items) {
      const mod = `github.com/${r.full_name}`;
      if (!items.some(i => i.name.toLowerCase() === mod.toLowerCase()))
        items.push({ name: mod, href: mod, what: r.description || '', tags: (r.topics || []).slice(0, 5), meta: `★ ${count(r.stargazers_count)}${r.pushed_at ? ' · updated ' + r.pushed_at.slice(0, 10) : ''}` });
    }
    return items;
  },

  versions: mod => kept('go-versions:' + mod, 600000, async () => {
    const text = await (await get(`${PROXY}/${esc(mod)}/@v/list`, mod)).text();
    const list = text.split('\n').filter(Boolean).map(v => v.replace(/^v/, '')).sort(byVersion).map(v => 'v' + v);
    return list.map(v => ({ label: v, href: `${mod}@${v}` }));
  }),

  route: {
    bad: 'write a module path, like github.com/gorilla/mux or golang.org/x/net@v0.30.0.',
    parse(r) { const m = /^([\w.-]+\.[a-z]{2,}(?:\/[\w.~-]+)+?)(?:@(v[\w.+-]+))?$/i.exec(r); return m && { mod: m[1], version: m[2] || '' }; },
    async open({ mod, version }, say) {
      if (!version) {
        say('Asking the Go module proxy about ' + mod);
        try { version = await latest(mod); }
        catch (err) {
          if (err.status === 404 || err.status === 410) throw new LensError(`The Go module proxy has no module ${mod}. (A repository whose module path differs from its address is found by its module path, as written in its go.mod.)`);
          throw err;
        }
      }
      const title = `${mod} ${version}`;
      let entries;
      try { entries = await fetchZip(`${PROXY}/${esc(mod)}/@v/${esc(version)}.zip`, title, (p, d) => say('Downloading ' + title, p, d)); }
      catch (err) { throw err.status === 404 || err.status === 410 ? new LensError(`The Go module proxy has no ${title}.`) : err; }
      // every path starts with module@version/
      const prefix = `${mod}@${version}/`;
      const source = fromArchive(entries.map(e => ({ ...e, path: e.path.startsWith(prefix) ? e.path.slice(prefix.length) : e.path })),
        { name: mod.slice(mod.lastIndexOf('/') + 1), title, link: `https://pkg.go.dev/${mod}@${version}`, strip: false });
      // pkg.go.dev refuses to be shown in a frame: the module's API, made here from its code (go/godoc.js)
      const gh = /^github\.com\/([\w.-]+)\/([\w.-]+)(\/.*)?$/.exec(mod);
      source.doc = goDoc(source, {
        name: mod, version, install: `go get ${mod}@${version}`,
        links: [['pkg.go.dev', `https://pkg.go.dev/${mod}@${version}`], ['Documentation', `https://pkg.go.dev/${mod}@${version}#section-documentation`], gh ? ['Repository', `https://github.com/${gh[1]}/${gh[2]}`] : ['', '']],
        base: gh ? `https://cdn.jsdelivr.net/gh/${gh[1]}/${gh[2]}@${version.replace(/^v/, '')}${gh[3] || ''}/` : '',
        style: { accent: '#007d9c', top: '4px solid #007d9c', font: 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif', mono: '"Roboto Mono", ui-monospace, "DejaVu Sans Mono", "Liberation Mono", monospace' },
      });
      return source;
    },
  },
};
