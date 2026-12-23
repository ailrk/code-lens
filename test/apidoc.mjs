// shared/apidoc.js, offline: the doc comment and signature it finds for a
// declaration, in each language's way of writing them.  node test/apidoc.mjs

import { apiDoc } from '../shared/apidoc.js';

const cases = [
  ['a.c', `/* =====================================================================
 */
int f(int x)
{
  return 1;
}

/* =====================================================================
 * Check for a valid deflate stream state.
 */
local int g(z_streamp strm) {
  return 0;
}`, [[3, 6, '', 'int f(int x)'], [11, 13, 'Check for a valid deflate stream state.', 'local int g(z_streamp strm)']]],
  ['b.rs', `/// Does a thing.
///
/// # Examples
#[inline]
pub fn h<T>(x: T) -> T
where
    T: Copy,
{
    x
}`, [[5, 10, 'Does a thing.\n\n# Examples', 'pub fn h<T>(x: T) -> T\nwhere\n    T: Copy,']]],
  ['c.hs', `-- | Split on the given sublist.
--
-- > splitOn ".." "a..b"
splitOn :: Eq a => [a] -> [a] -> [[a]]
splitOn = undefined`, [[4, 5, 'Split on the given sublist.\n\n> splitOn ".." "a..b"', 'splitOn :: Eq a => [a] -> [a] -> [[a]]']]],
  ['c2.hs', `{-# LANGUAGE CPP #-}
{-# INLINE f #-}
f :: Int
f = 1`, [[3, 4, '', 'f :: Int']]],
  ['d.mli', `val app : ('a -> 'b) t -> 'a t -> 'b t
(** [app f v] applies [f] to [v]. *)`, [[1, 1, '[app f v] applies [f] to [v].', "val app : ('a -> 'b) t -> 'a t -> 'b t"]]],
  ['e.py', `def k(a, b):
    """Return k.

    :param a: the a
    """
    return a`, [[1, 6, 'Return k.\n\n:param a: the a', 'def k(a, b):']]],
  ['f.lisp', `(defun scan (regex target &key start)
  "Searches TARGET for REGEX."
  (foo))`, [[1, 3, 'Searches TARGET for REGEX.', '(defun scan (regex target &key start)']]],
  ['g.ex', `  @doc """
  Encodes a value.
  """
  @spec encode(term, [opt]) ::
          {:ok, String.t()}
  def encode(input, opts \\\\ []) do
    1
  end`, [[6, 8, 'Encodes a value.', 'def encode(input, opts \\\\ []) do']]],
  ['h.lean', `/-- The width of a thing. -/
def width (x : Nat) : Nat := x`, [[2, 2, 'The width of a thing.', 'def width (x : Nat) : Nat := x']]],
  ['i.lua', `-- Copyright (c) 2020 someone
local function f(x)
  return x
end`, [[2, 4, '', 'local function f(x)']]],
];

let failed = 0;
for (const [path, src, spans] of cases) {
  globalThis.Module = { FS: { readFile: () => src } };
  const doc = apiDoc({ dir: '/w' }, { name: 'x' });
  const list = spans.map(([a, b], i) => ({ id: `${path}#n${i}`, kind: 'fn', name: 'n' + i, line0: a, line1: b, path, parent: path }));
  spans.forEach(([, , want, sig], i) => {
    const f = doc.facts(list[i], { list });
    const ok = f.doc === want && f.sig === sig;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${path}:${list[i].line0}${ok ? '' : `\n     doc ${JSON.stringify(f.doc)}\n     sig ${JSON.stringify(f.sig)}`}`);
  });
}
process.exit(failed ? 1 : 0);
