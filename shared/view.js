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
// source.doc: { url, label, urlFor? } | { html: async (page) => text, label, pageOf?, api? } | null
// Beside it, unless it is one already, a tab with the API made from the
// source (shared/apidoc.js). shared/link.js links each to the map; the pill
// in the tabs' bar says what the link did last.

import { $, esc } from './lens.js';
import { linkDoc, isDecl, placesNow as placesOf } from './link.js';
import { apiDoc } from './apidoc.js';

const KEY = 'lens-view';
// the doc's share of the width; 0.42 was the old default, saved by anyone who changed the mode, so it is moved too
const RATIO = 0.32;
const saved = () => { try { const v = { mode: 'split', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; if (!v.ratio || v.ratio === 0.42) v.ratio = RATIO; return v; } catch { return { mode: 'split', ratio: RATIO }; } };
const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* no storage */ } };

let pending = 0;
// lopan follows its canvas on the next window resize
const relayout = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };

export function makeView(source, origin) {
  const m = $('map');
  const main = source.doc || null;
  const api = main && main.api ? null : apiDoc(source, { name: source.title, ...(main && main.header ? { style: main.header.style } : {}) });
  const tabs = [main && { key: 'main', doc: main, label: main.label || 'Docs', title: main.url ? `${main.label}, its own page` : '' },
    api && { key: 'api', doc: api, label: 'API', title: 'Every declaration, from the source' }].filter(Boolean);
  m.innerHTML = `
<div id="bar">
  <a id="back" href="#" title="Another package">&larr;</a>
  <span id="title"></span>
  <a id="origin" target="_blank" rel="noopener" hidden>${esc(origin || 'its page')} &nearr;</a>
  <span id="note" hidden></span>
  <span class="grow"></span>
  <span class="views" role="group" aria-label="View">
    <button type="button" data-mode="split" title="The documentation beside the map">Docs and map</button>
    <button type="button" data-mode="map" title="The map alone">Map only</button>
  </span>
</div>
<div id="panes">
  <section id="doc">
    <div id="docbar">
      <span class="doctabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" data-tab="${t.key}" title="${esc(t.title)}">${esc(t.label)}</button>`).join('')}</span>
      <span id="link" data-tone="wait" role="status" aria-live="polite"><i></i><span class="t"></span><button type="button" hidden></button></span>
    </div>
    ${tabs.map(t => `<iframe id="frame-${t.key}" class="docframe" title="${esc(t.label)}" referrerpolicy="no-referrer" hidden></iframe>`).join('')}
  </section>
  <div id="split" role="separator" aria-orientation="vertical" aria-label="Move the divider" tabindex="0"></div>
  <section id="lopanpane"><canvas id="canvas" tabindex="-1" oncontextmenu="event.preventDefault()"></canvas></section>
</div>`;

  const view = saved();
  const apply = () => {
    m.dataset.mode = view.mode === 'split' ? 'split' : 'map';
    m.style.setProperty('--doc', `${Math.round(view.ratio * 1000) / 10}%`);
    for (const b of m.querySelectorAll('.views button')) b.setAttribute('aria-pressed', String(b.dataset.mode === m.dataset.mode));
    relayout();
  };
  // a narrow window starts with the map alone
  if (innerWidth < 760) view.mode = 'map';
  apply();

  /* ---- the tabs, and the pill that says what the link did ---- */

  let active = tabs.find(t => t.key === view.tab) || tabs[0];
  let lastSel = null, lastResult = null;
  const pill = $('link'), pillText = pill.querySelector('.t'), pillAct = pill.querySelector('button');
  const code = n => `<code>${esc(n)}</code>`;
  const say = (tone, html, act) => {
    pill.dataset.tone = tone;
    pillText.innerHTML = html;
    pillAct.hidden = !act;
    if (act) { pillAct.textContent = act.label; pillAct.onclick = act.run; }
  };
  const toApi = api && { label: 'See API', run: () => choose(tabs.find(t => t.key === 'api')) };
  const where = () => active.doc.label || 'docs';
  // what the pill says: the last thing that happened, else what the link is
  function status(r) {
    if (r) lastResult = r;
    r = lastResult;
    const shown = m.dataset.mode === 'split';
    const base = active.linked.baseline();
    if (!r || r.state === 'quiet' || !shown) {
      if (base === 'wait') return say('wait', 'Waiting for the map');
      if (base === 'old') return say('off', 'This lopan can\u2019t link to the docs');
      if (base === 'off') return say('off', 'Not linked to the map', toApi);
      return say('ok', base === 'follows' ? 'Follows the map' : 'Linked to the map');
    }
    const f = api && isDecl(lastSel) ? api.facts(lastSel, placesOf()) : null, undocumented = !!f && !f.doc;
    const nodoc = act => say('warn', `${code(r.name)} <span class="sep">·</span> no doc comment`, act);
    switch (r.state) {
      case 'sent': return say('go', `${code(r.name)} shown on the map`);
      case 'nodoc': return nodoc();
      case 'here': case 'url': case 'file':
        if (undocumented) return nodoc(active.key === 'api' ? null : toApi);
        return r.echo ? say('go', `${code(r.name)} shown on the map`) : say('ok', `${code(r.name)} from the map`);
      case 'missing': return undocumented ? nodoc() : say('off', `${code(r.name)} isn’t in the ${esc(where())}`, active.key === 'api' ? null : toApi);
      case 'url-none': return say(undocumented ? 'warn' : 'off', `${code(r.name)} isn\u2019t on ${esc(where())}${undocumented ? ' <span class="sep">·</span> no doc comment' : ''}`, toApi);
    }
  }

  for (const t of tabs) {
    t.frame = $('frame-' + t.key);
    // made here from untrusted text: no scripts of its own (this page reads
    // it, to link it to the map: shared/link.js); links open a new tab
    if (!t.doc.url) t.frame.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    t.linked = linkDoc(t.doc, t.frame, { isShown: () => m.dataset.mode === 'split' && active === t, report: r => { if (active === t) status(r); },
      facts: sel => api && api.facts(sel, placesOf()) });
  }

  async function show() {
    for (const t of tabs) {
      t.frame.hidden = t !== active;
      m.querySelector(`[data-tab="${t.key}"]`).setAttribute('aria-selected', String(t === active));
    }
    if (m.dataset.mode !== 'split') return;
    try { await active.linked.refresh(); }
    catch (err) { active.frame.srcdoc = `<p style="font:14px system-ui;color:#888;padding:20px">The documentation could not be shown: ${esc(err.message)}</p>`; }
    lastResult = null;
    status(lastSel ? await active.linked.follow(lastSel) : null);
  }
  function choose(t) {
    if (!t || t === active) return;
    active = t; view.tab = t.key; save(view);
    show();
  }
  m.querySelector('.doctabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) choose(tabs.find(t => t.key === b.dataset.tab)); });
  m.querySelector('.doctabs').classList.toggle('single', tabs.length < 2);
  status(null);
  show();

  addEventListener('lopan-select', async e => {
    lastSel = e.detail && e.detail.id ? e.detail : null;
    if (!lastSel || m.dataset.mode !== 'split') return;
    status(await active.linked.follow(lastSel));
  });

  for (const b of m.querySelectorAll('.views button')) b.addEventListener('click', () => {
    view.mode = b.dataset.mode; save(view); apply();
    if (view.mode === 'split') show();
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
