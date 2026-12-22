// deps.dev (Google's Open Source Insights), which lets a web page read it:
// a package's versions, and the repository it names, for registries that
// do not let a page read them (RubyGems, Maven Central).

import { get, kept, LensError } from './lens.js';
import { githubOf } from './repo.js';

const API = 'https://api.deps.dev/v3/systems';

export function versions(system, name) {
  return kept(`depsdev:${system}:${name}`, 600000, async () => {
    let d;
    try { d = await (await get(`${API}/${system}/packages/${encodeURIComponent(name)}`, name)).json(); }
    catch (err) { throw err.status === 404 ? Object.assign(new LensError(`There is no package ${name}.`), { status: 404 }) : err; }
    const all = d.versions.map(v => ({ version: v.versionKey.version, default: v.isDefault, at: v.publishedAt || '' }));
    return all.sort((a, b) => (b.at > a.at) - (b.at < a.at));
  });
}

export const latest = async (system, name) => {
  const vs = await versions(system, name);
  return (vs.find(v => v.default) || vs[0] || {}).version;
};

// the GitHub repository a version names: { owner, repo, sub } or null
export async function repoOf(system, name, version) {
  const d = await (await get(`${API}/${system}/packages/${encodeURIComponent(name)}/versions/${encodeURIComponent(version)}`, `${name} ${version}`)).json();
  const links = d.links || [];
  const order = ['SOURCE_REPO', 'HOMEPAGE', 'ISSUE_TRACKER', 'DOCUMENTATION'];
  links.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  return githubOf(...links.map(l => l.url), ...(d.relatedProjects || []).map(p => p.projectKey && p.projectKey.id));
}
