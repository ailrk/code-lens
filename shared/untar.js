// A .tar.gz, fetched and unpacked in the browser: [{ path, bytes }].
// Enough of tar for what package registries publish: ustar names with their
// prefix, pax and GNU long names; everything that is not a plain file is
// passed over.

import { get, LensError } from './lens.js';

export async function fetchTarGz(url, what, say = () => {}) {
  const res = await get(url, what);
  const total = +res.headers.get('content-length') || 0;
  let seen = 0;
  const counted = res.body.pipeThrough(new TransformStream({
    transform(chunk, ctl) { seen += chunk.length; say(total ? seen / total : null, `${(seen / 1024).toFixed(0)} KB`); ctl.enqueue(chunk); },
  }));
  let buf;
  try { buf = new Uint8Array(await new Response(counted.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
  catch { throw new LensError(`${what}: the archive could not be unpacked.`); }
  return untar(buf);
}

export function untar(buf) {
  const dec = new TextDecoder();
  const str = (o, n) => { let e = o; while (e < o + n && buf[e]) e++; return dec.decode(buf.subarray(o, e)); };
  const out = [];
  let longName = '';
  for (let o = 0; o + 512 <= buf.length;) {
    if (!buf[o]) break;                                   // the zero blocks at the end
    const h = o;
    const size = parseInt(str(o + 124, 12).trim() || '0', 8) || 0;
    const type = String.fromCharCode(buf[o + 156] || 48);
    const data = buf.subarray(o + 512, o + 512 + size);
    o += 512 + Math.ceil(size / 512) * 512;
    if (type === 'L') { longName = dec.decode(data).replace(/\0+$/, ''); continue; }
    if (type === 'x') {                                   // pax: "LEN path=NAME\n" records
      const m = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(dec.decode(data));
      if (m) longName = m[1];
      continue;
    }
    if (type === 'g') continue;
    let path = longName;
    longName = '';
    if (!path) {
      const prefix = str(h + 345, 155);
      path = (prefix ? prefix + '/' : '') + str(h, 100);
    }
    if (type !== '0') continue;                           // a directory, a link
    out.push({ path: path.replace(/^\.?\/+/, ''), bytes: data });
  }
  return out;
}
