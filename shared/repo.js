// A package's code from its GitHub repository: what every registry that
// does not let a web page download its archives falls back on (Hackage,
// RubyGems, Maven Central, opam, Hex, Packagist, NuGet), and what the C
// catalog reads directly.
//
//   fromRepo     the repository at the tag of a version (listed and served by
//                jsDelivr, no hourly limit), cut down to the package's own
//                directory; without such a tag, the default branch, said so
//   fromTree     a repository (or one directory of it) at a ref, listed by
//                GitHub's tree API: for trees too big for jsDelivr (Linux)
//   githubOf     the repository a URL names, if it is on GitHub
//   github       the GitHub API, with the token kept in this browser

import { get, LensError } from './lens.js';
import { choose, isBinaryText } from './files.js';
import { fromGitHub } from './source.js';     // lopan's own (web/src/source.js), put there by the build

const API = 'https://api.github.com';

let token = () => { try { return localStorage.getItem('lens-github-token') || ''; } catch { return ''; } };
export const githubToken = () => token();
export function useToken(f) { token = f; }

export async function github(path, what) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token()) headers.Authorization = 'Bearer ' + token();
  try { return await (await get(API + path, what, { headers })).json(); }
  catch (err) {
    if (err.status === 403 || err.status === 429)
      throw Object.assign(new LensError(`${what}: GitHub allows 60 anonymous requests an hour from one address, and they are used up. Try again later, or add a GitHub token on the page.`), { status: err.status });
    throw err;
  }
}

// { owner, repo, sub } from the first URL (or text holding one) that is on GitHub: null if none is
export function githubOf(...texts) {
  for (const t of texts) {
    if (!t) continue;
    const m = /github\.com[:/]+([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?](?:tree|blob)\/[^/]+\/([^#?\s]*))?(?=$|[/#?\s"'>)])/i.exec(String(t));
    if (m && !/^(sponsors|orgs|apps|marketplace|features|topics)$/i.test(m[1]))
      return { owner: m[1], repo: m[2], sub: (m[3] || '').replace(/^\/+|\/+$/g, '') };
  }
  return null;
}

// the tag of a version among a repository's tags: 2.2.3.0, v2.2.3.0, aeson-2.2.3.0, ...
export function tagFor(tags, pkg, version) {
  const forms = [...new Set([version, version.replace(/(\.0)+$/, ''), version.replace(/^v/, '')])];
  const low = pkg.toLowerCase(), short = low.replace(/^.*[/:]/, '');
  for (const v of forms) {
    for (const t of [v, 'v' + v, `${pkg}-${v}`, `${pkg}-v${v}`, `${pkg}_${v}`, `${pkg}@${v}`, `${short}-${v}`, `${short}-v${v}`, `release-${v}`, `release-v${v}`, `rel-${v}`, `version-${v}`])
      if (tags.includes(t)) return t;
    const tail = tags.filter(t => t.endsWith(v) && !/[\d.]/.test(t[t.length - v.length - 1] || ''));
    const named = tail.find(t => t.toLowerCase().includes(short));
    if (named) return named;
    if (tail.length === 1) return tail[0];
  }
  return null;
}

// a repository's tags, as jsDelivr knows them (it drops a leading v)
async function tagsOf({ owner, repo }) {
  const data = await (await get(`https://data.jsdelivr.com/v1/packages/gh/${owner}/${repo}`, `${owner}/${repo}`)).json();
  return (data.versions || []).map(v => v.version);
}

// the files of a repository at a tag, listed and served by jsDelivr
async function fromJsDelivr({ owner, repo }, tag) {
  const at = `${owner}/${repo}@${encodeURIComponent(tag)}`;
  const data = await (await get(`https://data.jsdelivr.com/v1/packages/gh/${at}?structure=flat`, `${owner}/${repo} at ${tag}`)).json();
  return (data.files || []).map(f => ({ path: f.name.replace(/^\//, ''), size: f.size || 0 })).map(e => ({
    ...e, url: `https://cdn.jsdelivr.net/gh/${at}/${e.path.split('/').map(encodeURIComponent).join('/')}`,
  }));
}

const reader = e => async () => {
  const res = await fetch(e.url);
  if (!res.ok) return null;
  const t = await res.text();
  return isBinaryText(t) ? null : t;
};

// the directory holding a file of one of these names, the least deep first:
// where a package lives in a repository of several. A name may be a RegExp.
export function dirOf(entries, ...names) {
  for (const n of names) {
    const hits = entries.map(e => e.path).filter(p => {
      const base = p.slice(p.lastIndexOf('/') + 1);
      return n instanceof RegExp ? n.test(p) : base === n;
    }).sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length);
    if (hits.length) return hits[0].slice(0, Math.max(0, hits[0].lastIndexOf('/')));
  }
  return '';
}

// entries under dir, with dir taken off their paths (all of them when dir is empty or holds nothing)
export function under(entries, dir) {
  if (!dir) return entries;
  const inside = entries.filter(e => e.path.startsWith(dir + '/')).map(e => ({ ...e, path: e.path.slice(dir.length + 1) }));
  return inside.length ? inside : entries;
}

// A package's code at its version. where: { owner, repo, sub }; find(entries)
// gives the package's directory in the repository when sub does not say.
// ref, when the registry knows it (a commit), is used as it is.
export async function fromRepo(where, { pkg, version, ref, title, link, find = () => '' }, say) {
  const name = `${where.owner}/${where.repo}`;
  let tag = ref || null;
  if (version && !tag) {
    say(`Finding ${version} in ${name}`, 0.5);
    try { tag = tagFor(await tagsOf(where), pkg, version); } catch { /* no tags to be had: the default branch, below */ }
  }
  const notes = [];
  if (tag) {
    say(`Listing ${name} at ${tag}`, 0.8);
    let entries = null;
    try { entries = await fromJsDelivr(where, tag); } catch { /* too big for jsDelivr, or a tag it cannot read: GitHub, below */ }
    if (entries) {
      const dir = where.sub || find(entries);
      const chosen = choose(under(entries, dir), reader);
      return { name: pkg.replace(/[^\w.-]+/g, '-'), title, link, notes: chosen.notes, files: chosen.files,
        base: `https://cdn.jsdelivr.net/gh/${name}@${tag}/${dir ? dir + '/' : ''}`, repo: `https://github.com/${name}` };
    }
  }
  // GitHub itself: at the tag when there is one (jsDelivr drops a leading v), else the default branch
  let source = null;
  for (const at of ref ? [ref, ''] : tag ? ['v' + tag, tag, ''] : ['']) {
    try { source = await fromGitHub({ owner: where.owner, repo: where.repo, ref: at, sub: '' }, { token: token(), say: s => say(s, 0.8) }); }
    catch (err) { if (!at) throw err; continue; }
    if (!at && version) notes.push(`${name} has no tag for ${version}: this is its ${source.ref} branch, which may differ from the release.`);
    break;
  }
  const dir = where.sub || find(source.files);
  const files = under(source.files, dir);
  return { name: pkg.replace(/[^\w.-]+/g, '-'), title, link, notes: [...notes, ...source.notes], files,
    base: `https://raw.githubusercontent.com/${name}/${encodeURIComponent(source.ref || 'HEAD')}/${dir ? dir + '/' : ''}`, repo: `https://github.com/${name}` };
}

// A repository, or one directory of it, at a ref (a tag or a branch): one
// call to GitHub's tree API, then each file from raw.githubusercontent.com.
// This reads trees of any size, which jsDelivr (50 MB) and lopan's reader
// (the whole tree in one listing) do not.
export async function fromTree({ owner, repo, ref, sub = '' }, { title, link, name }, say) {
  say(`Listing ${owner}/${repo}${sub ? '/' + sub : ''} at ${ref}`, 0.3);
  let tree;
  try { tree = await github(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(ref + (sub ? ':' + sub : ''))}?recursive=1`, `${owner}/${repo} at ${ref}`); }
  catch (err) { throw err.status === 404 ? new LensError(`${owner}/${repo} has no ${sub || 'tree'} at ${ref}.`) : err; }
  const base = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(ref)}/${sub ? sub.split('/').map(encodeURIComponent).join('/') + '/' : ''}`;
  const entries = tree.tree.filter(e => e.type === 'blob').map(e => ({ path: e.path, size: e.size || 0, url: base + e.path.split('/').map(encodeURIComponent).join('/') }));
  const chosen = choose(entries, reader);
  if (tree.truncated) chosen.notes.unshift('GitHub cut the file list short: this directory is too big to list in one request.');
  return { name: name || (sub ? sub.slice(sub.lastIndexOf('/') + 1) : repo), title, link, notes: chosen.notes, files: chosen.files, base, repo: `https://github.com/${owner}/${repo}` };
}
