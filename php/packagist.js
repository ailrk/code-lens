// Packagist, asked from the browser (it allows it): the search, and for
// each version the repository and the exact commit it was released from.
// The map shows that commit.
//
//   #monolog/monolog            the newest stable version
//   #monolog/monolog@3.7.0      that version

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { githubOf, fromRepo } from '../shared/repo.js';
import { readmeDoc } from '../shared/readme.js';

const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const stable = v => !/dev|alpha|beta|rc/i.test(v);
const pkg = name => kept('packagist:' + name, 600000, async () => {
  const d = (await (await get(`https://packagist.org/packages/${name}.json`, name)).json()).package;
  const versions = Object.entries(d.versions).filter(([v]) => !v.startsWith('dev-') && !v.endsWith('-dev'))
    .map(([v, x]) => ({ v, url: x.source && x.source.url, ref: x.source && x.source.reference }))
    .sort((a, b) => byVersion(a.v.replace(/^v/, ''), b.v.replace(/^v/, '')));
  return { name: d.name, repository: d.repository, versions, description: d.description || '' };
});

export const registry = {
  site: 'packagist', title: 'Packagist', origin: 'on Packagist', where: 'on Packagist',
  caption: '<b>code-lens</b><span>for Packagist</span>',
  placeholder: 'Search packages',
  intro: { title: 'Read a PHP package as a map', text: 'Search Packagist, pick a package, and lopan draws its code in your browser, at the exact commit the version was released from. Not affiliated with Packagist.' },
  hints: [['monolog', 'monolog/monolog'], ['laravel/framework', 'laravel/framework'], ['symfony/console', 'symfony/console'], ['guzzle', 'guzzlehttp/guzzle']],
  token: true,

  async remote(q) {
    const d = await (await get(`https://packagist.org/search.json?per_page=30&q=${encodeURIComponent(q)}`, 'The search')).json();
    return d.results.map(r => ({ name: r.name, href: r.name, what: r.description || '', meta: `${count(r.downloads)} installs · ★ ${count(r.favers)}` }));
  },
  versions: async name => (await pkg(name)).versions.map(x => ({ label: x.v, href: `${name}@${x.v}` })),

  route: {
    bad: 'write vendor/package, like monolog/monolog or monolog/monolog@3.7.0.',
    parse(r) { const m = /^([\w.-]+\/[\w.-]+)(?:@([\w.+-]+))?$/.exec(r); return m && { name: m[1].toLowerCase(), version: m[2] || '' }; },
    async open({ name, version }, say) {
      say('Asking Packagist about ' + name);
      let p;
      try { p = await pkg(name); } catch (err) { throw err.status === 404 ? new LensError(`Packagist has no package ${name}.`) : err; }
      const x = version ? p.versions.find(y => y.v === version || y.v === 'v' + version) : (p.versions.find(y => stable(y.v)) || p.versions[0]);
      if (!x) throw new LensError(`${name} has no version ${version}.`);
      const where = githubOf(x.url, p.repository);
      if (!where) throw new LensError(`${name} is not on GitHub, which is where the map reads code from.`);
      const source = await fromRepo(where, { pkg: name, version: x.v, ref: x.ref, title: `${name} ${x.v}`, link: `https://packagist.org/packages/${name}#${x.v}` }, say);
      // packagist.org refuses to be shown in a frame: the package's README, made here
      source.doc = readmeDoc(source, {
        name, version: x.v, description: p.description, install: `composer require ${name}:${x.v.replace(/^v/, '')}`, base: source.base,
        links: [['Packagist', `https://packagist.org/packages/${name}`], ['Repository', source.repo]],
        style: { accent: '#e5762a', top: '6px solid #f28d1a', font: '"Open Sans", "Helvetica Neue", Arial, sans-serif' },
      });
      return source;
    },
  },
};
