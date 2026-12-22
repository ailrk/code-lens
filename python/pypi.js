// PyPI, asked from the browser (it allows it). PyPI has no search API, so
// the search matches its whole list of project names (the simple index:
// about a million, 10 MB), fetched once and kept in this browser a week,
// fuzzily, in a worker. A name typed exactly is looked up at once as well.
// What the map shows is the release's source distribution (or, without one,
// its wheel), unpacked here: what pip downloads.
//
//   #requests          the newest version
//   #requests@2.32.3   that version

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { keptBig } from '../shared/store.js';
import { fetchTarGz } from '../shared/untar.js';
import { fetchZip } from '../shared/unzip.js';
import { fromArchive } from '../shared/files.js';
import { readmeDoc } from '../shared/readme.js';

const PYPI = 'https://pypi.org';
const norm = n => n.toLowerCase().replace(/[-_.]+/g, '-');
const WEEK = 7 * 86400000;

const info = (name, version) => kept(`pypi:${norm(name)}@${version || ''}`, 600000, async () => {
  const d = await (await get(`${PYPI}/pypi/${encodeURIComponent(name)}${version ? '/' + encodeURIComponent(version) : ''}/json`, name)).json();
  // what the page needs, not every release's files (a big project's JSON is megabytes)
  return { name: d.info.name, version: d.info.version, summary: d.info.summary || '', urls: d.urls.map(u => ({ url: u.url, packagetype: u.packagetype, filename: u.filename, size: u.size })),
    description: d.info.description || '', format: d.info.description_content_type || '', license: d.info.license_expression || (d.info.license || '').split('\n')[0].slice(0, 60),
    python: d.info.requires_python || '', author: d.info.author || d.info.maintainer || '', urlsOf: d.info.project_urls || {}, home: d.info.home_page || '' };
});

export const registry = {
  site: 'pypi', title: 'PyPI', origin: 'on PyPI', where: 'on PyPI',
  caption: '<b>code-lens</b><span>for PyPI</span>',
  placeholder: 'Search projects',
  intro: { title: 'Read a Python package as a map', text: 'Search PyPI, pick a project, and its source distribution is unpacked in your browser and drawn by lopan. Not affiliated with PyPI or the Python Software Foundation.' },
  hints: [['requests', 'requests'], ['flask', 'flask'], ['rich', 'rich'], ['attrs', 'attrs']],
  note: 'The first search fetches PyPI’s list of every project (10 MB, kept a week); a name typed exactly is found at once.',
  big: true,

  names: () => keptBig('pypi-names', WEEK, async () => {
    const d = await (await get(`${PYPI}/simple/`, 'The list of PyPI projects', { headers: { Accept: 'application/vnd.pypi.simple.v1+json' } })).json();
    return d.projects.map(p => p.name);
  }),
  item: name => ({ name, href: name }),

  async exact(q) {
    if (!/^[A-Za-z0-9][\w.-]*$/.test(q)) return null;
    try { const d = await info(q); return { name: norm(d.name), href: norm(d.name), version: d.version, what: d.summary }; }
    catch { return null; }
  },
  async describe(names) {
    const out = new Map();
    await Promise.all(names.slice(0, 8).map(async n => { try { out.set(n, (await info(n)).summary); } catch { /* gone */ } }));
    return out;
  },
  versions: name => kept('pypi-versions:' + norm(name), 600000, async () => {
    const d = await (await get(`${PYPI}/simple/${encodeURIComponent(norm(name))}/`, name, { headers: { Accept: 'application/vnd.pypi.simple.v1+json' } })).json();
    return (d.versions || []).slice().sort(byVersion).map(v => ({ label: v, href: `${norm(name)}@${v}` }));
  }),

  route: {
    bad: 'write requests or requests@2.32.3.',
    parse(r) { const m = /^([A-Za-z0-9][\w.-]*)(?:@([\w.!+-]+))?$/.exec(r); return m && { name: m[1], version: m[2] || '' }; },
    async open({ name, version }, say) {
      say('Asking PyPI about ' + name);
      let d;
      try { d = await info(name, version); }
      catch (err) { throw err.status === 404 ? new LensError(`PyPI has no project ${name}${version ? ' with a version ' + version : ''}.`) : err; }
      const title = `${d.name} ${d.version}`, link = `${PYPI}/project/${d.name}/${d.version}/`;
      const sdist = d.urls.find(u => u.packagetype === 'sdist');
      const wheel = d.urls.find(u => u.filename.endsWith('-none-any.whl')) || d.urls.find(u => u.filename.endsWith('.whl'));
      const file = sdist || wheel;
      if (!file) throw new LensError(`${title} has no files on PyPI to read.`);
      const notes = sdist ? [] : ['This release has no source distribution: the map shows its wheel.'];
      const progress = (p, x) => say('Downloading ' + file.filename, p, x);
      const entries = /\.(zip|whl)$/.test(file.filename) ? await fetchZip(file.url, title, progress) : await fetchTarGz(file.url, title, progress);
      const source = fromArchive(entries, { name: d.name, title, link, notes, strip: !!sdist });
      // PyPI refuses to be shown in a frame: its page's description (the README), made here
      const md = /markdown/i.test(d.format), rst = /rst|x-rst/i.test(d.format);
      source.doc = readmeDoc(source, {
        name: d.name, version: d.version, sub: [d.license, d.author].filter(Boolean).join(' · '), description: d.summary,
        install: `pip install ${d.name}==${d.version}`,
        facts: [['Version', d.version], ['Requires Python', d.python], ['License', d.license]],
        links: [['PyPI', link], ...Object.entries(d.urlsOf).slice(0, 5), d.home && !Object.values(d.urlsOf).includes(d.home) ? ['Homepage', d.home] : ['', '']],
        readme: d.description ? { text: d.description, format: md || (!rst && /^#|\n#{1,3} /.test(d.description)) ? 'markdown' : 'text' } : null,
        style: { accent: '#006dad', top: '6px solid #006dad', font: '"Source Sans 3", "Source Sans Pro", Helvetica, Arial, sans-serif', mono: '"Source Code Pro", ui-monospace, "DejaVu Sans Mono", "Liberation Mono", monospace' },
      });
      return source;
    },
  },
};
