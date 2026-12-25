// What the page and the command line do around the engine, once for both: they open a file, ask for the odds, and check a trade.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   const S = openFile(readPrices(text), { now: Date.now() });   // line(), and what a trader knows about the hours of a market
//   const T = odds(moment(S), { side: "long", stop: 8, target: 16 });   // ticket(), and the widest of its three margins
//
//   for (const x of byHour(S, { stop: 0.2, target: 0.4 })) ...           // the same trade at every hour, and what came
//
// openFile() adds to S: `mins` (how long a day is: 390 when seven 1-hour bars end at 16:00), `early` ({ d, mins } when the newest
// day is a half day), `cut` (the price of a newest bar that was left out), `doubt` (that bar may have closed: ask the person).
import { fitter, GhostError, line, moment, RULES, season, ticket, timeOf, usualRange } from "./ghost.mjs";

const DAY = 864e5, HOUR = 36e5, MIN = 6e4;
const dayName = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).replace("Sept", "Sep");
const hourOf = (t) => new Date(t).toISOString().slice(11, 16);

/** The nth Sunday of a month, the last one with 0. */
const sunday = (y, month, nth) => { const first = 1 + ((7 - new Date(Date.UTC(y, month, 1)).getUTCDay()) % 7), last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate(); return Date.UTC(y, month, nth ? first + 7 * (nth - 1) : first + 7 * Math.floor((last - first) / 7)); };
/** Summer time south of the equator: Sydney from October to April, Wellington from the end of September. */
const south = (from) => (t) => { const y = new Date(t).getUTCFullYear(); return t < sunday(y, 3, 1) || t >= from(y); };
const SUMMER = { US: season("US"), EU: season("EU"), gap: season("gap"), AU: south((y) => sunday(y, 9, 1)), NZ: south((y) => sunday(y, 8, 0)) };
/** Clocks with a name: hours from UTC in winter, and the rule of their summer. */
const PLACES = { "New York time": [-5, "US"], "Chicago time": [-6, "US"], "London time": [0, "EU"], "Sydney time": [10, "AU"], "Wellington time": [12, "NZ"] };
const HOME = { US: "New York time", EU: "London time", AU: "Sydney time", NZ: "Wellington time" };
/** A time in UTC on the clock of the times in S. Null when nobody knows how far that clock is from UTC. */
export function fromUtc(S, t) { if (S.clock === "UTC") return t; const p = PLACES[S.clock]; return p ? t + (p[0] + (SUMMER[p[1]](t) ? 1 : 0)) * HOUR : null; }

/**
 * A file that ends soon after a clock change has only a day or two on the new hours, too few for line() to see the rule. Here one
 * opening is enough: when every opening since the change is an hour off, just as a known rule says, that rule it is.
 */
function changed(bars, tf) {
  const step = tf * MIN, opens = [], end = bars.at(-1).t; for (let i = 1; i < bars.length; i++) if (bars[i].t - bars[i - 1].t >= 30 * MIN + step) opens.push(bars[i].t);
  const flips = {}; let latest = 0; for (const k in SUMMER) { const on = SUMMER[k]; for (let t = Math.floor(end / DAY) * DAY + 23 * HOUR; t > Math.max(bars[0].t, end - 400 * DAY); t -= DAY) if (on(t) !== on(t - DAY)) { flips[k] = Math.floor(t / DAY) * DAY; break; } if (flips[k] > latest) latest = flips[k]; }
  const near = opens.filter((t) => t > end - 400 * DAY); if (!latest || near.length < 5) return null;
  const off = (on) => { const n = new Map(), at = (t) => (t + (on(t) ? HOUR : 0)) % DAY; for (const t of near) n.set(at(t), (n.get(at(t)) ?? 0) + 1); const main = [...n].sort((a, b) => b[1] - a[1])[0][0]; return [near.filter((t) => at(t) !== main).length, (t) => at(t) === main]; };
  const [none] = off(() => false); let best = null, few = none;
  for (const k of ["US", "EU", "AU", "NZ", "gap"]) { if (!flips[k]) continue; const [n, fits] = off(SUMMER[k]), since = near.filter((t) => t >= flips[k]); if (n < few && n <= 0.1 * near.length && since.length && since.every(fits)) { few = n; best = k; } else if (n === few && best === "US" && k === "gap") best = "both"; }
  return best;
}

/** New York closes at 13:00 on the day after Thanksgiving, and on 24 December and 3 July when they fall on Monday to Thursday. */
export function halfDay(t) {
  const x = new Date(t), m = x.getUTCMonth(), n = x.getUTCDate(), w = x.getUTCDay();
  return m === 10 ? w === 5 && n >= 23 && n <= 29 : w >= 1 && w <= 4 && ((m === 11 && n === 24) || (m === 6 && n === 3));
}

/** Is the newest daily bar still open at `now`? "open", "maybe" when a date alone can't tell, or nothing. */
function daily(set, now) {
  const { bars, tf } = set, b = bars.at(-1), late = bars.slice(-40), t = b.t - (set.zone ?? 0); if (tf > 1440) return now < t + 5 * DAY && now >= t ? "open" : "";
  const on = new Set(late.map((x) => new Date(x.t).getUTCDay())), ny = fromUtc({ clock: "New York time" }, t) % DAY; if (t - 14 * HOUR > now) return "";
  if (on.has(6) && on.has(0)) return now < t + DAY ? "open" : ""; // a coin: its day ends at midnight
  const jump = late.slice(1).map((x, i) => Math.abs(x.o - late[i].c) / Math.max(x.h - x.l, 1e-12)).sort((x, y) => x - y)[late.length >> 1] > 0.08; // shares open away from the last close
  if (t % DAY) return now < t + (on.has(0) && !on.has(5) ? (ny === 17 * HOUR ? 24 : 23) : ny === 9.5 * HOUR ? (halfDay(t) ? 3.5 : 6.5) : 9) * HOUR ? "open" : "";
  return now < t + ((jump ? 21 : 22) - (SUMMER.US(t) ? 1 : 0)) * HOUR ? "maybe" : "";
}

/** The file as whole days: line(), with what follows from the hours of its market. `count`: the newest daily bar has closed, the person says so. */
export function openFile(set, { now = null, count = false } = {}) {
  const { tf } = set, newest = set.bars?.at(-1), whole = tf >= 1440; let cut = null, doubt = "", S;
  if (whole && newest) {
    const how = now !== null && !count && set.bars.length > 1 ? daily(set, now) : "";
    if (how) { cut = newest.c; doubt = how === "maybe" ? dayName(newest.t) : ""; set = { ...set, bars: set.bars.slice(0, -1), notes: [...(set.notes ?? []), doubt ? `The bar of ${doubt} may still be open, so it is left out.` : "The newest bar isn't finished yet, so it is left out."] }; }
    return Object.assign(line(set), { mins: tf, early: null, cut, doubt, zone: set.zone });
  }
  S = line(set, { now }); const OPEN = "The newest bar isn't finished", left = S.notes.some((x) => x.startsWith(OPEN)); let bars = left ? set.bars.slice(0, -1) : set.bars; if (left) cut = newest.c;
  if (set.still) return Object.assign(S, { mins: S.M * tf, early: null, cut, doubt, zone: set.zone });
  const step = tf * MIN, start = () => (S.open * tf) % 1440, length = () => S.M * tf, add = left ? [`${OPEN} yet, so it is left out.`] : [], again = (more) => { S = line({ ...set, ...more, bars: more.bars ?? bars, notes: [...(set.notes ?? []), ...add] }); };
  // Half hours and hours: a future opens at 18:00 and a share at 09:30, so a first bar at 18:30, 19:00 or 10:00 has the time at which it ends
  const ends = () => (length() === 1380 && ((tf === 30 && start() % 60 === 30) || (tf === 60 && start() === 1140))) || (length() === 390 && tf === 30 && start() === 600);
  let stamp = set.stamp; if (tf >= 30 && !stamp && !S.own && ends()) { stamp = "end"; const known = set.clock === "UTC" ? 0 : set.zone; if (now !== null && !left && known !== undefined && newest.t - known > now && bars.length > 1) { cut = newest.c; bars = bars.slice(0, -1); add.push(`${OPEN} yet, so it is left out.`); } again({ stamp }); }
  // The clock change of the last days, and summers south of the equator
  const moved = S.notes.some((x) => /by an hour|changes its clock/.test(x)), ended = S.notes.find((x) => x.startsWith("This file writes the time at which a bar ends")), utc = set.clock === "UTC" || set.maybe === "UTC"; let rule = S.own ? null : changed(bars, tf);
  if (rule === "both") rule = utc ? "US" : "gap"; const place = utc && rule && rule !== "gap" ? HOME[rule] : null, back = place ? PLACES[place][0] * HOUR : 0, shift = (t) => (SUMMER[rule](t) ? HOUR : 0) + back - (ended ? step : 0), last = bars.at(-1).t;
  // line() may have seen a rule itself. Where the two put the newest bar at different times, the one that fits every opening counts
  if (rule && moved && Math.abs(timeOf(S, S.last.d, S.last.k) - last - shift(last)) < step) rule = null;
  if (rule) {
    const clock = place ?? (rule === "gap" ? set.clock : `${set.clock}, winter time`);
    if (ended) add.push(ended); add.push(place ? `This file is in UTC, where this market's day moves by an hour in summer. The times here are ${place}.` : rule === "gap" ? "New York has changed its clock and this file has not. The bars since then were moved by an hour, so the market's day stands still." : "In this file the market's day moves by an hour in summer. The times here are the file's winter time, all year.");
    const shifted = bars.map((b) => ({ ...b, t: b.t + shift(b.t) })); again({ bars: shifted, clock, still: true, stamp: undefined }); bars = shifted;
  }
  // Bars that start at 09:30, 10:30, 11:30: line() counts in whole hours, and would call each half an hour too early
  if (!S.own) { const n = new Map(), seen = bars.slice(-4000), late = ended && !rule ? step : 0; for (const b of seen) { const r = (((b.t - late) % step) + step) % step; n.set(r, (n.get(r) ?? 0) + 1); } const [r, times] = [...n].sort((a, b) => b[1] - a[1])[0]; if (r && times > 0.95 * seen.length) S.open += r / step; }
  // Seven 1-hour bars from 09:30 end at 16:00, not at 16:30: the last one is half as long. In India they start at 09:15, and the last one has 15 minutes
  const share = length() < 960 ? [[570, 390], [480, 510], [540, 510], [555, 375]].find(([a, m]) => start() === a && S.M === Math.ceil(m / tf)) : null; Object.assign(S, { mins: share && share[1] % tf ? share[1] : length(), early: null, cut, doubt, zone: set.zone });
  // A clock four or five hours behind UTC, as New York's is at that time of the year, has a name
  if (set.zone !== undefined && /^the clock of the file/.test(S.clock)) { const t = newest.t - set.zone, still = S.M * tf < 1440 || S.open > 0 || !["US", "EU"].some((k) => SUMMER[k](t) !== SUMMER[k](set.bars[0].t)), name = still && ["New York time", "Chicago time", "London time"].find((k) => fromUtc({ clock: k }, t) === newest.t); if (name) S.clock = name; }
  // Half days of New York. A share's file that ends at 13:00 stands at the close
  const d = S.last.d, noon = S.M * tf === 390 || S.mins === 390 ? Math.floor(150 / tf) : 0;
  if (noon && start() === 570 && halfDay(timeOf(S, d, 0)) && !/London|Sydney|Wellington|UTC/.test(S.clock)) { let n = 0; for (let j = Math.max(0, d - 30); j < d; j++) n += S.real[j * S.M + noon]; if (n > 0.5 * Math.min(30, d)) { S.early = { d, mins: 210 }; S.notes.push(`${dayName(timeOf(S, d, 0))} is a half day in New York: the close is 13:00.`); if ((S.last.k + 1) * tf >= 210) S.last = { d, k: S.M - 1 }; } }
  // Bars of half an hour and more whose hours show no known opening
  if (tf >= 30 && !stamp && !rule && !moved && set.zone === undefined && set.clock !== "UTC" && !(share || (length() === 1380 && [1020, 1080].includes(start())))) S.notes.push("A bar's time is read as its start. If your platform writes the end, every time here is one bar late.");
  return S;
}
/** How long day d of the file is, in minutes. */
export const minutesOf = (S, d) => (S.early?.d === d ? S.early.mins : S.mins ?? S.M * S.tf);
/** How many bars that is. */
export const barsOf = (S, d) => (S.early?.d === d ? Math.ceil(S.early.mins / S.tf) : S.M);
/** The end of a half day in New York for a market that trades through the night: "13:00", on the clock of the file. */
export function halfDayClose(S, d) { if (!S.bell || S.whole) return ""; const bell = timeOf(S, d, S.bell); return halfDay(bell) ? hourOf(bell + 210 * MIN) : ""; }

/**
 * How lively a day has been by bar k, read from nothing but its range so far. The file's own days say how the two go together at this
 * clock time: a line through the logs of both, over the last 250 days that have this bar. Returns a function of the range (a log distance).
 */
export function soFar(S, k, before = S.n) {
  let n = 0, x = 0, y = 0, xx = 0, xy = 0;
  for (let d = Math.max(0, before - 250); d < before; d++) {
    const a = d * S.M; if (!S.real[a + k]) continue; let h = -Infinity, l = Infinity; for (let j = a; j <= a + k; j++) if (S.real[j]) { h = Math.max(h, S.H[j]); l = Math.min(l, S.L[j]); }
    const r = Math.log(Math.max(h - l, 1e-7)), c = Math.log(Math.max(S.cum[a + k], RULES.tiny)); n++; x += r; y += c; xx += r * r; xy += r * c;
  }
  if (n < RULES.minDays) throw new GhostError(`Only ${n} days of this file have a bar at that time, and it needs ${RULES.minDays}.`);
  const way = Math.max(0, xx - (x * x) / n), by = way > 1e-9 ? (xy - (x * y) / n) / way : 2, at = y / n - (by * x) / n; return (range) => Math.exp(at + by * Math.log(Math.max(range, 1e-7)));
}
/**
 * Today, typed by hand. A file can be days old: its days still are the ghosts, and all it lacks is where today stands. One more day goes behind
 * its last whole one, known by its price, its high and its low so far at the close of bar k. `start` is when it begins (milliseconds, the file's
 * clock), `row` the number it would have if no day were missing: handAt() in words.mjs finds the three. by-hand.mjs asks how much this loses
 * against having every bar of the day.
 */
export function byHand(S, { price, high, low, k, start, row = S.n }) {
  if (S.whole) throw new GhostError("Today can only be typed in for bars smaller than a day.");
  // a last day that broke off is no ghost, and neither is the one that is typed
  const { last } = S, keep = last.k < barsOf(S, last.d) - 1 || timeOf(S, last.d, 0) >= start ? last.d : last.d + 1, M = S.M, z = (keep + 1) * M, at = keep * M + k, p = Math.log(price), h = Math.log(high), l = Math.log(low), moved = soFar(S, k, keep)(h - l);
  const longer = (a, add = 0) => { const b = new a.constructor(z + add); b.set(a.subarray(0, keep * M + add)); return b; }, day = (a, v) => { const b = new a.constructor(keep + 1); b.set(a.subarray(0, keep)); b[keep] = v; return b; };
  const Z = { ...S, n: keep + 1, O: longer(S.O), H: longer(S.H), L: longer(S.L), C: longer(S.C), cum: longer(S.cum), all2: longer(S.all2, 1), real: longer(S.real), RV: day(S.RV, moved), range: day(S.range, h - l), seat: day(S.seat, 0), days: [...S.days.slice(0, keep), start], early: S.early?.d < keep ? S.early : null, cut: null, doubt: "", last: { d: keep, k }, hand: { price, high, low, missed: Math.max(0, row - keep) } };
  const from = Z.C[keep * M - 1]; for (let j = keep * M; j < z; j++) { Z.O[j] = Z.H[j] = Z.L[j] = Z.C[j] = j < at ? from : p; Z.cum[j] = j < at ? 0 : moved; Z.all2[j + 1] = Z.all2[keep * M] + Z.cum[j]; }
  Z.O[at] = p; Z.H[at] = h; Z.L[at] = l; Z.real[at] = 1; // the day so far is one candle: its high, its low and where it is
  Z.every = [...S.every.filter((x) => x.d < keep), { d: keep, h: high, l: low, o: NaN, c: price }]; Z.seat[keep] = Z.every.length - 1; return Z;
}

/** ticket(), with a margin that holds for all three odds: "neither" can be less sure than the stop and the target. */
export function odds(V, o) {
  const T = ticket(V, o), n = T.days, size = V.S.whole && V.len > 1 ? 2 * V.len : 1; let v = 0;
  for (let i = 0; i < n; i += size) { let z = 0; for (let q = i; q < Math.min(n, i + size); q++) z += ((T.outs[2 * q] ? 0 : 1) + (T.outs[2 * q + 1] ? 0 : 1)) / 2 - T.neither; v += z * z; }
  T.give = Math.max(T.give, 1.96 * Math.sqrt((v + 0.25) / (n * n))); return T;
}

/** The clock times of the report card: spread over the day, or over the day session of a market that trades through the night. */
export function gradeTimes(S) {
  if (!S.bell) return null; const from = S.bell + Math.round(30 / S.tf) - 1, to = Math.min(S.M - 4, S.bell + Math.round(330 / S.tf) - 1); return [...new Set(Array.from({ length: 6 }, (_, i) => Math.round(from + ((to - from) * i) / 5)))];
}

/**
 * What came after bar `a` of the file, in at most `len` bars: { end: 1 target first, -1 stop first, 0 neither, r: the result in R
 * before costs, both: one bar touched both lines, past: how much better the line is than the close of the bar that touched it }. Up
 * and down are log distances. As in ticket(): a bar that touches both is the stop, a line that is jumped fills at the bar's open, and
 * what reached neither counts at its closing price.
 */
function came(S, a, len, up, down, long) {
  const c = S.C[a], s = long ? 1 : -1, out = (i, end, r, both) => ({ end, r, both, past: r - (s * (S.C[i] - c)) / down });
  for (let i = a + 1; i <= a + len; i++) {
    const hi = S.H[i] - c, lo = c - S.L[i], won = (long ? hi : lo) >= up;
    if ((long ? lo : hi) >= down) return out(i, -1, -Math.max(1, (s * (c - S.O[i])) / down), won);
    if (won) return out(i, 1, (up / down) * Math.max(1, (s * (S.O[i] - c)) / up), false);
  }
  return { end: 0, r: (s * (Math.exp(S.C[a + len] - c) - 1)) / down, both: false, past: 0 };
}
/** How far a trade went its way before its stop or the end, in R. The bar that touches the stop does not count: in it the stop is taken to come first. */
export function gotTo(S, a, len, down, long) {
  const c = S.C[a]; let far = 0;
  for (let i = a + 1; i <= a + len; i++) { const hi = S.H[i] - c, lo = c - S.L[i]; if ((long ? lo : hi) >= down) break; const x = long ? hi : lo; if (x > far) far = x; }
  return far / down;
}
/** What 1 in 3 of these reached or passed, with the two values its 95% margin from whole weeks allows. `far`: [R, week] of each trade. */
function oneInThree(far) {
  const xs = far.map(([r]) => r).sort((a, b) => a - b), at = (p) => xs[Math.min(xs.length - 1, Math.max(0, Math.floor(p * xs.length)))], third = at(2 / 3), weeks = new Map();
  for (const [r, w] of far) { let z = weeks.get(w); if (!z) weeks.set(w, (z = [0, 0])); z[0] += +(r >= third); z[1]++; }
  const give = byWeek([...weeks.values()])[1]; return { third, thirdGive: [at(2 / 3 - give), at(2 / 3 + give)] };
}
/** The last day of the file on which a trade of `len` bars after bar k was over. A last day that still runs is left out, as in grade(). */
function lastOver(S, k, len) {
  const back = Math.ceil((k + len + 1) / S.M) - 1, runs = S.last.k < S.M - 1; return S.n - 1 - back - (runs && (!back || (k + len) % S.M > S.last.k) ? 1 : 0);
}
/** A mean with its 95% margin from whole weeks, because days next to each other are alike. `weeks`: for each week [sum, how many]. */
function byWeek(weeks) { let s = 0, n = 0, v = 0; for (const [x, m] of weeks) { s += x; n += m; } const is = s / n; for (const [x, m] of weeks) v += (x - is * m) ** 2; return [is, (1.96 * Math.sqrt(v)) / n]; }
/** The weeks of several times added up: { week: [sum, how many] }. */
function together(rows) { const all = new Map(); for (const x of rows) for (const [w, [s, n]] of x) { const z = all.get(w) ?? [0, 0]; all.set(w, [z[0] + s, z[1] + n]); } return all; }
/** How much more one group of times made than another, with its margin. The same weeks stand on both sides, so they are compared week by week. */
function apart(A, B) { const [a, b] = [A, B].map(together), [[p], [q]] = [a, b].map((x) => byWeek([...x.values()])), n = [a, b].map((x) => [...x.values()].reduce((s, z) => s + z[1], 0)); let v = 0; for (const w of new Set([...a.keys(), ...b.keys()])) { const [s, m] = a.get(w) ?? [0, 0], [t, k] = b.get(w) ?? [0, 0]; v += ((s - p * m) / n[0] - (t - q * k) / n[1]) ** 2; } return { mean: p - q, give: 1.96 * Math.sqrt(v) }; }
/**
 * How much wider than 1.96 a margin must be when `n` averages are looked at at once and none of them may stray by luck, 95 times in
 * 100: Student's t for that many weeks, at 5% shared among them. With 23 hours and a year of weeks that is 1.7 times as wide.
 */
export function wider(n, weeks) {
  const p = 0.025 / n, u = Math.sqrt(-2 * Math.log(p)), z = u - (2.515517 + 0.802853 * u + 0.010328 * u * u) / (1 + 1.432788 * u + 0.189269 * u * u + 0.001308 * u ** 3), f = Math.max(4, weeks - 1);
  return ((z + (z ** 3 + z) / (4 * f) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * f * f)) / 1.96) * Math.sqrt(weeks / (weeks - 1));
}
/**
 * A report card for one trade: on each of the last days, at the same clock time, the odds of a stop and a target that were the same
 * part of the usual day, long and short, with what was known then; and what came. Yields `null` while it works, then { days, said,
 * came, give, k } in parts of 1, or { days } when there are too few.
 */
export function* proof(V, { stop, target }, { most = 250 } = {}) {
  const { S, k, len } = V, a = V.usual * V.price, ps = stop / a, pt = target / a, back = Math.ceil((k + len + 1) / S.M) - 1, end = lastOver(S, k, len), first = Math.max(RULES.month + RULES.minDays + back, end - most + 1), fit = fitter(S, k, len), rows = [];
  for (let d = first; d <= end; d++) {
    if (!S.whole && !S.real[d * S.M + k]) continue; let v; try { v = moment(S, { d, k, len, fit }); } catch (e) { if (e instanceof GhostError) continue; throw e; }
    const up = pt * v.usual, down = ps * v.usual, away = (x) => v.price * Math.abs(Math.exp(x) - 1);
    for (const side of ["long", "short"]) { const long = side === "long", T = ticket(v, { side, stop: away(long ? -down : down), target: away(long ? up : -up) }); rows.push([d, T.target, came(S, d * S.M + k, len, up, down, long).end > 0 ? 1 : 0]); }
    yield null;
  }
  const days = rows.length / 2; if (days < 60) return void (yield { days });
  // days next to each other are alike, so the margin comes from whole weeks
  const block = Math.max(5, Math.ceil((2 * len) / S.M)), weeks = new Map(); let said = 0, hit = 0; for (const [, p, y] of rows) { said += p; hit += y; } said /= rows.length; hit /= rows.length;
  for (const [d, p, y] of rows) { const w = Math.floor(d / block); weeks.set(w, (weeks.get(w) ?? 0) + (y - p) - (hit - said)); } let v = 0; for (const z of weeks.values()) v += z * z;
  yield { days, said, came: hit, give: (1.96 * Math.sqrt(v)) / rows.length, k };
}

/** The clock times of byHour(): [{ k, len, at }], the bar at whose close the trade is entered, its bars to the end, the clock then. */
export function hoursOf(S, { until = "", all = false, over = false } = {}) {
  if (S.whole) return []; const { M, tf } = S, long = S.mins ?? M * tf, from = S.own ? (timeOf(S, S.n - 1, 0) % DAY) / MIN : (S.open * tf) % 1440, closes = (k) => Math.min((k + 1) * tf, long);
  // the bar that ends the trade: the last one of the day, or the last one that is over by `until`, as barsUntil() in words.mjs has it
  const off = until ? ((((+until.slice(0, 2) * 60 + +until.slice(3) - from) % 1440) + 1440) % 1440 || 1440) : long, stop = off >= long ? M : Math.floor(off / tf);
  // every full hour round the clock; every half hour of a day session, and of a market that shuts for the night
  const session = !!S.bell && !all, step = session || long < 960 ? 30 : 60, out = [];
  for (let k = session ? S.bell - 1 : 0; k < (session ? Math.min(M, S.bell - 1 + 390 / tf) : M); k++) {
    const m = from + closes(k), next = k < M - 1 ? from + closes(k + 1) : Infinity; if (Math.ceil(m / step - 1e-9) * step >= next) continue; // the last bar that is over by each of these times
    let len = stop - 1 - k, left = closes(stop - 1) - closes(k); if (len <= 0 && over) { len += M; left += 1440; }
    if (len > 0 && left >= 60) out.push({ k, len, at: hourOf(m * MIN) });
  }
  return over ? out.sort((a, b) => b.len - a.len) : out;
}
/**
 * The same trade at every hour, and what came: on each of the last `most` days, long and short, entered at the close of the bar that
 * ends at that time and followed bar by bar to the same end, the close or `until`. No forecast in it. `stop` and `target` are parts of
 * the usual day as it was known at that minute, in log distance: the study's own rule, so on its days this gives the numbers of study.json.
 * A future is counted in its day session, with `all` round the clock. `over`: with an `until` that lies on the next day.
 * Yields null while it works, then { days, from, to, stop, target, until, over, all, times, few, sum, gap }: for each time { at, k, len, days,
 * trades, target, stop, neither } in parts of 1, `mean` in R before costs, `give` (the 95% margins of these four) and `counts`. `third` is
 * how far 1 in 3 of them got before the stop, in R and whatever the target, and `thirdGive` its margin: [from, to]. Times
 * with fewer than 60 days are in `few` and not in `times`.
 *
 * What the averages can bear: `sure` is the margin of `mean` when all these times and their sum are looked at at once, for whoever asks
 * whether one of them stands out. `close` ({ mean, sure }) is the same average when a trade that touched a line is booked at the close of that bar and
 * not at the line. On bars whose directions were flipped by a coin a tight stop keeps its plus, and booked at that close it is gone (ETH
 * and BTC, stop 0.026 to 0.2 of a day: 0.00 to 0.02R left of up to 0.40R), so that plus is how the bars are read. `sum` has `mean`,
 * `give`, `sure` and `close` of all trades together, and `beyond`: how far behind the stop, in R, the bars that touched it closed.
 * `gap` is the average of the third of the times with the longest way to go less that of the third with the shortest.
 */
export function* byHour(S, { stop, target, until = "", most = 250, all = false, over = false }) {
  const KEYS = ["target", "stop", "neither", "mean"], week = new Set(Array.from({ length: Math.min(30, S.n) }, (_, i) => new Date(timeOf(S, S.n - 1 - i, 0)).getUTCDay())).size || 5;
  // The first 62 days only teach, as in the study. A file with fewer than 250 days to count gives them up, but for the 14 of the usual day
  const lead = Math.max(RULES.range, Math.min(RULES.month + RULES.minDays, S.n - 250));
  const rows = hoursOf(S, { until, all, over }).map((x) => { const end = lastOver(S, x.k, x.len); return { ...x, end, first: Math.max(lead, end - most + 1), days: 0, n: { target: 0, stop: 0, neither: 0, both: 0 }, far: [], weeks: [...KEYS, "close"].map(() => new Map()) }; });
  let beyond = 0; const a = Math.min(...rows.map((x) => x.first)), b = Math.max(...rows.map((x) => x.end));
  for (let d = a; d <= b; d++) {
    const u = usualRange(S, d), up = target * u, down = stop * u, w = Math.floor(d / week);
    for (const x of rows) {
      if (d < x.first || d > x.end || !S.real[d * S.M + x.k]) continue; x.days++;
      for (const long of [true, false]) { const { end, r, both, past } = came(S, d * S.M + x.k, x.len, up, down, long), kind = end > 0 ? 0 : end < 0 ? 1 : 2; x.n[KEYS[kind]]++; if (both) x.n.both++; if (end < 0) beyond += past; x.far.push([gotTo(S, d * S.M + x.k, x.len, down, long), w]); x.weeks.forEach((_, i) => { let z = x.weeks[i].get(w); if (!z) x.weeks[i].set(w, (z = [0, 0])); z[0] += i === 4 ? r - past : i === 3 ? r : +(i === kind); z[1]++; }); }
    }
    yield null;
  }
  const full = rows.filter((x) => x.days >= 60).sort((p, q) => q.len - p.len), third = Math.round(full.length / 3), all5 = (i, xs = full) => xs.map((x) => x.weeks[i]), one = (i) => (full.length ? byWeek([...together(all5(i)).values()]) : [0, 0]), [mean, close] = [one(3), one(4)];
  const all1 = wider(full.length + 1, new Set(full.flatMap((x) => [...x.weeks[3].keys()])).size), times = full.map((x) => { const wide = wider(full.length + 1, x.weeks[3].size), shut = byWeek([...x.weeks[4].values()]), m = KEYS.map((_, i) => byWeek([...x.weeks[i].values()])), pick = (i) => Object.fromEntries(KEYS.map((key, j) => [key, m[j][i]])); return { at: x.at, k: x.k, len: x.len, days: x.days, trades: 2 * x.days, ...pick(0), give: pick(1), sure: m[3][1] * wide, close: { mean: shut[0], sure: shut[1] * wide }, ...oneInThree(x.far), counts: x.n }; });
  yield {
    days: Math.max(0, ...rows.map((x) => x.days)), from: rows.length ? timeOf(S, Math.max(0, a), S.bell) : 0, to: rows.length ? timeOf(S, Math.max(0, b), S.bell) : 0, stop, target, until, over, all: !!S.bell && !!all, times, few: rows.filter((x) => x.days < 60).map((x) => x.at),
    sum: { mean: mean[0], give: mean[1], sure: mean[1] * all1, close: { mean: close[0], sure: close[1] * all1 }, beyond: beyond / Math.max(1, rows.reduce((s, x) => s + x.n.stop, 0)) }, gap: third ? apart(all5(3, full.slice(0, third)), all5(3, full.slice(-third))) : { mean: 0, give: 0 },
  };
}
