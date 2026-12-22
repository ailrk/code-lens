// A .zip (a Go module, a .jar), fetched and unpacked in the browser:
// [{ path, bytes }]. Read from the central directory at the end, so sizes
// are known; stored and deflated entries only (what these archives use).

import { get, LensError } from './lens.js';

export async function fetchZip(url, what, say = () => {}) {
  const res = await get(url, what);
  const total = +res.headers.get('content-length') || 0;
  const reader = res.body.getReader(), parts = [];
  let seen = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); seen += value.length;
    say(total ? seen / total : null, `${(seen / 1024).toFixed(0)} KB`);
  }
  const buf = new Uint8Array(seen);
  parts.reduce((o, p) => (buf.set(p, o), o + p.length), 0);
  return unzip(buf, what);
}

async function inflate(bytes) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}

export async function unzip(buf, what = 'The archive') {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new LensError(`${what}: not a zip archive.`);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const dec = new TextDecoder(), out = [];
  for (let n = 0; n < count && view.getUint32(at, true) === 0x02014b50; n++) {
    const method = view.getUint16(at + 10, true), csize = view.getUint32(at + 20, true), usize = view.getUint32(at + 24, true);
    const nlen = view.getUint16(at + 28, true), xlen = view.getUint16(at + 30, true), clen = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const path = dec.decode(buf.subarray(at + 46, at + 46 + nlen));
    at += 46 + nlen + xlen + clen;
    if (path.endsWith('/')) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = buf.subarray(start, start + csize);
    out.push({ path, size: usize, bytes: method === 0 ? data : method === 8 ? () => inflate(data) : null });
  }
  return out;
}
