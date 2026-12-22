// Something too big for localStorage (PyPI's million names), kept in
// IndexedDB for a while. One entry per key, replaced when it is made again,
// and entries older than their keeping are dropped whenever one is
// written: like kept() in lens.js, it cannot pile up.

const DB = 'code-lens', STORE = 'big';

function db() {
  return new Promise((ok, no) => {
    if (!globalThis.indexedDB) { no(new Error('no IndexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
const tx = (d, mode, f) => new Promise((ok, no) => {
  const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
  const out = f(s);
  t.oncomplete = () => ok(out && 'result' in out ? out.result : undefined);
  t.onerror = () => no(t.error);
});

export async function keptBig(key, ms, make) {
  let d = null;
  try {
    d = await db();
    const k = await tx(d, 'readonly', s => s.get(key));
    if (k && Date.now() - k.at < ms) return k.value;
  } catch { /* no storage: made every time */ }
  const value = await make();
  if (d) {
    try {
      await tx(d, 'readwrite', s => {
        s.put({ at: Date.now(), keep: ms, value }, key);
        const c = s.openCursor();
        c.onsuccess = () => {
          const cur = c.result;
          if (!cur) return;
          if (cur.key !== key && Date.now() - cur.value.at > Math.max(cur.value.keep || 0, 7 * 86400000)) cur.delete();
          cur.continue();
        };
      });
    } catch { /* full: asked again next time */ }
  }
  return value;
}
