// Which files of a package are worth showing, and how much of it.
// (lopan's own source.js leaves out dist/ and build/, which in a published
// package is often where the code is, so packages are judged here.)

const SKIP_DIRS = new Set(['.git', 'node_modules', 'bower_components', '.cache', '__pycache__', 'dist-newstyle', '.stack-work', '.idea', '.vscode']);
const BINARY_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'bmp', 'svgz', 'pdf', 'zip', 'gz', 'tgz', 'bz2', 'xz', '7z', 'rar',
  'woff', 'woff2', 'ttf', 'otf', 'eot', 'mp3', 'mp4', 'mov', 'avi', 'wav', 'ogg', 'webm', 'wasm', 'so', 'dll', 'dylib', 'a', 'o', 'exe', 'node',
  'bin', 'dat', 'db', 'sqlite', 'jar', 'class', 'pyc', 'lock', 'map', 'psd', 'ai', 'sketch', 'icns', 'ttc']);
export const MAX_TEXT = 512 * 1024;     // a bigger file is a box without text
export const MAX_FILES = 6000;          // more than this and the rest are left out
export const MAX_BYTES = 40 << 20;      // text in all

const extOf = p => { const b = p.slice(p.lastIndexOf('/') + 1), d = b.lastIndexOf('.'); return d <= 0 ? '' : b.slice(d + 1).toLowerCase(); };

export function wanted(path) {
  const parts = path.split('/');
  for (let i = 0; i < parts.length - 1; i++) if (SKIP_DIRS.has(parts[i])) return false;
  return true;
}
export function looksText(path, size) {
  if (size > MAX_TEXT) return false;
  if (BINARY_EXT.has(extOf(path))) return false;
  if (/\.min\.(m?js|css)$/.test(path) || /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|cabal\.project\.freeze|stack\.yaml\.lock|flake\.lock)$/.test(path)) return false;
  return true;
}
export const isBinaryText = t => { const n = Math.min(t.length, 8000); for (let i = 0; i < n; i++) if (t.charCodeAt(i) === 0) return true; return false; };

// entries [{ path, size, ... }] cut down to what the map takes; make(entry)
// gives the function that reads one. Returns { files, notes }.
export function choose(entries, make) {
  const notes = [];
  entries = entries.filter(e => e.path && wanted(e.path));
  if (entries.length > MAX_FILES) { notes.push(`${entries.length} files; the map shows the first ${MAX_FILES}.`); entries = entries.slice(0, MAX_FILES); }
  let budget = MAX_BYTES;
  const files = entries.map(e => {
    const text = looksText(e.path, e.size) && budget - e.size >= 0;
    if (text) budget -= e.size;
    return { path: e.path, size: e.size, read: text ? make(e) : async () => null };
  });
  return { files, notes };
}

// An unpacked archive ([{ path, bytes }], bytes perhaps a function that
// inflates them) as a source for lopan: one directory at the top of all of
// it (package/, name-1.0/) is the package, not a level of the map.
export function fromArchive(entries, { name, title, link, notes = [], strip = true, keep = () => true }) {
  const dec = new TextDecoder();
  let list = entries.filter(e => e.bytes != null && keep(e.path));
  const top = list.length ? list[0].path.split('/')[0] : '';
  if (strip && top && list.every(e => e.path.startsWith(top + '/'))) list = list.map(e => ({ ...e, path: e.path.slice(top.length + 1) }));
  const chosen = choose(list.map(e => ({ path: e.path, size: e.size ?? e.bytes.length, bytes: e.bytes })), e => async () => {
    const b = typeof e.bytes === 'function' ? await e.bytes() : e.bytes;
    const t = dec.decode(b);
    return isBinaryText(t) ? null : t;
  });
  return { name: name.replace(/[^\w.-]+/g, '-'), title, link, notes: [...notes, ...chosen.notes], files: chosen.files };
}
