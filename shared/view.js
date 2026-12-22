// A package opened: its documentation and lopan's map side by side, or the
// map alone. The documentation is the registry's own page in a frame where
// the registry allows it (Hackage, Stackage), or a page made here (npm's
// README, rendered in a sandboxed frame). Which view, and where the divider
// is, are remembered.
//
// lopan draws in the canvas in its pane. SDL sizes its window from the
// canvas's CSS size (a canvas the page sizes is not made to fill the
// document), and looks again on every window resize: so whenever the panes
// change, a resize is sent.
//
// source.doc: { url, label, urlFor? } | { html: async (page) => text, label, pageOf? } | null
// (shared/link.js links it to the map, both ways)

import { $, esc } from './lens.js';
import { linkDoc } from './link.js';

const KEY = 'lens-view';
const saved = () => { try { return { mode: 'split', ratio: 0.42, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { mode: 'split', ratio: 0.42 }; } };
const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* no storage */ } };

let pending = 0;
// lopan follows its canvas on the next window resize
const relayout = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };

export function makeView(source, origin) {
  const m = $('map');
  const doc = source.doc || null;
  m.innerHTML = `
<div id="bar">
  <a id="back" href="#" title="Another package">&larr;</a>
  <span id="title"></span>
  <a id="origin" target="_blank" rel="noopener" hidden>${esc(origin || 'its page')} &nearr;</a>
  <span id="note" hidden></span>
  <span class="grow"></span>
  ${doc ? `<span class="views" role="group" aria-label="View">
    <button type="button" data-mode="split" title="The documentation beside the map">${esc(doc.label || 'Docs')} and map</button>
    <button type="button" data-mode="map" title="The map alone">Map only</button>
  </span>` : ''}
</div>
<div id="panes">
  ${doc ? `<section id="doc"><iframe id="docframe" title="${esc(doc.label || 'Documentation')}" referrerpolicy="no-referrer"></iframe></section>
  <div id="split" role="separator" aria-orientation="vertical" aria-label="Move the divider" tabindex="0"></div>` : ''}
  <section id="lopanpane"><canvas id="canvas" tabindex="-1" oncontextmenu="event.preventDefault()"></canvas></section>
</div>`;

  const view = saved();
  const apply = () => {
    const split = !!doc && view.mode === 'split';
    m.dataset.mode = split ? 'split' : 'map';
    m.style.setProperty('--doc', `${Math.round(view.ratio * 1000) / 10}%`);
    for (const b of m.querySelectorAll('.views button')) b.setAttribute('aria-pressed', String(b.dataset.mode === m.dataset.mode));
    relayout();
  };
  // a narrow window starts with the map alone
  if (innerWidth < 760) view.mode = 'map';
  apply();
  if (!doc) return;

  // the documentation, loaded once it is first shown
  const f = $('docframe');
  const linked = linkDoc(doc, f, () => m.dataset.mode === 'split');
  let loaded = false;
  const load = async () => {
    if (loaded) return;
    loaded = true;
    if (doc.url) { f.src = doc.url; return; }
    // made here from untrusted text: no scripts of its own (this page reads it,
    // to link it to the map: shared/link.js); links open a new tab
    f.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    try { await linked.show(''); }
    catch (err) { f.srcdoc = `<p style="font:14px system-ui;color:#888;padding:20px">The documentation could not be shown: ${esc(err.message)}</p>`; }
  };
  if (m.dataset.mode === 'split') load();

  for (const b of m.querySelectorAll('.views button')) b.addEventListener('click', () => {
    view.mode = b.dataset.mode; save(view); apply();
    if (view.mode === 'split') load();
    $('canvas').focus();
  });

  // the divider: dragged, or moved with the arrow keys
  const split = $('split');
  split.addEventListener('pointerdown', e => {
    e.preventDefault();
    split.setPointerCapture(e.pointerId);
    m.classList.add('dragging');            // frames and the canvas would take the pointer
    const box = $('panes').getBoundingClientRect();
    const move = ev => { view.ratio = Math.min(0.8, Math.max(0.15, (ev.clientX - box.left) / box.width)); apply(); };
    const up = () => { split.removeEventListener('pointermove', move); m.classList.remove('dragging'); save(view); relayout(); };
    split.addEventListener('pointermove', move);
    split.addEventListener('pointerup', up, { once: true });
    split.addEventListener('pointercancel', up, { once: true });
  });
  split.addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' ? -0.03 : e.key === 'ArrowRight' ? 0.03 : 0;
    if (!d) return;
    e.preventDefault();
    view.ratio = Math.min(0.8, Math.max(0.15, view.ratio + d)); save(view); apply();
  });
}
