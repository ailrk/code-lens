// The npm page: a search box, its answers, the packages opened lately, and
// a package opened in lopan (npm.js finds it).
//
//   #react            the latest version
//   #react@18.2.0     that version
//   #@babel/core@7.24.0
//
// npm's own search is asked as you type (it is fuzzy enough on its side:
// there are millions of names, too many to match here); its order is kept,
// a name that is exactly the query goes first, and the letters that match
// are marked.

import { $, esc, open, onSearch, versionList } from '../shared/lens.js';
import { score, mark } from '../shared/fuzzy.js';
import { remember, showRecents } from '../shared/recent.js';
import { parseRoute, fromNpm, search as find, versionsOf } from './npm.js';

const SITE = 'npm';

/* ---- the first page ---- */

function showHome(error) {
  $('map').hidden = true; $('progress').hidden = true; $('home').hidden = false;
  $('error').hidden = !error; $('error').textContent = error || '';
  document.title = 'npm · code-lens';
  idle();
}

// with nothing typed: the packages opened lately, and the intro
function idle() {
  const empty = !$('q').value.trim();
  $('intro').hidden = $('hint').hidden = !empty;
  if (empty) { $('results').innerHTML = ''; showRecents(SITE, $('recent')); }
  else $('recent').hidden = true;
}

const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const ago = d => {
  const days = (Date.now() - new Date(d)) / 86400000;
  if (!(days >= 0)) return '';
  if (days < 1) return 'today';
  if (days < 45) return Math.round(days) + ' days ago';
  if (days < 540) return Math.round(days / 30) + ' months ago';
  return Math.round(days / 365) + ' years ago';
};

async function search(q, current) {
  if (!q) { idle(); $('error').hidden = true; return; }
  try {
    const found = await find(q);
    if (!current()) return;
    idle();
    $('error').hidden = true;
    // the exact name first, then the names the query fuzzy-matches, then the rest: npm's order within each
    const low = q.toLowerCase();
    const tier = p => p.name.toLowerCase() === low ? 0 : score(q, p.name) ? 1 : 2;
    found.forEach((p, i) => { p.i = i; p.tier = tier(p); });
    found.sort((a, b) => a.tier - b.tier || a.i - b.i);
    $('results').innerHTML = (found.length ? `<li class="count">${found.length === 30 ? 'The first 30 packages found' : found.length + ' packages found'}</li>` : '')
      + found.map(p => {
        const s = score(q, p.name);
        return `<li><div class="row">
        <a class="open" href="#${esc(p.name)}@${esc(p.version)}"><b>${mark(p.name, s ? s.at : [])}</b>
          <span class="what">${esc(p.what)}</span>
          ${(p.keywords || []).slice(0, 6).map(k => `<span class="kw">${esc(k)}</span>`).join('')}
          <span class="meta">${p.publisher ? `<strong>${esc(p.publisher)}</strong> published ` : ''}${esc(p.version)}${p.date ? ' • ' + ago(p.date) : ''}${p.weekly ? ' • ' + count(p.weekly) + ' downloads a week' : ''}</span></a>
        <button class="more" data-name="${esc(p.name)}">versions</button></div></li>`;
      }).join('') || '<li class="none">Nothing on npm matches that.</li>';
  } catch (err) { if (current()) { $('error').hidden = false; $('error').textContent = err.message; } }
}

// the versions of one package, newest first, under its row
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
    versionList(box, (await versionsOf(name)).map(v => ({ label: v, href: `${name}@${v}` })));
  } catch (err) { box.textContent = err.message; }
});

/* ---- where to go ---- */

let opened = false;
function route() {
  const r = decodeURIComponent(location.hash.slice(1));
  if (opened) { location.reload(); return; }        // lopan runs once in a page
  if (!r) { showHome(); return; }
  const spec = parseRoute(r);
  if (!spec) { showHome(`"${r}" does not look like an npm package.`); return; }
  opened = true;
  $('home').hidden = true;
  open(say => fromNpm(spec, say), msg => { opened = false; showHome(msg); }, source => remember(SITE, r, source.title), 'on npm');
}

onSearch($('q'), search, 150);
addEventListener('hashchange', route);
route();
