// Ask the real registries what the pages ask, from node (no browser, no
// lopan): searching, versions, and finding and reading a package's files.
// Needs the network, and shared/source.js (nix run .#dev links it in).
//
//   node test/live.mjs

import * as npm from '../javascript/npm.js';
import * as hs from '../haskell/hackage.js';
import { repoOf } from '../haskell/hackage.js';
import { tagFor, githubOf } from '../shared/repo.js';
import { untar } from '../shared/untar.js';
import { byVersion } from '../shared/lens.js';
import { rank, score, mark } from '../shared/fuzzy.js';
import { registry as crates } from '../rust/crates.js';
import { registry as pypi } from '../python/pypi.js';
import { registry as goproxy } from '../go/goproxy.js';
import { registry as gems } from '../ruby/gems.js';
import { registry as maven } from '../java/catalog.js';
import { registry as kotlin } from '../kotlin/catalog.js';
import { registry as scala } from '../scala/catalog.js';
import { registry as opam } from '../ocaml/opam.js';
import { registry as hex } from '../elixir/hex.js';
import { registry as clojars } from '../clojure/clojars.js';
import { registry as packagist } from '../php/packagist.js';
import { registry as nuget } from '../csharp/nuget.js';
import { registry as catalog } from '../c/catalog.js';
import { registry as shellCat } from '../shell/catalog.js';
import { registry as smlCat } from '../sml/catalog.js';
import { registry as luaCat } from '../lua/catalog.js';
import { registry as zigCat } from '../zig/catalog.js';
import { registry as swiftCat } from '../swift/catalog.js';
import { registry as nixCat } from '../nix/catalog.js';
import { registry as clCat } from '../commonlisp/catalog.js';
import { registry as schemeCat } from '../scheme/catalog.js';
import { registry as leanCat } from '../lean/catalog.js';
import { registry as agdaCat } from '../agda/catalog.js';
import { registry as rocqCat } from '../rocq/catalog.js';
import { registry as asmCat } from '../asm/catalog.js';

// a browser names itself; node does not, and crates.io refuses a request
// that says nothing about who is asking
const bare = globalThis.fetch;
globalThis.fetch = (url, opts = {}) => bare(url, { ...opts, headers: { 'User-Agent': 'code-lens-test (https://github.com/ailrk/code-lens)', ...(opts.headers || {}) } });

// only these registries: node test/live.mjs rust python …  (none: all)
const only = new Set(process.argv.slice(2));
const want = k => !only.size || only.has(k);

let failed = 0;
const check = (what, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? '  · ' + detail : ''}`); if (!ok) failed++; };
const step = async (what, f) => { try { await f(); } catch (err) { check(what, false, err.message); } };
const say = () => {};

// a source's files, read: how many, and that a wanted one has text
async function readSome(source, want) {
  const f = source.files.find(f => want.test(f.path));
  return { count: source.files.length, text: f ? await f.read() : null, path: f && f.path };
}

/* ---- the pieces, offline ---- */

check('byVersion', ['1.0.0-rc.1', '2.10.0', '1.0.0', '2.9.1'].sort(byVersion).join(' ') === '2.10.0 2.9.1 1.0.0 1.0.0-rc.1');
check('tagFor v-prefix', tagFor(['v1.2.0', 'v1.1.0'], 'x', '1.2.0') === 'v1.2.0');
check('tagFor named', tagFor(['aeson-2.2.3.0', 'text-2.2.3.0'], 'aeson', '2.2.3.0') === 'aeson-2.2.3.0');
check('tagFor trailing .0', tagFor(['5.3'], 'lens', '5.3.0') === null || tagFor(['5.3'], 'lens', '5.3.0') === '5.3');
check('tagFor none', tagFor(['1.0', '2.0'], 'x', '1.5') === null);
check('repoOf', JSON.stringify(repoOf('source-repository head\n  type: git\n  location: https://github.com/a/b.git\n  subdir: pkg/\n'))
  === JSON.stringify({ owner: 'a', repo: 'b', sub: 'pkg' }));
check('parseRoute npm scoped', JSON.stringify(npm.parseRoute('@babel/core@7.24.0')) === JSON.stringify({ name: '@babel/core', version: '7.24.0' }));
check('parseRoute hackage', hs.parseRoute('hackage/aeson@2.2.3.0').version === '2.2.3.0' && hs.parseRoute('stackage/lts-22.0/aeson').snap === 'lts-22.0');
{
  // a two-file ustar archive: one plain name, one through its prefix field
  const block = (name, body, prefix = '') => {
    const h = new Uint8Array(512), enc = new TextEncoder();
    h.set(enc.encode(name), 0); h.set(enc.encode(body.length.toString(8).padStart(11, '0')), 124); h[156] = 48; h.set(enc.encode(prefix), 345);
    const d = new Uint8Array(Math.ceil(body.length / 512) * 512); d.set(enc.encode(body));
    return [h, d];
  };
  const parts = [...block('package/a.js', 'one'), ...block('b.js', 'two', 'package/deep'), new Uint8Array(1024)];
  const buf = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((o, p) => (buf.set(p, o), o + p.length), 0);
  const got = untar(buf).map(e => e.path + '=' + new TextDecoder().decode(e.bytes)).join(' ');
  check('untar', got === 'package/a.js=one package/deep/b.js=two', got);
}

{
  const top = q => rank(q, ['optparse-applicative', 'optional-args', 'parsec', 'megaparsec', 'react-dom', 'react', 'aeson', 'aeson-pretty'])[0]?.item;
  check('fuzzy optapp', top('optapp') === 'optparse-applicative', top('optapp'));
  check('fuzzy exact first', top('aeson') === 'aeson' && top('react') === 'react', top('aeson') + ' ' + top('react'));
  check('fuzzy rdom', top('rdom') === 'react-dom', top('rdom'));
  check('fuzzy no match', score('xyz', 'aeson') === null);
  check('fuzzy mark', mark('react-dom', score('rdom', 'react-dom').at) === '<mark>r</mark>eact-<mark>dom</mark>', mark('react-dom', score('rdom', 'react-dom').at));
}

/* ---- npm ---- */
if (want('javascript')) {

await step('npm search', async () => {
  const found = await npm.search('express');
  check('npm search', found.length > 0 && found.some(p => p.name === 'express'), `${found.length} found`);
});
await step('npm versions', async () => {
  const v = await npm.versionsOf('left-pad');
  check('npm versions', v.includes('1.3.0') && v[0] !== '0.0.0', v.slice(0, 3).join(', '));
});
await step('npm open left-pad@1.3.0', async () => {
  const s = await npm.fromNpm({ name: 'left-pad', version: '1.3.0' }, say);
  const r = await readSome(s, /^index\.js$/);
  check('npm open left-pad@1.3.0', s.title === 'left-pad@1.3.0' && r.text && r.text.includes('leftPad'), `${r.count} files`);
});
await step('npm open @babel/helper-plugin-utils', async () => {
  const s = await npm.fromNpm({ name: '@babel/helper-plugin-utils', version: '' }, say);
  check('npm open @babel/helper-plugin-utils (scoped, latest)', s.files.some(f => f.path === 'package.json'), `${s.title}, ${s.files.length} files`);
});
await step('npm missing', async () => {
  try { await npm.fromNpm({ name: 'no-such-package-zz9-plural-z-alpha', version: '' }, say); check('npm missing', false); }
  catch (err) { check('npm missing package says so', /no package/.test(err.message), err.message); }
});

}

/* ---- Hackage and Stackage ---- */
if (want('haskell')) {

await step('hoogle', async () => {
  const found = await hs.hoogle('aeson');
  check('hoogle search', found[0] && found[0].name === 'aeson' && found[0].what.length > 0, found.slice(0, 3).map(p => p.name).join(', '));
});
await step('hackage versions', async () => {
  const v = await hs.versionsOf('aeson');
  check('hackage versions', v.includes('2.2.3.0'), `${v.length}, newest ${v[0]}`);
});
await step('stackage snapshot', async () => {
  const p = await hs.snapshot('lts-22.43');
  check('stackage snapshot', p.size > 2000 && p.has('aeson'), `${p.size} packages, aeson ${p.get('aeson')}`);
});
await step('hackage names', async () => {
  const t = Date.now(), names = await hs.allNames();
  const top = rank('optapp', names, x => x, 5);
  check('hackage names, fuzzy', names.length > 15000 && top.some(r => r.item === 'optparse-applicative'), `${names.length} names; optapp → ${top.map(r => r.item).join(', ')}; ${Date.now() - t} ms`);
  const t2 = performance.now(); rank('aeson', names, x => x, 5000);
  check('fuzzy over all of Hackage is quick', performance.now() - t2 < 150, `${(performance.now() - t2).toFixed(0)} ms`);
});
await step('stackage snapshot list', async () => {
  const names = await hs.snapshotNames();
  check('stackage snapshot list', names.length > 3 && /^lts-/.test(names[0]) && names.some(n => n.startsWith('nightly-')), names.slice(0, 3).join(', '));
});
for (const [route, want] of [
  ['hackage/aeson@2.2.3.0', /^src\/Data\/Aeson\.hs$/],          // tag 2.2.3.0
  ['hackage/megaparsec', /^Text\/Megaparsec\.hs$/],              // newest
  ['stackage/lts-22.43/optparse-applicative', /Options\/Applicative\.hs$/],
  ['hackage/servant-server', /servant-server\.cabal$/],          // a repository of many packages
]) {
  await step('open ' + route, async () => {
    const s = await hs.fromHaskell(hs.parseRoute(route), say);
    const r = await readSome(s, want);
    check('open ' + route, r.text != null && r.text.length > 0, `${s.title}, ${r.count} files, ${r.path}${s.notes.length ? ' · ' + s.notes.join(' ') : ''}`);
  });
}

}

/* ---- the registries made with shared/site.js: search, then open a package ---- */

// [key, registry, query that must find name, route to open, a file it must have]
const sites = [
  ['rust', crates, 'serde', 'serde', 'anyhow@1.0.86', /^src\/lib\.rs$/],
  ['python', pypi, null, null, 'attrs@24.2.0', /attr\/_make\.py$/],
  ['python-wheel', pypi, null, null, 'six', /six\.py$/],
  ['go', goproxy, null, null, 'github.com/gorilla/mux@v1.8.1', /^mux\.go$/],
  ['ruby', gems, null, null, 'rack@3.1.8', /lib\/rack\.rb$/],
  ['java', maven, null, null, 'com.google.code.gson:gson@2.11.0', /Gson\.java$/],
  ['kotlin', kotlin, null, null, 'com.github.ajalt.clikt:clikt@5.0.3', /\.kt$/],
  ['scala', scala, null, null, 'com.github.scopt:scopt_3@4.1.0', /\.scala$/],
  ['ocaml', opam, null, null, 'cmdliner@1.3.0', /cmdliner\.ml$/],
  ['elixir', hex, 'jason', 'jason', 'jason@1.4.4', /lib\/jason\.ex$/],
  ['clojure', clojars, 'compojure', 'compojure', 'compojure@1.7.1', /compojure\/core\.clj$/],
  ['php', packagist, 'monolog', 'monolog/monolog', 'monolog/monolog@3.7.0', /src\/Monolog\/Logger\.php$/],
  ['csharp', nuget, 'Newtonsoft.Json', 'Newtonsoft.Json', 'Newtonsoft.Json@13.0.3', /JsonConvert\.cs$/],
  ['c', catalog, null, null, 'madler/zlib@v1.3.1', /^deflate\.c$/],
  ['c-sub', catalog, null, null, 'torvalds/linux@v6.12:kernel/sched', /^core\.c$/],
  ['shell', shellCat, null, null, 'kward/shunit2', /^shunit2$/],
  ['sml', smlCat, null, null, 'diku-dk/smlpkg:src', /\.sml$/],
  ['lua', luaCat, null, null, 'rxi/json.lua', /^json\.lua$/],
  ['zig', zigCat, null, null, 'Hejsil/zig-clap', /^clap\.zig$/],
  ['swift', swiftCat, null, null, 'apple/swift-algorithms:Sources', /Chunked\.swift$/],
  ['nix', nixCat, null, null, 'numtide/flake-utils', /^default\.nix$/],
  ['commonlisp', clCat, null, null, 'edicl/cl-ppcre', /^api\.lisp$/],
  ['scheme', schemeCat, null, null, 'michaelballantyne/faster-minikanren', /\.scm$/],
  ['lean', leanCat, null, null, 'leanprover/lean4-cli', /\.lean$/],
  ['agda', agdaCat, null, null, 'gallais/generic-syntax:src', /\.agda$/],
  ['rocq', rocqCat, null, null, 'uwplse/verdi', /\.v$/],
  ['asm', asmCat, null, null, 'nanochess/bootOS', /\.asm$/],
];
for (const [key, r, q, name, route, file] of sites) {
  if (!want(key.replace(/-.*/, ''))) continue;
  if (q) await step(`${key} search`, async () => {
    const found = await r.remote(q);
    check(`${key} search ${q}`, found.some(i => i.name === name), found.slice(0, 3).map(i => i.name).join(', '));
  });
  await step(`${key} open ${route}`, async () => {
    const spec = r.route.parse(route);
    if (!spec) { check(`${key} parse ${route}`, false); return; }
    const s = await r.route.open(spec, say);
    const f = s.files.find(f => file.test(f.path));
    const text = f ? await f.read() : null;
    check(`${key} open ${route}`, text != null && text.length > 0, `${s.title}, ${s.files.length} files, ${f ? f.path : 'no ' + file}${s.notes.length ? ' · ' + s.notes.join(' ') : ''}`);
  });
}
if (want('ruby')) await step('ruby exact', async () => { const it = await gems.exact('sinatra'); check('ruby exact lookup', !!(it && it.version), it && it.version); });
if (want('java')) await step('java exact', async () => { const it = await maven.exact('com.squareup.okhttp3:okhttp'); check('maven exact lookup', !!(it && it.version), it && it.version); });
if (want('python')) await step('python exact', async () => { const it = await pypi.exact('requests'); check('pypi exact lookup', !!(it && it.version && it.what), it && `${it.version} ${it.what}`); });
if (want('go')) await step('go versions', async () => { const v = await goproxy.versions('github.com/gorilla/mux'); check('go versions', v.some(x => x.label === 'v1.8.1'), v.slice(0, 3).map(x => x.label).join(', ')); });
if (want('ocaml')) await step('opam names', async () => { const n = await opam.names(); check('opam names', n.length > 3000 && n.includes('lwt'), `${n.length} names`); });

// every catalog entry's link reads back as the same repository, ref and directory
for (const [key, r] of [['c', catalog], ...Object.entries({ shell: shellCat, sml: smlCat, lua: luaCat, zig: zigCat, swift: swiftCat, nix: nixCat, commonlisp: clCat, scheme: schemeCat, lean: leanCat, agda: agdaCat, rocq: rocqCat, asm: asmCat })]) {
  if (!want(key)) continue;
  const bad = r.catalog.filter(i => { const p = r.route.parse(i.href); return !p || `${p.owner}/${p.repo}${p.ref ? '@' + p.ref : ''}${p.sub ? ':' + p.sub : ''}` !== i.href; });
  check(`${key} catalog links`, !bad.length, bad.length ? bad.map(i => i.href).join(', ') : `${r.catalog.length} entries`);
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
