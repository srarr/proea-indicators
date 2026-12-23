// The study's prices: the last swap of every block in three Uniswap v3 pools, as 5-minute bars, packed small.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// Swaps are public records on the chain. No exchange or data vendor stands between you and them, so anyone can check them.
//   { tick, start (Unix seconds of the first bar), n }, then for each bar three whole numbers of ticks: high - open,
//   open - low, close - open. A bar opens where the last one closed. A bar with no swap is three zeros.

const zig = (v) => (v >= 0 ? 2 * v : -2 * v - 1), zag = (u) => (u % 2 ? -(u + 1) / 2 : u / 2);
/** Bars [{ o, h, l, c }] in one unbroken row of 5-minute steps. */
export function pack(bars, { tick, start }) {
  const out = []; const put = (v) => { while (v >= 128) { out.push((v % 128) + 128); v = Math.floor(v / 128); } out.push(v); }, u = (x) => Math.round(x / tick);
  const first = u(bars[0].o); let p = first;
  for (const b of bars) { const c = u(b.c), h = Math.max(u(b.h), p, c), l = Math.min(u(b.l), p, c); put(h - p); put(p - l); put(zig(c - p)); p = c; }
  const head = new TextEncoder().encode(`${JSON.stringify({ tick, start, n: bars.length, first })}\n`), all = new Uint8Array(head.length + out.length);
  all.set(head); all.set(out, head.length); return all;
}
/** The packed bytes as [{ t (milliseconds, UTC), o, h, l, c }]. `join` puts that many bars into one. */
export function unpack(bytes, { join = 1 } = {}) {
  let i = bytes.indexOf(10); const { tick, start, n, first } = JSON.parse(new TextDecoder().decode(bytes.subarray(0, i))); i++;
  const get = () => { let v = 0, m = 1; for (;;) { const b = bytes[i++]; v += (b % 128) * m; if (b < 128) return v; m *= 128; } };
  const bars = []; let p = first; const at = Math.max(0, Math.ceil(-Math.log10(tick) - 1e-9)) + 1, f = (x) => +(x * tick).toFixed(at);
  for (let k = 0; k < n; k++) {
    const h = p + get(), l = p - get(), c = p + zag(get());
    if (k % join === 0) bars.push({ t: (start + k * 300) * 1000, o: f(p), h: f(h), l: f(l), c: f(c) }); else { const b = bars.at(-1); b.h = Math.max(b.h, f(h)); b.l = Math.min(b.l, f(l)); b.c = f(c); }
    p = c;
  }
  return { bars, tf: 5 * join, clock: "UTC", digits: Math.max(0, Math.ceil(-Math.log10(tick) - 1e-9)), notes: [] };
}
