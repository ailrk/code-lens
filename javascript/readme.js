// An npm package's page, made here (npmjs.com refuses to be shown in a
// frame): its README, from the tarball the map is made of, under what npm
// shows at the top. The rendering is shared/readme.js; this adds npm's
// facts and weekly downloads, and npm's look.

import { readmePage } from '../shared/readme.js';

const MARKED = 'https://cdn.jsdelivr.net/npm/marked@15.0.12/lib/marked.esm.js';
const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
export const repoUrl = r => {
  const u = typeof r === 'string' ? r : r && r.url;
  if (!u) return '';
  return u.replace(/^git\+/, '').replace(/^git:\/\//, 'https://').replace(/^ssh:\/\/git@/, 'https://').replace(/\.git$/, '')
    .replace(/^github:/, 'https://github.com/').replace(/^([\w-]+\/[\w.-]+)$/, 'https://github.com/$1');
};

// meta: the version's registry document; readme: its text, or null; base: where its relative links point
export async function readmePage_(meta, readme, base) {
  const { marked } = await import(MARKED);
  let weekly = null;
  try { weekly = (await (await fetch(`https://api.npmjs.org/downloads/point/last-week/${meta.name}`)).json()).downloads; } catch { /* no count */ }
  const license = typeof meta.license === 'string' ? meta.license : meta.license && meta.license.type;
  return readmePage({
    name: meta.name, version: meta.version, sub: [license, typeof meta.author === 'string' ? meta.author : meta.author && meta.author.name].filter(Boolean).join(' · '),
    description: meta.description, install: `npm i ${meta.name}`, base,
    facts: [['Version', meta.version], ['License', license], ['Weekly downloads', weekly != null ? count(weekly) : ''],
      ['Files', meta.dist && meta.dist.fileCount], ['Unpacked size', meta.dist && meta.dist.unpackedSize ? `${(meta.dist.unpackedSize / 1024).toFixed(1)} kB` : '']],
    links: [['npm', `https://www.npmjs.com/package/${meta.name}/v/${meta.version}`], ['Repository', repoUrl(meta.repository)], ['Homepage', meta.homepage]],
    keywords: meta.keywords,
    style: { accent: '#cb3837', top: '4px solid; border-image: linear-gradient(139deg, #fb8817, #ff4b01, #c12127, #e02aff) 1',
      font: '"Source Sans Pro", "Source Sans 3", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif', mono: '"Fira Mono", Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace' },
    body: readme ? marked.parse(readme, { gfm: true }) : '<p class="none">This package has no README.</p>',
  });
}
export { readmePage_ as readmePage };
