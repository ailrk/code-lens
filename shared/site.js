// A language's page, made from what its registry module says: the header
// with the search box, the packages opened lately, what the search finds,
// and a package opened in lopan. Each language directory has an index.html
// (its stylesheet), a registry module, and a main.js that calls site().
//
// The registry module gives (all but route optional):
//
//   site, title, caption (HTML), placeholder, intro { title, text (HTML) },
//   hints [[label, route]], note (HTML), details (HTML), token (show the
//   GitHub token field), origin (the words on the link to its page)
//
//   names()          every package name, matched here on every key
//   big              names is too long for the page: matched in a worker
//   remote(q)        the registry's own search: [item]
//   exact(q)         one package looked up by its exact name: item or null
//   describe(names)  what some of the names found are: Map name -> text
//   item(name)       an item for a name from names()
//   catalog          [item] shown, grouped, while nothing is typed (and searched;
//                    with remote, its matches come first)
//   remoteMin        the shortest query remote is asked (a / always is)
//   versions(name)   [{ label, href }]
//   route            { parse(r) -> spec | null, open(spec, say) -> source, bad }
//
//   an item: { name, href, version, what, meta (HTML), tags: [text], group }

import { $, esc, open, onSearch, versionList } from './lens.js';
import { rank, score, mark } from './fuzzy.js';
import { remember, showRecents } from './recent.js';
import { useToken } from './repo.js';

const SHOWN = 40;

function shell(r) {
  document.body.innerHTML = `
<header id="top"><div class="inner">
  <a class="caption" href="../" title="code-lens: every language">${r.caption}</a>
  <form class="search" role="search" onsubmit="event.preventDefault()">
    <input id="q" type="search" placeholder="${esc(r.placeholder || 'Search packages')}" aria-label="${esc(r.placeholder || 'Search packages')}" autocomplete="off" spellcheck="false" autofocus>
    <button type="submit">Search</button>
  </form>
</div></header>
<main id="home">
  <div class="intro" id="intro"><h1>${esc(r.intro.title)}</h1><p>${r.intro.text}</p></div>
  <p id="error" role="alert" hidden></p>
  <p id="status" hidden></p>
  <section id="recent" hidden></section>
  <ul id="results"></ul>
  <div id="hint">
    ${r.hints ? `<p class="hint">Try ${r.hints.map(([l, h]) => `<a href="#${esc(h)}">${esc(l)}</a>`).join(', ')}.${r.note ? ' ' + r.note : ''}</p>` : ''}
    ${r.catalog ? '<div id="catalog"></div>' : ''}
    ${r.details || r.token ? `<details><summary>Where the code comes from</summary>${r.details || ''}
      ${r.token ? `<p>GitHub allows 60 anonymous requests an hour from one address. A token (no scopes needed) lifts that; it is kept in this browser only.</p>
      <p><input id="token" type="password" placeholder="GitHub token (optional)" autocomplete="off" spellcheck="false"></p>` : ''}</details>` : ''}
  </div>
</main>
<div id="progress" hidden><div class="box"><div id="stage"></div><div class="bar"><div id="fill"></div></div><div id="detail"></div></div></div>
<div id="map" hidden></div>`;
}

export function site(r) {
  shell(r);
  const home = `${r.title} · code-lens`;
  const status = t => { $('status').hidden = !t; $('status').textContent = t || ''; };
  const fail = t => { $('error').hidden = !t; $('error').textContent = t || ''; };

  const row = (it, at) => `<li data-name="${esc(it.name)}"><div class="row">
    <a class="open" href="#${esc(it.href)}"><b>${mark(it.name, at || [])}</b>${it.version ? `<span class="ver">${esc(it.version)}</span>` : ''}
      <span class="what">${esc(it.what || '')}</span>
      ${(it.tags || []).slice(0, 6).map(k => `<span class="kw">${esc(k)}</span>`).join('')}
      ${it.meta ? `<span class="meta">${it.meta}</span>` : ''}</a>
    ${r.versions ? `<button class="more" data-name="${esc(it.name)}">versions</button>` : ''}</div></li>`;
  const draw = (items, total, words) => {
    $('results').innerHTML = items.length
      ? `<li class="count"><div>${items.length < total ? `The best ${items.length} of ${total} matches` : `${total} match${total === 1 ? '' : 'es'}`}${words ? ' ' + words : ''}</div></li>`
        + items.map(([it, at]) => row(it, at)).join('')
      : `<li class="none"><div class="row">Nothing ${esc(words || '')} matches that.</div></li>`;
  };

  // the catalog, grouped, while nothing is typed
  if (r.catalog) {
    const groups = [...new Set(r.catalog.map(i => i.group))];
    $('catalog').innerHTML = groups.map(g => `<section class="group"><h2>${esc(g)}</h2><ul class="cards">${
      r.catalog.filter(i => i.group === g).map(i => `<li><a href="#${esc(i.href)}"><b>${esc(i.name)}</b>${i.version ? `<span class="ver">${esc(i.version)}</span>` : ''}
        <span class="what">${esc(i.what || '')}</span>${(i.tags || []).length ? `<span class="tags">${i.tags.map(t => `<span class="kw">${esc(t)}</span>`).join('')}</span>` : ''}</a></li>`).join('')
    }</ul></section>`).join('');
  }

  function idle() {
    const empty = !$('q').value.trim();
    $('intro').hidden = $('hint').hidden = !empty;
    if (empty) { $('results').innerHTML = ''; status(''); showRecents(r.site, $('recent')); }
    else $('recent').hidden = true;
  }
  function showHome(error) {
    $('map').hidden = true; $('progress').hidden = true; $('home').hidden = false;
    fail(error); document.title = home; idle();
    if (r.names) names();
  }

  /* ---- the names, and a worker for a long list ---- */
  let list = null, loading = null, worker = null, asked = 0;
  const waiting = new Map();
  function names() {
    if (!loading) loading = (async () => {
      if (r.big) status('Fetching the list of every package (once; it is kept in this browser)…');
      try {
        list = await r.names();
        if (r.big) {
          worker = new Worker(new URL('./fuzzy-worker.js', import.meta.url), { type: 'module' });
          worker.onmessage = ({ data }) => { const f = waiting.get(data.id); if (f) { waiting.delete(data.id); f(data); } };
          worker.postMessage({ names: list });
        }
        status('');
        now();
      } catch (err) { status(''); list = null; if (!r.remote && !r.exact) fail(err.message); }
    })();
    return loading;
  }
  const rankAll = q => worker
    ? new Promise(ok => { const id = ++asked; waiting.set(id, ok); worker.postMessage({ q, id, limit: SHOWN }); })
    : Promise.resolve((() => { const all = rank(q, list, x => x, 5000); return { total: all.length, found: all.slice(0, SHOWN).map(o => ({ item: o.item, at: o.at })) }; })());

  const described = new Map();
  const fill = () => {
    for (const li of $('results').children) {
      const w = described.get(li.dataset.name), el = li.querySelector('.what');
      if (w && el && !el.textContent) el.textContent = w;
    }
  };

  // the catalog, by name and tags (the marks fall on the name); failing that, words in what it is
  const inCatalog = q => {
    let found = rank(q, r.catalog, i => `${i.name} ${(i.tags || []).join(' ')}`, SHOWN);
    if (!found.length) found = r.catalog.filter(i => (i.what || '').toLowerCase().includes(q.toLowerCase())).map(item => ({ item, at: [] }));
    return found.map(f => [f.item, f.at]);
  };
  const repoOf = href => href.split(/[@:]/)[0].toLowerCase();

  /* ---- the search: here at once, the registry a moment later ---- */
  let shownExact = null;
  async function local(q, current) {
    if (!q) { idle(); fail(''); return; }
    idle();
    if (r.catalog) {
      const found = inCatalog(q);
      if (found.length || !r.remote) draw(found, found.length, 'in the catalog');
      return;
    }
    if (!r.names) return;
    if (!list) { await names(); if (!current() || !list) return; }
    const { found, total } = await rankAll(q);
    if (!current()) return;
    const items = found.map(f => [{ ...r.item(f.item), what: described.get(f.item) || '' }, f.at]);
    if (shownExact && shownExact.q === q && !items.some(([it]) => it.name === shownExact.it.name)) items.unshift([shownExact.it, []]);
    draw(items, Math.max(total, items.length), r.where);
    fail('');
  }
  async function later(q, current) {
    if (!q) return;
    try {
      if (r.remote && !(r.remoteMin && q.length < r.remoteMin && !q.includes('/'))) {
        const found = await r.remote(q);
        if (!current()) return;
        const low = q.toLowerCase();
        const tier = it => it.name.toLowerCase() === low ? 0 : score(q, it.name) ? 1 : 2;
        found.forEach((it, i) => { it._i = i; it._t = tier(it); });
        found.sort((a, b) => a._t - b._t || a._i - b._i);
        idle();
        let items = found.map(it => { const s = score(q, it.name); return [it, s ? s.at : []]; });
        if (r.catalog) {
          // the catalog's matches first, then what else the registry found
          const cat = inCatalog(q), had = new Set(cat.map(([it]) => repoOf(it.href)));
          items = [...cat, ...items.filter(([it]) => it.pasted || !had.has(repoOf(it.href)))];
        }
        draw(items, items.length, r.where);
        fail('');
        return;
      }
      if (r.exact) {
        const it = await r.exact(q).catch(() => null);
        if (!current()) return;
        shownExact = it ? { q, it } : null;
        const at = it ? (score(q, it.name) || {}).at || [] : [];
        const has = it && [...$('results').querySelectorAll('li[data-name]')].some(li => li.dataset.name === it.name);
        if (it && !has) {
          // on top of what was found here, or alone when nothing was
          const count = $('results').querySelector('.count');
          if (count) count.insertAdjacentHTML('afterend', row(it, at));
          else { idle(); draw([[it, at]], 1, r.where); }
        } else if (!it && !r.names && !r.catalog) draw([], 0, r.where);
      }
      if (r.describe) {
        const shown = [...$('results').querySelectorAll('li[data-name]')].map(li => li.dataset.name).filter(n => !described.has(n)).slice(0, 12);
        if (shown.length) { const m = await r.describe(shown, q); for (const [k, v] of m) described.set(k, v); if (current()) fill(); }
      }
    } catch (err) { if (current()) fail(err.message); }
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
      versionList(box, await r.versions(name));
    } catch (err) { box.textContent = err.message; }
  });

  const now = onSearch($('q'), local, 0);
  // a search of GitHub (ten a minute) waits for a pause in the typing
  onSearch($('q'), later, r.remote ? (r.catalog ? 600 : 160) : 280);
  if (r.token) {
    const token = () => { try { return localStorage.getItem('lens-github-token') || ''; } catch { return ''; } };
    useToken(token);
    $('token').value = token();
    $('token').addEventListener('change', () => { try { localStorage.setItem('lens-github-token', $('token').value.trim()); } catch {} });
  }

  /* ---- where to go ---- */
  let opened = false;
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (opened) { location.reload(); return; }        // lopan runs once in a page
    if (!h) { showHome(); return; }
    const spec = r.route.parse(h);
    if (!spec) { showHome(`"${h}" is not a package here${r.route.bad ? ': ' + r.route.bad : '.'}`); return; }
    opened = true;
    $('home').hidden = true;
    open(say => r.route.open(spec, say), msg => { opened = false; showHome(msg); }, source => remember(r.site, h, source.title), r.origin);
  }
  addEventListener('hashchange', route);
  route();
}
