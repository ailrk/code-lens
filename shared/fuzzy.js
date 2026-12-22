// Fuzzy matching of names, as you type: the letters of the query in order,
// anywhere in the name. "optapp" finds optparse-applicative, "rdom" react-dom.
//
// A match scores more when its letters start words (after - _ . / @ or a
// lower-to-upper change), run together, and come early; an exact name or a
// prefix scores most. score() gives { score, at } (the matched positions) or
// null; rank() sorts a list by it.

const MATCH = 4, BOUNDARY = 10, FIRST = 12, RUN = 14, GAP_OPEN = 8, GAP = 0.2;

const boundary = (t, j) => {
  if (j === 0) return FIRST;
  const p = t[j - 1], c = t[j];
  if (!/[A-Za-z0-9]/.test(p)) return BOUNDARY;
  if (p >= 'a' && p <= 'z' && c >= 'A' && c <= 'Z') return BOUNDARY;
  if (/[A-Za-z]/.test(p) && /[0-9]/.test(c)) return BOUNDARY / 2;
  return 0;
};

export function score(query, text) {
  const q = query.toLowerCase().replace(/\s+/g, ''), t = text, low = text.toLowerCase();
  const m = q.length, n = t.length;
  if (!m) return { score: 0, at: [] };
  // the letters in order at all? (cheap; most names fail here)
  for (let i = 0, j = 0; i < m; i++, j++) { j = low.indexOf(q[i], j); if (j < 0) return null; }

  // best[i][j]: the best score with query letter i matched at text letter j
  const NONE = -1e9;
  let prev = new Float64Array(n).fill(NONE);
  const from = [];      // from[i][j]: where letter i-1 was matched, for the best[i][j]
  for (let i = 0; i < m; i++) {
    const cur = new Float64Array(n).fill(NONE), back = new Int32Array(n).fill(-1);
    let run = NONE, runAt = -1;     // the best prev[k] less its gap, for k < j - 1
    for (let j = 0; j < n; j++) {
      if (i > 0 && j >= 2) {
        const opened = prev[j - 2] - GAP_OPEN;
        run -= GAP;
        if (opened > run) { run = opened; runAt = j - 2; }
      }
      if (low[j] !== q[i]) continue;
      const b = boundary(t, j);
      if (i === 0) { cur[j] = MATCH + b - Math.min(j, 12) * 0.5; continue; }
      const together = j >= 1 && prev[j - 1] > NONE ? prev[j - 1] + RUN : NONE;
      const apart = run;
      if (together === NONE && apart <= NONE / 2) continue;
      if (together >= apart) { cur[j] = together + MATCH + b; back[j] = j - 1; }
      else { cur[j] = apart + MATCH + b; back[j] = runAt; }
    }
    from.push(back);
    prev = cur;
  }
  let end = -1, best = NONE;
  for (let j = 0; j < n; j++) if (prev[j] > best) { best = prev[j]; end = j; }
  if (end < 0 || best <= NONE / 2) return null;
  const at = new Array(m);
  for (let i = m - 1, j = end; i >= 0; i--) { at[i] = j; j = from[i][j]; }
  best -= n * 0.15;                 // of two equal matches, the shorter name
  const raw = best;                 // how good the match itself is (rank's cut is on this)
  if (low === q) best += 60;
  else if (low.startsWith(q)) best += 25;
  return { score: best, raw, at };
}

// items sorted by how well key(item) matches, best first; ties keep their order.
// A match scoring under `keep` of the best one (before the bonus for an
// exact name or a prefix) is left out: letters
// scattered over a long name are a match, but not one anybody meant.
export function rank(query, items, key = x => x, limit = 50, keep = 0.6) {
  const out = [];
  let top = -Infinity;
  items.forEach((item, i) => { const s = score(query, key(item)); if (s) { out.push({ item, i, ...s }); if (s.raw > top) top = s.raw; } });
  const floor = top > 0 ? top * keep : -Infinity;
  return out.filter(o => o.raw >= floor).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, limit);
}

// text as HTML, with the matched letters marked
export function mark(text, at = []) {
  const on = new Set(at);
  let html = '';
  for (let j = 0; j < text.length; j++) {
    const c = text[j].replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
    html += on.has(j) ? `<mark>${c}</mark>` : c;
  }
  return html.replace(/<\/mark><mark>/g, '');
}
