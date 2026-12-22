// NuGet, asked from the browser (it allows it): the search, a package's
// versions, and its .nuspec, which names the repository and the commit the
// version was built from. A .nupkg holds compiled code, not source, so the
// map shows that commit.
//
//   #Newtonsoft.Json            the newest version
//   #Newtonsoft.Json@13.0.3     that version

import { get, kept, byVersion, LensError } from '../shared/lens.js';
import { githubOf, fromRepo, dirOf } from '../shared/repo.js';
import { readmeDoc } from '../shared/readme.js';

const FLAT = 'https://api.nuget.org/v3-flatcontainer';
const count = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const versionsOf = id => kept('nuget:' + id.toLowerCase(), 600000, async () =>
  (await (await get(`${FLAT}/${id.toLowerCase()}/index.json`, id)).json()).versions.slice().sort(byVersion));

export const registry = {
  site: 'nuget', title: 'NuGet', origin: 'on NuGet', where: 'on NuGet',
  caption: '<b>code-lens</b><span>for NuGet</span>',
  placeholder: 'Search packages',
  intro: { title: 'Read a .NET package as a map', text: 'Search NuGet, pick a package, and lopan draws its C# in your browser, at the commit the version was built from. Not affiliated with NuGet or Microsoft.' },
  hints: [['Newtonsoft.Json', 'Newtonsoft.Json'], ['Serilog', 'Serilog'], ['Polly', 'Polly'], ['Dapper', 'Dapper']],
  token: true,
  details: '<p>A NuGet package holds compiled code, so the map shows the source its <code>.nuspec</code> names: the GitHub repository and commit it was built from, or the version’s tag when it names no commit.</p>',

  async remote(q) {
    const d = await (await get(`https://azuresearch-usnc.nuget.org/query?take=30&q=${encodeURIComponent(q)}`, 'The search')).json();
    return d.data.map(p => ({ name: p.id, href: `${p.id}@${p.version}`, version: p.version, what: p.description || '', tags: (p.tags || []).slice(0, 5), meta: `${count(p.totalDownloads)} downloads` }));
  },
  versions: async id => (await versionsOf(id)).map(v => ({ label: v, href: `${id}@${v}` })),

  route: {
    bad: 'write Newtonsoft.Json or Newtonsoft.Json@13.0.3.',
    parse(r) { const m = /^([\w.-]+)(?:@([\w.+-]+))?$/.exec(r); return m && { id: m[1], version: m[2] || '' }; },
    async open({ id, version }, say) {
      say('Asking NuGet about ' + id);
      if (!version) {
        let vs;
        try { vs = await versionsOf(id); } catch (err) { throw err.status === 404 ? new LensError(`NuGet has no package ${id}.`) : err; }
        version = vs.find(v => !v.includes('-')) || vs[0];
      }
      let spec;
      try { spec = await (await get(`${FLAT}/${id.toLowerCase()}/${version.toLowerCase()}/${id.toLowerCase()}.nuspec`, `${id} ${version}`)).text(); }
      catch (err) { throw err.status === 404 ? new LensError(`NuGet has no ${id} ${version}.`) : err; }
      const repo = /<repository\b[^>]*>/i.exec(spec);
      const url = repo && /\burl="([^"]+)"/i.exec(repo[0]), commit = repo && /\bcommit="([0-9a-f]{7,40})"/i.exec(repo[0]);
      const project = /<projectUrl>([^<]+)<\/projectUrl>/i.exec(spec);
      const where = githubOf(url && url[1], project && project[1]);
      if (!where) throw new LensError(`${id} ${version} names no GitHub repository, and a NuGet package holds compiled code, not source.`);
      const source = await fromRepo(where, { pkg: id, version, ref: commit ? commit[1] : '', title: `${id} ${version}`, link: `https://www.nuget.org/packages/${id}/${version}`,
        find: entries => dirOf(entries, `${id}.csproj`) }, say);
      // nuget.org refuses to be shown in a frame: the README (the package's own, else the repository's), made here
      const tag = (t, x) => { const m = new RegExp(`<${t}>([\\s\\S]*?)</${t}>`, 'i').exec(x); return m ? m[1].trim().replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : ''; };
      const root = `https://raw.githubusercontent.com/${where.owner}/${where.repo}/${commit ? commit[1] : 'HEAD'}/`;
      source.doc = readmeDoc(source, {
        name: id, version, sub: tag('authors', spec), description: tag('description', spec), install: `dotnet add package ${id} --version ${version}`, base: source.base,
        links: [['NuGet', `https://www.nuget.org/packages/${id}/${version}`], ['Repository', source.repo], ['Project', project && project[1]]],
        readmeUrl: [root + 'README.md', root + 'readme.md'],
        style: { accent: '#0078d4', top: '6px solid #004880', font: '"Segoe UI", Tahoma, Helvetica, Arial, sans-serif' },
      });
      return source;
    },
  },
};
