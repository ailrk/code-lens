// Hex, asked from the browser (its API allows it): the search and a
// package's releases. Its tarballs do not let a web page read them, so the
// code is the GitHub repository the package links to, at the release's tag.
//
//   #jason           the newest stable release
//   #jason@1.4.4     that release

import { get, kept, LensError } from '../shared/lens.js';
import { githubOf, fromRepo, dirOf } from '../shared/repo.js';
import { readmeDoc } from '../shared/readme.js';

const API = 'https://hex.pm/api';
const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const pkg = name => kept('hex:' + name, 600000, async () => {
  const d = await (await get(`${API}/packages/${encodeURIComponent(name)}`, name)).json();
  return { name: d.name, latest: d.latest_stable_version || d.latest_version, releases: d.releases.map(r => r.version), links: Object.values(d.meta.links || {}), description: d.meta.description || '' };
});

export const registry = {
  site: 'hex', title: 'Hex', origin: 'on Hex', where: 'on Hex',
  caption: '<b>code-lens</b><span>for Hex</span>',
  placeholder: 'Search packages',
  intro: { title: 'Read an Elixir package as a map', text: 'Search Hex, pick a package, and lopan draws its code in your browser, from its repository at the release’s tag. Not affiliated with Hex.' },
  hints: [['phoenix', 'phoenix'], ['ecto', 'ecto'], ['jason', 'jason'], ['plug', 'plug']],
  token: true,
  details: '<p>Hex lets a web page search it, but not download its tarballs, so the map shows the GitHub repository a package links to, at the release’s tag (or its default branch, said so).</p>',

  async remote(q) {
    const list = await (await get(`${API}/packages?sort=recent_downloads&search=${encodeURIComponent(q)}`, 'The search')).json();
    return list.slice(0, 30).map(p => ({ name: p.name, href: `${p.name}@${p.latest_stable_version || p.latest_version}`, version: p.latest_stable_version || p.latest_version,
      what: p.meta.description || '', meta: `${count(p.downloads.all || 0)} downloads${p.downloads.recent ? ` · ${count(p.downloads.recent)} recently` : ''}` }));
  },
  versions: async name => (await pkg(name)).releases.map(v => ({ label: v, href: `${name}@${v}` })),

  route: {
    bad: 'write jason or jason@1.4.4.',
    parse(r) { const m = /^([a-z0-9_]+)(?:@([\w.+-]+))?$/.exec(r); return m && { name: m[1], version: m[2] || '' }; },
    async open({ name, version }, say) {
      say('Asking Hex about ' + name);
      let p;
      try { p = await pkg(name); } catch (err) { throw err.status === 404 ? new LensError(`Hex has no package ${name}.`) : err; }
      version = version || p.latest;
      const where = githubOf(...p.links);
      if (!where) throw new LensError(`${name} links to no GitHub repository, and Hex does not let a web page download its tarball.`);
      const source = await fromRepo(where, { pkg: name, version, title: `${name} ${version}`, link: `https://hex.pm/packages/${name}/${version}`,
        find: entries => dirOf(entries, new RegExp(`(^|/)${name}/mix\\.exs$`)) }, say);
      // hex.pm and hexdocs.pm refuse to be shown in a frame: the package's README, made here
      source.doc = readmeDoc(source, {
        name, version, description: p.description, install: `{:${name}, "~> ${version}"}`, base: source.base,
        links: [['Hex', `https://hex.pm/packages/${name}/${version}`], ['HexDocs', `https://hexdocs.pm/${name}/${version}/`], ['Repository', source.repo]],
        style: { accent: '#6e4a9e', top: '6px solid #4e2a8e', font: 'Lato, system-ui, -apple-system, "Segoe UI", sans-serif' },
      });
      return source;
    },
  },
};
