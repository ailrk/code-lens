// Hackage and Stackage, found and read from the browser. No page in here:
// main.js draws it, and test/ runs this in node.
//
// Hackage and stackage.org do not let a page on another site read them, so
// nothing here asks them. What is asked instead, all from the browser:
//
//   the search         Hoogle (hoogle.haskell.org), which knows every package
//                      on Hackage and its synopsis
//   a snapshot         commercialhaskell/stackage-snapshots on GitHub: the
//                      packages of an LTS or a nightly, with their versions
//   a package's        commercialhaskell/all-cabal-hashes on GitHub: every
//   versions, .cabal   .cabal file ever published on Hackage
//   the code           the package's own repository on GitHub (named in its
//                      .cabal file), at the tag of the version, through
//                      jsDelivr; without such a tag, the default branch
//
//   #hackage/aeson            the newest version
//   #hackage/aeson@2.2.3.0    that version
//   #stackage/lts-22.0/aeson  the version in that snapshot

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { github, fromRepo, dirOf, useToken } from '../shared/repo.js';

export { useToken };
const RAW = 'https://raw.githubusercontent.com';
const DAY = 86400000;

/* ---- Stackage ---- */

const snapPath = name => {
  let m = /^lts-(\d+)\.(\d+)$/.exec(name);
  if (m) return `lts/${+m[1]}/${+m[2]}.yaml`;
  m = /^nightly-(\d{4})-(\d\d?)-(\d\d?)$/.exec(name);
  return m ? `nightly/${+m[1]}/${+m[2]}/${+m[3]}.yaml` : null;
};

// the snapshots worth offering: the last of each recent LTS line, and the newest nightly
export function snapshotNames() {
  return kept('stackage-snapshots', DAY, async () => {
    const tree = await github('/repos/commercialhaskell/stackage-snapshots/git/trees/master?recursive=1', 'The list of Stackage snapshots');
    const lts = new Map();
    let nightly = null;
    for (const e of tree.tree) {
      let m = /^lts\/(\d+)\/(\d+)\.yaml$/.exec(e.path);
      if (m) { if (!(lts.get(+m[1]) >= +m[2])) lts.set(+m[1], +m[2]); continue; }
      m = /^nightly\/(\d+)\/(\d+)\/(\d+)\.yaml$/.exec(e.path);
      if (m) { const d = [+m[1], +m[2], +m[3]]; if (!nightly || d[0] * 372 + d[1] * 31 + d[2] > nightly[0] * 372 + nightly[1] * 31 + nightly[2]) nightly = d; }
    }
    const two = n => String(n).padStart(2, '0');
    const names = [...lts].sort((a, b) => b[0] - a[0]).slice(0, 14).map(([a, b]) => `lts-${a}.${b}`);
    if (nightly) names.splice(1, 0, `nightly-${nightly[0]}-${two(nightly[1])}-${two(nightly[2])}`);
    return names;
  }, globalThis.localStorage);
}

const snapshots = new Map();      // name -> Promise<Map<package, version>>
export function snapshot(name) {
  if (!snapshots.has(name)) snapshots.set(name, (async () => {
    const path = snapPath(name);
    if (!path) throw new LensError(`"${name}" is not a snapshot: write lts-22.0 or nightly-2024-01-15.`);
    let text;
    try { text = await (await get(`${RAW}/commercialhaskell/stackage-snapshots/master/${path}`, 'Stackage ' + name)).text(); }
    catch (err) { throw err.status === 404 ? new LensError(`Stackage has no snapshot ${name}.`) : err; }
    const packages = new Map();
    for (const m of text.matchAll(/^- hackage: (.+)-([\d.]+)@/gm)) packages.set(m[1], m[2]);
    return packages;
  })().catch(err => { snapshots.delete(name); throw err; }));
  return snapshots.get(name);
}

/* ---- Hackage, by way of Hoogle and all-cabal-hashes ---- */

export async function hoogle(q) {
  const res = await get(`https://hoogle.haskell.org/?mode=json&start=1&count=40&hoogle=${encodeURIComponent(q + ' is:package')}`, 'The search');
  return (await res.json()).filter(r => r.type === 'package').map(r => ({
    name: r.item.replace(/<[^>]*>/g, '').replace(/^package\s+/, '').trim(),
    // Hoogle's words for a package it has not indexed are not a synopsis
    what: (r.docs || '').split('\n')[0].trim().replace(/^Not on Stackage, so not searched\.$/, ''),
  }));
}

// Every package name on Hackage (about 20,000): the directories of
// all-cabal-hashes, in one GitHub request, kept a day. The search matches
// these as you type; Hoogle only adds what each one is.
export function allNames() {
  return kept('hackage-names', DAY, async () => {
    const tree = await github('/repos/commercialhaskell/all-cabal-hashes/git/trees/hackage', 'The list of Hackage packages');
    return tree.tree.filter(e => e.type === 'tree').map(e => e.path);
  }, globalThis.localStorage);
}

export function versionsOf(pkg) {
  return kept('hackage-versions:' + pkg, 600000, async () => {
    let list;
    try { list = await github(`/repos/commercialhaskell/all-cabal-hashes/contents/${encodeURIComponent(pkg)}?ref=hackage`, `The versions of ${pkg}`); }
    catch (err) { throw err.status === 404 ? new LensError(`Hackage has no package ${pkg}.`) : err; }
    return list.filter(e => e.type === 'dir').map(e => e.name).sort(byVersion);
  });
}

// the repository a .cabal file names: { owner, repo, sub }, or null when it is not on GitHub
export function repoOf(cabal) {
  const at = /github\.com[:/]([\w.-]+)\/([\w.-]+)/;
  const stanza = /^source-repository[^\n]*\n((?:[ \t]+[^\n]*\n?|[ \t]*\n)*)/im.exec(cabal);
  const m = (stanza && at.exec(stanza[1])) || at.exec(cabal);
  if (!m) return null;
  const sub = stanza && /^\s*subdir:\s*(\S+)/im.exec(stanza[1]);
  return { owner: m[1], repo: m[2].replace(/\.git$/, ''), sub: sub ? sub[1].replace(/^\.?\/+|\/+$/g, '') : '' };
}

export async function fromHaskell({ from, snap, pkg, version }, say) {
  const hackage = `https://hackage.haskell.org/package/${pkg}`;
  if (from === 'stackage') {
    say(`Looking up ${pkg} in ${snap}`);
    version = (await snapshot(snap)).get(pkg);
    if (!version) throw new LensError(`${snap} has no package ${pkg}.`);
  } else if (!version) {
    say(`Looking up the versions of ${pkg}`);
    version = (await versionsOf(pkg))[0];
    if (!version) throw new LensError(`Hackage has no package ${pkg}.`);
  }
  const title = `${pkg}-${version}` + (from === 'stackage' ? ` (${snap})` : '');
  const link = from === 'stackage' ? `https://www.stackage.org/${snap}/package/${pkg}` : `${hackage}-${version}`;

  say(`Reading ${pkg}.cabal`, 0.2);
  let cabal;
  try { cabal = await (await get(`${RAW}/commercialhaskell/all-cabal-hashes/hackage/${encodeURIComponent(pkg)}/${encodeURIComponent(version)}/${encodeURIComponent(pkg)}.cabal`, `${pkg}-${version}`)).text(); }
  catch (err) { throw err.status === 404 ? new LensError(`Hackage has no ${pkg}-${version}.`) : err; }
  const where = repoOf(cabal);
  if (!where) throw new LensError(`${pkg}-${version} does not name a GitHub repository in its .cabal file, and Hackage does not let a web page download from it. Its code is at ${hackage}-${version}/src/`);

  // a repository can hold several packages: the directory with this one's .cabal file
  const source = await fromRepo(where, { pkg, version, title, link, find: entries => dirOf(entries, `${pkg}.cabal`, new RegExp(`(^|/)${pkg}/package\\.yaml$`)) }, say);
  // beside the map, the package's own page: Hackage and Stackage let a page show them in a frame
  // a place on the map: its module's Haddock page, at the name (t: a type or class, v: a value)
  const docs = from === 'stackage' ? `https://www.stackage.org/haddock/${snap}/${pkg}-${version}/` : `${hackage}-${version}/docs/`;
  source.doc = { url: link, label: from === 'stackage' ? 'Stackage' : 'Hackage', urlFor: sel => {
    if (!/\.(hs|lhs|hsc|chs)$/.test(sel.path)) return null;
    const parts = sel.path.replace(/\.\w+$/, '').split('/');
    let i = parts.length;
    while (i > 0 && /^[A-Z]/.test(parts[i - 1])) i--;
    if (i === parts.length) return null;
    const page = docs + parts.slice(i).join('-') + '.html';
    return sel.kind === 'file' || !sel.name || sel.name[0] === '@' ? page : `${page}#${/^[A-Z:]/.test(sel.name) ? 't' : 'v'}:${encodeURIComponent(sel.name)}`;
  } };
  return source;
}

export function parseRoute(r) {
  const name = '[A-Za-z0-9][A-Za-z0-9-]*';
  let m = new RegExp(`^hackage/(${name})(?:@([\\d.]+))?$`).exec(r);
  if (m) return { from: 'hackage', pkg: m[1], version: m[2] || '' };
  m = new RegExp(`^stackage/((?:lts|nightly)-[\\d.-]+)/(${name})$`).exec(r);
  return m ? { from: 'stackage', snap: m[1], pkg: m[2] } : null;
}
