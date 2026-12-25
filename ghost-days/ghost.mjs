// Ghost Days: how often does price get there from this minute, when the entry knows nothing?
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One file, no dependencies, no network, no Node imports.
//
//   import { readPrices } from "./prices.mjs";
//   import { line, moment, ticket } from "./ghost.mjs";
//   const S = line(readPrices(text));                  // the file as whole days, each on the same clock
//   const V = moment(S);                               // every past day, replayed from the last bar
//   ticket(V, { side: "long", stop: 1.8, target: 3.6, cost: 0.2 })
//     -> { target: 0.24, stop: 0.51, neither: 0.25, days: 412, give: 0.02, ... }
//
// A ghost is the rest of one real past day, from the same clock time, started at today's price. It is stretched or
// squeezed by one number: how lively the rest of today looks, over how lively the rest of that day looked at that minute.
// Each ghost runs twice, as it was and upside down, so the odds hold no opinion about direction. A bar that touches both
// the stop and the target counts as the stop.

export const RULES = { minDays: 40, minGrade: 30, features: 5, ridge: 0.01, sofar: 0.02, tiny: 1e-12, range: 14, month: 22 };
export class GhostError extends Error {}
const fail = (words) => { throw new GhostError(words); };
const DAY = 86400000;
const middle = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

const HOUR = 3600000;
const sunday = (y, month, nth) => { const d = 1 + ((7 - new Date(Date.UTC(y, month, 1)).getUTCDay()) % 7); let t = Date.UTC(y, month, d + 7 * ((nth || 1) - 1), 12); if (!nth) while (new Date(t + 7 * DAY).getUTCMonth() === month) t += 7 * DAY; return t; };
/** Is it summer time in New York ("US") or in London ("EU")? "gap" is true in the weeks when only New York has changed. Good on any clock: both change on a Sunday, when their markets are shut. */
export function season(rule) {
  let a = 0, b = 0, on = false;
  if (rule === "gap") { const us = season("US"), eu = season("EU"); return (t) => us(t) && !eu(t); }
  return (t) => {
    if (!rule) return false;
    if (t < a || t >= b) { const y = new Date(t).getUTCFullYear(), from = rule === "US" ? sunday(y, 2, 2) : sunday(y, 2, 0), to = rule === "US" ? sunday(y, 10, 1) : sunday(y, 9, 0); [a, b, on] = t < from ? [Date.UTC(y, 0, 1), from, false] : t < to ? [from, to, true] : [to, Date.UTC(y + 1, 0, 1), false]; }
    return on;
  };
}
/** The clock of a market as its bars show it: the longest quiet stretch of the day, and where the week opens. */
function shape(bars, step, slots, rule = null) {
  const on = season(rule), seen = new Float64Array(slots), week = new Map(); let last = null, weeks = 0;
  for (const b of bars) { const t = b.t + (on(b.t) ? HOUR : 0), s = Math.floor((t % DAY) / step); seen[s]++; if (last !== null && t - last > 20 * HOUR) { week.set(s, (week.get(s) ?? 0) + 1); weeks++; } last = t; }
  const top = middle([...seen].filter((x) => x > 0)), rare = [...seen].map((x) => x < top * 0.1); let quiet = 0, at = 0, inside = 0;
  for (let i = 0; i < slots; i++) if (rare[i] && !rare[(i + slots - 1) % slots]) { let n = 0; while (n < slots && rare[(i + n) % slots]) n++; if (n > quiet) { quiet = n; at = (i + n) % slots; } }
  for (let i = 1; i <= quiet; i++) inside += seen[(at + slots - i) % slots];
  const [first, times] = [...week.entries()].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
  return { rule, quiet, at, inside, rare, week: first, share: weeks >= 4 && weeks > (0.6 * (bars.at(-1).t - bars[0].t)) / (7 * DAY) ? times / weeks : 0 };
}
/** Does a file write when a bar starts or when it ends? After a break the first bar says 18:00 or 18:05. Null when its hours don't show it. */
function stampOf(bars, tf) {
  const unit = 15 % tf === 0 && tf < 15 ? 15 : 30 % tf === 0 && tf < 30 ? 30 : 0; if (!unit) return null;
  const on = (t) => (t / 60000) % unit === 0, step = tf * 60000; let start = 0, end = 0, n = 0;
  for (let i = 1; i < bars.length; i++) { const a = bars[i - 1].t, b = bars[i].t; if (b - a < 1800000 + step) continue; n += 2; start += on(b) + on(a + step); end += on(b - step) + on(a); }
  return n < 20 ? null : start > 0.5 * n && start - end > 0.35 * n ? "start" : end > 0.5 * n && end - start > 0.35 * n ? "end" : null;
}
/**
 * The bars of a file on a clock on which the market's day stands still. In UTC a market in New York opens and closes an hour
 * earlier in summer, so 14:35 is not the same moment of the day all year. The hours of the bars show which rule they follow.
 */
function onOneClock(set) {
  const { tf } = set, step = tf * 60000, slots = Math.round(1440 / tf), notes = []; let { bars } = set, clock = set.clock ?? "the file's clock";
  // Some exports fill nights and weekends with the last price. Eight hours without any movement are a shut market, not a quiet one.
  const shut = new Set(); for (let i = 1, n = 0, need = 480 / tf; i <= bars.length; i++) { const b = bars[i]; if (b && b.h === b.l && b.c === bars[i - 1].c) n++; else { if (n >= need) for (let j = i - n; j < i; j++) shut.add(j); n = 0; } }
  if (shut.size) { bars = bars.filter((b, i) => !shut.has(i)); notes.push(`${shut.size.toLocaleString("en-US")} bars that only repeat the last price for 8 hours or more left out: the market was shut.`); }
  if (set.still) return { bars, clock, notes, shape: shape(bars, step, slots) }; // the caller has put the times right already
  if ((stampOf(bars, tf) ?? set.stamp) === "end") { bars = bars.map((b) => ({ ...b, t: b.t - step })); notes.push("This file writes the time at which a bar ends. Here a bar has the time at which it starts."); }
  const base = shape(bars, step, slots), few = Math.max(3, bars.length * 0.001); let best = base;
  for (const x of [shape(bars, step, slots, "US"), shape(bars, step, slots, "EU"), shape(bars, step, slots, "gap")]) if (x.quiet > best.quiet || (x.quiet && x.quiet === best.quiet && x.inside < best.inside - few) || (!x.quiet && !best.quiet && x.share > best.share + (best.rule ? 0.01 : 0.05))) best = x;
  if (best.rule) {
    const on = season(best.rule), gap = best.rule === "gap", utc = !gap && (clock === "UTC" || set.maybe === "UTC"), back = utc && best.rule === "US" ? 5 * HOUR : 0;
    bars = bars.map((b) => ({ ...b, t: b.t + (on(b.t) ? HOUR : 0) - back }));
    clock = utc ? (best.rule === "US" ? "New York time" : "London time") : gap ? clock : `${clock}, winter time`;
    notes.push(gap ? "New York changes its clock some weeks before this file does. In those weeks the bars were moved by an hour, so the market's day stands still." : utc ? `This file is in UTC, where this market's day moves by an hour in summer. The times here are ${clock}.` : "In this file the market's day moves by an hour in summer. The times here are the file's winter time, all year.");
    best = shape(bars, step, slots);
  }
  return { bars, clock, notes, shape: best };
}

/** The set without its newest bar, when that bar isn't over at `now` (milliseconds, UTC). Files whose clock can't be placed stay as they are. */
function finished(set, now) {
  const b = set.bars.at(-1), at = set.clock === "UTC" ? b.t : set.maybe === "UTC" ? b.t - set.tf * 60000 : set.zone !== undefined ? b.t - set.zone : null;
  const open = set.tf >= 1440 ? set.tf === 1440 && b.t <= now && now < b.t + 21 * HOUR : at !== null && at <= now && now < at + set.tf * 60000;
  return open && set.bars.length > 1 ? { ...set, bars: set.bars.slice(0, -1), notes: [...(set.notes ?? []), "The newest bar isn't finished yet, so it is left out."] } : set;
}

/**
 * Prices as whole days on one clock: row d, column i is the i-th bar of day d. A bar the file lacks repeats the last close.
 * With `now` (Date.now()) a newest bar that is still open is left out. `set.still` leaves the times as they are.
 */
export function line(set, { now = null } = {}) {
  const { tf } = set;
  if (!set.bars?.length) fail("There are no prices in this file.");
  if (tf >= 240 && tf < 1440) fail("Bars of 4 hours and more are too large to see which line came first within a day. Export 1-hour bars or smaller, or daily bars.");
  if (now !== null) set = finished(set, now);
  const step = tf * 60000, whole = tf >= 240, one = whole ? null : onOneClock(set), bars = one?.bars ?? set.bars, notes = [...(one?.notes ?? [])];
  let open = 0, M = 1, shift = null;
  if (!whole) {
    const slots = Math.round(1440 / tf), { rare, quiet, at, week, share } = one.shape;
    // Shares whose clock moves by another country's rule. Then a day starts at its own first bar.
    const first = new Map(), begin = new Map();
    for (const b of bars) { const d = Math.floor(b.t / DAY); if (!first.has(d)) first.set(d, Math.floor((b.t % DAY) / step)); }
    for (const s of first.values()) begin.set(s, (begin.get(s) ?? 0) + 1);
    const [x, y] = [...begin.entries()].sort((a, b) => b[1] - a[1]);
    if (y && Math.abs(x[0] - y[0]) * tf === 60 && y[1] > first.size * 0.15 && x[1] + y[1] > first.size * 0.8 && rare.some(Boolean)) {
      shift = first; notes.push("The clock in this file moves by an hour between summer and winter, so each day starts at its own first bar.");
    }
    // The day starts after the longest quiet stretch of the clock: the night of a share, the break of a future. Currencies have
    // none: their day starts at the hour at which the week opens. A market that never shuts starts at midnight.
    const half = Math.max(1, 30 / tf);
    open = quiet ? at : share > 0.6 ? Math.floor(Math.floor(week / half) * half) : 0;
    M = slots - quiet;
  }
  const rows = new Map();
  const put = (id, i, b) => { let r = rows.get(id); if (!r) { r = { id, at: [], n: 0 }; rows.set(id, r); } if (i >= 0 && !r.at[i]) { r.at[i] = b; r.n++; } };
  if (whole) bars.forEach((b, i) => put(i, 0, b));
  else if (shift) { for (const b of bars) { const d = Math.floor(b.t / DAY); put(d, Math.floor((b.t % DAY) / step) - shift.get(d), b); } M = middle([...rows.values()].map((r) => r.at.length)); }
  else for (const b of bars) { const z = b.t - open * step, id = Math.floor(z / DAY); put(id, Math.floor((z - id * DAY) / step), b); }
  let all = [...rows.values()].sort((a, b) => a.id - b.id); const days0 = all;
  const usual = middle(all.map((r) => r.n)), last = all.at(-1), kept = all.filter((r) => r === last || r.n >= usual * 0.7);
  const short = all.length - kept.length;
  if (short) notes.push(`${short} short ${short === 1 ? "day" : "days"} left out (holidays, half days, gaps in the file).`);
  all = kept;
  const n = all.length, z = n * M, O = new Float64Array(z), H = new Float64Array(z), L = new Float64Array(z), C = new Float64Array(z);
  const cum = new Float64Array(z), all2 = new Float64Array(z + 1), RV = new Float64Array(n), range = new Float64Array(n), real = new Uint8Array(z);
  let prev = Math.log((all[0].at.find(Boolean)).o), sum = 0;
  all.forEach((r, d) => {
    let hi = -Infinity, lo = Infinity, s = 0;
    for (let i = 0; i < M; i++) { // how lively: moves squared. Of a daily bar the range says far more than its close
      const j = d * M + i, b = r.at[i];
      if (b) { O[j] = Math.log(b.o); H[j] = Math.log(b.h); L[j] = Math.log(b.l); C[j] = Math.log(b.c); real[j] = 1; } else O[j] = H[j] = L[j] = C[j] = prev;
      const m = C[j] - prev, v = whole ? (O[j] - prev) ** 2 + (H[j] - L[j]) ** 2 / (4 * Math.LN2) : m * m; s += v; sum += v; cum[j] = s; all2[j + 1] = sum; prev = C[j];
      if (b) { hi = Math.max(hi, H[j]); lo = Math.min(lo, L[j]); }
    }
    RV[d] = Math.max(s, RULES.tiny); range[d] = Math.max(hi - lo, 1e-9);
  });
  let k = M - 1;
  while (k > 0 && !real[(n - 1) * M + k]) k--;
  // Every day of the file, short ones too, for the lines traders draw: a half day has a high and a low as well.
  const row = new Map(all.map((r, d) => [r, d])), every = whole ? [] : days0.filter((r) => r.n >= 0.2 * usual || row.has(r)).map((r) => { const b = r.at.filter(Boolean); return { d: row.get(r) ?? -1, h: b.reduce((m, x) => Math.max(m, x.h), -Infinity), l: b.reduce((m, x) => Math.min(m, x.l), Infinity), o: b[0].o, c: b.at(-1).c }; }), seat = new Int32Array(n); every.forEach((x, i) => { if (x.d >= 0) seat[x.d] = i; });
  // Where a market with a night session wakes up (09:30 for American index futures): the half hour whose bars grow most.
  let bell = 0;
  if (!whole && M * tf >= 960 && M * tf < 1440 && tf <= 30) { const w = Math.round(30 / tf), size = new Float64Array(M), from = Math.max(0, n - 120); for (let d = from; d < n; d++) for (let i = 0; i < M; i++) size[i] += H[d * M + i] - L[d * M + i]; let top = 1.4; for (let i = 0; i < M; i++) { if ((((open + i) * tf) % 30) || i * tf < 240 || (M - i) * tf < 120) continue; let a = 0, b = 0; for (let q = 0; q < w; q++) { a += size[i - 1 - q]; b += size[i + q]; } if (b > top * a) { top = b / a; bell = i; } } }
  return { n, M, tf, whole, open, own: !!shift, bell, every, seat, tick: set.tick ?? 10 ** -(set.digits ?? 2), clock: one?.clock ?? set.clock ?? "the file's clock", name: set.name ?? "", O, H, L, C, cum, all2, RV, range, real, last: { d: n - 1, k }, days: all.map((r) => (r.at.find(Boolean)).t), notes: [...(set.notes ?? []), ...notes], digits: set.digits ?? 2 };
}

/** The time of bar i of day d, as the file writes it. */
export const timeOf = (S, d, i) => (S.whole ? S.days[Math.min(S.n - 1, d + i)] : S.days[0] === undefined ? 0 : dayStart(S, d) + i * S.tf * 60000);
const dayStart = (S, d) => { if (S.own) return S.days[d]; const t = S.days[d], o = S.open * S.tf * 60000; return Math.floor((t - o) / DAY) * DAY + o; };

function solve(A, b) { // a few unknowns, Gaussian elimination
  const n = b.length, m = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j;
    [m[i], m[p]] = [m[p], m[i]];
    for (let j = i + 1; j < n; j++) { const f = m[j][i] / m[i][i]; for (let q = i; q <= n; q++) m[j][q] -= f * m[i][q]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let q = i + 1; q < n; q++) s -= m[i][q] * x[q]; x[i] = s / m[i][i]; }
  return x;
}

export const usualRange = (S, d) => { let s = 0, n = 0; for (let i = Math.max(0, d - RULES.range); i < d; i++) { s += S.range[i]; n++; } return n ? s / n : S.range[d]; };

/** What a trader could know at the close of bar k of day d: yesterday, the week, the month, and today so far. */
function known(S, d, k, share) {
  const mean = (w) => { let s = 0; for (let i = d - w; i < d; i++) s += S.RV[i]; return Math.log(s / w); };
  return [1, mean(1), mean(5), mean(RULES.month), S.whole ? Math.log(S.RV[d] + RULES.sofar * S.RV[d - 1]) : Math.log((S.cum[d * S.M + k] + RULES.sofar * share * S.RV[d - 1]) / share)];
}
const ahead = (S, d, k, len) => { const a = d * S.M + k; return Math.max(S.all2[Math.min(a + len, S.n * S.M - 1) + 1] - S.all2[a + 1], RULES.tiny); };

/** A running fit of "how lively is the rest", one for each clock time. add() days in order, then ask for the ghosts of the next. */
export function fitter(S, k, len) {
  const n = RULES.features, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? RULES.ridge : 0))), b = Array(n).fill(0), F = [];
  let part = 0, days = 0, next = RULES.month;
  const share = () => (days ? part / days : (k + 1) / S.M);
  const f = (d) => (F[d] ??= known(S, d, k, share()));
  for (let d = 0; d < Math.min(RULES.month, S.n); d++) { part += S.cum[d * S.M + k] / S.RV[d]; days++; }
  return {
    /** Learn from day d. Its whole path must be over by the moment you ask about. A half day that had shut by then teaches nothing. */
    upTo(d) { for (; next < d; next++) { const x = f(next), rest = ahead(S, next, k, len), y = Math.log(rest); if (rest > RULES.tiny) for (let i = 0; i < n; i++) { b[i] += x[i] * y; for (let j = 0; j < n; j++) A[i][j] += x[i] * x[j]; } part += S.cum[next * S.M + k] / S.RV[next]; days++; } },
    /** One number for each past day: how much to stretch it for day d. */
    stretch(d, past) { const w = solve(A, b), say = (x) => x.reduce((s, v, i) => s + v * w[i], 0), now = say(f(d)); return { now, by: Float64Array.from(past, (j) => Math.exp((now - say(f(j))) / 2)) }; },
  };
}

/**
 * Every past day, replayed from the close of bar `k` of day `d` for `len` bars. Without `d` and `k`: from the last bar of
 * the file. Without `len`: to the end of that day, or of the next one when less than an hour of the day is left.
 */
export function moment(S, { d = S.last.d, k = S.last.k, len = null, most = Infinity, fit = null } = {}) {
  const left = S.M - 1 - k;
  len ??= S.whole ? 10 : (S.mins ?? S.M * S.tf) - (k + 1) * S.tf >= 60 ? left : left + S.M;
  const back = Math.ceil((k + len + 1) / S.M) - 1, stop = d - back; // a past day may only be used when its replay was over
  const from = Math.max(RULES.month, stop - most), past = [];
  for (let j = from; j < stop; j++) if (S.real[j * S.M + k] || S.whole) past.push(j);
  if (past.length < RULES.minDays) {
    // a trade that runs on into other days needs as many days more; at a day's last bar that day is a full one too
    const need = RULES.minDays + RULES.month, shut = k === S.M - 1 ? 1 : 0;
    fail(stop < need ? `This needs at least ${need + back + shut} ${S.whole ? "closed bars" : "full days"} ${S.whole ? "up to" : "before"} that moment, and there are ${d + shut}. Export more history${S.whole ? "." : ", or use larger bars."}` : most === Infinity ? `Only ${past.length} past days have a bar at this time of day, and it needs ${RULES.minDays}. Choose a busier time, or export more history.` : `The latest ${most} days are too few: ${past.length} of them can be used here, and it needs ${RULES.minDays}. Take more of them.`);
  }
  const F = fit ?? fitter(S, k, len);
  F.upTo(stop);
  const { by, now } = F.stretch(d, past), at = d * S.M + k;
  return { S, d, k, len, past, by, lively: now, price: Math.exp(S.C[at]), p0: S.C[at], usual: usualRange(S, d), time: timeOf(S, d, k) };
}

/** First touch of each distance on one ghost. Returns bar numbers from 1, or 0 for never. ups and downs are sorted. */
function touches(S, a, len, by, ups, downs, tu, td) {
  const c = S.C[a]; let u = 0, w = 0;
  tu.fill(0); td.fill(0);
  for (let i = 1; i <= len && (u < ups.length || w < downs.length); i++) {
    const hi = (S.H[a + i] - c) * by, lo = (c - S.L[a + i]) * by;
    while (u < ups.length && hi >= ups[u]) tu[u++] = i;
    while (w < downs.length && lo >= downs[w]) td[w++] = i;
  }
}

/** For each ghost, how far it has been above and below its start by each bar. Made once, then every question is a look-up. */
function runs(V) {
  if (V.high) return V;
  const { S, past, by, len } = V, W = len + 1, n = past.length, high = new Float64Array(n * W), low = new Float64Array(n * W);
  for (let q = 0; q < n; q++) {
    const a = past[q] * S.M + V.k, c = S.C[a], g = by[q]; let h = 0, l = 0;
    for (let i = 1; i <= len; i++) { const x = (S.H[a + i] - c) * g, y = (c - S.L[a + i]) * g; if (x > h) h = x; if (y > l) l = y; high[q * W + i] = h; low[q * W + i] = l; }
  }
  V.high = high; V.low = low; return V;
}
/** The first bar by which ghost q has gone `x` far, or 0. `a` is V.high or V.low. */
const firstBar = (a, q, W, x) => { let lo = q * W, hi = lo + W - 1; if (a[hi] < x) return 0; const from = lo; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] >= x) hi = m; else lo = m + 1; } return Math.max(1, lo - from); };

/**
 * The odds of one trade. `stop` and `target` are prices away from the entry (both above zero), `cost` is the whole round trip
 * in the same unit. Everything is counted over the ghosts, as they were and upside down.
 */
export function ticket(V, { side = "long", stop, target, cost = 0 }) {
  if (!(stop > 0) || !(target > 0)) fail("The stop and the target must both be away from the entry.");
  const { S, past, by, len, price } = runs(V), long = side !== "short", W = len + 1;
  if (!long && target >= price) fail("A short target below zero can't be reached.");
  if (long && stop >= price) fail("A stop below zero can't be reached.");
  const T = Math.abs(Math.log(long ? 1 + target / price : 1 - target / price)), D = Math.abs(Math.log(long ? 1 - stop / price : 1 + stop / price));
  const n = past.length, R = target / stop, when = [], stopped = [], pain = [], outs = new Int32Array(2 * n), worth = new Float64Array(2 * n), W2 = new Float64Array(n), L2 = new Float64Array(n), G2 = new Float64Array(n);
  let win = 0, lose = 0, open = 0, both = 0, rest = 0, w2 = 0, l2 = 0, made = 0, m2 = 0;
  for (let q = 0; q < n; q++) {
    const a = past[q] * S.M + V.k;
    let w = 0, l = 0, got = 0;
    for (const flip of [0, 1]) {
      const up = long !== !!flip, good = up ? V.high : V.low, bad = up ? V.low : V.high, t = firstBar(good, q, W, T), s = firstBar(bad, q, W, D);
      if (t && (!s || t < s)) { w++; got += worth[2 * q + flip] = R * Math.max(1, ((up ? S.O[a + t] - S.C[a] : S.C[a] - S.O[a + t]) * by[q]) / T); when.push(t); pain.push(bad[q * W + t] / D); outs[2 * q + flip] = t; }
      else if (s) { l++; if (t === s) both++; got += worth[2 * q + flip] = -Math.max(1, ((up ? S.C[a] - S.O[a + s] : S.O[a + s] - S.C[a]) * by[q]) / D); stopped.push(s); outs[2 * q + flip] = -s; }
      else { open++; const c = (S.C[a + len] - S.C[a]) * by[q] * (flip ? -1 : 1), v = ((Math.exp(c) - 1) * price * (long ? 1 : -1)) / stop; rest += v; got += worth[2 * q + flip] = v; }
    }
    win += w; lose += l; made += got / 2; m2 += (got / 2) ** 2; w2 += (w / 2) ** 2; l2 += (l / 2) ** 2; W2[q] = w / 2; L2[q] = l / 2; G2[q] = got / 2;
  }
  const m = 2 * n, pt = win / m, ps = lose / m, mean = made / n - cost / stop, C = cost / stop;
  // Starts next to each other share most of their days when a trade lasts many bars of a file. Then the margin comes from whole blocks.
  const size = S.whole && len > 1 ? 2 * len : 1, block = (x, m0) => { let v = 0; for (let i = 0; i < n; i += size) { let z = 0; for (let j = i; j < Math.min(n, i + size); j++) z += x[j] - m0; v += z * z; } return v / (n * n); };
  const give = (p, s2, x) => 1.96 * Math.sqrt((size > 1 ? block(x, p) : Math.max(0, s2 / n - p * p) / n) + 0.25 / (n * n));
  const pick = (a, p) => { if (!a.length) return null; const b = Float64Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
  return {
    target: pt, stop: ps, neither: open / m, days: n, give: Math.max(give(pt, w2, W2), give(ps, l2, L2)), ratio: R, long,
    counts: { target: win, stop: lose, neither: open, both, of: m }, // both: touched both lines in one bar, counted as stops. Smaller bars would tell
    openWorth: open ? rest / open : 0, costR: C, // what a trade that hit neither was worth on average, in R
    mean, meanGive: 1.96 * Math.sqrt(size > 1 ? block(G2, made / n) : Math.max(0, m2 / n - (made / n) ** 2) / n), // the ghosts' average result after costs, in R. A stop or a target that is jumped over is filled at the bar's open
    beat: Math.max(0, -mean) / (R + 1), need: pt + Math.max(0, -mean) / (R + 1), // how many of the ghosts' stops you must turn into targets to come out even
    half: pick(when, 0.5), late: pick(when, 0.9), halfStop: pick(stopped, 0.5), pain: pick(pain, 0.5),
    worth, // the same two for each ghost: what the trade made in R, before costs
    outs, // ghost q as it was at [2q], upside down at [2q + 1]: the bar it reached the target, minus the bar it was stopped, or 0
  };
}

/** The chance that `price` has been touched by each coming bar. */
export function reach(V, price) {
  const { past, len } = runs(V), W = len + 1, x = Math.abs(Math.log(price) - V.p0), hit = new Float64Array(W);
  for (let q = 0; q < past.length; q++) for (const a of [V.high, V.low]) { const i = firstBar(a, q, W, x); if (i) hit[i]++; }
  let s = 0; const m = 2 * past.length;
  for (let i = 0; i <= len; i++) { s += hit[i]; hit[i] = s / m; }
  if (x === 0) hit.fill(1);
  return hit;
}

/** The same for many distances at once: field[row * (len + 1) + bar], rows are log distances from the price, smallest first. */
export function field(V, distances) {
  const { past, len } = runs(V), R = distances.length, W = len + 1, f = new Float32Array(R * W);
  for (let q = 0; q < past.length; q++) for (const a of [V.high, V.low]) { let r = 0; for (let i = 1; i <= len && r < R; i++) while (r < R && a[q * W + i] >= distances[r]) f[r++ * W + i]++; }
  const m = 2 * past.length;
  for (let r = 0; r < R; r++) { let s = 0; for (let i = 0; i < W; i++) { s += f[r * W + i]; f[r * W + i] = s / m; } }
  return f;
}

/** One ghost as prices: its high, low and close for every coming bar. */
export function ghost(V, q, flip = false) {
  const { S, len, p0 } = V, a = V.past[q] * S.M + V.k, c = S.C[a], g = flip ? -V.by[q] : V.by[q], h = new Float64Array(len), l = new Float64Array(len), e = new Float64Array(len);
  for (let i = 1; i <= len; i++) { const x = Math.exp(p0 + (S.H[a + i] - c) * g), y = Math.exp(p0 + (S.L[a + i] - c) * g); h[i - 1] = Math.max(x, y); l[i - 1] = Math.min(x, y); e[i - 1] = Math.exp(p0 + (S.C[a + i] - c) * g); }
  return { h, l, c: e, time: timeOf(S, V.past[q], V.k) };
}

/** What really came after the moment, as far as the file goes. */
export function after(V) {
  const { S, len } = V, a = V.d * S.M + V.k, out = [];
  for (let i = 1; i <= len && a + i < S.n * S.M; i++) { if (V.d + Math.floor((V.k + i) / S.M) === S.last.d && (V.k + i) % S.M > S.last.k) break; out.push({ o: Math.exp(S.O[a + i]), h: Math.exp(S.H[a + i]), l: Math.exp(S.L[a + i]), c: Math.exp(S.C[a + i]) }); }
  return out;
}

/** The lines traders draw, that were already known at the moment. When the day is over, "yesterday" is the day that just ended. */
export function lines(V) {
  const { S, d, k } = V, M = S.M, e = Math.exp, out = [], ext = (a, b) => { let h = -Infinity, l = Infinity; for (let j = a; j <= b; j++) if (S.real[j]) { h = Math.max(h, S.H[j]); l = Math.min(l, S.L[j]); } return [e(h), e(l)]; }, put = (name, price) => { if (Number.isFinite(price)) out.push({ name, price }); };
  if (S.whole) { const [h, l] = ext(Math.max(0, d - 19), d); put("20-bar high", h); put("20-bar low", l); return out; }
  const over = k === M - 1, i = S.seat[d], y = S.every[over ? i : i - 1], a = d * M, clock = (i) => { const m = ((S.open + i) * S.tf) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const typed = S.hand && d === S.last.d; // a day typed by hand: its hours are one candle, and days may lie between it and the file
  if (y && !(typed && S.hand.missed)) { put("Yesterday's high", y.h); put("Yesterday's low", y.l); put("Yesterday's close", y.c); }
  if (!over) {
    const [h, l] = ext(a, a + k), half = Math.round(30 / S.tf);
    if (!typed && S.bell && k >= S.bell) { const [h0, l0] = ext(a, a + S.bell - 1); put("Overnight high", h0); put("Overnight low", l0); if (S.real[a + S.bell]) put(`${clock(S.bell)} open`, e(S.O[a + S.bell])); if (k >= S.bell + half) { const [h1, l1] = ext(a + S.bell, a + S.bell + half - 1); put("First 30 minutes' high", h1); put("First 30 minutes' low", l1); } }
    if (k > 2) { put("Today's high", h); put("Today's low", l); }
    if (!typed) put("Today's open", e(S.O[a]));
  }
  if (i >= 4 && !(typed && S.hand.missed)) { const five = S.every.slice(Math.max(0, i - 4), over ? i + 1 : i), [h, l] = over ? [-Infinity, Infinity] : ext(a, a + k); put("5-day high", five.reduce((m, x) => Math.max(m, x.h), h)); put("5-day low", five.reduce((m, x) => Math.min(m, x.l), l)); }
  return out;
}

const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/**
 * The popular way, for comparison: made-up days. Each coming candle is drawn at random from the last 59 days, from about the
 * same time of day (two bars either side), and put on the end of the one before.
 */
export function shuffled(S, d, k, len, stops, targets, { replays = 400, seed = 19, days = 59 } = {}) {
  const rnd = seeded(seed), lv = [...new Set([...stops, ...targets])].sort((a, b) => a - b), n = lv.length, tu = new Int32Array(n), td = new Int32Array(n), from = Math.max(1, d - days), span = d - from;
  const out = stops.map(() => targets.map(() => [0, 0, 0]));
  for (let r = 0; r < replays; r++) {
    let c = 0, u = 0, w = 0; tu.fill(0); td.fill(0);
    for (let i = 1; i <= len && (u < n || w < n); i++) {
      const s = Math.min(S.M - 1, Math.max(S.M > 1 ? 1 : 0, ((k + i) % S.M) + Math.floor(rnd() * 5) - 2)), z = (from + Math.floor(rnd() * span)) * S.M + s, p = S.C[z - 1], hi = c + S.H[z] - p, lo = c + S.L[z] - p;
      while (u < n && hi >= lv[u]) tu[u++] = i;
      while (w < n && -lo >= lv[w]) td[w++] = i;
      c += S.C[z] - p;
    }
    stops.forEach((s, a) => targets.forEach((t, b) => { const i = lv.indexOf(t), j = lv.indexOf(s); for (const [x, y] of [[tu[i], td[j]], [td[i], tu[j]]]) out[a][b][x && (!y || x < y) ? 0 : y ? 1 : 2] += 0.5 / replays; }));
  }
  return out;
}

export const GRADE = { stops: [0.1, 0.2, 0.35], ratios: [1, 2, 3], starts: 6 };

/**
 * The report card: go back over the file, say the odds with what was known then, look at what came. Each step grades one
 * clock time. `for (const x of grade(S)) ...`, or take the last value. Tickets are 3 stops (as parts of the usual day) by 3
 * targets, long and short.
 */
export function* grade(S, { most = 250, compare = true, replays = 200, starts = GRADE.starts, len = null, at: chosen = null, also = null } = {}) {
  const ks = chosen ?? (S.whole ? [0] : [...new Set(Array.from({ length: starts }, (_, i) => Math.round(((i + 0.5) / (starts + 0.5)) * (S.M - 1))))].filter((k) => len || S.M - 1 - k >= 3));
  const rows = [], { stops, ratios } = GRADE;
  for (const k of ks) {
    const L = len ?? (S.whole ? 10 : S.M - 1 - k), back = Math.ceil((k + L + 1) / S.M) - 1, end = S.n - 1 - back - (S.last.k < S.M - 1 && !back ? 1 : 0), first = Math.max(RULES.month + RULES.minDays + back, end - most + 1), fit = fitter(S, k, L); let ready = 0, upTo = RULES.month;
    for (let d = first; d <= end; d++) {
      for (; upTo < d - back; upTo++) if (S.whole || S.real[upTo * S.M + k]) ready++;
      if (ready < RULES.minDays) continue; // some days lack this clock time: short Fridays, half days
      if (!S.whole && !S.real[d * S.M + k]) continue;
      const V = moment(S, { d, k, len: L, fit }), a = V.usual * (S.whole ? Math.sqrt(L) : 1), ss = stops.map((s) => s * a), all = [...new Set(ss.flatMap((s) => [s, ...ratios.map((r) => r * s)]))].sort((x, y) => x - y), n = all.length, tu = new Int32Array(n), td = new Int32Array(n);
      const at = ss.map((s) => all.indexOf(s)), to = ss.map((s) => ratios.map((r) => all.indexOf(r * s))), p = ss.map(() => ratios.map(() => [0, 0, 0])), g = 0.5 / V.past.length;
      const race = (add) => ss.forEach((_, i) => ratios.forEach((_, j) => { add(i, j, 0, tu[to[i][j]], td[at[i]]); add(i, j, 1, td[to[i][j]], tu[at[i]]); }));
      const end3 = (t, s) => (t && (!s || t < s) ? 0 : s ? 1 : 2);
      V.past.forEach((j, q) => { touches(S, j * S.M + k, L, V.by[q], all, all, tu, td); race((i, r, side, t, s) => { p[i][r][end3(t, s)] += g; }); });
      const x = also && ss.map(() => ratios.map(() => [0, 0, 0])), by = also?.(V);
      if (also) V.past.forEach((j, q) => { touches(S, j * S.M + k, L, by[q], all, all, tu, td); race((i, r, side, t, s) => { x[i][r][end3(t, s)] += g; }); });
      touches(S, d * S.M + k, L, 1, all, all, tu, td);
      const other = compare ? ss.map((s) => shuffled(S, d, k, L, [s], ratios.map((r) => r * s), { replays, seed: d * 7 + k })[0]) : null;
      race((i, r, side, t, s) => rows.push({ d, k, i, r, side, y: end3(t, s), p: p[i][r], q: other?.[i][r] ?? null, ...(also && { x: x[i][r] }), lively: V.lively - 2 * Math.log(a) }));
    }
    yield summary(S, rows, ks.indexOf(k) + 1, ks.length, Math.max(5, Math.ceil((2 * L) / S.M)));
  }
}

const brier = (p, y) => p.reduce((s, v, c) => s + (v - (y === c ? 1 : 0)) ** 2, 0);
/** What the report card says. Error bars are 95% and come from whole weeks (5 days of the file, more when a trade lasts longer), because days next to each other are alike. */
export function summary(S, rows, done = 1, of = 1, block = 5) {
  const days = new Set(rows.map((r) => r.d)).size, mean = (a, f) => a.reduce((s, r) => s + f(r), 0) / (a.length || 1);
  const week = (f, a = rows) => { const g = new Map(); for (const r of a) { const w = Math.floor(r.d / block), z = g.get(w) ?? [0, 0]; z[0] += f(r); z[1]++; g.set(w, z); } const v = [...g.values()], n = a.length || 1, m = v.reduce((s, z) => s + z[0], 0) / n; return { is: m, give: (1.96 * Math.sqrt(v.reduce((s, z) => s + (z[0] - m * z[1]) ** 2, 0))) / n }; };
  const three = (a, key) => [0, 1, 2].map((c) => (key === "y" ? mean(a, (r) => (r.y === c ? 1 : 0)) : mean(a, (r) => r[key][c])));
  const by = [...rows].sort((a, b) => a.lively - b.lively), cut = Math.floor(rows.length / 3), has = !!rows[0]?.q;
  const kind = (a) => ({ n: a.length, happened: three(a, "y"), said: three(a, "p"), shuffled: has ? three(a, "q") : null });
  const steps = [];
  for (let z = 0; z < 0.6; z += 0.05) { const a = rows.filter((r) => r.p[0] >= z && r.p[0] < z + 0.05); if (new Set(a.map((r) => r.d)).size >= 15) steps.push({ said: mean(a, (r) => r.p[0]), happened: mean(a, (r) => (r.y === 0 ? 1 : 0)), give: week((r) => (r.y === 0 ? 1 : 0) - r.p[0], a).give, n: a.length }); }
  const ours = mean(rows, (r) => brier(r.p, r.y)), theirs = has ? mean(rows, (r) => brier(r.q, r.y)) : null;
  return { done, of, days, forecasts: rows.length, enough: days >= RULES.minGrade, all: kind(rows), quiet: kind(by.slice(0, cut)), middle: kind(by.slice(cut, 2 * cut)), busy: kind(by.slice(2 * cut)), steps, error: ours, errorShuffled: theirs, better: has ? week((r) => brier(r.p, r.y) - brier(r.q, r.y)) : null, rows };
}
