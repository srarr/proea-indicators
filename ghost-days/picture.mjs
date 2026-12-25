// Ghost Days' picture: every past day leaves the entry together and lands outside the line it reached, at the time it got there.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One canvas picture, no dependencies, no network.
//
//   const P = picture(element, { on: { line(kind, price) {}, drop(kind) {}, side(side) {}, stand(bars) {} } });
//   P.show({ V, T, side: "long", stop: 3560.7, target: 3687.7 });   // V from moment(), T from ticket(); stop and target are prices
//   P.run();                                                        // the ghosts leave the entry, once
//   P.reveal(true);                                                 // the real day runs through them
//   P.destroy();
//
// The picture counts nothing: where a ghost lands is `T.outs`, straight from the engine. Its colours are the CSS variables of
// lookCss(), taken from the element it stands in. The time axis ends a little after most ghosts have landed; what comes later
// stands in one last column.
import { after, field, ghost, timeOf } from "./ghost.mjs";
import { bothShort, clockName, clockWords, dayWords, endName, give, oddsOf, oddsWords, plural, priceWords, ratioWords, textbook, tidy, timeAfter, whenWords } from "./words.mjs";

export const LOOK = {
  dark: { bg: "#0a0d12", panel: "#12171f", line: "#29313c", hair: "#171d26", ink: "#f2f5f8", soft: "#a9b2be", faint: "#7c8795", target: "#2b9ff5", stop: "#f26a2e", none: "#a3adba", up: "#ffffff", down: "#76828f", tag: "#0a0d12", dim: "62%" },
  light: { bg: "#fbfaf7", panel: "#f1efe9", line: "#d9d6cd", hair: "#ebe9e2", ink: "#14171c", soft: "#525a66", faint: "#626a77", target: "#096bb4", stop: "#c24311", none: "#666e7a", up: "#ffffff", down: "#14171c", tag: "#ffffff", dim: "70%" },
};
/** The colours as CSS variables for one class: the system's choice, or data-theme on that element. */
export const lookCss = (cls) => { const v = (t) => Object.entries(LOOK[t]).map(([k, c]) => `--${k}:${c}`).join(";"); return `${cls}{${v("light")};color-scheme:light}@media (prefers-color-scheme:dark){${cls}:not([data-theme=light]){${v("dark")};color-scheme:dark}}${cls}[data-theme=dark]{${v("dark")};color-scheme:dark}`; };
export const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';

// The second rule takes back whatever a page around it says about its own buttons, canvases and bold words.
export const PICTURE_CSS = `
.gdp{position:relative;height:100%;min-height:240px;margin:0;padding:0;font:400 13px/1.4 ${FONT};letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;text-align:left;text-shadow:none;white-space:normal;color:var(--ink);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
.gdp :is(div,span,button,canvas,b,i,strong,br){all:revert}
.gdp.gdp *{box-sizing:border-box}
.gdp .gdp-stage{position:absolute;inset:0;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.gdp .gdp-stage[data-hold]{touch-action:none}
.gdp .gdp-stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.gdp .gdp-probe{position:absolute;outline-offset:-2px}
.gdp .gdp-strip{position:absolute;left:0;top:0;height:40px;touch-action:none;will-change:transform}
.gdp .gdp-note{position:absolute;left:0;top:0;right:0;display:flex;flex-wrap:wrap;gap:0 20px;justify-content:space-between;font-size:12.5px;line-height:18px;color:var(--soft);pointer-events:none}
.gdp .gdp-note b{color:var(--ink);font-weight:600}.gdp .gdp-key{display:flex;gap:0 16px;white-space:nowrap}
.gdp .gdp-key i{font-style:normal;display:inline-flex;align-items:center;gap:6px}
.gdp .gdp-key i:before{content:"";width:9px;height:9px;border-radius:50%;background:var(--none)}.gdp .gdp-key i+i:before{background:none;box-shadow:inset 0 0 0 1.8px var(--none)}
.gdp[data-marks=bricks] .gdp-key i:before{width:12px;height:8px;border-radius:0}.gdp[data-marks=bricks] .gdp-key i+i:before{background:var(--none);box-shadow:none;opacity:.55}
.gdp .gdp-rail{position:absolute;right:0;top:0;bottom:24px;width:206px;pointer-events:none;z-index:2}
.gdp .gdp-odd{position:absolute;left:0;top:0;width:100%;will-change:transform}
.gdp .gdp-n{display:flex;align-items:baseline;gap:7px;font-size:62px;line-height:54px;letter-spacing:-.03em;font-weight:650;margin-bottom:3px}
.gdp .gdp-n b{font-weight:800}.gdp .gdp-n i{font-style:normal;font-size:19px;line-height:1;letter-spacing:-.01em;color:var(--soft);font-weight:500}
.gdp .gdp-t{font-size:15px;font-weight:650;display:flex;gap:7px;align-items:center;line-height:22px}
.gdp .gdp-t:before{content:"";width:10px;height:10px;border-radius:50%;background:var(--c)}
.gdp .gdp-d{font-size:12.5px;color:var(--soft);line-height:18px;white-space:pre-line}
.gdp .gdp-tag{position:absolute;left:0;top:0;height:38px;margin:0;border:0;border-radius:7px;padding:4px 8px 4px 20px;text-align:left;touch-action:none;cursor:ns-resize;font:600 11.5px/15px ${FONT};color:var(--tag);z-index:3;white-space:nowrap;will-change:transform;background:var(--c);font-variant-numeric:tabular-nums}
.gdp .gdp-tag b{display:block;font-size:13.5px;font-weight:700;letter-spacing:-.01em}
.gdp .gdp-tag:before{content:"";position:absolute;left:8px;top:12px;width:6px;height:14px;background:linear-gradient(currentColor 2px,transparent 0) 0 0/6px 4px;opacity:.65}
.gdp .gdp-tag:after{content:"";position:absolute;inset:-4px 0 -4px -4px}
.gdp .gdp-tag[data-k=e]{background:var(--bg);color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--soft);cursor:pointer;padding-left:9px}.gdp .gdp-tag[data-k=e]:before{display:none}
.gdp .gdp-stand{position:absolute;left:0;top:0;height:40px;margin:0;border:0;border-radius:9px;padding:0 14px;font:650 13.5px/40px ${FONT};color:var(--bg);background:var(--ink);cursor:pointer;z-index:3;white-space:nowrap;font-variant-numeric:tabular-nums}
.gdp[data-still] .gdp-tag{cursor:default;padding-left:9px}.gdp[data-still] .gdp-tag:before{display:none}
.gdp .gdp-tip{position:absolute;left:0;top:0;z-index:4;pointer-events:none;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 13px 10px;font-size:13px;line-height:1.42;color:var(--soft);visibility:hidden;white-space:nowrap;box-shadow:0 8px 28px rgba(0,0,0,.28)}
.gdp .gdp-tip b{display:block;font-size:27px;line-height:33px;letter-spacing:-.03em;color:var(--ink);font-weight:650}.gdp .gdp-tip strong{color:var(--ink);font-weight:600}
.gdp[data-mid] .gdp-rail{width:142px}.gdp[data-mid] .gdp-n{font-size:46px;line-height:42px;gap:5px}.gdp[data-mid] .gdp-n i{font-size:15px}.gdp[data-mid] .gdp-t{font-size:14px;line-height:21px}.gdp[data-mid] .gdp-d{font-size:12px;line-height:16px}
.gdp:is([data-fit="2"],[data-fit="3"]) .gdp-n{font-size:46px;line-height:42px}.gdp[data-fit="3"]:not([data-narrow]) .gdp-d{display:none}
.gdp[data-narrow][data-rail]{display:grid;grid-template-rows:auto minmax(220px,1fr)}
.gdp[data-narrow] .gdp-rail{position:static;width:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding-bottom:8px}
.gdp[data-narrow] .gdp-odd{position:static;transform:none!important;border-top:3px solid var(--c);padding-top:5px;height:auto}
.gdp[data-narrow] .gdp-n{font-size:33px;line-height:34px;gap:4px}.gdp[data-narrow] .gdp-n i{font-size:12.5px;letter-spacing:0}
.gdp[data-narrow] .gdp-t{font-size:13px;line-height:18px}.gdp[data-narrow] .gdp-t:before{display:none}
.gdp[data-narrow] .gdp-d{font-size:11.5px;line-height:15px;display:block}
.gdp[data-narrow][data-rail] .gdp-stage{position:relative;inset:auto}
.gdp[data-narrow] .gdp-note{font-size:11.5px;line-height:16px}.gdp[data-narrow] .gdp-key{flex:1;gap:0 14px}.gdp[data-narrow] .gdp-key span{margin-left:auto}
.gdp[data-narrow] .gdp-tag{padding:4px 4px 4px 13px;font-size:10.5px}.gdp[data-narrow] .gdp-tag b{font-size:12px}.gdp[data-narrow] .gdp-tag:before{left:4px;width:5px;background-size:5px 4px}.gdp[data-narrow] .gdp-tag:after{inset:-5px 0 -5px -26px}.gdp[data-narrow] .gdp-tag[data-k=e],.gdp[data-narrow][data-still] .gdp-tag{padding-left:6px}
.gdp :focus-visible{outline:2px solid var(--ink);outline-offset:2px}.gdp[data-mouse] .gdp-tag:focus-visible{outline:none}
.gdp [hidden]{display:none!important}
.gdp .gdp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`;

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const NOTHING = { end: "neither", bar: 0, whole: false, r: 0, both: false };

/**
 * What the real day did with a trade: the engine's own rule on the bars after the moment. stop and target are distances.
 * { end: "target" | "stop" | "neither", bar: bars after the moment, whole: the file reaches the end, r: the result in R before
 * costs, counted like ticket().worth: a line that is jumped fills at the bar's open, both: one bar touched both lines }
 */
export function race(V, { side = "long", stop, target }) {
  const HIT = 1e-9; // a bar that touches a line to the tick has touched it, whatever the last digit of its logarithm says
  const { S, p0, price, len } = V, a = V.d * S.M + V.k, long = side !== "short", n = after(V).length;
  const up = Math.abs(Math.log(long ? 1 + target / price : 1 - target / price)), down = Math.abs(Math.log(long ? 1 - stop / price : 1 + stop / price));
  for (let i = 1; i <= n; i++) {
    const hi = S.H[a + i] - p0, lo = p0 - S.L[a + i], jump = (long ? 1 : -1) * (S.O[a + i] - p0), won = (long ? hi : lo) >= up - HIT;
    if ((long ? lo : hi) >= down - HIT) return { end: "stop", bar: i, whole: true, r: -Math.max(1, -jump / down), both: won };
    if (won) return { end: "target", bar: i, whole: true, r: (target / stop) * Math.max(1, jump / up), both: false };
  }
  return n ? { end: "neither", bar: n, whole: n >= len, r: ((Math.exp(S.C[a + n] - p0) - 1) * price * (long ? 1 : -1)) / stop, both: false } : NOTHING;
}

/** The last bar of the time axis: a little after 95 in 100 of the ghosts that land have landed. The whole way when more than 1 in 10 land nowhere. */
export function fitTime(outs, len) {
  const n = new Uint32Array(len + 1); let land = 0, last = 0; for (const o of outs) if (o) { const i = Math.abs(o); n[i]++; land++; if (i > last) last = i; }
  if (!land || outs.length - land > 0.1 * outs.length || len <= 6) return len;
  let i = 0; for (let s = 0; s < 0.95 * land;) s += n[++i];
  let e = i < 3 ? i : Math.ceil(i * 1.08); if (last <= e * 1.25 + 0.5) e = Math.max(e, last); return e > 0.75 * len ? len : e;
}
/** Does a ghost land after bar `e`? Only then something has to stand behind the break. */
export const anyLate = (T, e) => { for (const o of T.outs) if (o && Math.abs(o) - 0.5 > e) return true; return false; };
/** The bar by which every ghost is out, when that is before bar `e`: then nothing has to stand behind a break. Else 0. */
export function allOut(T, e) { let last = 0; for (const o of T.outs) { const i = Math.abs(o); if (!i || i - 0.5 > e) return 0; if (i > last) last = i; } return last; }

/**
 * The last bar a picture of this ticket shows: fitTime, moved on to a round clock time when one is near. With `at` (what race()
 * says) the axis reaches the bar where the real day landed.
 */
export function axisEnd(V, T, at = null) {
  const { S, len } = V; let e = fitTime(T.outs, len); if (at?.bar && e < len) e = at.end === "neither" && at.whole ? len : Math.max(e, Math.ceil(at.bar * 1.12) + 1); if (e > 0.75 * len) return len; if (S.whole || e < 4) return e;
  const unit = [60, 30, 15, 10].find((u) => u > S.tf && u % S.tf === 0 && u / S.tf <= Math.max(2, e * 0.25)); if (unit) for (let j = 0; j * S.tf < unit && e + j < len; j++) if ((timeAfter(V, e + j) / 6e4) % unit === 0) return e + j; return e;
}
/**
 * About `many` ghosts to draw as single lines: as many of each kind as the odds say, and from the middle of each pile. The rarest
 * day is not the picture of a day.
 */
export function typical(V, T, many = 10) {
  const { S, past, by, k, len } = V, { outs } = T, all = [[], [], []], out = [], end = (g) => (S.C[past[g >> 1] * S.M + k + len] - S.C[past[g >> 1] * S.M + k]) * by[g >> 1] * (g & 1 ? -1 : 1); for (let g = 0; g < outs.length; g++) all[outs[g] > 0 ? 0 : outs[g] < 0 ? 2 : 1].push(g);
  all.forEach((a, kind) => {
    const want = a.length < outs.length * 0.04 ? 0 : Math.max(1, Math.round((many * a.length) / outs.length)); a.sort(kind === 1 ? (x, y) => end(x) - end(y) : (x, y) => Math.abs(outs[x]) - Math.abs(outs[y]) || ((x * 37) % 101) - ((y * 37) % 101));
    for (let j = 0; j < want; j++) { let i = Math.floor((want === 1 ? 0.5 : 0.22 + (0.56 * j) / (want - 1)) * (a.length - 1)); while (i < a.length - 1 && (out.includes(a[i]) || out.includes(a[i] ^ 1))) i++; if (!out.includes(a[i])) out.push(a[i]); }
  }); return out;
}

/**
 * Where the marks go: bins of `per` bars up to bar `end`, `cols` marks side by side in one, each `p` wide and `h` high. Ghosts that
 * land after `end` share one column, `late` pixels wide. `keep`: a shape to stay with as long as its piles fit.
 */
export function pileShape(outs, len, bw, { room, big = 10.5, least = 5.4, bin = 11, end = len, late = 0, keep = null }) {
  const per = Math.max(1, Math.ceil(bin / bw - 0.05)), bins = Math.max(1, Math.ceil(end / per)), n = [new Uint32Array(bins), new Uint32Array(bins)], more = [0, 0], w = bw * per;
  for (const o of outs) if (o) { const k = o > 0 ? 0 : 1, i = Math.abs(o); if (i - 0.5 > end) more[k]++; else n[k][Math.min(bins - 1, Math.floor((i - 1) / per))]++; }
  const most = n.map((a) => { let m = 0; for (const x of a) if (x > m) m = x; return m; }), wide = (p, x) => Math.max(1, Math.floor(x / p + 0.02)), out = { per, bins, n, more, most, w };
  const tall = (h, c, l) => most.map((m, i) => Math.max(Math.ceil(m / c), Math.ceil(more[i] / l)) * h), fits = (h, c, l) => tall(h, c, l).every((t, i) => t <= room[i]), done = (x) => ({ ...out, ...x, tall: tall(x.h, x.cols, x.lcols) });
  if (keep?.per === per && fits(keep.h, keep.cols, keep.lcols)) return done({ cols: keep.cols, lcols: keep.lcols, p: keep.p, lp: keep.lp, h: keep.h, dots: keep.dots });
  let p = Math.min(w * 0.96, big); while (p >= least && !fits(p, wide(p, w), wide(p, late))) p -= 0.1;
  // no wider than it must be: a pile is a stack, not a row
  if (p >= least) { let cols = wide(p, w); const l = wide(p, late); while (cols > 1 && most.every((m, i) => Math.ceil(m / (cols - 1)) * p <= Math.min(room[i], 9 * p))) cols--; return done({ cols, lcols: l, p, lp: p, h: p, dots: true }); }
  const h = Math.min(7, ...most.map((m, i) => room[i] / Math.max(1, m, more[i]))); return done({ cols: 1, lcols: 1, p: w - Math.min(2, w * 0.16), lp: Math.max(1, Math.min(late, 26)), h, dots: false });
}

/** The lines traders look at first, first. The rest only when there is room. */
const RANK = ["Yesterday's high", "Yesterday's low", "Overnight high", "Overnight low", "Today's high", "Today's low", "20-bar high", "20-bar low", "First 30 minutes' high", "First 30 minutes' low", "open", "Yesterday's close", "5-day high", "5-day low", "Today's open"];
const rank = (name) => { const i = RANK.indexOf(/^\d\d:\d\d open$/.test(name) ? "open" : name.replace("Last session's", "Yesterday's")); return i < 0 ? RANK.length : i; };

export function picture(root, { theme = null, rail = true, note = true, percent = false, quiet = false, still = false, steady = false, on = {} } = {}) {
  const make = (tag, cls, more = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(more)) e.setAttribute(k, v); return e; }, layer = () => make("canvas", "", { "aria-hidden": "true" });
  const box = make("div", "gdp"), stage = make("div", "gdp-stage"), cb = layer(), cg = layer(), cf = layer(), probeEl = make("div", "gdp-probe", { tabindex: 0, role: "group", "aria-label": "Chance that a price is touched. Arrow keys move the price and the time." }), strips = { target: make("div", "gdp-strip"), stop: make("div", "gdp-strip") }, tip = make("div", "gdp-tip"), noteEl = make("div", "gdp-note"), railEl = make("div", "gdp-rail"), said = make("div", "gdp-sr", { "aria-live": "polite" }), standEl = make("button", "gdp-stand", { type: "button", hidden: "" });
  const tags = { target: make("button", "gdp-tag", { type: "button", role: "slider", "aria-label": "Target", "aria-orientation": "vertical", "data-k": "t", style: "--c:var(--target)" }), entry: make("button", "gdp-tag", { type: "button", "data-k": "e" }), stop: make("button", "gdp-tag", { type: "button", role: "slider", "aria-label": "Stop", "aria-orientation": "vertical", "data-k": "s", style: "--c:var(--stop)" }) };
  const odd = ["target", "none", "stop"].map((c) => { const e = make("div", "gdp-odd", { style: `--c:var(--${c})` }); e.innerHTML = '<div class="gdp-n"><b></b> <i>in 100</i></div> <div class="gdp-t"></div> <div class="gdp-d"></div> <div class="gdp-d"></div>'; return e; });
  const flag = (k, v) => { if (v === false || v === null) delete box.dataset[k]; else if (box.dataset[k] !== (v = v === true ? "" : v)) box.dataset[k] = v; };
  railEl.append(...odd); stage.append(cb, cg, cf, probeEl, ...(still ? [] : Object.values(strips)), noteEl, tags.target, tags.entry, tags.stop, standEl, tip); if (rail) box.append(railEl); flag("rail", rail); box.append(stage, said); root.append(box);
  if (theme) box.dataset.theme = theme; if (still) { box.dataset.still = ""; for (const t of Object.values(tags)) t.tabIndex = -1; } if (!note) noteEl.hidden = true;
  const b2 = cb.getContext("2d"), f2 = cf.getContext("2d"), rm = matchMedia("(prefers-reduced-motion:reduce)"), dk = matchMedia("(prefers-color-scheme:dark)");
  let st = null, X0 = null, P = null, W = 0, H = 0, dpr = 1, narrow = false, mid = false, col = {}, dead = false, ver = 0;
  // what the picture shows: prices from lo to hi, bars up to e, and w pixels for what comes after e
  const dom = { lo: 0, hi: 1, e: 1, w: 0 }, S = { u: 1, ms: 0, t0: 0, running: false, glow: 0, real: 0, realOn: false, realT0: 0, realMs: 2600, shown: -1e9, scrub: false, drag: null, over: null, probe: null, probeT: 0, ghost: -1, dim: 1, stand: null, tap: false, from: null, to: null, moveT0: 0, moveMs: 0, tagY: null, hold: false, keep: null, calm: false, boost: [1, 1, 1] };
  const cost = { frame: 0, last: 0, worst: 0, frames: 0 };

  // ---- the data of one moment: what doesn't change while a line is dragged
  function data(V) {
    if (X0?.V === V) return X0;
    const { S: Z, past, by, k, len, price } = V, n = past.length, every = Math.max(1, Math.ceil(n / 1200));
    const close = (q, i) => Math.exp((Z.C[past[q] * Z.M + k + i] - Z.C[past[q] * Z.M + k]) * by[q]) - 1;
    const rows = []; for (let q = 0; q < n; q += every) rows.push(q);
    // in an order where the first part of the list is an even part of all days: a slow computer draws only that while things move
    { const spin = rows.map((q, j) => [(j * 0.6180339887) % 1, q]).sort((a, b) => a[0] - b[0]); spin.forEach(([, q], j) => { rows[j] = q; }); }
    let reach = 0; for (let q = 0; q < n; q++) reach = Math.max(reach, V.high[q * (len + 1) + len], V.low[q * (len + 1) + len]); // the farthest any ghost ever went
    X0 = { V, n, len, step: 1, pts: 0, far: 0, reach: Math.max(reach * 1.08, V.usual * 0.3), rows, close, lit: [], price, real: after(V), times: new Map(), clock: new Map(), grid: null, paths: new Map(), end: null };
    return X0;
  }
  /** The paths as pieces of `step` bars, as far as the axis goes: finer when it is short. */
  function mesh(e) {
    const far = Math.min(X0.len, Math.ceil(e)); if (far <= X0.far && far > X0.far / 2.5) return;
    X0.far = far; X0.step = Math.max(1, Math.ceil((X0.rows.length * far) / 110000), Math.floor(far / 260)); X0.pts = Math.ceil(far / X0.step); GL.moment(); GL.state();
  }
  /** The ghosts that are drawn as lines of their own. */
  const choose = () => { X0.lit = typical(st.V, st.T); };
  const when = (i, o) => { const key = o ? i : `d${i}`; let w = X0.times.get(key); if (w === undefined) X0.times.set(key, (w = whenWords(st.V, i, o))); return w; };
  const clockAt = (i) => { let t = X0.clock.get(i); if (t === undefined) X0.clock.set(i, (t = timeAfter(st.V, i))); return t; };
  /** The date of ghost day q: the day of the moment, not of its row, for a futures day begins the evening before. */
  const ghostDay = (q, year) => dayWords(timeOf(st.V.S, st.V.past[q], st.V.k), year);
  const path = (g) => { let p = X0.paths.get(g); if (!p) { p = ghost(st.V, g >> 1, !!(g & 1)); if (X0.paths.size > 60) X0.paths.clear(); X0.paths.set(g, p); } return p; };
  /** How many ghosts have touched each distance by each bar, on a fine grid: only for the contour. */
  function grid() {
    const need = Math.log(1 + (Math.max(dom.hi - X0.price, X0.price - dom.lo) / X0.price) * 1.05); if (X0.grid && X0.grid.far >= need) return X0.grid;
    const { len } = X0, far = need * 1.5, R = 150, ds = Array.from({ length: R }, (_, i) => ((i + 1) / R) * far), f = field(st.V, ds), w = len + 1, g = new Float32Array(f.length), s = Math.max(1, Math.round(Math.min(len, dom.e) / 40));
    for (let r = 0; r < R; r++) { let a = 0, c = 0; for (let j = 1; j <= Math.min(len, s); j++) { a += f[r * w + j]; c++; } for (let i = 1; i < w; i++) { if (i + s <= len) { a += f[r * w + i + s]; c++; } if (i - s - 1 >= 1) { a -= f[r * w + i - s - 1]; c--; } g[r * w + i] = a / c; } }
    return (X0.grid = { ds, g, w, R, far });
  }
  const chanceAt = (x, i) => { const { g, w, R, far } = grid(), y = clamp((x / far) * R - 1, 0, R - 1.001), r = Math.floor(y), u = y - r; return g[r * w + i] * (1 - u) + g[(r + 1) * w + i] * u; };
  function contour(c) { const { ds, g, w, R } = grid(), out = [[0, 0]]; for (let i = 1; i < w; i++) { let r = 0; while (r < R && g[r * w + i] > c) r++; const hi = r < R ? g[r * w + i] : 0, lo = r ? g[(r - 1) * w + i] : 1, u = lo > hi ? (lo - c) / (lo - hi) : 0; out.push([i, (r ? ds[r - 1] : 0) + u * ((r < R ? ds[r] : ds[R - 1]) - (r ? ds[r - 1] : 0))]); } return out; }

  // ---- layout
  const split = () => dom.e < st.V.len - 1e-6, gap = () => split() && dom.w > 1, X = (i) => (i <= 0 ? P.x0 + i * P.pw : i <= dom.e || !split() ? P.x0 + i * P.bw : P.xl + ((i - dom.e) / (st.V.len - dom.e)) * (P.xc - P.xl)), /** The axis stops early, nobody lands after it, and some never land: they stand beside its end, at the end of the clock. */ jumps = () => split() && !gap() && !allOut(st.T, dom.e);
  /** The bar at a place, counted from the moment. Right of the break it is the end. */
  const barAtX = (x) => (x <= P.xe + 2 || !split() ? clamp(Math.round((x - P.x0) / P.bw), 1, Math.min(st.V.len, Math.max(1, Math.floor(dom.e)))) : st.V.len);
  const Y = (p) => P.t + ((dom.hi - p) / (dom.hi - dom.lo)) * P.h, Yi = (y) => dom.hi - ((y - P.t) / P.h) * (dom.hi - dom.lo);
  const axis = () => { P.xe = P.xc - dom.w; P.bw = (P.xe - P.x0) / dom.e; P.xl = P.xe + (dom.w * P.brk) / (P.brk + P.lateW); P.ticks = null; };
  const pct = (p) => { const v = (p / st.V.price - 1) * 100; return `${v < -0.0049 ? "−" : v > 0.0049 ? "+" : ""}${Math.abs(v).toFixed(2)}%`; };
  const label = (p) => (percent ? pct(p) : priceWords(p, st.V.S.digits));
  const tick = () => Math.max(st.V.S.tick || 0, 10 ** -st.V.S.digits), inTicks = () => tick() > 1.5 * 10 ** -st.V.S.digits, snap = (p) => tidy(Math.round(p / tick()) * tick(), st.V.S.digits);
  /** The small words on a tag: R for the target, how far away for the stop. */
  const tagWords = (k) => { const { V, T } = st, away = Math.abs(st[k] - V.price); if (narrow || (percent && k === "stop")) return k === "target" ? "Target" : "Stop"; if (k === "target") return `Target ${ratioWords(T.ratio)}R`; const f = away / V.price; return inTicks() && !percent ? `Stop ${Math.round(away / tick()).toLocaleString("en-US")} ticks` : `Stop ${(100 * f).toFixed(f < 0.001 ? 2 : 1)}%`; };
  function tagWide() { b2.font = `700 ${narrow ? 12 : 13.5}px ${FONT}`; let w = Math.max(...[st.V.price, st.stop, st.target].map((p) => b2.measureText(label(p)).width)); if (!narrow) { b2.font = `600 11.5px ${FONT}`; w = Math.max(w, ...["target", "stop"].map((k) => b2.measureText(tagWords(k)).width)); } return Math.ceil(w); }
  function look() { const cs = getComputedStyle(box); for (const k of Object.keys(LOOK.dark)) col[k] = cs.getPropertyValue(`--${k}`).trim() || LOOK.dark[k]; col.dark = parseInt(col.bg.slice(1, 3), 16) < 128; col.by = [col.target, col.none, col.stop]; }
  function layout() {
    if (!st) return false; const all = box.clientWidth; narrow = all < 700; mid = !narrow && all < 960; flag("narrow", narrow); flag("mid", mid); noteWords();
    const r = stage.getBoundingClientRect(); W = r.width; H = r.height; if (!(W > 60 && H > 60)) return false;
    dpr = Math.min(devicePixelRatio || 1, 2); for (const c of [cb, cg, cf]) { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
    look(); const tw = tagWide(), ax = Math.max(narrow ? 60 : mid ? 90 : 98, tw + (narrow ? 18 : 36)), gut = narrow ? 34 : mid ? 56 : 78, railW = rail && !narrow ? (mid ? 160 : 232) : 0, len = st.V.len;
    P = { t: note ? Math.round(noteEl.offsetHeight) + (narrow ? 8 : 9) : 6, ax, tw, gut, tick: narrow ? 11 : 12, brk: narrow ? 9 : 14, lateW: narrow ? 28 : mid ? 42 : 58 }; P.h = H - P.t - 24; P.axX = W - railW - ax; P.xc = P.axX - gut;
    P.x0 = Math.round(P.xc * (percent ? 0.42 : narrow ? 0.26 : mid ? 0.25 : 0.295)); P.pw = clamp((P.xc - P.x0) / len, narrow ? 4.8 : mid ? 5.5 : 7, 20); P.seen = Math.min(Math.floor(P.x0 / P.pw), st.V.d * st.V.S.M + st.V.k + 1);
    for (const t of Object.values(tags)) t.style.width = `${ax - (narrow ? 0 : 4)}px`; for (const e of Object.values(strips)) e.style.width = `${P.axX - P.x0}px`;
    Object.assign(probeEl.style, { left: `${P.x0}px`, top: `${P.t}px`, width: `${P.xc - P.x0}px`, height: `${P.h}px` });
    noteEl.style.right = `${railW}px`; fitRail(); P.tall = null; dom.e = Math.min(dom.e, len);
    axis(); GL.size(); back = true; ver++; return true;
  }
  /** The numbers at the right in the largest form that fits: as they are, without the "half by", in smaller figures, without the small words. Counted from the lines of words at rest, so that nothing changes size while the ghosts run. */
  let form = 0, fitFor = 0;
  function fitRail() {
    if (!rail || narrow) { form = 0; return flag("fit", false); }
    const d = mid ? 16 : 18, both = (fitFor = bothShort(st.T) ? 1 : 0), need = [3 * (mid ? 66 : 79) + d * (4 + both + (mid ? 2 : 0)), 3 * (mid ? 66 : 79) + d * (4 + both), 3 * (mid ? 66 : 67) + d * (4 + both), 0]; form = need.findIndex((x, i) => x + (i < 2 ? 24 : 12) <= H - 22 || !x); flag("fit", form ? String(form) : false); counts = "";
  }
  /** The most room a pile may take: a quarter of the height. The picture always leaves it, so a pile never shrinks because its line is near the edge. */
  const shape = (e, w, keep = null) => { const room = P.h * (keep ? 0.45 : 0.25); return pileShape(st.T.outs, st.V.len, (P.xc - w - P.x0) / e, { room: [room, room], big: narrow ? 7.5 : 11, least: narrow ? 3.6 : 5.2, bin: narrow ? 6 : 10, end: e, late: Math.max(8, (w * P.lateW) / (P.brk + P.lateW)), keep }); };
  /** The last bar of the axis. While the real day is on show, it reaches the bar where that day landed. */
  const fit = () => axisEnd(st.V, st.T, S.realOn ? st.at : null);
  /** What the picture should show: both lines with their piles, as much of the day before as fits, and the ghosts in time. */
  function goal() {
    const { V } = st, e = fit(), w = e < V.len && anyLate(st.T, e) ? P.brk + P.lateW : 0, wide = st.blind ? Math.max(Math.abs(st.stop - V.price), Math.abs(st.target - V.price)) : 0, stop = wide ? V.price - wide : st.stop, target = wide ? V.price + wide : st.target, up = Math.max(stop, target), lo = Math.min(stop, target), [tT, tS] = shape(e, w).tall, edge = narrow ? 14 : 24, pu = (st.side === "short" ? tS : tT) + edge, pd = (st.side === "short" ? tT : tS) + edge;
    const Z = V.S, a = V.d * Z.M + V.k; let h = -Infinity, l = Infinity;
    for (let j = Math.max(0, a - P.seen + 1); j <= a; j++) if (Z.real[j]) { h = Math.max(h, Z.H[j]); l = Math.min(l, Z.L[j]); }
    if (S.realOn) for (const x of X0.real.slice(0, Math.ceil(e))) { h = Math.max(h, Math.log(x.h)); l = Math.min(l, Math.log(x.l)); }
    h = Math.exp(h); l = Math.exp(l); const span = up - lo, far = S.realOn ? 1.2 : 0.55;
    let hi = Math.max(up, Math.min(h, up + span * far)), low = Math.min(lo, Math.max(l, lo - span * far));
    for (let i = 0; i < 40; i++) { const s = (hi - low) / P.h; hi = Math.max(hi, up + pu * s, Math.min(h, up + span * far) + 6 * s); low = Math.min(low, lo - pd * s, Math.max(l, lo - span * far) - 6 * s); }
    return { lo: low, hi, e, w };
  }
  function moveTo(ms) {
    const g = goal(), same = Math.abs(g.hi - dom.hi) + Math.abs(g.lo - dom.lo) < (g.hi - g.lo) * 1e-6 && g.e === dom.e && g.w === dom.w; if (same) { S.to = null; return mesh(g.e); }
    if (!ms || rm.matches) { Object.assign(dom, g); S.to = null; axis(); mesh(g.e); back = true; return; } mesh(Math.max(g.e, dom.e)); S.from = { ...dom }; S.to = g; S.moveT0 = 0; S.moveMs = ms;
  }

  // ---- the clock of the picture
  // on a computer without a graphics chip the paths thin out while something moves, and all come back when it rests
  const pace = { asked: 0, wait: 16, share: 1, full: false, rest: 0 };
  let raf = 0, back = true; const kick = () => { if (!raf && !dead) { pace.asked = performance.now(); raf = requestAnimationFrame(frame); } }, EASE = 1.4, MAIN = 0.86;
  // most of the run belongs to the bars on the axis; the late ones pass in its last part
  const barOf = (u) => (gap() ? (u < MAIN ? dom.e * (u / MAIN) ** EASE : dom.e + ((st.V.len - dom.e) * (u - MAIN)) / (1 - MAIN)) : dom.e * u ** EASE);
  const partOf = (t) => (gap() ? (t <= dom.e ? MAIN * (t / dom.e) ** (1 / EASE) : MAIN + ((t - dom.e) / (st.V.len - dom.e)) * (1 - MAIN)) : (t / dom.e) ** (1 / EASE));
  const barNow = () => (S.u >= 1 ? st.V.len + 0.001 : barOf(S.u));
  function frame(now) {
    raf = 0; if (dead || !st || !P) return; const t0 = performance.now(); let busy = false;
    if (S.to) { S.moveT0 ||= now; const u = clamp((now - S.moveT0) / S.moveMs, 0, 1), e = 1 - (1 - u) ** 3; for (const k of ["lo", "hi", "e", "w"]) dom[k] = u < 1 ? S.from[k] + (S.to[k] - S.from[k]) * e : S.to[k]; axis(); back = true; if (u < 1) busy = true; else { S.to = null; mesh(dom.e); } }
    const heavy = !steady && (S.running || !!S.drag || !!S.to || S.scrub); clearTimeout(pace.rest);
    if (heavy) { pace.wait = pace.wait * 0.6 + (t0 - pace.asked) * 0.4; if (pace.wait > 60 && pace.share > 0.13) { pace.share = Math.max(0.13, pace.share * 0.55); pace.wait = 30; } else if (pace.wait < 22 && pace.share < 1) pace.share = Math.min(1, pace.share * 1.06); if ((pace.share < 1 || S.scrub) && !S.running && !S.to && !pace.full) pace.rest = setTimeout(() => { pace.full = true; S.scrub = false; kick(); }, 160); }
    if (S.running) { S.t0 ||= now; S.u = clamp((now - S.t0) / S.ms, 0, 1); busy = true; if (S.u >= 1) { S.running = false; if (GL.slow) S.glow = 0; rails(); on.end?.("run"); } }
    if (!S.running && S.glow > 0 && !S.hold) { S.glow = Math.max(0, S.glow - 0.045); busy = true; }
    if (S.realOn && S.real < 1 && !S.running) { S.realT0 ||= now; S.real = clamp((now - S.realT0) / S.realMs, 0, 1); busy = true; if (S.real >= 1) { rails(); on.end?.("reveal"); } }
    if (dead || !st || !P) return; if (S.drag && S.drag !== "entry") edge(now);
    const want = S.probe || S.ghost >= 0 ? 0.35 : S.realOn ? 0.5 : 1; if (rm.matches || S.hold) S.dim = want; else if (Math.abs(want - S.dim) > 0.01) { S.dim += (want - S.dim) * 0.25; busy = true; } else S.dim = want;
    const lift = S.drag === "target" || (!S.drag && S.over === "target") ? [2.6, 0.5, 0.5] : S.drag === "stop" || (!S.drag && S.over === "stop") ? [0.5, 0.5, 2.6] : [1, 1, 1];
    for (let i = 0; i < 3; i++) if (rm.matches) S.boost[i] = lift[i]; else if (Math.abs(lift[i] - S.boost[i]) > 0.02) { S.boost[i] += (lift[i] - S.boost[i]) * 0.3; busy = true; } else S.boost[i] = lift[i];
    { const o = S.dim.toFixed(2); if (GL.canvas.style.opacity !== o) GL.canvas.style.opacity = o; }
    if (back) { drawBack(); back = false; } if (st.blind) GL.clear(); else if (GL.draw(heavy && !pace.full ? pace.share : 1) === false) busy = true; pace.full = false; drawFront(); if (place()) busy = true;
    cost.last = performance.now() - t0; cost.frame = cost.frame ? cost.frame * 0.9 + cost.last * 0.1 : cost.last; cost.worst = Math.max(cost.worst, cost.last); cost.frames++;
    if (busy) kick();
  }
  /** Held against the edge for a moment, a line keeps going and the picture makes room: the deeper in the edge, the faster. By the clock, not by frames. */
  let edgeY = null, edgeAt = 0, edgeT = 0, edgeLast = 0, edgeUp = true;
  function edge(now) {
    if (edgeY === null) return; const zone = narrow ? 16 : 20, over = P.t + zone - edgeAt, under = edgeAt - (P.t + P.h - zone), deep = Math.max(over, under); if (deep <= 0) { edgeT = 0; return; } edgeUp = over > 0; if (!edgeT) edgeT = edgeLast = now;
    const dt = Math.min(50, now - edgeLast) / 1000; edgeLast = now; if (now - edgeT < 450) return kick();
    // it stops where no ghost has ever been; the other line keeps its place, so its pile keeps its room
    const by = (dom.hi - dom.lo) * dt * (0.07 + 0.16 * Math.min(1.5, deep / zone)), p = X0.price, end = over > 0 ? p * Math.exp(X0.reach) : p * Math.exp(-X0.reach), other = S.drag === "target" ? st.stop : st.target, f = clamp((Y(other) - P.t) / P.h, 0, 1);
    if (over > 0) { if (Yi(edgeY) >= end) return; dom.hi += by; if (other < p) dom.lo = Math.min(dom.lo, (other - (1 - f) * dom.hi) / f); } else { if (Yi(edgeY) <= end) return; dom.lo = Math.max(p * 0.01, dom.lo - by); if (other > p) dom.hi = Math.max(dom.hi, (other - f * dom.lo) / (1 - f)); } back = true; kick(); setLine(S.drag, Yi(edgeY));
  }

  // ---- the trails: WebGL2 with one layer a colour, so no two colours ever mix; plain canvas where there is none
  const GL = (() => {
    let g = null, ok = false, pT, pC, seg, st4, base, vao, count = 0, land = null, TW = 1, TH = 1, u = {}, uc = {}, rev = 0, drawnBase = "", drawnAll = "", slow = false, hand = null, handed = false, inkT = 0, inkKey = "", sent = null, sentAt = 0, fading = "";
    const VS = `#version 300 es
in vec2 q;in vec4 s;in vec3 z;uniform highp sampler2D st;uniform int row,tw,th;uniform float T,stp,flip;uniform vec2 res;uniform vec4 m;uniform float hw,glow,live;out float d;out float age;flat out vec4 ch;
float R(float r){return flip>.5?-r/(1.+r):r;}
vec2 sc(float x,float r){return vec2(m.x+x*m.y,m.z+r*m.w);}
vec2 nr(vec2 a,vec2 b){vec2 v=normalize(b-a+vec2(1e-3,0.));return vec2(-v.y,v.x);}
void main(){d=0.;age=0.;ch=vec4(0.);int j=int(z.x);vec4 S=texelFetch(st,ivec2(j%tw,row*th+j/tw),0);
if(s.x>=S.x||S.w<=0.||T<=s.x){gl_Position=vec4(2.,2.,2.,1.);return;}
float r0=R(s.y),r1=R(s.w),x1=s.z;bool last=S.x<=x1;if(last){x1=S.x;r1=S.y;}
vec2 A=sc(s.x,r0),E=sc(x1,r1),n=nr(A,E),na=n,nb=n;if(s.x>0.)na=normalize(n+nr(sc(s.x-stp,R(z.y)),A));if(!last&&T>=x1)nb=normalize(n+nr(E,sc(x1+stp,R(z.z))));
if(T<x1){E=mix(A,E,(T-s.x)/(x1-s.x));x1=T;}
vec2 k=q.x<.5?na:nb;vec2 p=(q.x<.5?A:E)+k*q.y*hw/max(dot(k,n),.5);
bool run=live>.5&&T<S.x;age=run?T-mix(s.x,x1,q.x):0.;float o=S.z,gain=run||live<.5?1.:1.+glow*2.4*exp((S.x-T)*.55*m.y/12.);d=q.y;
ch=(run?vec4(0,0,0,1):o<.5?vec4(1,0,0,0):o<1.5?vec4(0,1,0,0):vec4(0,0,1,0))*S.w*gain;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`;
    const FS = `#version 300 es
precision highp float;in float d;in float age;flat in vec4 ch;uniform float fade;out vec4 o;void main(){o=ch*exp(-d*d*3.2)*(fade>0.?.05+1.5*exp(-age*fade):1.);}`;
    const VC = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
    // each pixel belongs to the colour with the most ghosts there: blue over orange never makes salmon
    const FC = `#version 300 es
precision highp float;uniform sampler2D t;uniform vec3 a,b,c,lit,boost;uniform float k,cap,lk;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 D=texelFetch(t,p,0);vec3 w=D.rgb*boost;float m=max(w.r,max(w.g,w.b));vec3 h=w.r>=m?a:w.b>=m?c:b;float bo=w.r>=m?boost.r:w.b>=m?boost.b:boost.g;
float al=min(.95,cap*mix(1.,bo,.62))*(1.-exp(-k*m)),L=1.-exp(-lk*D.a);o=vec4(mix(h*al,lit,L),al+L*(1.-al));}`;
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(x)); return x; };
    const prog = (v, f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error(g.getProgramInfoLog(p)); return p; };
    const nearest = (t, w, h, inner, f, ty, v) => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, inner, w, h, 0, f, ty, v); for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.NEAREST); for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE); };
    /** A picture kept on the graphics side, the size of the canvas. */
    const store = (inner, f) => { const x = { t: g.createTexture(), f: g.createFramebuffer() }; x.fit = () => { nearest(x.t, cg.width, cg.height, inner, f, g.HALF_FLOAT, null); g.bindFramebuffer(g.FRAMEBUFFER, x.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x.t, 0); g.bindFramebuffer(g.FRAMEBUFFER, null); }; return x; };
    function init() {
      try {
        g = cg.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true, preserveDrawingBuffer: false });
        if (!g || !(g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float"))) throw Error("no float buffer");
        g.getExtension("EXT_float_blend");
        pT = prog(VS, FS); pC = prog(VC, FC); for (const n of ["st", "row", "tw", "th", "T", "stp", "flip", "res", "m", "hw", "glow", "live", "fade"]) u[n] = g.getUniformLocation(pT, n); for (const n of ["t", "a", "b", "c", "lit", "boost", "k", "cap", "lk"]) uc[n] = g.getUniformLocation(pC, n);
        vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), g.STATIC_DRAW);
        const at = (n, size, stride, off, div) => { const a = g.getAttribLocation(pT, n); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, size, g.FLOAT, false, stride, off); g.vertexAttribDivisor(a, div); };
        at("q", 2, 0, 0, 0); seg = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, seg); at("s", 4, 28, 0, 1); at("z", 3, 28, 16, 1); g.bindVertexArray(null);
        st4 = g.createTexture(); base = store(g.RGBA16F, g.RGBA); sent = null; ok = true;
        // no graphics chip: the processor draws WebGL too, and the page stands still while it hands each picture over. A film (steady) can wait
        const name = g.getExtension("WEBGL_debug_renderer_info"); slow = !steady && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(g.getParameter(name ? name.UNMASKED_RENDERER_WEBGL : g.RENDERER))); if (slow && !hand) { hand = layer(); hand.style.opacity = 0; cg.after(hand); }
      } catch { ok = false; if (g) { g = null; const c = cg.cloneNode(); cg.replaceWith(c); plainCanvas = c; } }
    }
    let plainCanvas = cg;
    /** The paths of n ghosts and their mirrors into one stored picture. `row` is where the table says how each one ends. */
    function trails(to, n, row, T, live, glow) {
      const w = cg.width, h = cg.height, s = (P.h / (dom.hi - dom.lo)) * X0.price, right = Math.round((split() ? P.xe : P.xc) * dpr); g.viewport(0, 0, w, h); g.bindFramebuffer(g.FRAMEBUFFER, to.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(pT); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, st4); g.uniform1i(u.st, 0); g.uniform1i(u.tw, TW); g.uniform1i(u.th, TH); g.uniform1f(u.stp, X0.step);
      g.uniform4f(u.m, P.x0 * dpr, P.bw * dpr, (P.t + ((dom.hi - X0.price) / (dom.hi - dom.lo)) * P.h) * dpr, -s * dpr); g.uniform2f(u.res, w, h); g.uniform1f(u.hw, (narrow ? 0.95 : 1.15) * dpr); g.enable(g.SCISSOR_TEST); g.scissor(0, Math.round((H - P.t - P.h) * dpr), right, Math.round(P.h * dpr)); g.bindVertexArray(vao);
      g.uniform1f(u.T, T); g.uniform1f(u.glow, glow); g.uniform1f(u.live, live); g.uniform1f(u.fade, live === 1 ? 26 / Math.max(6, dom.e / 6) / 4 : 0);
      for (const f of [0, 1]) { g.uniform1f(u.flip, f); g.uniform1i(u.row, row + f); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, Math.min(count, n * X0.pts)); }
      g.disable(g.SCISSOR_TEST); g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.BLEND);
    }
    /**
     * The run on a computer without a graphics chip: a plain canvas that is never cleared, so a frame costs only what came new since the
     * last one. White and faint while a ghost runs, in its colour once it lands. The full picture takes over when the run ends.
     */
    function sketch() {
      const c = hand.getContext("2d"), { rows, close, price } = X0, T = barNow(), cut = Math.min(split() ? dom.e : st.V.len, T), key = scale(), o = String(+S.dim.toFixed(2)), skip = Math.max(1, Math.ceil(rows.length / 260)), hop = Math.max(1, Math.ceil(dom.e / 60)), block = TW * TH * 4; c.setTransform(dpr, 0, 0, dpr, 0, 0); if (hand.style.opacity !== o) hand.style.opacity = o;
      if (key !== inkKey || T < inkT) { c.clearRect(0, 0, W, H); inkKey = key; inkT = 0; } if (T <= inkT) return;
      const run = new Path2D(), three = [new Path2D(), new Path2D(), new Path2D()], way = (q, i, f) => { const r = close(q, i); return f ? -r / (1 + r) : r; };
      for (let j = 0; j < rows.length; j += skip) for (const f of [0, 1]) {
        const z = f * block + 4 * j, end = land[z], q = rows[j]; if (end <= inkT) continue;
        // within the bar that touches a line, straight to that line and never past it
        const at = (t) => { const i = Math.floor(t), a = way(q, i, f), u = t - i; return Y(price * (1 + (!u ? a : i + 1 > end ? a + (land[z + 1] - a) * Math.min(1, 2 * u) : a + (way(q, i + 1, f) - a) * u))); };
        if (end <= T) { const p = three[land[z + 2]], to = Math.min(end, cut); p.moveTo(X(0), Y(price)); for (let i = hop; i < to; i += hop) p.lineTo(X(i), at(i)); p.lineTo(X(to), end <= cut ? Y(price * (1 + land[z + 1])) : at(cut)); }
        else if (inkT < cut) { run.moveTo(X(inkT), at(inkT)); for (let i = Math.floor(inkT) + 1; i < cut; i += hop) run.lineTo(X(i), at(i)); run.lineTo(X(cut), at(cut)); }
      }
      c.save(); c.beginPath(); c.rect(P.x0, P.t, (split() ? P.xe : P.xc) - P.x0, P.h); c.clip(); c.lineWidth = 1; c.lineJoin = "round"; c.globalAlpha = 0.13; c.strokeStyle = col.ink; c.stroke(run); c.globalAlpha = 0.3; three.forEach((p, i) => { c.strokeStyle = col.by[i]; c.stroke(p); }); c.restore(); inkT = T;
    }
    /** Which of the two is seen: the run drawn by hand, or the full picture. By hand it fades out only over the picture it was drawn for. */
    function hands(on) { handed = on; sent = null; hand.style.transition = on || inkKey !== scale() ? "none" : "opacity .3s"; hand.style.opacity = on ? 1 : 0; cg.style.visibility = on ? "hidden" : ""; fading = on ? "" : inkKey; inkKey = ""; }
    const scale = () => `${rev}/${dom.lo}/${dom.hi}/${dom.e}/${dom.w}`;
    const api = {
      init, get on() { return ok; }, get slow() { return ok && slow; }, get canvas() { return plainCanvas; },
      size() { rev++; if (!ok) { if (plainCanvas !== cg) { plainCanvas.width = cb.width; plainCanvas.height = cb.height; } return; } if (hand) { hand.width = cb.width; hand.height = cb.height; inkKey = ""; } base.fit(); },
      moment() {
        const { rows, step, pts, far, close } = X0, n = rows.length; TW = Math.min(2048, n); TH = Math.ceil(n / TW); if (land?.length !== TW * TH * 8) land = new Float32Array(TW * TH * 8); rev++; if (!ok) return;
        const a = new Float32Array(n * pts * 7); let z = 0; const line = new Float64Array(pts + 3);
        rows.forEach((q, j) => { for (let i = 0; i <= pts; i++) line[i + 1] = i ? close(q, Math.min(far, i * step)) : 0; line[0] = 0; line[pts + 2] = line[pts + 1]; for (let i = 0; i < pts; i++) { a[z++] = i * step; a[z++] = line[i + 1]; a[z++] = Math.min(far, (i + 1) * step); a[z++] = line[i + 2]; a[z++] = j; a[z++] = line[i]; a[z++] = line[i + 3]; } });
        count = n * pts; g.bindBuffer(g.ARRAY_BUFFER, seg); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW);
      },
      /** Where each ghost lands, as it was and upside down. */
      state() {
        if (!X0?.pts || !land) return; const { rows, price } = X0, { outs } = st.T, tR = st.target / price - 1, sR = st.stop / price - 1, len = st.V.len, block = TW * TH * 4; rev++;
        rows.forEach((q, j) => { for (const f of [0, 1]) { const o = outs[2 * q + f], z = f * block + 4 * j; land[z] = o ? Math.abs(o) - 0.5 : len + 0.0005; land[z + 1] = o > 0 ? tR : o < 0 ? sR : 0; land[z + 2] = o > 0 ? 0 : o < 0 ? 2 : 1; land[z + 3] = 1; } });
        if (ok) nearest(st4, TW, TH * 2, g.RGBA32F, g.RGBA, g.FLOAT, land);
      },
      /** `share`: the part of the ghosts a slow computer draws while something moves. While the pointer moves nothing is drawn again here. False: the picture is not there yet, ask again. */
      draw(share) {
        if (!ok) return plain(); if (slow && S.running) { if (!handed || sent) hands(true); return sketch(); } const all = X0.rows.length * (narrow ? 0.5 : 1), T = barNow(), live = S.u < 1 ? 1 : S.glow > 0 ? 0.6 : 0, moving = S.running || S.drag || S.to || S.scrub, n = Math.max(1, Math.round(all * (moving ? share : 1))), key = `${rev}/${dom.lo}/${dom.hi}/${dom.e}/${dom.w}/${T}/${live}/${S.glow}/${n}`, k2 = `${key}|${S.boost}`; if (fading && fading !== scale()) { hand.style.transition = "none"; fading = ""; } if (k2 === drawnAll) { if (handed) hands(false); return; }
        // the run is over: the full picture is drawn out of sight, and shown once it is there. Shown at once, the page would stand still for it. Until
        // then the one drawn by hand goes on with whatever moves
        const wait = handed && !sent; if (handed && sent) { if (g.getSyncParameter(sent, g.SYNC_STATUS) !== g.SIGNALED && performance.now() - sentAt < 2000) { sketch(); return false; } hands(false); } drawnAll = wait ? "" : k2;
        if (key !== drawnBase) { trails(base, n, 0, T, live, S.glow); drawnBase = key; }
        const many = Math.sqrt(274 / (2 * n)); g.viewport(0, 0, cg.width, cg.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(pC); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, base.t); g.uniform1i(uc.t, 0); g.uniform3fv(uc.a, hex(col.target)); g.uniform3fv(uc.b, hex(col.none)); g.uniform3fv(uc.c, hex(col.stop)); g.uniform3fv(uc.lit, hex(col.ink)); g.uniform3fv(uc.boost, S.boost);
        g.uniform1f(uc.k, 0.8 * many); g.uniform1f(uc.cap, col.dark ? 0.3 + 0.25 * S.glow : 0.3 + 0.2 * S.glow); g.uniform1f(uc.lk, live === 1 ? 0.75 * Math.max(0.45, many) : 0); g.drawArrays(g.TRIANGLES, 0, 3);
        if (wait) { sent = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); sentAt = performance.now(); g.flush(); sketch(); return false; }
      },
      clear() { if (handed) hands(false); drawnAll = ""; if (!ok) return plainCanvas.getContext("2d")?.clearRect(0, 0, plainCanvas.width, plainCanvas.height); g.bindFramebuffer(g.FRAMEBUFFER, null); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); },
      destroy() { if (g) g.getExtension("WEBGL_lose_context")?.loseContext(); g = null; ok = false; },
    };
    /** Without WebGL: each colour as one flat layer, drawn again only when something changed and nothing is being dragged. */
    let drawn = "";
    function plain() {
      const T = barNow(), key = `${rev}/${T}/${dom.lo}/${dom.hi}/${dom.e}`; if (S.drag || key === drawn) return; drawn = key;
      const c = plainCanvas.getContext("2d"); if (!c) return; const { rows, close, price } = X0, to = Math.min(dom.e, st.V.len, T), skip = Math.max(1, Math.ceil(rows.length / 260)), hop = Math.max(1, Math.ceil(dom.e / 60)); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(0, P.t, W, P.h); c.clip(); c.lineWidth = 1;
      const three = [new Path2D(), new Path2D(), new Path2D()], block = TW * TH * 4;
      for (let j = 0; j < rows.length; j += skip) for (const f of [0, 1]) { const z = f * block + 4 * j, end = land[z], p = three[land[z + 2]]; p.moveTo(X(0), Y(price)); for (let i = hop; ; i += hop) { const t = Math.min(i, to); if (t >= end) { p.lineTo(X(end), Y(price * (1 + land[z + 1]))); break; } const r = close(rows[j], Math.round(t)); p.lineTo(X(t), Y(price * (1 + (f ? -r / (1 + r) : r)))); if (t >= to) break; } }
      c.globalAlpha = 0.24; [1, 2, 0].forEach((i) => { c.strokeStyle = col.by[i]; c.stroke(three[i]); }); c.restore();
    }
    const lost = (e) => { e.preventDefault(); ok = false; if (handed) hands(false); }, won = () => { if (dead) return; init(); api.size(); drawnBase = drawnAll = ""; if (X0?.pts) { api.moment(); api.state(); } kick(); };
    cg.addEventListener("webglcontextlost", lost); cg.addEventListener("webglcontextrestored", won);
    return api;
  })();

  // ---- the still layer: candles, price, time
  const sharp = (v) => Math.round(v * dpr) / dpr;
  function text(c, s, x, y, { w = 400, s: size = 12, a = "left", c: fill = col.soft, back: paper = false } = {}) { c.font = `${w} ${size}px ${FONT}`; c.textAlign = a; c.textBaseline = "middle"; if (paper) { c.setLineDash([]); c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = col.bg; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); }
  function candle(c, x, w, b, al = 1) {
    const up = b.c >= b.o, yo = Y(b.o), yc = Y(b.c), wide = Math.max(1, sharp(w)), l = sharp(x - wide / 2), top = sharp(Math.min(yo, yc)), h = Math.max(1 / dpr, sharp(Math.abs(yo - yc))), body = up ? col.up : col.down, edge = col.dark ? (up ? col.up : col.down) : col.ink, wick = wide > 5 ? 1.25 : 1;
    c.globalAlpha = al; c.fillStyle = edge; const wx = sharp(x - wick / 2), yh = sharp(Y(b.h)), yl = Math.max(yh + 1, sharp(Y(b.l))); if (al < 1) { if (top > yh) c.fillRect(wx, yh, wick, top - yh); if (yl > top + h) c.fillRect(wx, top + h, wick, yl - top - h); } else c.fillRect(wx, yh, wick, yl - yh); c.fillRect(l, top, wide, Math.max(1, h));
    if (!col.dark && up && wide > 3 && h > 2.4) { c.fillStyle = body; c.fillRect(l + 1, top + 1, wide - 2, h - 2); } c.globalAlpha = 1;
  }
  const nice = (raw) => { const m = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= raw * 0.999); };
  function priceTicks() { const span = dom.hi - dom.lo, base = percent ? st.V.price : 0, unit = percent ? st.V.price / 100 : 1, s = nice(span / unit / (P.h / (narrow ? 54 : 48))), out = []; for (let v = Math.ceil((dom.lo - base) / unit / s) * s; base + v * unit < dom.hi; v += s) out.push({ p: base + v * unit, s, v }); return out; }
  const places = (s) => { const e = Math.max(0, -Math.floor(Math.log10(s) + 1e-9)); return Math.abs(s * 10 ** e - Math.round(s * 10 ** e)) > 1e-6 ? e + 1 : e; };
  const tickWords = (t) => (percent ? `${t.v > 1e-9 ? "+" : t.v < -1e-9 ? "−" : ""}${Math.abs(t.v).toFixed(places(t.s))}%` : priceWords(t.p, Math.min(st.V.S.digits, places(t.s))));
  /** Times under the picture: round clock times on both sides of now, and the date where a new day of the file begins. */
  function timeTicks() {
    if (P.ticks) return P.ticks; const { V } = st, out = [], tf = V.S.tf, wide = narrow ? 50 : 74, end = Math.floor(dom.e);
    if (V.S.whole) { const e = Math.max(1, Math.ceil(wide / P.bw)), b = Math.max(1, Math.ceil(wide / P.pw)); for (let i = e; i <= end; i += e) out.push({ i, s: whenWords(V, i) }); for (let i = -b; -i < P.seen; i -= b) out.push({ i, s: whenWords(V, i) }); return (P.ticks = out); }
    const step = (bw) => [1, 2, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440].find((m) => m >= tf && (m / tf) * bw >= wide) ?? 1440, past = step(P.pw), next = step(P.bw), M = V.S.M;
    for (let i = -P.seen + 1; i <= end; i++) { if (!i) continue; const t = clockAt(i); if ((V.k + i + 1) % M === 0 && i < end) out.push({ i, s: quiet ? "" : dayWords(clockAt(i + 1 + (M >> 1)), false), day: true }); if (((t % 864e5) / 6e4) % (i < 0 ? past : next) === 0) out.push({ i, s: clockWords(t) }); }
    return (P.ticks = out.sort((a, b) => !!b.day - !!a.day));
  }
  function drawBack() {
    layMarks(); const c = b2, { V } = st, Z = V.S, yB = P.t + P.h, a = V.d * Z.M + V.k, cutAt = gap(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    // the shelf the race runs on: between the lines only, so the piles outside don't look like prices
    const y1 = Y(Math.max(st.stop, st.target)), y2 = Y(Math.min(st.stop, st.target)), shelf = cutAt ? [[P.x0, P.xe], [P.xl, P.xc]] : [[P.x0, P.xc]]; if (!st.blind) { c.fillStyle = col.panel; c.globalAlpha = col.dark ? 0.75 : 0.6; for (const [l, r] of shelf) c.fillRect(l, y1, r - l, y2 - y1); c.globalAlpha = 1; }
    for (const t of priceTicks()) { const y = sharp(Y(t.p)); c.fillStyle = col.hair; c.fillRect(0, y, P.x0, 1); if (y > y1 && y < y2) { c.globalAlpha = 0.8; c.fillStyle = col.line; for (const [l, r] of shelf) c.fillRect(l, y, r - l, 1 / dpr); c.globalAlpha = 1; } }
    for (const t of timeTicks()) if (t.day) { c.fillStyle = col.line; c.fillRect(sharp(X(t.i)), P.t, 1, P.h + 5); }
    c.save(); c.beginPath(); c.rect(0, P.t, P.x0, P.h); c.clip(); let high = -Infinity, low = Infinity;
    for (let g = 0; g < P.seen; g++) { const j = a - g; if (!Z.real[j]) continue; const b = { o: Math.exp(Z.O[j]), h: Math.exp(Z.H[j]), l: Math.exp(Z.L[j]), c: Math.exp(Z.C[j]) }; high = Math.max(high, b.h); low = Math.min(low, b.l); candle(c, P.x0 - (g + 0.5) * P.pw, Math.max(1, P.pw * 0.66), b); }
    // a fast move leaves the picture softly, not cut
    for (const [out, y, d] of [[high > dom.hi, P.t, 1], [low < dom.lo, yB, -1]]) if (out) { const f = c.createLinearGradient(0, y, 0, y + 26 * d); f.addColorStop(0, col.bg); f.addColorStop(1, `${col.bg}00`); c.fillStyle = f; c.fillRect(0, Math.min(y, y + 26 * d), P.x0 - 1, 26); } c.restore();
    c.fillStyle = col.line; c.fillRect(0, sharp(yB), (cutAt ? P.xe : P.axX - 4), 1); if (cutAt) c.fillRect(P.xl, sharp(yB), P.axX - 4 - P.xl, 1); for (const x of [P.x0, P.xc]) c.fillRect(sharp(x), P.t, 1, P.h + 5);
    // the break: time jumps here
    if (cutAt || jumps()) { c.strokeStyle = col.faint; c.lineWidth = 1.25; c.beginPath(); const m = cutAt ? (P.xe + P.xl) / 2 : P.xc, d = narrow ? 2 : 2.5; for (const x of [m - d, m + d]) { c.moveTo(x - 2.5, yB + 5); c.lineTo(x + 2.5, yB - 5); } c.stroke(); }
    times(c, yB + 15, cutAt); if (!narrow && st.levels?.length) levels(c, a);
  }
  /** The words under the picture, the important ones first; one that would touch another is left out. */
  function times(c, y, cutAt) {
    const { V } = st, taken = (P.words = []), far = P.axX + P.ax; let late = 0; if (cutAt) late = pl.more[0] + pl.more[1];
    const put = (s, x, a, w, colour, must = false) => { c.font = `${w} ${P.tick}px ${FONT}`; const n = c.measureText(s).width; let l = a === "center" ? x - n / 2 : a === "right" ? x - n : x; l = clamp(l, 0, Math.max(0, far - n)); if (!must && taken.some((q) => l < q[1] + 12 && q[0] - 12 < l + n)) return; taken.push([l, l + n]); text(c, s, l, y, { c: colour, w, s: P.tick }); };
    const now = when(0), clock = quiet ? "" : clockName(V.S), end = X0.end ??= endName(V, { until: !!st.until }), short = end.replace(/ on .*$/, "");
    const out = split() && !cutAt ? allOut(st.T, dom.e) : 0; if (out) put(`all out by ${when(out, { day: false })}`, P.xc, "center", 600, col.ink, true); else if (cutAt && st.blind) put(`to ${narrow ? short : end}`, P.xl, "left", 600, col.ink, true); else if (cutAt) put(`${late ? late.toLocaleString("en-US") : "none"} later, to ${narrow ? short : end}`, P.xl, "left", 600, col.ink, true); else if (jumps()) { put(`to ${narrow ? short : end}`, P.xc + 8, "left", 600, col.ink, true); put(when(Math.round(dom.e), { day: false }), P.xc - 6, "right", 400, col.faint); } else put(narrow && !V.S.whole ? short : end, P.xc, "center", 600, col.ink, true);
    put(narrow ? now : `now, ${now}${clock ? ` ${clock}` : ""}`, P.x0, "center", 600, col.ink, true); if (cutAt) put(when(Math.round(dom.e), { day: false }), P.xe, "right", 400, col.faint);
    for (const t of timeTicks()) if (t.s) put(t.s, X(t.i), "center", t.day ? 600 : 400, t.day ? col.soft : col.faint);
  }
  /** The lines traders draw, over the past only: the ones that matter most, none on top of another, each with its name. */
  function levels(c, a) {
    const keep = [], used = [], most = clamp(Math.floor(P.h / 75), 2, 6), all = st.levels.filter((l) => l.price > dom.lo && l.price < dom.hi).map((l) => ({ ...l, y: sharp(Y(l.price)), at: rank(l.name) })).sort((p, q) => p.at - q.at); c.font = `400 11.5px ${FONT}`;
    for (const l of all) { const same = keep.find((q) => Math.abs(q.y - l.y) < 4); if (same) { const both = `${same.name}, ${l.name[0].toLowerCase()}${l.name.slice(1)}`; if (!same.name.includes(",") && c.measureText(both).width < P.x0 - 16) same.name = both; } else if (keep.length < most && !keep.some((q) => Math.abs(q.y - l.y) < 21) && c.measureText(l.name).width < P.x0 - 12) keep.push(l); }
    for (const l of keep) {
      // a place clear of candles, else the one with the fewest behind the words
      const place = (name) => { const w = c.measureText(name).width; let best = null, least = Infinity;
      for (let x = 2; x < P.x0 - w - 8 && least; x += 9) for (const dy of [-9, 10]) {
        const q0 = x - 5, r = x + w + 5, t = l.y + dy - 8, b = l.y + dy + 8; if (t < P.t || b > P.t + P.h || used.some((u) => q0 < u[1] && u[0] < r && t < u[3] && u[2] < b) || keep.some((q) => q !== l && q.y > t - 1 && q.y < b + 1)) continue;
        let hit = 0; for (let j = 0; j < P.seen && hit < least; j++) { const q = X(-j - 0.5); if (q > q0 && q < r && st.V.S.real[a - j] && Y(Math.exp(st.V.S.H[a - j])) < b && Y(Math.exp(st.V.S.L[a - j])) > t) hit++; } if (hit < least) { least = hit; best = [q0, r, t, b, x, dy]; }
      } return [least, best]; };
      let [hits, best] = place(l.name); if (hits && l.name.includes(",")) { const one = l.name.split(",")[0], z = place(one); if (z[0] < hits) { [hits, best] = z; l.name = one; } }
      // over candles only the lines that matter most, and only over a few of them: the table has them all
      if (best && hits <= (l.at < 10 ? 3 : 0)) used.push((l.best = best));
    }
    c.strokeStyle = col.faint; c.setLineDash([2, 4]); c.lineWidth = 1; c.beginPath(); for (const l of keep) if (l.best) { c.moveTo(0, l.y + 0.5); c.lineTo(P.x0, l.y + 0.5); } c.stroke(); c.setLineDash([]);
    for (const l of keep) if (l.best) text(c, l.name, l.best[4], l.y + l.best[5], { s: 11.5, back: true });
  }

  // ---- the living layer: piles, lines, the real day, the pointer
  let marks = [], bricks = [], pl = null, realMark = null, laid = "";
  /** Middle and width of a bin; -1 is the column for what lands after the axis ends. */
  const binAt = (b) => (b < 0 ? [(P.xl + P.xc) / 2, pl.lp, pl.lcols] : [X(b * pl.per) + Math.min(pl.w, P.xe - X(b * pl.per)) / 2, pl.p, pl.cols]);
  function layMarks() {
    const key = `${ver}/${dom.lo}/${dom.hi}/${dom.e}/${dom.w}/${S.realOn}/${!!S.keep}`; if (key === laid) return; laid = key;
    const { T, V } = st, { outs } = T, len = V.len; pl = shape(dom.e, dom.w, S.keep); marks = []; bricks = []; realMark = null; flag("marks", pl.dots ? "dots" : "bricks");
    const up = st.side !== "short", yT = Y(st.target), yS = Y(st.stop), dir = [up ? -1 : 1, up ? 1 : -1], base = [yT, yS], off = narrow ? 3 : 4, cnt = [new Uint32Array(pl.bins + 1), new Uint32Array(pl.bins + 1)], total = (k, b) => (b < 0 ? pl.more[k] : pl.n[k][b]), fat = !pl.dots && pl.h * dpr < 2.6;
    for (const f of [0, 1]) for (let g = f; g < outs.length; g += 2) {
      const o = outs[g]; if (!o) continue; const i = Math.abs(o), k = o > 0 ? 0 : 1, b = i - 0.5 > dom.e ? -1 : Math.min(pl.bins - 1, Math.floor((i - 1) / pl.per)), n = cnt[k][b + 1]++, [cx, p, cols] = binAt(b), row = Math.floor(n / cols), full = cols > 3 ? Math.min(cols, total(k, b) - row * cols) : cols;
      marks.push({ g, k: k * 2, x: cx + p * ((n % cols) + 0.5 - full / 2), y: base[k] + dir[k] * (off + pl.h * (row + 0.5)), w: p, t: i - 0.5, b, n });
    }
    if (fat) for (const k of [0, 1]) for (let b = -1; b < pl.bins; b++) if (cnt[k][b + 1]) bricks.push({ k: k * 2, b, n: cnt[k][b + 1] });
    // neither: outside the close, each at its own closing price, off the time axis
    const left = P.xc + (narrow ? 5 : 8), wideG = P.gut - (narrow ? 8 : 18), stay = []; for (const f of [0, 1]) for (let g = f; g < outs.length; g += 2) if (!outs[g]) { const r = X0.close(g >> 1, len); stay.push([g, Y(X0.price * (1 + (f ? -r / (1 + r) : r)))]); }
    let row = pl.dots ? pl.p : 6, rows, most; for (; ; row -= 0.5) { const lo = Math.min(yT, yS) + row / 2 + 2, hi = Math.max(yT, yS) - row / 2 - 2; rows = new Map(); for (const [g, y] of stay) { const i = Math.round(clamp(y, lo, Math.max(lo, hi)) / row); if (!rows.has(i)) rows.set(i, []); rows.get(i).push(g); } most = Math.max(1, ...[...rows.values()].map((r) => r.length)); if (most * row <= wideG || row <= 3) break; }
    const dx = Math.min(row, wideG / most); pl.dx = dx; pl.row = row; for (const [i, gs] of rows) gs.forEach((g, n) => marks.push({ g, k: 1, x: left + dx * (n + 0.5), y: i * row, w: dx, t: len - 0.02 }));
    pl.fat = fat; pl.off = off; pl.dir = dir; pl.base = base;
    if (S.realOn && st.at && st.at.end !== "neither") { const k = st.at.end === "target" ? 0 : 1, b = st.at.bar - 0.5 > dom.e ? -1 : Math.min(pl.bins - 1, Math.floor((st.at.bar - 1) / pl.per)), [cx, , cols] = binAt(b), r = Math.ceil(total(k, b) / cols), size = Math.max(pl.dots ? pl.p : 5, narrow ? 7 : 10); realMark = { k, x: cx, y: base[k] + dir[k] * (off + r * pl.h + size / 2 + 1), size, dir: dir[k] }; }
  }
  const lit = (m) => (S.probe ? S.probe.bars[m.g] > 0 : true);
  function drawMarks(c) {
    const T = barNow(), trim = narrow ? 0.45 : 0.7, r = pl.p / 2 - trim, dimmed = S.ghost >= 0 ? 0.35 : S.realOn && S.real > 0 ? 0.62 : 1, small = Math.max(0.8, pl.row / 2 - Math.min(trim, pl.row * 0.1)), now = S.u * S.ms;
    const groups = new Map(), put = (key, m) => { let a = groups.get(key); if (!a) groups.set(key, (a = [])); a.push(m); }, fresh = [];
    for (const m of marks) { if (m.t > T) continue; if (pl.fat && m.k !== 1 && !S.running && !S.probe) continue; if (S.running) { const age = now - partOf(m.t) * S.ms; if (age < 220) { fresh.push([m, 1 - age / 220]); if (pl.dots) continue; } } put(`${m.k}${m.g & 1}${lit(m) ? 1 : 0}`, m); }
    for (const [key, a] of groups) {
      const k = +key[0], size = k === 1 ? small : r, flip = key[1] === "1", al = dimmed * (key[2] === "1" ? 1 : 0.22); c.globalAlpha = al; c.beginPath();
      if (!pl.dots || (k === 1 && (pl.dx < pl.row || pl.row < 4))) { // flat bricks, on whole pixels
        const h = k === 1 ? pl.row - 1 : pl.h, gap = h * dpr >= 2.6 ? 1 / dpr : 0; c.fillStyle = col.by[k]; if (flip) c.globalAlpha = al * 0.55;
        for (const m of a) { const w = k === 1 ? Math.max(1 / dpr, pl.dx - (pl.dx > 3 ? 1 : 0)) : m.w, y0 = sharp(m.y - h / 2), y1 = sharp(m.y + h / 2); c.rect(m.x - w / 2, y0, w, Math.max(1 / dpr, y1 - y0 - gap)); } c.fill();
      } else if (!flip) { c.fillStyle = col.by[k]; for (const m of a) { c.moveTo(m.x + size, m.y); c.arc(m.x, m.y, size, 0, 7); } c.fill(); }
      else { c.strokeStyle = col.by[k]; const lw = Math.max(1, Math.min(1.9, size * 0.4)); c.lineWidth = lw; const q = Math.max(0.6, size - lw / 2); for (const m of a) { c.moveTo(m.x + q, m.y); c.arc(m.x, m.y, q, 0, 7); } c.stroke(); }
    }
    // bricks too flat to tell apart are drawn as one block a bin: days as they were at the line, upside down outside
    if (pl.fat && !S.running && !S.probe) { const solid = new Map(), all = new Map(); for (const m of marks) if (m.k !== 1 && m.t <= T) { const q = `${m.k}/${m.b}`; all.set(q, (all.get(q) ?? 0) + 1); if (!(m.g & 1)) solid.set(q, (solid.get(q) ?? 0) + 1); } for (const k of [0, 2]) for (const part of [0, 1]) { c.fillStyle = col.by[k]; c.globalAlpha = dimmed * (part ? 0.55 : 1); c.beginPath(); for (const b of bricks) if (b.k === k) { const s = solid.get(`${k}/${b.b}`) ?? 0, a = part ? s : 0, z = part ? (all.get(`${k}/${b.b}`) ?? 0) : s, i = k ? 1 : 0, y0 = pl.base[i] + pl.dir[i] * (pl.off + a * pl.h), y1 = pl.base[i] + pl.dir[i] * (pl.off + z * pl.h), [cx, w] = binAt(b.b); c.rect(cx - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0)); } c.fill(); } }
    // a mark that has just landed comes in its own colour, large, and settles
    if (fresh.length && pl.dots) for (const k of [0, 1, 2]) for (const f of [0, 1]) { c.globalAlpha = 1; c.fillStyle = c.strokeStyle = col.by[k]; c.lineWidth = Math.max(1, Math.min(1.9, r * 0.4)); c.beginPath(); for (const [m, u] of fresh) if (m.k === k && (m.g & 1) === f) { const q = (k === 1 ? small : r) * (1 + 0.75 * u); c.moveTo(m.x + q, m.y); c.arc(m.x, m.y, q, 0, 7); } if (f) c.stroke(); else c.fill(); }
    c.globalAlpha = 1;
  }
  /** One ghost as a line, up to where it landed or to where the clock of the run stands. It never passes the line it has reached. Behind the break it is one straight stroke, or nothing. */
  function trail(c, g, colour, w, al, T = Infinity, halo = false) {
    const o = st.T.outs[g], p = path(g), len = st.V.len, hit = Math.abs(o), cutAt = split() ? dom.e : Infinity, end = Math.min(o ? hit - 0.5 : len, T); c.beginPath(); c.moveTo(X(0), Y(X0.price));
    for (let i = 1; i <= len; i++) { if (i < end) { if (i <= cutAt) c.lineTo(X(i), Y(p.c[i - 1])); else if (!halo) break; continue; } if (end > cutAt && !halo) break; const a = i > 1 ? p.c[i - 2] : X0.price, there = o && i >= hit, z = there ? (o > 0 ? st.target : st.stop) : p.c[i - 1]; c.lineTo(X(end), Y(a + (z - a) * clamp((end - i + 1) / (there ? 0.5 : 1), 0, 1))); break; }
    c.lineJoin = "round"; if (halo) { c.globalAlpha = 0.8; c.strokeStyle = col.bg; c.lineWidth = w + 3; c.stroke(); } c.globalAlpha = al; c.strokeStyle = colour; c.lineWidth = w; c.stroke(); c.globalAlpha = 1;
  }
  function drawFront() {
    const c = f2, { V, T } = st, yB = P.t + P.h, len = V.len; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); layMarks();
    const yT = Y(st.target), yS = Y(st.stop), yE = Y(X0.price), ty = tagsAt(yT, yE, yS), hot = S.drag || S.over, t = barNow();
    c.save(); c.beginPath(); c.rect(0, P.t - 2, W, P.h + 3); c.clip();
    if (S.probe) drawLit(c);
    if (!st.blind) { if (!S.probe && S.ghost < 0) for (const g of X0.lit) { const o = T.outs[g], live = S.u < 1 && t < Math.abs(o || len + 1) - 0.5; trail(c, g, live ? col.ink : col.by[o > 0 ? 0 : o < 0 ? 2 : 1], live ? 1.5 : 1.35, (live ? 0.8 : col.dark ? 0.78 : 0.72) * (S.realOn ? 0.4 : 1), t); } drawMarks(c); }
    // while they run: one bright point a ghost, white until it lands, on its line at the latest
    if (S.u < 1) {
      c.fillStyle = col.ink; c.beginPath(); const x = X(t), i = Math.min(len - 1, Math.floor(t)), f = t - i, r = narrow ? 1 : X0.n > 400 ? 1.2 : 1.7, tR = st.target / X0.price - 1, sR = st.stop / X0.price - 1;
      for (const q of X0.rows) { const a = i ? X0.close(q, i) : 0, b = X0.close(q, i + 1); for (const w of [0, 1]) { const o = T.outs[2 * q + w], hit = Math.abs(o); if (o && t >= hit - 0.5) continue; const u = w ? -a / (1 + a) : a, there = o && i + 1 >= hit, v = there ? (o > 0 ? tR : sR) : w ? -b / (1 + b) : b, y = Y(X0.price * (1 + u + (v - u) * Math.min(1, there ? 2 * f : f))); c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } } c.fill();
    }
    if (S.realOn) drawReal(c);
    c.restore();
    // entry, target and stop, each to its price tag, and on to its number
    const el = (y, k, colour, w) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(P.x0, y); c.lineTo(P.axX - 12, y); c.lineTo(P.axX + 1, ty[k]); c.stroke(); }, both = !st.blind;
    c.globalAlpha = 0.75; el(yE, "entry", col.soft, 1); c.globalAlpha = 1; if (both) { el(yT, "target", col.target, hot === "target" ? 3.5 : 2.25); el(yS, "stop", col.stop, hot === "stop" ? 3.5 : 2.25); }
    if (rail && !narrow && S.oddY) for (const [k, i] of [["target", 0], ["stop", 2]]) { const x = P.axX + P.ax, d = mid ? 8 : 13; c.strokeStyle = col.by[i]; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 5, ty[k]); c.lineTo(x + 2, ty[k]); c.lineTo(x + d, S.oddY[i]); c.stroke(); }
    if (st.blind) for (const [k, i] of [["target", 0], ["stop", 2]]) for (const d of [1, -1]) { const y = Y(V.price + d * Math.abs(st[k] - V.price)); c.strokeStyle = col.by[i]; c.setLineDash([5, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(P.x0, y); c.lineTo(P.xc, y); c.stroke(); c.setLineDash([]); text(c, d > 0 === (k === "target") ? `long ${k}` : `short ${k}`, P.xc - 6, y + (d > 0 ? -9 : 10), { a: "right", c: col.soft, s: 11.5 }); }
    c.fillStyle = col.ink; c.strokeStyle = col.bg; c.lineWidth = 2; c.beginPath(); c.arc(P.x0, yE, narrow ? 4.5 : 5.5, 0, 7); c.fill(); c.stroke();
    if (!st.blind) tops(c);
    const shown = st.blind ? [ty.entry] : Object.values(ty); for (const k of priceTicks()) { const y = Y(k.p); if (y < P.t + 6 || y > yB - 6 || shown.some((v) => Math.abs(v - y) < 27) || (S.probe && Math.abs(Y(S.probe.p) - y) < 16)) continue; text(c, tickWords(k), P.axX + (narrow ? 5 : 8), y, { c: col.faint, s: P.tick }); }
    if (S.running) { const x = X(t); c.globalAlpha = 0.45; c.fillStyle = col.ink; c.fillRect(sharp(x), P.t, 1, P.h); c.globalAlpha = 1; chip(c, when(clamp(Math.ceil(t), 0, len), { day: false }), x, yB + 14); }
    if (S.ghost >= 0) { const o = T.outs[S.ghost], m = marks.find((q) => q.g === S.ghost); trail(c, S.ghost, col.ink, 2.2, 1, Infinity, true); if (m) { const r = Math.max(pl.dots ? pl.p / 2 : 3, 3) + 2.5; c.strokeStyle = col.ink; c.lineWidth = 1.75; c.fillStyle = col.by[o > 0 ? 0 : o < 0 ? 2 : 1]; c.beginPath(); c.arc(m.x, m.y, r, 0, 7); c.fill(); c.stroke(); } }
    if (S.drag && edgeT) { const d = edgeUp ? -1 : 1, x = P.x0 + 26, y = edgeUp ? P.t + 9 : P.t + P.h - 9, on2 = performance.now() - edgeT >= 450; c.globalAlpha = on2 ? 1 : 0.5; c.fillStyle = col.ink; c.beginPath(); c.moveTo(x - 7, y - d * 4); c.lineTo(x + 7, y - d * 4); c.lineTo(x, y + d * 5); c.fill(); text(c, "Hold to go on", x + 13, y, { w: 600, c: col.ink, back: true }); c.globalAlpha = 1; }
    if (S.probe) drawProbe(c, yB);
    const mark = S.stand !== null && !S.drag; if (mark) { const x = X(S.stand); c.globalAlpha = 0.6; c.fillStyle = col.ink; c.fillRect(sharp(x), P.t, 1, P.h); c.globalAlpha = 1; if (!S.tap) chip(c, `Stand at ${when(S.stand)}`, x, yB + 14); }
    if (standEl.hidden === (mark && S.tap)) standEl.hidden = !(mark && S.tap); if (mark && S.tap) { put(standEl, `Stand at ${when(S.stand)}`); standEl.style.transform = `translate(${Math.round(clamp(X(S.stand) - 20, 0, W - standEl.offsetWidth))}px,${Math.round(yB - 48)}px)`; }
  }
  /** How many ghosts stand in the tallest pile of each side, on top of it. The number is what a person would count. */
  function tops(c) {
    if (S.u < 1 || S.realOn || !pl) return; const size = narrow ? 10.5 : 12, all = [0, 1].map((k) => { let b = -1, n = pl.more[k]; for (let i = 0; i < pl.bins; i++) if (pl.n[k][i] >= n && pl.n[k][i]) { n = pl.n[k][i]; b = i; } return { k, b, n }; }), most = all[1].n > all[0].n ? 1 : 0;
    for (const { k, b, n } of all) {
      if (n < 5) continue; const [x, , cols] = binAt(b), y = pl.base[k] + pl.dir[k] * (pl.off + Math.ceil(n / cols) * pl.h + (narrow ? 8 : 10)); if (y < P.t + 7 || y > P.t + P.h - 7) continue;
      const s = `${n.toLocaleString("en-US")}${k === most ? " ghosts" : ""}`; c.font = `600 ${size}px ${FONT}`; const w = c.measureText(s).width; text(c, s, clamp(x - w / 2, P.x0 + 6, P.xc + P.gut - w), y, { s: size, w: 600, c: col.soft, back: true });
    }
  }
  /** What really came: candles through the ghosts, as far as the axis goes, and its own mark on the pile. */
  function drawReal(c) {
    const at = st.at, bars = X0.real, shown = Math.min(bars.length, Math.ceil(S.to ? S.to.e : dom.e)), m = S.real * shown, many = Math.max(1, Math.ceil(4.4 / P.bw)), w = P.bw * many, hit = at?.end !== "neither" ? at.bar : Infinity; if (!shown) return;
    c.save(); c.beginPath(); c.rect(P.x0 - 1, P.t - 2, (split() ? P.xe : P.xc) - P.x0 + 2, P.h + 3); c.clip();
    for (let g = 0; g * many < m; g++) { const part = bars.slice(g * many, Math.min(shown, Math.ceil(m), (g + 1) * many)); if (!part.length) break; const b = { o: part[0].o, h: Math.max(...part.map((x) => x.h)), l: Math.min(...part.map((x) => x.l)), c: part.at(-1).c }, x = X((g + 0.5) * many), wide = Math.min(22, Math.max(1.4, w * 0.66)); const over = g * many >= hit; c.fillStyle = col.bg; c.globalAlpha = over ? 1 : 0.7; c.fillRect(x - wide / 2 - 1.5, Y(Math.max(b.o, b.c)) - 1.5, wide + 3, Math.abs(Y(b.o) - Y(b.c)) + 3); c.globalAlpha = 1; if (over) c.fillRect(x - 1.8, Y(b.h) - 1, 3.6, Y(b.l) - Y(b.h) + 2); candle(c, x, wide, b, over ? 0.5 : 1); if (b.h > dom.hi || b.l < dom.lo) for (const [out, y, d] of [[b.h > dom.hi, P.t, 1], [b.l < dom.lo, P.t + P.h, -1]]) if (out) { const f = c.createLinearGradient(0, y, 0, y + 24 * d); f.addColorStop(0, col.bg); f.addColorStop(1, `${col.bg}00`); c.fillStyle = f; c.fillRect(x - wide / 2 - 2, Math.min(y, y + 24 * d), wide + 4, 24); } } c.restore();
    if (realMark && !st.blind && m >= hit) {
      const { x, y, size, dir } = realMark, s = size, near = `This day, ${when(at.bar)}`; c.fillStyle = col.ink; c.strokeStyle = col.bg; c.lineWidth = 2; c.beginPath(); if (pl.dots) c.arc(x, y, s / 2 + 1, 0, 7); else { const q = Math.min(pl.p, 40); c.rect(x - q / 2, y - 3, q, 6); } c.stroke(); c.fill();
      const Yy = clamp(y + dir * (s / 2 + 14), P.t + 9, P.t + P.h - 9); c.font = `650 13px ${FONT}`; const tw = c.measureText(near).width + 14, bx = clamp(x - 18, P.x0 + 4, P.xc - tw); c.fillStyle = col.ink; c.beginPath(); c.roundRect(bx, Yy - 11, tw, 22, 6); c.fill(); text(c, near, bx + 7, Yy + 0.5, { c: col.bg, w: 650, s: 13 });
    }
  }
  /** The ghosts that touch the price under the pointer, each up to its touch: an even part of them while the pointer moves, more when it rests. */
  const LIT = { move: 110, rest: 130, still: 420 }; let probeRest = 0;
  function drawLit(c) {
    const q = S.probe, { rows, close, price } = X0, most = performance.now() - S.probeT >= LIT.rest ? LIT.still : LIT.move, share = Math.min(1, most / Math.max(1, q.k)), end = Math.min(q.i, dom.e), hop = Math.max(1, Math.ceil(end / (most === LIT.move ? 36 : 70))); let turn = 0, group = 0;
    c.save(); c.beginPath(); c.rect(P.x0, P.t, (split() ? P.xe : P.xc) - P.x0, P.h); c.clip(); c.strokeStyle = col.ink; c.lineWidth = narrow ? 1 : 1.15; c.lineJoin = "round"; c.globalAlpha = clamp(3.4 / Math.sqrt(Math.min(most, q.k) + 1), 0.16, 0.6); c.beginPath();
    for (const g0 of rows) for (const f of [0, 1]) {
      const hit = q.bars[2 * g0 + f]; if (!hit) continue; turn += share; if (turn < 1) continue; turn -= 1; const stop = Math.min(hit - 0.5, end), at = (i) => { const r = close(g0, i); return Y(price * (1 + (f ? -r / (1 + r) : r))); }; c.moveTo(X(0), Y(price)); for (let i = hop; i < stop; i += hop) c.lineTo(X(i), at(i)); c.lineTo(X(stop), hit - 0.5 <= end ? Y(q.p) : at(Math.floor(end)));
      // a few at a time, so that where many run it gets brighter
      if (++group % 12 === 0) { c.stroke(); c.beginPath(); }
    }
    c.stroke(); c.restore();
  }
  function drawProbe(c, yB) {
    const q = S.probe, x = X(q.i), y = Y(q.p), up = q.p >= X0.price; c.save(); c.beginPath(); c.rect(P.x0, P.t, (split() ? P.xe : P.xc) - P.x0, P.h); c.clip();
    const f = q.curve; if (f) { c.beginPath(); f.forEach(([i, d], n) => { const Yy = Y(X0.price * Math.exp(up ? d : -d)); if (n) c.lineTo(X(i), Yy); else c.moveTo(X(i), Yy); }); c.lineJoin = "round"; c.strokeStyle = col.bg; c.globalAlpha = 0.65; c.lineWidth = 6; c.stroke(); c.globalAlpha = 1; c.strokeStyle = col.ink; c.lineWidth = 2; c.stroke(); } c.restore();
    c.globalAlpha = 0.5; c.fillStyle = col.ink; c.fillRect(sharp(x), P.t, 1, P.h); c.setLineDash([3, 4]); c.strokeStyle = col.ink; c.lineWidth = 1; c.beginPath(); c.moveTo(P.x0, sharp(y) + 0.5); c.lineTo(P.axX - 4, sharp(y) + 0.5); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    c.fillStyle = col.ink; c.strokeStyle = col.bg; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); chip(c, when(q.i), x, yB + 14);
    if (Object.values(S.tagY).every((v) => Math.abs(v - y) > 25)) { c.fillStyle = col.ink; c.beginPath(); c.roundRect(P.axX, y - 10, P.ax - (narrow ? 0 : 4), 20, 5); c.fill(); text(c, label(q.p), P.axX + (narrow ? 5 : 8), y + 0.5, { c: col.bg, w: 650, s: P.tick }); }
  }
  /** A time on the axis. The words under it make room as a whole: none is left half covered. */
  function chip(c, s, x, y) { c.font = `650 12px ${FONT}`; const w = c.measureText(s).width + 14; x = clamp(x, w / 2, P.axX + P.ax - w / 2); let l = x - w / 2 - 4, r = x + w / 2 + 4; c.fillStyle = col.bg; for (const [a, b] of P.words ?? []) if (a < r && b > l) c.fillRect(a - 1, y - 8, b - a + 2, 19); c.fillStyle = col.ink; c.beginPath(); c.roundRect(x - w / 2, y - 10, w, 20, 5); c.fill(); text(c, s, x, y + 0.5, { a: "center", c: col.bg, w: 650 }); }
  function spread(a, gap, lo, hi) { a.sort((x, y) => x.y - y.y); for (let k = 0; k < 30; k++) { for (let i = 1; i < a.length; i++) { const d = (gap[i - 1] ?? gap) - (a[i].y - a[i - 1].y); if (d > 0) { a[i].y += d / 2; a[i - 1].y -= d / 2; } } for (const q of a) q.y = clamp(q.y, lo, hi); }
    // where all fit, none touches the next
    for (let i = 1; i < a.length; i++) a[i].y = Math.max(a[i].y, a[i - 1].y + (gap[i - 1] ?? gap)); a.at(-1).y = Math.min(a.at(-1).y, hi); for (let i = a.length - 1; i; i--) a[i - 1].y = Math.min(a[i - 1].y, a[i].y - (gap[i - 1] ?? gap)); return Object.fromEntries(a.map((q) => [q.k, q.y])); }
  const tagsAt = (yT, yE, yS) => (S.tagY = spread([{ k: "target", y: yT }, { k: "entry", y: yE }, { k: "stop", y: yS }], 41, P.t + 19, P.t + P.h - 19));

  // ---- words on the picture
  const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function place() {
    for (const k of ["target", "entry", "stop"]) { const t = `translate(${P.axX.toFixed(1)}px,${(S.tagY[k] - 19).toFixed(1)}px)`; if (tags[k].style.transform !== t) tags[k].style.transform = t; } for (const k of ["target", "stop"]) strips[k].style.transform = `translate(${P.x0}px,${(Y(st[k]) - 20).toFixed(1)}px)`; if (S.running) rails(); if (!rail || narrow) return false;
    // each number beside its line, none on top of the next: as far apart as their words are high
    if (!P.tall) P.tall = odd.map((e) => e.offsetHeight || 100); const up = mid || form > 1 ? 34 : 42, first = S.tagY.target < S.tagY.stop ? 0 : 2, y = spread([{ k: 0, y: S.tagY.target }, { k: 1, y: (S.tagY.target + S.tagY.stop) / 2 }, { k: 2, y: S.tagY.stop }], [P.tall[first] + (form < 2 ? 12 : 6), P.tall[1] + (form < 2 ? 12 : 6)], up + 2, H - 20 - (P.tall[2 - first] - up)), moved = !S.oddY || [0, 1, 2].some((i) => Math.abs(y[i] - S.oddY[i]) > 0.5); S.oddY = y; odd.forEach((e, i) => { const t = `translateY(${(y[i] - up).toFixed(1)}px)`; if (e.style.transform !== t) e.style.transform = t; }); return moved;
  }
  let counts = "";
  function rails() {
    if (!st) return; if (P && rail && !narrow && fitFor !== (bothShort(st.T) ? 1 : 0)) fitRail(); const { T, V } = st, live = S.u < 1, o = oddsOf(T), of = T.counts.of; let n = T.counts;
    if (live) { const t = barNow(); n = { target: 0, stop: 0, neither: of }; for (const x of T.outs) if (x && Math.abs(x) - 0.5 <= t) { n[x > 0 ? "target" : "stop"]++; n.neither--; } }
    const key = `${n.target}/${n.stop}/${of}/${live}/${T.ratio}/${T.half}/${T.halfStop}/${T.counts.both}/${narrow}/${mid}/${form}`; if (key === counts) return; counts = key;
    const p = live ? { target: Math.round((100 * n.target) / of), stop: Math.round((100 * n.stop) / of), neither: 0 } : o; if (live) p.neither = 100 - p.target - p.stop;
    const some = (k) => `${n[k].toLocaleString("en-US")} of ${of.toLocaleString("en-US")}`, few = (k, bars) => (live || !bars || narrow || form || n[k] < 10 ? some(k) : `${some(k)},${mid ? "\n" : " "}half by ${when(bars)}`);
    [["target", "Target first", few("target", T.half)], ["neither", live ? "Still running" : "Neither", some("neither")], ["stop", "Stop first", few("stop", T.halfStop)]].forEach(([k, name, words], i) => { const [a, b, d, e] = odd[i].children; put(a.firstElementChild, n[k] && !p[k] ? "<1" : String(p[k])); put(b, name); put(d, words); if (i === 0) put(e, narrow ? `Textbook: ${textbook(T)}` : mid ? `Textbook: ${textbook(T)} in 100` : `Textbook, 1 ÷ (1 + R): ${textbook(T)} in 100`); if (i === 2) put(e, live ? "" : bothShort(T, narrow ? "" : mid ? " lines" : undefined)); }); if (!live && P) P.tall = null;
  }
  /** How many days, which ones, how sure, and what the two kinds of marks are. */
  function noteWords() {
    if (!note) return; const { V, T } = st, daily = V.S.whole, n = V.past.length, a = timeOf(V.S, V.past[0], V.k), z = timeOf(V.S, V.past[n - 1], V.k), same = new Date(a).getUTCFullYear() === new Date(z).getUTCFullYear(), clock = narrow && !quiet ? clockName(V.S) : "";
    const h = quiet ? "" : `<span><b>${narrow ? plural(T.days, daily ? "start" : "day") : plural(T.days, daily ? "past start" : "real past day")}</b>, ${ghostDay(0, !same)} to ${ghostDay(n - 1)}${narrow || (mid && daily) ? "" : mid ? `, each replayed from ${daily ? "this price" : when(0)}` : `, from ${daily ? "this price" : when(0)}, each also upside down: ${(2 * T.days).toLocaleString("en-US")} ghosts`}. ${narrow ? "±" : "Give or take "}${give(T)} in 100.</span> <span class="gdp-key"><i>${narrow || daily ? "as it was" : "a day as it was"}</i> <i>${narrow ? "upside down" : daily ? "the same upside down" : "the same day upside down"}</i>${clock ? ` <span>${clock}</span>` : ""}</span>`; if (noteEl._h !== h) { noteEl._h = h; noteEl.innerHTML = h; }
  }
  function words() {
    const { V, T, stop, target, side } = st, p = V.price, g = V.S.digits, o = oddsWords(T), lo = p * 0.02, hi = p * 3;
    const tag = (e, a, b) => { const h = `${a} <b>${b}</b>`; if (e._h !== h) { e._h = h; e.innerHTML = h; } };
    tag(tags.target, tagWords("target"), label(target)); tag(tags.stop, tagWords("stop"), label(stop)); tag(tags.entry, st.blind ? "Entry" : side === "short" ? "Short" : "Long", percent ? "0%" : priceWords(p, g));
    for (const [k, v] of [["target", target], ["stop", stop]]) { const e = tags[k], away = Math.abs(v - p); e.setAttribute("aria-valuenow", v); e.setAttribute("aria-valuemin", tidy(lo, g)); e.setAttribute("aria-valuemax", tidy(hi, g)); e.setAttribute("aria-valuetext", `${label(v)}, ${inTicks() && !percent ? plural(Math.round(away / tick()), "tick") : percent ? pct(p + away).slice(1) : priceWords(away, g)} away. Target first ${o.target} in 100, stop first ${o.stop} in 100, neither ${o.neither} in 100`); }
    tags.entry.setAttribute("aria-label", `${side === "short" ? "Short" : "Long"} from ${percent ? "0%" : priceWords(p, g)}. Press to turn the trade around.`); noteWords();
    probeEl.hidden = !!still; tags.target.hidden = tags.stop.hidden = !!st.blind;
  }

  // ---- what the person does
  const GAP = () => Math.max(tick() * 2, st.V.price * st.V.usual * 0.02), wayOf = (k) => ((k === "target") === (st.side !== "short") ? 1 : -1);
  function setLine(k, p) { const e = st.V.price; p = clamp(p, e * 0.02, e * 3); if ((p - e) * wayOf(k) < -GAP()) on.side?.(st.side === "short" ? "long" : "short"); const want = wayOf(k); if ((p - e) * want < GAP()) p = e + want * GAP(); on.line?.(k, snap(p)); }
  const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function nearLine(x, y, r) { if (still || st.blind || x < P.x0 - 4 || x > P.axX + P.ax) return null; const a = [["target", Math.abs(Y(st.target) - y)], ["stop", Math.abs(Y(st.stop) - y)]].sort((m, n) => m[1] - n[1]); return a[0][1] <= r ? a[0][0] : null; }
  let dragOff = 0, dragY = 0, moved = false, next = null, nextRaf = 0, tapped = null;
  function start(k, e, y) { finish(); clear(); S.to = null; S.drag = k; if (pl && k !== "entry") S.keep = { per: pl.per, cols: pl.cols, lcols: pl.lcols, p: pl.p, lp: pl.lp, h: pl.h, dots: pl.dots }; dragY = y; moved = false; dragOff = k === "entry" ? 0 : Y(st[k]) - y; edgeY = null; edgeT = 0; box.dataset.mouse = ""; tags[k].focus({ preventScroll: true }); try { stage.setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ } stage.dataset.hold = ""; stage.style.cursor = "ns-resize"; S.stand = null; on.grab?.(k); kick(); }
  const down = (e) => {
    if (e.button || !st || !P || e.target === standEl) return; const t = e.target.closest?.(".gdp-tag"), [x, y] = at(e), mouse = e.pointerType === "mouse", k = still ? null : t ? (t === tags.target ? "target" : t === tags.stop ? "stop" : "entry") : nearLine(x, y, mouse ? 7 : 18), high = y > P.t && y < P.t + P.h; tapped = null;
    if (S.tap) { S.tap = false; S.stand = null; kick(); }
    if (k) { e.preventDefault(); start(k, e, y); } else if (x >= P.x0 && x <= P.axX && high && !st.blind) { finish(); if (!mouse) point(x, y, true); } else if (x < P.x0 && !still && on.stand && high) { clear(); const i = standAt(x); if (i === null) return; if (mouse) { S.stand = null; on.stand(i); } else tapped = { i, x, y }; } else clear();
  };
  const standAt = (x) => { const i = -Math.round((P.x0 - x) / P.pw), j = st.V.d * st.V.S.M + st.V.k + i; return i < 0 && j >= 0 && st.V.S.real[j] ? i : null; };
  const move = (e) => { const [x, y] = at(e); next = { x, y, mouse: e.pointerType === "mouse", b: e.buttons, tag: !!e.target.closest?.(".gdp-tag,.gdp-stand") }; if (!nextRaf) nextRaf = requestAnimationFrame(moving); };
  function moving() {
    nextRaf = 0; const q = next; next = null; if (!q || !st || !P || dead) return; const t0 = performance.now(); if (tapped && Math.hypot(q.x - tapped.x, q.y - tapped.y) > 9) tapped = null;
    if (S.drag) { if (S.drag === "entry") { if (Math.abs(q.y - dragY) > 12) { moved = true; const want = q.y < dragY ? "long" : "short"; if (want !== st.side) on.side?.(want); dragY = q.y; } } else if (moved || Math.abs(q.y - dragY) > 0.5) { moved = true; edgeAt = q.y + dragOff; edgeY = clamp(edgeAt, P.t + 8, P.t + P.h - 8); setLine(S.drag, Yi(edgeY)); } cost.drag = performance.now() - t0; return; }
    if (S.running || st.blind) return; const k = q.mouse && !q.tag ? nearLine(q.x, q.y, 6) : null, past = q.mouse && on.stand && !still && q.x < P.x0 - 3 && q.x > 0 && q.y > P.t && q.y < P.t + P.h ? standAt(q.x) : null; if (!S.tap && (S.over !== k || S.stand !== past)) { S.over = k; S.stand = past; kick(); }
    stage.style.cursor = k ? "ns-resize" : past !== null ? "pointer" : q.x >= P.x0 && q.x <= P.xc ? "crosshair" : ""; if (q.tag || k || past !== null) return clear();
    if (q.mouse || q.b) { if (q.x >= P.x0 && q.x <= P.axX && q.y <= P.t + P.h && q.y >= P.t) point(q.x, q.y, !q.mouse); else clear(); }
  }
  const up = (e) => {
    if (tapped && e.type === "pointerup") { S.stand = tapped.i; S.tap = true; kick(); } tapped = null; if (e.type === "pointercancel" && !S.drag) clear(); if (!S.drag) return;
    if (next) { cancelAnimationFrame(nextRaf); moving(); } const k = S.drag; S.drag = null; S.keep = null; S.over = null; edgeY = null; delete stage.dataset.hold; stage.style.cursor = ""; if (k === "entry" && !moved) on.side?.(st.side === "short" ? "long" : "short"); choose(); back = true; moveTo(320); on.drop?.(k, moved); kick();
  };
  const leave = (e) => { if (S.drag || e.pointerType !== "mouse") return; if (S.over || S.stand !== null) { S.over = null; S.stand = null; kick(); } clear(); };
  // the ring round a price is for the keyboard
  box.addEventListener("keydown", () => { delete box.dataset.mouse; }, true);
  stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up); stage.addEventListener("pointerleave", leave);
  standEl.addEventListener("click", () => { const i = S.stand; noStand(); if (i !== null) on.stand?.(i); });
  const noStand = () => { if (S.stand === null && !S.tap) return; S.stand = null; S.tap = false; kick(); };
  let settle = 0; const later = (f) => { clearTimeout(settle); settle = setTimeout(f, 420); };
  for (const k of ["target", "stop"]) tags[k].addEventListener("keydown", (e) => {
    const d = { ArrowUp: 1, PageUp: 1, ArrowRight: 1, ArrowDown: -1, PageDown: -1, ArrowLeft: -1 }[e.key], far = { Home: 0.05, End: 1.5 }[e.key]; if ((!d && !far) || still) return; e.preventDefault(); finish(); clear();
    // Home: the nearest sensible price. End: a day and a half away, or as far for the days this trade may last. Steps are whole ticks
    const { V } = st, s = V.price, day = s * V.usual, big = e.shiftKey || e.key.startsWith("Page"), by = Math.max(1, Math.round((day * (big ? 0.1 : 0.01)) / tick())) * tick(); let p = far ? s + wayOf(k) * Math.max(GAP(), far * day * (V.S.whole ? Math.sqrt(V.len) : 1)) : st[k] + d * by; if (!far && ((p - s) * (st[k] - s) <= 0 || Math.abs(p - s) < GAP())) p = 2 * s - st[k];
    S.calm = true; setLine(k, p); later(() => { S.calm = false; choose(); moveTo(260); on.drop?.(k, true); kick(); });
  });
  tags.entry.addEventListener("keydown", (e) => { const d = { ArrowUp: "long", ArrowDown: "short" }[e.key] ?? (e.key === "Enter" || e.key === " " ? (st.side === "short" ? "long" : "short") : null); if (!d || still) return; e.preventDefault(); finish(); if (d !== st.side) on.side?.(d); });
  probeEl.addEventListener("keydown", (e) => { const a = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Home: [0, -1e6], End: [0, 1e6] }[e.key]; if (e.key === "Escape") return clear(); if (!a) return; e.preventDefault(); finish(); const z = e.shiftKey ? 5 : 1, jump = Math.max(tick(), X0.price * st.V.usual * 0.02), q = S.probe ?? { p: X0.price * (1 + st.V.usual * 0.1), i: Math.ceil(Math.min(dom.e, st.V.len) / 2) }; let i = q.i + a[1] * z; if (split() && i > dom.e) i = a[1] < 0 ? Math.floor(dom.e) : st.V.len; probe(q.p + a[0] * z * jump, i, false); later(() => put(said, tip.textContent)); });
  probeEl.addEventListener("blur", () => clear());

  function point(x, y, touch) {
    let best = null, d = touch ? 14 : 8; for (const m of marks) { const q = Math.max(Math.abs(m.x - x) - (pl.dots ? 0 : m.w / 2), 0) + Math.abs(m.y - y); if (q < d) { d = q; best = m; } }
    const y1 = Math.min(Y(st.stop), Y(st.target)), y2 = Math.max(Y(st.stop), Y(st.target)); if (best && (x > P.xc || y < y1 || y > y2)) return pick(best, touch); if (x > P.xc + 4) return clear();
    probe(Yi(clamp(y, P.t, P.t + P.h)), barAtX(x), touch);
  }
  function pick(m, touch) {
    if (S.ghost === m.g) return; S.ghost = m.g; S.probe = null; const { V, T } = st, o = T.outs[m.g], name = quiet ? "A past day" : ghostDay(m.g >> 1), flip = m.g & 1;
    showTip(`<strong>${name}</strong>${flip ? ", upside down" : ""}<br> ${o ? `${o > 0 ? "Target" : "Stop"} first, ${V.S.whole ? `after ${plural(Math.abs(o), "day")}` : `at ${when(Math.abs(o))}`}` : `Reached neither. Ended at ${label(path(m.g).c.at(-1))}`}`, m.x, m.y, touch); kick();
  }
  function probe(p, i, touch) {
    const { V } = st, len = V.len, n = 2 * X0.n; i = clamp(i, 1, len); p = snap(clamp(p, dom.lo, dom.hi)); if (!(p > 0)) return; if (S.probe && S.probe.p === p && S.probe.i === i) return; const x = Math.abs(Math.log(p) - V.p0), up = p >= X0.price, bars = S.probe?.bars ?? new Int32Array(n); let k = 0;
    // V.high and V.low are the engine's running extremes: the first bar at least that far is the touch
    const w = len + 1; for (let g = 0; g < n; g++) { const a = up !== !!(g & 1) ? V.high : V.low, o = (g >> 1) * w; if (a[o + i] >= x) { let l = 0, h = i; while (l < h) { const m = (l + h) >> 1; if (a[o + m] >= x) h = m; else l = m + 1; } bars[g] = Math.max(1, l); k++; } else bars[g] = 0; }
    const c = chanceAt(x, i); S.ghost = -1; S.probe = { p, i, k, n, bars, curve: c > 0.004 && c < 0.996 ? contour(c) : null }; S.probeT = performance.now(); clearTimeout(probeRest); probeRest = setTimeout(kick, LIT.rest + 10);
    const h = k / n, whole = h > 0 && h < 0.01 ? "under 1" : h > 0.99 && h < 1 ? "over 99" : Math.round(100 * h); showTip(`<b>${whole} in 100</b> touch <strong>${label(p)}</strong> ${V.S.whole ? "until" : "by"} <strong>${when(i)}</strong>,<br> even after your stop. ${k.toLocaleString("en-US")} of ${n.toLocaleString("en-US")}.`, X(i), Y(p), touch); kick();
  }
  function showTip(h, x, y, touch) {
    tip.innerHTML = h; const w = tip.offsetWidth, q = tip.offsetHeight, right = narrow ? P.axX - 4 : P.axX + P.ax; let tx, ty;
    if (narrow || touch) { tx = clamp(x - w / 2, 4, Math.max(4, right - w)); ty = y - P.t > P.h / 2 ? P.t + 2 : P.t + P.h - q - 2; } else { tx = x + 16; ty = y - q - 14; if (tx + w > P.axX - 4) tx = Math.max(4, x - w - 16); if (ty < 0) ty = y + 16; }
    tip.style.transform = `translate(${Math.round(tx)}px,${Math.round(ty)}px)`; tip.style.visibility = "visible";
  }
  function clear() { if (!S.probe && S.ghost < 0) return; S.probe = null; S.ghost = -1; tip.style.visibility = "hidden"; kick(); }
  function finish() { if (S.u >= 1 && !S.running) return; S.running = false; S.hold = false; S.u = 1; S.glow = 0; rails(); kick(); }

  const relook = () => { if (!st || dead) return; if (layout()) { Object.assign(dom, goal()); S.to = null; axis(); mesh(dom.e); GL.state(); words(); counts = ""; rails(); kick(); } };
  const ro = new ResizeObserver(() => relook()); ro.observe(root); ro.observe(stage); dk.addEventListener("change", relook); GL.init();

  const api = {
    /** Draw this moment and ticket. `stop` and `target` are prices; `levels` the lines() to name; `until` true when the person chose the end. */
    show(state) {
      const fresh = st?.V !== state.V, was = st, t = performance.now(); if (fresh) { S.scrub = t - S.shown < 600; S.shown = t; } // one moment after another: the slider is on the move
      st = { ...state, at: race(state.V, { side: state.side, stop: Math.abs(state.stop - state.V.price), target: Math.abs(state.target - state.V.price) }) }; ver++;
      data(st.V); if (fresh) { S.tagY = S.oddY = S.keep = null; X0.end = null; dom.e = st.V.len; dom.w = 0; if (S.realOn && !X0.real.length) S.realOn = false; } clear(); noStand();
      // a line on the move sends ghosts past the end of the axis: they need their column at once
      if (S.drag && P && split() && !gap() && anyLate(st.T, dom.e)) { S.to = null; dom.w = P.brk + P.lateW; axis(); }
      if (fresh || (!S.drag && !S.calm)) choose();
      if (!P || !was || fresh) { if (!layout()) return; Object.assign(dom, goal()); S.to = null; axis(); mesh(dom.e); } else { back = true; X0.end = null; if (tagWide() > P.tw) layout(); }
      GL.state(); words(); rails(); if (!S.drag && !fresh) moveTo(260); kick();
    },
    /** The ghosts leave the entry together. Under reduced motion, or in a hidden tab, they have already landed. */
    run(ms = 4000) { clear(); noStand(); if (!st || !P) return; if (rm.matches || document.hidden) { S.running = false; S.u = 1; S.glow = 0; rails(); kick(); on.end?.("run"); return; } S.hold = false; S.running = true; S.t0 = 0; S.ms = ms; S.u = 0; S.glow = 1; kick(); },
    /** Run what really happened through the ghosts, or take it away. Returns what race() says. */
    reveal(show = true, ms = 2600) { finish(); clear(); noStand(); S.realOn = !!show && !!X0?.real.length; S.real = S.realOn ? (rm.matches || document.hidden || !ms ? 1 : 0.0001) : 0; S.realT0 = 0; S.realMs = ms; if (P) moveTo(ms ? 300 : 0); rails(); kick(); if (S.realOn && S.real >= 1) on.end?.("reveal"); return st?.at ?? null; },
    /** Stop the run at a part of its way (0 to 1), for a still. */
    hold(u) { S.hold = true; S.running = false; S.ms = 4000; S.u = u; S.glow = 1; rails(); kick(); },
    /** Light up the ghosts of one line ("target", "stop"), as when it is dragged. */
    light(k) { S.over = k ?? null; kick(); },
    point: (price, bar) => { finish(); probe(price, bar, false); }, clear, look: relook,
    get cost() { return { ...cost, share: pace.share }; }, get at() { return st?.at ?? null; }, get busy() { return !!raf || S.running || (S.realOn && S.real < 1); }, get revealed() { return S.realOn && S.real >= 1; }, get webgl() { return GL.on; },
    /** Where things are, for tests and for films: pixels inside the stage. The axis ends at bar `end`, at pixel `xe`; what lands later stands between `xl` and `xc`. */
    get spot() { return { box: stage.getBoundingClientRect(), x: X, y: Y, marks: () => marks.map((m) => ({ ...m })), shape: () => ({ ...pl, n: undefined }), dom: { ...dom }, x0: P.x0, xc: P.xc, xe: split() ? P.xe : P.xc, xl: P.xl, end: split() ? dom.e : st.V.len, top: P.t, height: P.h, lit: [...X0.lit] }; },
    destroy() { dead = true; clearTimeout(pace.rest); clearTimeout(probeRest); cancelAnimationFrame(raf); cancelAnimationFrame(nextRaf); clearTimeout(settle); ro.disconnect(); dk.removeEventListener("change", relook); GL.destroy(); box.remove(); st = X0 = null; },
  };
  return api;
}
