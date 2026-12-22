// The packages opened lately on one site, newest first: what the first page
// shows while the search box is empty. Kept in localStorage, a dozen at most.

import { esc } from './lens.js';

const MAX = 12;
const key = site => 'lens-recent:' + site;

export function recents(site) {
  try { const l = JSON.parse(localStorage.getItem(key(site)) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; }
}
function save(site, list) { try { localStorage.setItem(key(site), JSON.stringify(list.slice(0, MAX))); } catch { /* no storage */ } }

export function remember(site, route, title) {
  save(site, [{ route, title, at: Date.now() }, ...recents(site).filter(r => r.route !== route)]);
}
export function forget(site, route) {
  save(site, route ? recents(site).filter(r => r.route !== route) : []);
}

const ago = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 90) return 'just now';
  if (s < 3600) return Math.round(s / 60) + ' min ago';
  if (s < 86400 * 1.5) return Math.round(s / 3600) + ' h ago';
  if (s < 86400 * 45) return Math.round(s / 86400) + ' days ago';
  return new Date(t).toLocaleDateString();
};

// the list, drawn into el (hidden when there is nothing in it); its buttons forget
export function showRecents(site, el) {
  const list = recents(site);
  el.hidden = !list.length;
  if (!list.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="head"><span>Recently opened</span><button type="button" class="link" data-forget="">clear</button></div><ul>`
    + list.map(r => `<li><a href="#${esc(r.route)}"><b>${esc(r.title)}</b></a><span class="when">${ago(r.at)}</span>
        <button type="button" class="x" data-forget="${esc(r.route)}" title="Remove from the list" aria-label="Remove ${esc(r.title)}">&times;</button></li>`).join('')
    + '</ul>';
  if (!el.dataset.wired) {
    el.dataset.wired = '1';
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-forget]');
      if (!b) return;
      forget(site, b.dataset.forget);
      showRecents(site, el);
    });
  }
}
