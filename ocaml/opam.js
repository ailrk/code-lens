// opam. opam.ocaml.org does not let a web page read it, but its package
// repository is on GitHub (ocaml/opam-repository): every package name (one
// request, kept a day) is matched fuzzily here, a package's versions are its
// directories there, and its opam file names where the code is. The map shows
// that GitHub repository at the version's tag.
//
//   #lwt            the newest version
//   #lwt@5.7.0      that version

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { github, githubOf, fromRepo, dirOf } from '../shared/repo.js';

const RAW = 'https://raw.githubusercontent.com/ocaml/opam-repository/master/packages';
const DAY = 86400000;

export const opamField = (text, field) => {
  const m = new RegExp(`^${field}:\\s*"([^"]*)"`, 'm').exec(text);
  return m ? m[1] : '';
};
export const opamSrc = text => { const m = /^url\s*\{[^}]*?\bsrc:\s*"([^"]+)"/ms.exec(text); return m ? m[1] : ''; };

const versionsOf = name => kept('opam-versions:' + name, 600000, async () => {
  let tree;
  try { tree = await github(`/repos/ocaml/opam-repository/git/trees/${encodeURIComponent('master:packages/' + name)}`, `The versions of ${name}`); }
  catch (err) { throw err.status === 404 ? new LensError(`opam has no package ${name}.`) : err; }
  return tree.tree.filter(e => e.type === 'tree' && e.path.startsWith(name + '.')).map(e => e.path.slice(name.length + 1)).sort(byVersion);
});

const opamFile = (name, version) => kept(`opam-file:${name}.${version}`, DAY, async () =>
  (await get(`${RAW}/${name}/${name}.${version}/opam`, `${name}.${version}`)).text());

export const registry = {
  site: 'opam', title: 'opam', origin: 'on ocaml.org', where: 'in opam',
  caption: '<b>code-lens</b><span>for opam</span>',
  placeholder: 'Search opam packages',
  intro: { title: 'Read an OCaml package as a map', text: 'Search every package in opam, pick one, and lopan draws its code in your browser, from its repository at the version’s tag. Not affiliated with opam or OCaml.' },
  hints: [['lwt', 'lwt'], ['dune', 'dune'], ['cmdliner', 'cmdliner'], ['yojson', 'yojson']],
  note: 'The search is fuzzy: <code>ppxdrv</code> finds ppx_deriving.',
  token: true,
  details: '<p>The package list and versions come from ocaml/opam-repository on GitHub. The code comes from the GitHub repository a package’s opam file names, at the version’s tag, or its default branch when there is none, and the map says so. Packages kept somewhere other than GitHub cannot be opened.</p>',

  names: () => kept('opam-names', DAY, async () => {
    const tree = await github(`/repos/ocaml/opam-repository/git/trees/${encodeURIComponent('master:packages')}`, 'The list of opam packages');
    return tree.tree.filter(e => e.type === 'tree').map(e => e.path);
  }, globalThis.localStorage),
  item: name => ({ name, href: name }),
  versions: async name => (await versionsOf(name)).map(v => ({ label: v, href: `${name}@${v}` })),
  async describe(names) {
    const out = new Map();
    await Promise.all(names.slice(0, 6).map(async n => {
      try { const v = (await versionsOf(n))[0]; out.set(n, opamField(await opamFile(n, v), 'synopsis')); } catch { /* rate limit: no synopsis */ }
    }));
    return out;
  },

  route: {
    bad: 'write lwt or lwt@5.7.0.',
    parse(r) { const m = /^([\w-]+)(?:@([\w.~+-]+))?$/.exec(r); return m && { name: m[1], version: m[2] || '' }; },
    async open({ name, version }, say) {
      if (!version) { say(`Looking up the versions of ${name}`); version = (await versionsOf(name))[0]; }
      if (!version) throw new LensError(`opam has no package ${name}.`);
      say(`Reading ${name}.${version}/opam`, 0.2);
      let text;
      try { text = await opamFile(name, version); }
      catch (err) { throw err.status === 404 ? new LensError(`opam has no ${name}.${version}.`) : err; }
      const where = githubOf(opamSrc(text), opamField(text, 'dev-repo'), opamField(text, 'homepage'), opamField(text, 'bug-reports'));
      if (!where) throw new LensError(`${name}.${version} names no GitHub repository in its opam file.`);
      const source = await fromRepo({ ...where, sub: '' }, { pkg: name, version, title: `${name}.${version}`, link: `https://ocaml.org/p/${name}/${version}`,
        find: entries => { const d = dirOf(entries, `${name}.opam`); return d && !entries.some(e => e.path === 'dune-project') ? d : ''; } }, say);
      source.doc = { url: `https://ocaml.org/p/${name}/${version}`, label: 'ocaml.org' };
      return source;
    },
  },
};
