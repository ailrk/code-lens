// Fuzzy matching over a list too long to match on the page between two
// keys (PyPI: a million names). The page sends the list once, then each
// query; the worker answers with the best matches.
//
//   { names }            the list
//   { q, id, limit }     a query: answered with { id, found: [{ item, at }], total }

import { score } from './fuzzy.js';

let names = [], lower = [];

onmessage = ({ data }) => {
  if (data.names) { names = data.names; lower = names.map(n => n.toLowerCase()); return; }
  const q = data.q.toLowerCase().replace(/\s+/g, '');
  if (!q) { postMessage({ id: data.id, found: [], total: 0 }); return; }
  // the letters in order, cheaply, before the real score
  const hits = [];
  for (let i = 0; i < lower.length; i++) {
    const l = lower[i];
    let j = -1, k = 0;
    for (; k < q.length; k++) { j = l.indexOf(q[k], j + 1); if (j < 0) break; }
    if (k === q.length) hits.push(i);
  }
  const scored = [];
  let top = -Infinity;
  for (const i of hits) {
    const s = score(q, names[i]);
    if (s) { scored.push({ item: names[i], i, ...s }); if (s.raw > top) top = s.raw; }
  }
  const floor = top > 0 ? top * 0.6 : -Infinity;
  const kept = scored.filter(o => o.raw >= floor).sort((a, b) => b.score - a.score || a.i - b.i);
  postMessage({ id: data.id, total: kept.length, found: kept.slice(0, data.limit || 40).map(o => ({ item: o.item, at: o.at })) });
};
