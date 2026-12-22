// A language with no package repository a web page can read (C, Lua, Nix,
// Standard ML…): a catalog of well-known code, each at a release or its
// default branch, and the part worth reading of the ones too big to map
// whole; GitHub's search for the language; and any GitHub repository,
// pasted as owner/repo. A language's module says what is its own:
//
//   codebases({ site, title, name (the language, in the caption), intro,
//     languages (GitHub's names for it), catalog: { group: [[name, what,
//     owner/repo, ref ('' for the default branch), directory, tags]] },
//     note, style (the README page's look: accent, top, font) })
//
//   #torvalds/linux@v6.12:kernel/sched     a directory at a tag
//   #madler/zlib@v1.3.1                    the whole repository
//   #antirez/kilo                          its default branch

import { github, fromTree } from './repo.js';
import { readmeDoc } from './readme.js';

const count = n => n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n);
const spell = ({ owner, repo, ref, sub }) => `${owner}/${repo}${ref ? '@' + ref : ''}${sub ? ':' + sub : ''}`;

// owner/repo[@ref][:dir], or a GitHub link
export function parse(r) {
  const s = r.trim().replace(/^https?:\/\//, '').replace(/^(www\.)?github\.com\//, '').replace(/\/+$/, '');
  let m = /^([\w.-]+)\/([\w.-]+?)(?:\.git)?\/tree\/([^/]+)(?:\/(.+))?$/.exec(s);
  if (m) return { owner: m[1], repo: m[2], ref: m[3], sub: m[4] || '' };
  m = /^([\w.-]+)\/([\w.-]+?)(?:@([^:]+))?(?::(.+))?$/.exec(s);
  return m && { owner: m[1], repo: m[2], ref: m[3] || '', sub: (m[4] || '').replace(/^\/+|\/+$/g, '') };
}

export function codebases({ site, title, name = title, intro, languages, catalog, note, style }) {
  const items = Object.entries(catalog).flatMap(([group, list]) => list.map(([name, what, repo, ref, sub, tags]) => ({
    name, what, group, tags, version: ref || '',
    href: `${repo}${ref ? '@' + ref : ''}${sub ? ':' + sub : ''}`,
  })));
  const among = languages.map(l => `language:${/\s/.test(l) ? `"${l}"` : l}`).join(' ');

  return {
    site, title, origin: 'on GitHub', where: '',
    caption: `<b>code-lens</b><span>for ${name}</span>`,
    placeholder: 'Search the catalog and GitHub, or paste owner/repo',
    intro: { title: intro.title, text: intro.text + ' Or paste any GitHub repository.' },
    note: note || 'A link like <code>#owner/repo@tag:directory</code> opens a directory at a tag.',
    token: true,
    details: `<p>${name} has no package repository a web page can read, so this page has a catalog of well-known code, and asks GitHub for repositories written in it (ten searches a minute without a token).</p>`,
    catalog: items,
    remoteMin: 3,

    // a pasted repository at once; else GitHub's search, under the catalog's matches
    async remote(q) {
      const p = /\//.test(q) && parse(q);
      if (p) return [{ name: spell(p), href: spell(p), what: 'From GitHub', pasted: true }];
      const data = await github(`/search/repositories?per_page=25&q=${encodeURIComponent(`${q} ${among}`)}`, 'The search');
      return data.items.map(r => ({ name: r.full_name, href: r.full_name, what: r.description || '', tags: (r.topics || []).slice(0, 5),
        meta: `★ ${count(r.stargazers_count)}${r.language ? ' · ' + r.language : ''}${r.pushed_at ? ' · updated ' + r.pushed_at.slice(0, 10) : ''}` }));
    },

    route: {
      bad: 'write owner/repo, owner/repo@tag, or owner/repo@tag:directory.',
      parse,
      async open({ owner, repo, ref, sub }, say) {
        const known = items.find(i => i.href === spell({ owner, repo, ref, sub }));
        const at = ref || 'HEAD';
        const title = known ? `${known.name}${ref ? ` (${ref})` : ''}` : `${owner}/${repo}${sub ? '/' + sub : ''}${ref ? ' @ ' + ref : ''}`;
        const source = await fromTree({ owner, repo, ref: at, sub }, { title, link: `https://github.com/${owner}/${repo}/tree/${ref || 'HEAD'}${sub ? '/' + sub : ''}`,
          name: sub ? sub.slice(sub.lastIndexOf('/') + 1) : repo }, say);
        // GitHub refuses to be shown in a frame: the README of the directory, else of the repository, made here
        const root = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(at)}/`;
        source.doc = readmeDoc(source, {
          name: known ? known.name : `${owner}/${repo}`, version: ref, sub: `${owner}/${repo}${sub ? ' · ' + sub : ''}`, description: known && known.what,
          install: `git clone https://github.com/${owner}/${repo}${ref ? ' --branch ' + ref : ''}`, base: source.base,
          links: [['GitHub', source.link], ['Repository', `https://github.com/${owner}/${repo}`]],
          readmeUrl: ['README.md', 'README', 'README.rst', 'README.org', 'README.txt', 'readme.md'].map(f => root + f),
          style,
        });
        return source;
      },
    },
  };
}
