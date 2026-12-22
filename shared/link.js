// The documentation and the map, linked both ways, through what lopan's
// web build gives its page (lopan's wasm/app_wasm.c):
//
//   Module.lopanTell('focus', place)   the map shows a place
//   'lopan-places'                     every place on the map, in its memory
//   'lopan-select'                     what is selected on the map
//
// Documentation made here (a README, Go's API pages) is in a frame of this
// page's origin, with no scripts of its own, so this page reads it: a name
// in it that the map has is a link to the map, a declaration knows its
// place (data-place="path:line"), and a place selected on the map scrolls
// the documentation to it. A registry's own page (docs.rs, Hackage,
// javadoc.io) cannot be read from here: the map only steers it, with
// doc.urlFor(selection) giving the page of a place.
//
// doc: { url, urlFor? } | { html(page), pageOf?(selection) }

const FLASH = 'lens-flash';
const NAME = /^[A-Za-z_][\w']*$/;

export function linkDoc(doc, frame, isShown) {
  const tell = (place, text) => {
    if (!place || !window.Module || !Module.lopanTell) return false;
    quietUntil = Date.now() + 1200;
    Module.lopanTell('focus', place, text || '', 'docs');
    return true;
  };
  let quietUntil = 0;                       // the map's answer to our own click is not followed back
  let places = null;                        // { byName: Map(name → [place]), files: Set(path) }
  let page = '';                            // the page of a doc made here that is shown

  const readPlaces = () => {
    let text = '';
    try { text = Module.FS.readFile('/tmp/lopan-places', { encoding: 'utf8' }); } catch { return; }
    const byName = new Map(), files = new Set();
    for (const line of text.split('\n')) {
      const [id, kind, name, line0] = line.split('\t');
      if (!id) continue;
      if (kind === 'file') { files.add(id); continue; }
      if (kind === 'dir' || !name || name[0] === '@' || !NAME.test(name)) continue;
      const list = byName.get(name) || [];
      list.push({ id, kind, line: +line0 });
      byName.set(name, list);
    }
    // a name's best place first: the shallowest definition
    for (const list of byName.values()) list.sort((a, b) => a.id.split(/[#.]/).length - b.id.split(/[#.]/).length || a.id.length - b.id.length);
    places = { byName, files };
  };

  /* ---- a doc made here: read, and made to answer clicks ---- */

  const own = !doc.url;
  const docOf = () => { try { return frame.contentDocument; } catch { return null; } };

  // names in code that the map has become links to it; done again when the places come
  function decorate() {
    const d = docOf();
    if (!d || !d.body || !places) return;
    if (!d.getElementById('lens-link-style')) {
      const st = d.createElement('style');
      st.id = 'lens-link-style';
      st.textContent = `.lens-name { cursor: pointer; text-decoration: underline dotted color-mix(in srgb, currentColor 45%, transparent); text-underline-offset: 3px; }
.lens-name:hover { text-decoration-style: solid; }
[data-place] .goto, .lens-file { cursor: pointer; }
.${FLASH} { animation: lens-flash 1.6s ease-out; border-radius: 3px; }
@keyframes lens-flash { 0%, 30% { background: #ffe58a; box-shadow: 0 0 0 3px #ffe58a; } 100% { background: transparent; box-shadow: 0 0 0 3px transparent; } }`;
      d.head.appendChild(st);
    }
    const known = w => places.byName.has(w) && w.length > 2;
    // inline code: the whole of it a name (f, f(), a.b.f, a::f) or a file
    for (const c of d.querySelectorAll('code:not(pre code):not([data-lens])')) {
      c.dataset.lens = '1';
      if (c.closest('.goto, a')) continue;
      const t = c.textContent.trim();
      const path = t.replace(/^\.?\//, '');
      if (places.files.has(path)) { c.classList.add('lens-name'); c.dataset.file = path; continue; }
      const m = /^(?:[\w']+(?:\.|::|#|->))*([A-Za-z_][\w']*)(?:\(\)|!)?$/.exec(t);
      if (m && known(m[1])) { c.classList.add('lens-name'); c.dataset.name = m[1]; }
    }
    // code blocks: each name the map has, a link
    for (const pre of d.querySelectorAll('pre:not([data-lens])')) {
      pre.dataset.lens = '1';
      if (pre.classList.contains('sig')) continue;      // a declaration's own signature links its types in the page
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
      if (places.files.has(path) || [...places.files].some(f => f.startsWith(path + '/'))) { a.dataset.file = path; a.classList.add('lens-file'); }
    }
  }

  async function show(p) {
    if (p === page && frame.srcdoc) return;
    page = p;
    frame.srcdoc = await doc.html(p);
  }

  function hook() {
    const d = docOf();
    if (!d || d.lensHooked) return;
    d.lensHooked = true;
    d.addEventListener('click', e => {
      const t = e.target.closest ? e.target : e.target.parentElement;
      if (!t) return;
      const go = (place, ev) => { if (tell(place)) { ev.preventDefault(); ev.stopPropagation(); } };
      const pg = t.closest('[data-page]');
      if (pg) { e.preventDefault(); show(pg.dataset.page); return; }
      const goto = t.closest('.goto');
      if (goto && goto.closest('[data-place]')) return go(goto.closest('[data-place]').dataset.place, e);
      const named = t.closest('.lens-name');
      if (named) {
        if (named.dataset.file) return go(named.dataset.file, e);
        // the same name again: its next place
        const list = places && places.byName.get(named.dataset.name);
        if (!list) return;
        const at = named.dataset.turn ? (+named.dataset.turn + 1) % list.length : 0;
        named.dataset.turn = at;
        return go(list[at].id, e);
      }
      const file = t.closest('a[data-file]');
      if (file) return go(file.dataset.file, e);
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

  /* ---- the map's selection, followed by the documentation ---- */

  async function follow(sel) {
    if (!sel.id || Date.now() < quietUntil || !isShown()) return;
    if (!own) {
      const u = doc.urlFor && doc.urlFor(sel);
      if (u && u !== frame.dataset.at) { frame.dataset.at = u; frame.src = u; }
      return;
    }
    const p = doc.pageOf ? doc.pageOf(sel) : null;
    if (p != null && p !== page) { await show(p); await new Promise(r => frame.addEventListener('load', r, { once: true })); }
    const d = docOf();
    if (!d) return;
    // a declaration of the place: the one whose line is in it, the nearest to its start
    let best = null;
    for (const el of d.querySelectorAll('[data-path]')) {
      if (el.dataset.path !== sel.path) continue;
      const line = +el.dataset.line;
      if (sel.line0 && line >= sel.line0 && line <= sel.line1 && (!best || line < +best.dataset.line)) best = el;
    }
    const hits = best ? [best] : sel.name ? [...d.querySelectorAll('.lens-name')].filter(e => e.dataset.name === sel.name || e.dataset.file === sel.id) : [];
    if (!hits.length) return;
    hits[0].scrollIntoView({ block: best ? 'start' : 'center', behavior: 'smooth' });
    hits.slice(0, 20).forEach(flash);
  }

  addEventListener('lopan-places', () => { readPlaces(); decorate(); });
  addEventListener('lopan-select', e => follow(e.detail));
  if (own) frame.addEventListener('load', () => { hook(); decorate(); });
  return { show };
}
