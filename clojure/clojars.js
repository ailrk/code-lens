// Clojars, asked from the browser (it allows it): the search, an
// artifact's versions, and the jar itself, unpacked here. A Clojure jar
// holds its source, so the map shows exactly what a project depends on.
//
//   #ring/ring-core            the newest version
//   #ring/ring-core@1.12.1     that version

import { get, kept, LensError } from '../shared/lens.js';
import { fetchZip } from '../shared/unzip.js';
import { fromArchive } from '../shared/files.js';
import { githubOf } from '../shared/repo.js';
import { readmeDoc } from '../shared/readme.js';

const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const full = (g, a) => g === a ? a : `${g}/${a}`;
const artifact = (g, a) => kept(`clojars:${g}/${a}`, 600000, async () =>
  (await get(`https://clojars.org/api/artifacts/${encodeURIComponent(g)}/${encodeURIComponent(a)}`, full(g, a))).json());

export const registry = {
  site: 'clojars', title: 'Clojars', origin: 'on Clojars', where: 'on Clojars',
  caption: '<b>code-lens</b><span>for Clojars</span>',
  placeholder: 'Search artifacts',
  intro: { title: 'Read a Clojure library as a map', text: 'Search Clojars, pick an artifact, and its jar is unpacked in your browser and drawn by lopan. Not affiliated with Clojars.' },
  hints: [['ring-core', 'ring/ring-core'], ['compojure', 'compojure'], ['re-frame', 're-frame'], ['cheshire', 'cheshire']],

  async remote(q) {
    const d = await (await get(`https://clojars.org/search?format=json&q=${encodeURIComponent(q)}`, 'The search')).json();
    return d.results.slice(0, 30).map(r => { const n = full(r.group_name, r.jar_name); return { name: n, href: `${n}@${r.version}`, version: r.version, what: r.description || '' }; });
  },
  async versions(name) {
    const [g, a] = name.includes('/') ? name.split('/') : [name, name];
    return (await artifact(g, a)).recent_versions.map(v => ({ label: v.version, href: `${name}@${v.version}` }));
  },

  route: {
    bad: 'write ring/ring-core or compojure@1.7.1.',
    parse(r) { const m = /^([\w.-]+)(?:\/([\w.-]+))?(?:@([\w.+-]+))?$/.exec(r); return m && { group: m[1], name: m[2] || m[1], version: m[3] || '' }; },
    async open({ group, name, version }, say) {
      say('Asking Clojars about ' + full(group, name));
      let a;
      try { a = await artifact(group, name); } catch (err) { throw err.status === 404 ? new LensError(`Clojars has no ${full(group, name)}.`) : err; }
      version = version || a.latest_release || a.latest_version;
      const title = `${full(group, name)} ${version}`;
      const url = `https://repo.clojars.org/${group.replace(/\./g, '/')}/${name}/${version}/${name}-${version}.jar`;
      const entries = await fetchZip(url, title, (p, d) => say('Downloading ' + title, p, d));
      const source = fromArchive(entries, { name, title, link: `https://clojars.org/${full(group, name)}/versions/${version}`, strip: false,
        keep: p => !p.endsWith('.class') && !p.startsWith('META-INF/maven/') });
      // clojars.org and cljdoc refuse to be shown in a frame: the README (the jar's, else its repository's), made here
      const scm = a.scm || {}, gh = githubOf(scm.url, a.homepage);
      const root = gh ? `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/${scm.tag || 'HEAD'}/` : '';
      source.doc = readmeDoc(source, {
        name: full(group, name), version, description: a.description, install: `${full(group, name)} {:mvn/version "${version}"}`, base: root,
        links: [['Clojars', `https://clojars.org/${full(group, name)}/versions/${version}`], ['cljdoc', `https://cljdoc.org/d/${group}/${name}/${version}`], gh ? ['Repository', `https://github.com/${gh.owner}/${gh.repo}`] : ['', '']],
        readmeUrl: root ? [root + 'README.md', root + 'README.adoc', root + 'README.org'] : null,
        style: { accent: '#3c7a1e', top: '6px solid #87cf3e', font: '"PT Sans", "Helvetica Neue", Arial, sans-serif' },
      });
      return source;
    },
  },
};
