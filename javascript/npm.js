// npm, asked from the browser (registry.npmjs.org allows it): the search,
// a package's versions, and its published tarball, unpacked here. What the
// map shows is exactly what `npm install` gets. No page in here: main.js
// draws it, and test/ runs this in node.

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { fetchTarGz } from '../shared/untar.js';
import { choose, isBinaryText } from '../shared/files.js';

const REGISTRY = 'https://registry.npmjs.org';
const pkgPath = name => name.split('/').map(encodeURIComponent).join('/');

export function parseRoute(r) {
  const at = r.lastIndexOf('@');
  const name = at > 0 ? r.slice(0, at) : r, version = at > 0 ? r.slice(at + 1) : '';
  return /^(@[\w.~-]+\/)?[\w.~-]+$/.test(name) ? { name, version } : null;
}

export async function fromNpm({ name, version }, say) {
  say('Asking npm about ' + name);
  let meta;
  try { meta = await (await get(`${REGISTRY}/${pkgPath(name)}/${encodeURIComponent(version || 'latest')}`, `${name}${version ? '@' + version : ''}`)).json(); }
  catch (err) { throw err.status === 404 ? new LensError(`npm has no package ${name}${version ? ' with a version ' + version : ''}.`) : err; }
  const title = `${meta.name}@${meta.version}`;
  const entries = await fetchTarGz(meta.dist.tarball, title, (part, detail) => say('Downloading ' + title, part, detail));
  const dec = new TextDecoder();
  // a tarball holds one directory (package/): that is the package, not a level of the map
  const top = entries.length ? entries[0].path.split('/')[0] : '';
  const inOne = entries.every(e => e.path.startsWith(top + '/'));
  const { files, notes } = choose(
    entries.map(e => ({ path: inOne ? e.path.slice(top.length + 1) : e.path, size: e.bytes.length, bytes: e.bytes })),
    e => async () => { const t = dec.decode(e.bytes); return isBinaryText(t) ? null : t; });
  // beside the map, the package's README, as npm shows it (readme.js, loaded only in a page)
  const readme = entries.find(e => /^[^/]+\/readme(\.(md|markdown|txt))?$/i.test(e.path));
  const doc = { label: 'README', html: async () => (await import('./readme.js')).readmePage(meta, readme ? dec.decode(readme.bytes) : null,
    `https://cdn.jsdelivr.net/npm/${meta.name}@${meta.version}/`) };
  return { name: meta.name.replace(/^@/, '').replace('/', '-'), title, link: `https://www.npmjs.com/package/${meta.name}/v/${meta.version}`, notes, files, doc };
}

export async function search(q) {
  const data = await (await get(`${REGISTRY}/-/v1/search?size=30&text=${encodeURIComponent(q)}`, 'The search')).json();
  return data.objects.map(o => ({
    name: o.package.name, version: o.package.version, what: o.package.description || '',
    keywords: o.package.keywords || [], date: o.package.date, weekly: o.downloads && o.downloads.weekly,
    publisher: o.package.publisher && o.package.publisher.username,
  }));
}

export function versionsOf(name) {
  return kept('npm-versions:' + name, 600000, async () => {
    const doc = await (await get(`${REGISTRY}/${pkgPath(name)}`, name, { headers: { Accept: 'application/vnd.npm.install-v1+json' } })).json();
    return Object.keys(doc.versions).sort(byVersion);
  });
}
