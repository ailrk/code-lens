// The documentation and the map, linked both ways, through what lopan's
// web build gives its page (lopan's wasm/app_wasm.c):
//
//   Module.lopanTell('focus', place)   the map shows a place
//   'lopan-places'                     every place on the map, in its memory
//   'lopan-select'                     what is selected on the map
//
// Documentation made here (a README, the API pages) is in a frame of this
// page's origin, with no scripts of its own, so this page reads it: a name
// in it that the map has is a link to the map, a declaration knows its
// place (data-place), and a place selected on the map scrolls the
// documentation to it. A registry's own page (docs.rs, Hackage, javadoc.io)
// cannot be read from here: the map only steers it, with doc.urlFor
// giving the page of a place.
//
// doc: { url, urlFor? } | { html(page, places), pageOf?(sel, places), needsPlaces? }
// What each step came to goes to report({ state, name }), for the page to say.

const FLASH = 'lens-flash', CURRENT = 'lens-current';
const NAME = /^[A-Za-z_][\w']*$/;

/* ---- the places on the map, read once for every doc ---- */

let places = null, placesText = '';
const subs = new Set();
globalThis.addEventListener?.('lopan-places', () => {   // (not in node, where test/ imports the sites)
  let text = '';
  try { text = Module.FS.readFile('/tmp/lopan-places', { encoding: 'utf8' }); } catch { return; }
  if (!text || text === placesText) return;
  placesText = text;
  const list = [], byName = new Map(), files = new Set();
  for (const line of text.split('\n')) {
    const [id, kind, name, line0, line1] = line.split('\t');
    if (!id) continue;
    const hash = id.indexOf('#'), path = hash < 0 ? id : id.slice(0, hash), member = hash < 0 ? '' : id.slice(hash + 1);
    const dot = member.lastIndexOf('.');
    list.push({ id, kind, name, line0: +line0, line1: +line1, path, parent: dot > 0 ? `${path}#${member.slice(0, dot)}` : path });
    if (kind === 'file') { files.add(id); continue; }
    if (kind === 'dir' || kind === 'text' || !name || name[0] === '@' || !NAME.test(name)) continue;
    const at = byName.get(name) || [];
    at.push({ id, kind, line: +line0 });
    byName.set(name, at);
  }
  // a name's best place first: the shallowest definition
  for (const at of byName.values()) at.sort((a, b) => a.id.split(/[#.]/).length - b.id.split(/[#.]/).length || a.id.length - b.id.length);
  places = { list, byName, files, count: list.length };
  for (const f of subs) f();
});
export const placesNow = () => places;
// a lopan too old to talk to the page (no Module.lopanTell): the places never come
let unlinked = false;
globalThis.addEventListener?.('lopan-unlinked', () => { unlinked = true; for (const f of subs) f(); });

// what a place is called, to a reader
export const nameOf = sel => !sel ? '' : sel.id.includes('#') ? sel.id.slice(sel.id.indexOf('#') + 1).replace(/~\d+/g, '') : sel.id;
export const isDecl = sel => !!sel && !/^(file|dir|text)$/.test(sel.kind || '') && !nameOf(sel).includes('@');

export function linkDoc(doc, frame, { isShown, report, facts = () => null }) {
  const own = !doc.url;
  let quietUntil = 0;                       // the map's answer to our own click is not followed back
  let page = null, shownWith;               // the page of a doc made here that is shown, and the places it was made with
  let current = null;                       // the element the map's selection is

  const tell = (place, name) => {
    if (!place || !window.Module || !Module.lopanTell) return false;
    quietUntil = Date.now() + 1200;
    Module.lopanTell('focus', place, '', 'docs');
    report({ state: 'sent', name: name || place.replace(/^[^#]*#/, '') });
    return true;
  };

  /* ---- a doc made here: read, and made to answer clicks ---- */

  const docOf = () => { try { return frame.contentDocument; } catch { return null; } };

  // names in code that the map has become links to it; done again when the places come
  function decorate() {
    const d = docOf();
    if (!d || !d.body || !places) return;
    if (!d.getElementById('lens-link-style')) {
      const st = d.createElement('style');
      st.id = 'lens-link-style';
      st.textContent = `.lens-name { cursor: pointer; text-decoration: underline dotted color-mix(in srgb, currentColor 45%, transparent); text-underline-offset: 3px; }
.lens-name:hover { text-decoration-style: solid; background: color-mix(in srgb, #3b82f6 10%, transparent); border-radius: 2px; }
[data-place] .goto, .lens-file { cursor: pointer; }
[data-place] .goto:hover::after { content: "show on map \\2197"; font: 500 11px system-ui, sans-serif; color: #3b82f6; margin-left: 8px; white-space: nowrap; }
[data-place] .goto:hover .where { display: none; }
.${CURRENT} { border-left-color: #3b82f6 !important; background: linear-gradient(90deg, color-mix(in srgb, #3b82f6 7%, transparent), transparent 60%); }
.${CURRENT}.nodoc { border-left-color: #d79b1a !important; background: linear-gradient(90deg, color-mix(in srgb, #d79b1a 9%, transparent), transparent 60%); }
.${FLASH} { animation: lens-flash 1.6s ease-out; border-radius: 3px; }
@keyframes lens-flash { 0%, 30% { background-color: #ffe58a; box-shadow: 0 0 0 3px #ffe58a; } 100% { box-shadow: 0 0 0 3px transparent; } }`;
      d.head.appendChild(st);
    }
    const known = w => places.byName.has(w) && w.length > 2;
    // inline code: the whole of it a name (f, f(), a.b.f, a::f) or a file
    for (const c of d.querySelectorAll('code:not(pre code):not([data-lens])')) {
      c.dataset.lens = '1';
      if (c.closest('.goto, a, .lens-name')) continue;
      const t = c.textContent.trim();
      const path = t.replace(/^\.?\//, '');
      if (places.files.has(path)) { c.classList.add('lens-name'); c.dataset.file = path; c.title = 'Show it on the map'; continue; }
      const m = /^(?:[\w']+(?:\.|::|#|->))*([A-Za-z_][\w']*)(?:\(\)|!)?$/.exec(t);
      if (m && known(m[1])) { c.classList.add('lens-name'); c.dataset.name = m[1]; c.title = 'Show it on the map'; }
    }
    // code blocks: each name the map has, a link
    for (const pre of d.querySelectorAll('pre:not([data-lens])')) {
      pre.dataset.lens = '1';
      if (pre.classList.contains('sig')) continue;      // a declaration's own signature
      const walk = d.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
      const texts = [];
      while (walk.nextNode()) texts.push(walk.currentNode);
      for (const node of texts) {
        const parts = node.textContent.split(/([A-Za-z_][\w']*)/);
        if (!parts.some((p, i) => i % 2 && known(p))) continue;
        const frag = d.createDocumentFragment();
        parts.forEach((p, i) => {
          if (i % 2 && known(p)) { const s = d.createElement('span'); s.className = 'lens-name'; s.dataset.name = p; s.textContent = p; frag.appendChild(s); }
          else if (p) frag.appendChild(d.createTextNode(p));
        });
        node.replaceWith(frag);
      }
    }
    // links to the package's own files
    for (const a of d.querySelectorAll('a[href]:not([data-lens])')) {
      a.dataset.lens = '1';
      const href = a.getAttribute('href');
      if (/^([a-z]+:|\/\/|#)/i.test(href)) continue;
      const path = href.replace(/[?#].*$/, '').replace(/^\.?\//, '').replace(/\/$/, '');
      if (places.files.has(path) || [...places.files].some(f => f.startsWith(path + '/'))) { a.dataset.file = path; a.classList.add('lens-file'); a.title = 'Show it on the map'; }
    }
  }

  async function show(p) {
    const with_ = places || (unlinked ? 'unlinked' : null);
    if (p === page && frame.srcdoc && (!doc.needsPlaces || shownWith === with_)) return;
    page = p; shownWith = with_; current = null;
    const html = await doc.html(p, places, { unlinked });
    const loaded = new Promise(r => frame.addEventListener('load', r, { once: true }));
    frame.srcdoc = html;
    await loaded;
  }

  function hook() {
    const d = docOf();
    if (!d || d.lensHooked) return;
    d.lensHooked = true;
    d.addEventListener('click', e => {
      const t = e.target.closest ? e.target : e.target.parentElement;
      if (!t) return;
      const go = (place, name) => { if (tell(place, name)) { e.preventDefault(); e.stopPropagation(); } };
      const pg = t.closest('[data-page]');
      if (pg) { e.preventDefault(); show(pg.dataset.page).then(() => docOf().scrollingElement.scrollTo(0, 0)); return; }
      const goto = t.closest('.goto');
      const decl = goto && goto.closest('[data-place]');
      if (decl) { mark(decl); return go(decl.dataset.place, (goto.querySelector('.name, b') || goto).textContent.trim()); }
      const named = t.closest('.lens-name');
      if (named) {
        if (named.dataset.file) return go(named.dataset.file, named.dataset.file);
        // the same name again: its next place
        const at = places && places.byName.get(named.dataset.name);
        if (!at) return;
        const i = named.dataset.turn ? (+named.dataset.turn + 1) % at.length : 0;
        named.dataset.turn = i;
        return go(at[i].id, named.dataset.name + (at.length > 1 ? ` (${i + 1} of ${at.length})` : ''));
      }
      const file = t.closest('a[data-file]');
      if (file) return go(file.dataset.file, file.dataset.file);
      // an anchor in the page: there, not a new tab
      const a = t.closest('a[href^="#"]');
      if (a) {
        const to = d.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
        if (to) { e.preventDefault(); to.scrollIntoView({ block: 'start', behavior: 'smooth' }); flash(to); }
      }
    }, true);
  }

  function flash(el) {
    el.classList.remove(FLASH);
    void el.offsetWidth;
    el.classList.add(FLASH);
  }

  function mark(el) {
    if (current && current !== el) current.classList.remove(CURRENT);
    current = el;
    if (el) el.classList.add(CURRENT);
  }

  /* ---- the map's selection, followed by the documentation ---- */

  // → { state: here | nodoc | file | missing | quiet | url | url-none, name }
  async function follow(sel) {
    const name = nameOf(sel);
    if (!sel || !sel.id) return null;
    const echo = Date.now() < quietUntil;
    if (!own) {
      const u = doc.urlFor && doc.urlFor(sel, facts(sel));
      if (u && u !== frame.dataset.at) { frame.dataset.at = u; frame.src = u; }
      return { state: u ? 'url' : !doc.urlFor ? 'quiet' : isDecl(sel) ? 'url-none' : 'quiet', name };
    }
    const p = doc.pageOf ? doc.pageOf(sel, places) : null;
    if (!echo && p != null && p !== page) await show(p);
    const d = docOf();
    if (!d || !d.body) return null;
    // a declaration of the place: itself, else the innermost one around it, else the first in it
    let best = d.querySelector(`[data-id="${CSS.escape(sel.id)}"]`);
    if (!best && sel.line0 && sel.kind !== 'text') {
      let around = null, inside = null;
      for (const el of d.querySelectorAll('[data-path]')) {
        if (el.dataset.path !== sel.path) continue;
        const line = +el.dataset.line, line1 = +el.dataset.line1 || line;
        if (line <= sel.line0 && sel.line0 <= line1 && (!around || line >= +around.dataset.line)) around = el;
        if (line >= sel.line0 && line <= sel.line1 && (!inside || line < +inside.dataset.line)) inside = el;
      }
      best = sel.kind === 'file' ? null : around || inside;
    }
    if (best) {
      mark(best);
      if (!echo) { best.scrollIntoView({ block: 'start', behavior: 'smooth' }); flash(best); }
      return { echo, state: best.classList.contains('nodoc') ? 'nodoc' : 'here', name: best.dataset.id && best.dataset.id !== sel.id ? `${name} (in ${nameOf({ id: best.dataset.id })})` : name };
    }
    mark(null);
    const hits = [...d.querySelectorAll('.lens-name')].filter(e => sel.kind === 'file' ? e.dataset.file === sel.id : e.dataset.name === sel.name);
    if (hits.length) {
      if (!echo) { hits[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); hits.slice(0, 20).forEach(flash); }
      return { echo, state: sel.kind === 'file' ? 'file' : 'here', name };
    }
    if (sel.kind === 'file' && p != null) { if (!echo) d.scrollingElement.scrollTo({ top: 0, behavior: 'smooth' }); return { state: 'file', name }; }
    return { state: isDecl(sel) ? 'missing' : 'quiet', name };
  }

  // what the link is, before anything is selected
  const baseline = () => !own ? (doc.urlFor ? 'follows' : 'off') : places ? 'ready' : unlinked ? 'old' : 'wait';

  if (own) frame.addEventListener('load', () => { hook(); decorate(); });
  subs.add(async () => {
    if (own && doc.needsPlaces && page != null && isShown()) await show(page);
    decorate();
    report(null);
  });
  // shown: the page it had, made again if the places came since
  const refresh = () => own ? show(page ?? '') : (frame.src ? null : (frame.src = doc.url));
  return { show, refresh, follow, baseline, own };
}
