// The Haskell page: Hackage or a Stackage snapshot to search, the answers,
// the packages opened lately, and a package opened in lopan (hackage.js
// finds it and says where from). The page takes the look of the repository
// chosen (haskell.css).
//
//   #hackage/aeson            the newest version
//   #hackage/aeson@2.2.3.0    that version
//   #stackage/lts-22.0/aeson  the version in that snapshot
//
// The search is fuzzy and runs here on every key: over every name on
// Hackage (allNames), or over the snapshot's packages. Hoogle is asked a
// moment later for what each package is, and stands in for the name list
// when GitHub would not give it.

import { $, esc, open, onSearch } from '../shared/lens.js';
import { rank, mark } from '../shared/fuzzy.js';
import { remember, showRecents } from '../shared/recent.js';
import { snapshotNames, snapshot, hoogle, allNames, versionsOf, fromHaskell, parseRoute, useToken } from './hackage.js';

const SITE = 'haskell';
const SHOWN = 40;

let from = document.documentElement.dataset.theme === 'stackage' ? 'stackage' : 'hackage';
const synopsis = new Map();         // name -> what it is, as Hoogle said (this page's life)
let names = null;                   // every name on Hackage, once GitHub gave it
let namesFailed = false;

const LOOK = {
  hackage: { caption: 'code-lens :: [Package]', headline: 'Read a Haskell package as a map',
    blurb: 'Search every package on Hackage, pick one, and lopan draws its code in your browser, down to every function and what calls it. Not affiliated with Hackage.' },
  stackage: { caption: 'code-lens · Stackage', headline: 'Read a snapshot’s packages as maps',
    blurb: 'Pick a Stackage snapshot, search its packages, and lopan draws the code of the version in that snapshot, in your browser. Not affiliated with Stackage.' },
};

/* ---- the first page ---- */

function showHome(error) {
  $('map').hidden = true; $('progress').hidden = true; $('home').hidden = false;
  $('error').hidden = !error; $('error').textContent = error || '';
  document.title = 'Haskell · code-lens';
  if (from === 'hackage') loadNames();
  idle();
}

function idle() {
  const empty = !$('q').value.trim();
  $('intro').hidden = $('hint').hidden = !empty;
  if (empty) { $('results').innerHTML = ''; showRecents(SITE, $('recent')); }
  else $('recent').hidden = true;
}

function showFrom() {
  document.documentElement.dataset.theme = from;
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-pressed', String(b.dataset.from === from));
  $('snap').hidden = from !== 'stackage';
  $('caption').textContent = LOOK[from].caption;
  $('headline').textContent = LOOK[from].headline;
  $('blurb').textContent = LOOK[from].blurb;
  $('q').placeholder = from === 'stackage' ? 'Search this snapshot' : 'Search packages';
  if (from === 'stackage' && !$('snap').options.length) fillSnapshots();
  if (from === 'hackage' && !$('home').hidden && !location.hash.slice(1)) loadNames();
}

async function fillSnapshots() {
  let list;
  try { list = await snapshotNames(); }
  catch (err) { list = ['lts-22.43']; $('error').hidden = false; $('error').textContent = err.message; }
  let last = ''; try { last = localStorage.getItem('lens-haskell-snap') || ''; } catch {}
  $('snap').innerHTML = list.map(n => `<option${n === last ? ' selected' : ''}>${esc(n)}</option>`).join('');
  now();
}

// the names, fetched once (and kept a day): the search waits for them only the first time
let loading = null;
function loadNames() {
  if (!loading) loading = allNames().then(l => { names = l; now(); }, () => { namesFailed = true; });
  return loading;
}

const row = (name, at, version, href) => `<li data-name="${esc(name)}"><div class="row">
  <a class="open" href="#${esc(href)}"><b>${mark(name, at)}</b>${version ? `<span class="ver">${esc(version)}</span>` : ''}
    <span class="what">${esc(synopsis.get(name) || '')}</span></a>
  <button class="more" data-name="${esc(name)}">versions</button></div></li>`;

function draw(found, total, what, href, version = () => '') {
  $('results').innerHTML = found.length
    ? `<li class="count"><div>${found.length < total ? `The best ${found.length} of ${total} matches` : `${total} match${total === 1 ? '' : 'es'}`} ${what}</div></li>`
      + found.map(f => row(f.item, f.at, version(f.item), href(f.item))).join('')
    : `<li class="none"><div class="row">Nothing ${what} matches that.</div></li>`;
}

// on every key: matched here, at once
async function local(q, current) {
  if (!q) { idle(); $('error').hidden = true; return; }
  idle();
  try {
    if (from === 'hackage') {
      if (!names) {
        if (namesFailed) return;                    // Hoogle answers instead (remote)
        $('results').innerHTML = '<li class="none"><div class="row">Fetching the list of Hackage packages…</div></li>';
        await loadNames();
        if (!current() || !names) return;
      }
      const all = rank(q, names, x => x, 5000);
      draw(all.slice(0, SHOWN), all.length, 'on Hackage', n => `hackage/${n}`);
    } else {
      const snap = $('snap').value;
      if (!snap) return;
      const packages = await snapshot(snap);
      if (!current()) return;
      const all = rank(q, [...packages.keys()], x => x, 5000);
      draw(all.slice(0, SHOWN), all.length, 'in ' + snap, n => `stackage/${snap}/${n}`, n => packages.get(n));
    }
    $('error').hidden = true;
  } catch (err) { if (current()) { $('error').hidden = false; $('error').textContent = err.message; } }
}

// a moment later: what each one is, from Hoogle (and the answers themselves, without the name list)
async function remote(q, current) {
  if (!q) return;
  // Hoogle matches words, not scattered letters: ask it too about the best
  // names here ("optapp" finds nothing; "optparse-applicative" does)
  const shown = [...$('results').querySelectorAll('li[data-name]')].slice(0, 3).map(li => li.dataset.name)
    .filter(n => !n.toLowerCase().includes(q.toLowerCase()));
  let found;
  try {
    const all = await Promise.all([hoogle(q), ...shown.map(n => hoogle(n).catch(() => []))]);
    found = all[0];
    for (const more of all.slice(1)) for (const p of more) if (p.what) synopsis.set(p.name, p.what);
  } catch (err) {
    if (current() && from === 'hackage' && !names) { $('error').hidden = false; $('error').textContent = err.message; }
    return;
  }
  if (!current() || q !== $('q').value.trim()) return;
  for (const p of found) if (p.what) synopsis.set(p.name, p.what);
  if (from === 'hackage' && !names) {
    const ranked = rank(q, found.map(p => p.name), x => x, SHOWN);
    const rest = found.map(p => p.name).filter(n => !ranked.some(r => r.item === n)).map(item => ({ item, at: [] }));
    draw([...ranked, ...rest], ranked.length + rest.length, 'on Hackage (from Hoogle)', n => `hackage/${n}`);
    return;
  }
  for (const li of $('results').children) {
    const what = synopsis.get(li.dataset.name), el = li.querySelector('.what');
    if (what && el && !el.textContent) el.textContent = what;
  }
}

// the versions of one package on Hackage, newest first, under its row
$('results').addEventListener('click', async e => {
  const b = e.target.closest('.more');
  if (!b) return;
  const li = b.closest('li'), name = b.dataset.name;
  const had = li.querySelector('.versions');
  if (had) { had.remove(); return; }
  const box = document.createElement('div');
  box.className = 'versions'; box.textContent = 'Looking up the versions…';
  li.appendChild(box);
  try {
    const versions = await versionsOf(name);
    // as Hackage lists them: newest first, the newest in bold; in Stackage, the snapshot's version marked
    let pinned = '';
    if (from === 'stackage' && $('snap').value) pinned = (await snapshot($('snap').value)).get(name) || '';
    const shown = versions.slice(0, 80);
    box.innerHTML = `<span class="label">Versions</span> ` + shown.map((v, i) =>
      `<a href="#hackage/${esc(name)}@${esc(v)}"${i === 0 ? ' class="newest"' : ''}${v === pinned ? ' class="pinned" title="The version in ' + esc($('snap').value) + '"' : ''}>${esc(v)}</a>`).join(', ')
      + (versions.length > shown.length ? `, and ${versions.length - shown.length} older` : '');
  } catch (err) { box.textContent = err.message; }
});

const now = onSearch($('q'), local, 0);
const later = onSearch($('q'), remote, 250);
const again = () => { now(); later(); };
for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => {
  from = b.dataset.from;
  try { localStorage.setItem('lens-haskell-from', from); } catch {}
  showFrom(); again();
});
$('snap').addEventListener('change', () => { try { localStorage.setItem('lens-haskell-snap', $('snap').value); } catch {} again(); });
const token = () => { try { return localStorage.getItem('lens-github-token') || ''; } catch { return ''; } };
useToken(token);
$('token').value = token();
$('token').addEventListener('change', () => { try { localStorage.setItem('lens-github-token', $('token').value.trim()); } catch {} });

/* ---- where to go ---- */

let opened = false;
function route() {
  const r = decodeURIComponent(location.hash.slice(1));
  if (opened) { location.reload(); return; }        // lopan runs once in a page
  if (!r) { showHome(); return; }
  const spec = parseRoute(r);
  if (!spec) { showHome(`"${r}" is not a package here: write hackage/aeson, hackage/aeson@2.2.3.0 or stackage/lts-22.0/aeson.`); return; }
  opened = true;
  $('home').hidden = true;
  open(say => fromHaskell(spec, say), msg => { opened = false; showHome(msg); }, source => remember(SITE, r, source.title), spec.from === 'stackage' ? 'on Stackage' : 'on Hackage');
}

showFrom();
addEventListener('hashchange', route);
route();
