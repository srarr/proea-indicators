// What the page and the command line do around the engine, once for both: they open a file, ask for the odds, and check a trade.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   const S = openFile(readPrices(text), { now: Date.now() });   // line(), and what a trader knows about the hours of a market
//   const T = odds(moment(S), { side: "long", stop: 8, target: 16 });   // ticket(), and the widest of its three margins
//
// openFile() adds to S: `mins` (how long a day is: 390 when seven 1-hour bars end at 16:00), `early` ({ d, mins } when the newest
// day is a half day), `cut` (the price of a newest bar that was left out), `doubt` (that bar may have closed: ask the person).
import { fitter, GhostError, line, moment, RULES, season, ticket, timeOf } from "./ghost.mjs";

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
  // Seven 1-hour bars from 09:30 end at 16:00, not at 16:30: the last one is half as long
  const share = length() < 960 ? [[570, 390], [480, 510], [540, 510]].find(([a, m]) => start() === a && S.M === Math.ceil(m / tf)) : null; Object.assign(S, { mins: share && share[1] % tf ? share[1] : length(), early: null, cut, doubt, zone: set.zone });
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

/** What came after day d, bar k of the file: 1 target first, -1 stop first, 0 neither. Up and down are log distances. */
function came(S, d, k, len, up, down, long) {
  const a = d * S.M + k, c = S.C[a]; for (let i = 1; i <= len; i++) { const hi = S.H[a + i] - c, lo = c - S.L[a + i]; if ((long ? lo : hi) >= down) return -1; if ((long ? hi : lo) >= up) return 1; } return 0;
}
/**
 * A report card for one trade: on each of the last days, at the same clock time, the odds of a stop and a target that were the same
 * part of the usual day, long and short, with what was known then; and what came. Yields `null` while it works, then { days, said,
 * came, give, k } in parts of 1, or { days } when there are too few.
 */
export function* proof(V, { stop, target }, { most = 250 } = {}) {
  const { S, k, len } = V, a = V.usual * V.price, ps = stop / a, pt = target / a, back = Math.ceil((k + len + 1) / S.M) - 1, end = S.n - 1 - back - (S.last.k < S.M - 1 && !back ? 1 : 0), first = Math.max(RULES.month + RULES.minDays + back, end - most + 1), fit = fitter(S, k, len), rows = [];
  for (let d = first; d <= end; d++) {
    if (!S.whole && !S.real[d * S.M + k]) continue; let v; try { v = moment(S, { d, k, len, fit }); } catch (e) { if (e instanceof GhostError) continue; throw e; }
    const u = v.usual * v.price, s = ps * u, t = pt * u; if (!(s < 0.9 * v.price && t < 0.9 * v.price)) continue;
    for (const side of ["long", "short"]) { const T = ticket(v, { side, stop: s, target: t }), long = side === "long", up = Math.abs(Math.log(1 + (long ? t : -t) / v.price)), down = Math.abs(Math.log(1 - (long ? s : -s) / v.price)); rows.push([d, T.target, came(S, d, k, len, up, down, long) > 0 ? 1 : 0]); }
    yield null;
  }
  const days = rows.length / 2; if (days < 60) return void (yield { days });
  // days next to each other are alike, so the margin comes from whole weeks
  const block = Math.max(5, Math.ceil((2 * len) / S.M)), weeks = new Map(); let said = 0, hit = 0; for (const [, p, y] of rows) { said += p; hit += y; } said /= rows.length; hit /= rows.length;
  for (const [d, p, y] of rows) { const w = Math.floor(d / block); weeks.set(w, (weeks.get(w) ?? 0) + (y - p) - (hit - said)); } let v = 0; for (const z of weeks.values()) v += z * z;
  yield { days, said, came: hit, give: (1.96 * Math.sqrt(v)) / rows.length, k };
}
