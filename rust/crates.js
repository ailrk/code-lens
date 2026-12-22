// crates.io, asked from the browser (it allows it): the search, a crate's
// versions, and the .crate itself (a .tar.gz), unpacked here. What the map
// shows is exactly what `cargo` downloads.
//
//   #serde            the newest stable version
//   #serde@1.0.200    that version

import { get, kept, LensError } from '../shared/lens.js';
import { fetchTarGz } from '../shared/untar.js';
import { fromArchive } from '../shared/files.js';

const API = 'https://crates.io/api/v1';
const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);

export const registry = {
  site: 'crates', title: 'crates.io', origin: 'on crates.io', where: 'on crates.io',
  caption: '<b>code-lens</b><span>for crates.io</span>',
  placeholder: 'Search crates',
  intro: { title: 'Read a Rust crate as a map', text: 'Search crates.io, pick a crate, and the published <code>.crate</code> is unpacked in your browser and drawn by lopan. Not affiliated with crates.io or the Rust Foundation.' },
  hints: [['serde', 'serde'], ['tokio', 'tokio'], ['ripgrep', 'ripgrep'], ['anyhow', 'anyhow@1.0.86']],
  note: 'A link like <code>#name@version</code> opens that version.',

  async remote(q) {
    const data = await (await get(`${API}/crates?per_page=30&q=${encodeURIComponent(q)}`, 'The search')).json();
    return data.crates.map(c => ({
      name: c.name, href: `${c.name}@${c.max_stable_version || c.max_version}`, version: c.max_stable_version || c.max_version,
      what: c.description || '', tags: c.keywords || [],
      meta: `${count(c.downloads)} downloads${c.recent_downloads ? ` · ${count(c.recent_downloads)} recently` : ''}`,
    }));
  },

  versions: name => kept('crates-versions:' + name, 600000, async () => {
    const data = await (await get(`${API}/crates/${encodeURIComponent(name)}/versions`, name)).json();
    return data.versions.filter(v => !v.yanked).map(v => ({ label: v.num, href: `${name}@${v.num}` }));
  }),

  route: {
    bad: 'write serde or serde@1.0.200.',
    parse(r) { const m = /^([A-Za-z0-9_-]+)(?:@([\w.+-]+))?$/.exec(r); return m && { name: m[1], version: m[2] || '' }; },
    async open({ name, version }, say) {
      if (!version) {
        say('Asking crates.io about ' + name);
        let c;
        try { c = (await (await get(`${API}/crates/${encodeURIComponent(name)}`, name)).json()).crate; }
        catch (err) { throw err.status === 404 ? new LensError(`crates.io has no crate ${name}.`) : err; }
        version = c.max_stable_version || c.max_version;
      }
      const title = `${name} ${version}`;
      let entries;
      try { entries = await fetchTarGz(`https://static.crates.io/crates/${name}/${name}-${version}.crate`, title, (p, d) => say('Downloading ' + title, p, d)); }
      catch (err) { throw err.status === 404 || err.status === 403 ? new LensError(`crates.io has no ${name} ${version}.`) : err; }
      const source = fromArchive(entries, { name, title, link: `https://crates.io/crates/${name}/${version}` });
      // a place on the map: docs.rs's search for its name (an item's page needs its module, which re-exports hide)
      const krate = name.replace(/-/g, '_');
      source.doc = { url: `https://docs.rs/${name}/${version}/`, label: 'docs.rs',
        // docs.rs has what is public: a place's search, by its name
        urlFor: (sel, f) => /^(file|dir)$/.test(sel.kind) || !/^[A-Za-z_]\w*$/.test(sel.name) || (f && f.sig && !/^\s*(#\[[^\]]*\]\s*)*pub\b|macro_rules!/.test(f.sig)) ? null : `https://docs.rs/${name}/${version}/${krate}/?search=${encodeURIComponent(sel.name)}` };
      return source;
    },
  },
};
