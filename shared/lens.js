// What every site here shares: the loading screen, and lopan itself (the
// desktop program compiled to WebAssembly, in ../lopan/) started on a set
// of files.
//
// A site finds a package and hands over a source:
//   { name, title, link, notes: [text], files: [{ path, size, read }] }
// where read() gives the text, or null for a file not worth showing as text.
// The files are written into lopan's in-memory file system and opened by its
// main(), as the program would open a directory. lopan runs once per page:
// another package is another page load.

import { makeView } from './view.js';

export const $ = id => document.getElementById(id);
export const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// an error whose message is meant for the reader, as it is
export class LensError extends Error {}

// lopan, shared by every language's page: one directory up
const lopanAt = () => new URL('../lopan/', location.href.replace(/[#?].*$/, '')).href;

export function progress(stage, part, detail) {
  $('progress').hidden = false;
  $('stage').textContent = stage;
  if (part != null) $('fill').style.width = Math.round(part * 100) + '%';
  $('detail').textContent = detail || '';
}

// a fetch that fails with words: what was being asked for, and why it failed
export async function get(url, what, options) {
  let res;
  try { res = await fetch(url, options); } catch { throw new LensError(`${what}: the network request failed. Are you online?`); }
  if (res.status === 404) throw Object.assign(new LensError(`${what}: not found.`), { status: 404 });
  if (res.status === 403 || res.status === 429) throw Object.assign(new LensError(`${what}: refused (${res.status}), most likely a rate limit.`), { status: res.status });
  if (!res.ok) throw Object.assign(new LensError(`${what}: the server answered ${res.status}.`), { status: res.status });
  return res;
}

// Something kept for a while in the browser, so a reload asks nobody again.
// Only lists live here (versions, snapshots, names), never code: a package's
// files are in lopan's memory and go with the page. Each entry is under
// lens-cache: and says when it was made; whenever one is written, entries
// older than a week go, and when the store is full, all of them go and
// the write is tried once more. So it cannot pile up.
const CACHE = 'lens-cache:', WEEK = 7 * 86400000;

function sweep(store, all) {
  for (let i = store.length - 1; i >= 0; i--) {
    const k = store.key(i);
    if (!k || !k.startsWith(CACHE)) continue;
    let old = all;
    if (!old) try { old = Date.now() - JSON.parse(store.getItem(k)).at > WEEK; } catch { old = true; }
    if (old) store.removeItem(k);
  }
}

export async function kept(key, ms, make, store = globalThis.sessionStorage) {
  key = CACHE + key;
  try {
    const k = JSON.parse(store.getItem(key) || 'null');
    if (k && Date.now() - k.at < ms) return k.value;
  } catch { /* no storage, or not ours */ }
  const value = await make();
  try {
    const text = JSON.stringify({ at: Date.now(), value });
    sweep(store, false);
    try { store.setItem(key, text); } catch { sweep(store, true); store.setItem(key, text); }
  } catch { /* too big even alone, or no storage: asked again next time */ }
  return value;
}

// versions, newest first: 2.10.0 after 2.9.1, and 1.0.0 after 1.0.0-rc.1
export function byVersion(a, b) {
  const [am, ap = ''] = a.split(/-(.*)/s), [bm, bp = ''] = b.split(/-(.*)/s);
  const x = am.split('.'), y = bm.split('.');
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (parseInt(y[i], 10) || 0) - (parseInt(x[i], 10) || 0);
    if (d) return d;
  }
  if (!ap !== !bp) return ap ? 1 : -1;
  return bp.localeCompare(ap, undefined, { numeric: true });
}

let build = '';     // ?v=HASH of lopan's files (lopan/lopan.version), so a cached lopan.js never meets a newer lopan.wasm

function runLopan(source, texts, fail) {
  const wantsCjk = /^(zh|ja|ko)/i.test(navigator.language || '');
  let cjkFont = Promise.resolve(null);
  const dir = '/work/' + (source.name || 'package').replace(/[^\w.-]/g, '_');
  source.dir = dir;                                   // lopan's copy, which the API pages read (shared/apidoc.js)
  window.Module = {
    canvas: $('canvas'),
    noInitialRun: true,
    locateFile: f => lopanAt() + f + build,
    preRun: [() => {
      const ENV = Module.ENV;
      ENV.LOPAN_HOME = '/lang';
      ENV.HOME = '/home/web';
      ENV.XDG_CACHE_HOME = '/home/web/.cache';
      ENV.XDG_STATE_HOME = '/home/web/.state';
      ENV.XDG_CONFIG_HOME = '/home/web/.config';
      ENV.LANG = (navigator.language || 'en').replace('-', '_') + '.UTF-8';
      if (location.search.includes('log')) ENV.LOPAN_DEBUG = '1';
    }],
    onRuntimeInitialized: async () => {
      const FS = Module.FS;
      const cjk = await cjkFont;
      if (cjk) FS.writeFile('/lang/fonts/fallback.ttc', new Uint8Array(cjk));
      // the grammars of the languages the package has, and no others: each is a
      // module of its own (lopan/grammars/NAME.so), which lopan-ts opens as
      // /lang/NAME.so (lang/frontends says which language is whose)
      const byExt = {}, frontends = FS.readFile('/lang/frontends', { encoding: 'utf8' }).split('\n');
      const grammarOf = line => { const w = line.trim().split(/\s+/), at = w.indexOf('lopan-ts'); return w[0] && !w[0].startsWith('#') && at > 0 ? w[at + 1] : ''; };
      for (const line of frontends) { const g = grammarOf(line); if (g) byExt[line.trim().split(/\s+/)[0]] = g; }
      const want = new Set(), failed = new Set();
      for (const f of source.files) { const m = /\.([^./]+)$/.exec(f.path); if (m && byExt[m[1]]) want.add(byExt[m[1]]); }
      if (want.size) progress('Fetching the grammars', 0.91, [...want].join(', '));
      await Promise.all([...want].map(g => new Promise(done => {
        FS.createPreloadedFile('/lang', g + '.so', lopanAt() + 'grammars/' + g + '.so' + build, true, false, done,
                               () => { console.warn('lopan: no grammar for ' + g + ': its files show as text'); failed.add(g); done(); });
      })));
      // a grammar that would not load is not lopan's to open (it would ask for
      // it by URL, and wait for ever): its languages are left out, as text
      if (failed.size) FS.writeFile('/lang/frontends', frontends.filter(l => !failed.has(grammarOf(l))).join('\n'));
      progress('Mapping', 0.92, `${texts.filter(t => t != null).length} files`);
      source.files.forEach((f, i) => {
        const path = dir + '/' + f.path;
        FS.mkdirTree(path.slice(0, path.lastIndexOf('/')));
        FS.writeFile(path, texts[i] != null ? texts[i] : '');
      });
      // the map shown, so its canvas has a size when lopan makes its window
      $('map').hidden = false;
      $('canvas').focus();
      setTimeout(() => {
        Module.callMain([dir]);
        $('progress').hidden = true;
        // lopan installs lopanTell as it starts; without it, it never tells the page its places
        setTimeout(() => { if (!Module.lopanTell) window.dispatchEvent(new Event('lopan-unlinked')); }, 3000);
      }, 30);
    },
    print: t => console.log(t),
    printErr: t => console.warn(t),
  };
  fetch(lopanAt() + 'lopan.version', { cache: 'no-store' })
    .then(r => r.ok ? r.text() : '').catch(() => '')
    .then(v => {
      build = v.trim() ? '?v=' + v.trim() : '';
      if (wantsCjk) cjkFont = fetch(lopanAt() + 'fallback.ttc' + build).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
      const s = document.createElement('script');
      s.src = lopanAt() + 'lopan.js' + build;
      s.onerror = () => fail('lopan itself is missing from this site (lopan/lopan.js). Build the site with `nix build`, or run `nix run .#dev`.');
      document.body.appendChild(s);
    });
}

// Find the package, read its files, start lopan. getSource(say) resolves to
// a source; say(stage, part, detail) reports on the way. A failure goes to
// fail(message), with the page as it was before; found(source), once the
// package is found, is where a site remembers it.
// origin names the registry on the link to the package's page.
export async function open(getSource, fail, found = () => {}, origin = '') {
  try {
    progress('Looking for the package', 0);
    const source = await getSource((stage, part, detail) => progress(stage, part == null ? 0 : part * 0.5, detail));
    if (!source.files.length) throw new LensError('There are no files to map in that package.');
    found(source);
    makeView(source, origin);
    $('title').textContent = source.title;
    document.title = source.title + ' · code-lens';
    if (source.link) { $('origin').href = source.link; $('origin').hidden = false; }
    if (source.notes && source.notes.length) { $('note').textContent = source.notes.join(' '); $('note').hidden = false; }
    const texts = new Array(source.files.length);
    let done = 0, next = 0;
    const worker = async () => {
      while (next < source.files.length) {
        const i = next++;
        try { texts[i] = await source.files[i].read(); } catch { texts[i] = null; }
        done++;
        progress('Reading the files', 0.5 + 0.4 * done / source.files.length, `${done} of ${source.files.length}  ·  ${source.files[i].path}`);
      }
    };
    await Promise.all(Array.from({ length: 12 }, worker));
    progress('Starting lopan', 0.9);
    runLopan(source, texts, fail);
  } catch (err) {
    $('progress').hidden = true;
    fail(err instanceof LensError || err.constructor.name === 'SourceError' ? err.message : 'Something went wrong: ' + err.message);
  }
}

// a search box that asks as you type, and drops answers that come back late
export function onSearch(input, run, wait = 220) {
  let timer = 0, turn = 0;
  const go = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { const mine = ++turn; run(input.value.trim(), () => mine === turn); }, wait);
  };
  input.addEventListener('input', go);
  return go;
}

// A package's versions ([{ label, href }], newest first) drawn into box:
// the releases, the newest marked; pre-releases (1.0.0-rc.1, 4.5.0-canary…)
// behind a button, since some packages publish hundreds of them.
const PRE = /[-+](alpha|beta|rc|pre|dev|canary|next|nightly|insiders|experimental|snapshot)|-\d|^0\.0\.0-|-[a-z]/i;
export function versionList(box, versions) {
  if (!versions.length) { box.textContent = 'No versions found.'; return; }
  const releases = versions.filter(v => !PRE.test(v.label));
  const pre = versions.length - releases.length;
  const draw = all => {
    const list = all || !releases.length ? versions : releases;
    const shown = list.slice(0, 60);
    box.innerHTML = shown.map((v, i) => `<a href="#${esc(v.href)}"${i === 0 ? ' class="newest"' : ''}>${esc(v.label)}</a>`).join(' ')
      + (list.length > shown.length ? ` <span class="older">and ${list.length - shown.length} older</span>` : '')
      + (pre && releases.length ? ` <button type="button" class="pre">${all ? 'releases only' : `${pre} pre-release${pre === 1 ? '' : 's'}`}</button>` : '');
    const b = box.querySelector('.pre');
    if (b) b.addEventListener('click', e => { e.stopPropagation(); draw(!all); });
  };
  draw(false);
}
