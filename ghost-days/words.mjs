// Ghost Days' words: prices, times and odds the way the page, the card and the command line all say them.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One unit everywhere: 33 in 100. The three odds are always whole numbers that add up to 100 (`hundred`). What the page and
// the command line must do alike stands here too: which bar a time means, how long a trade runs, where its lines lie.
import { GhostError, lines, RULES, timeOf, usualRange } from "./ghost.mjs";
import { barsOf, fromUtc, hoursOf, minutesOf } from "./desk.mjs";

export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
export const priceWords = (v, digits = 2) => v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** The price rounded to the file's own digits. */
export const tidy = (v, digits = 2) => +v.toFixed(digits);
/** The price rounded to the market's own steps: 0.25 for ES. */
export const snap = (v, S) => tidy(Math.round(v / S.tick) * S.tick, S.digits);
/** A cost as it was typed: the file's digits, and up to six when it needs them. */
export const costWords = (v, digits = 2) => v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(6, digits) });
/** A distance in the market's steps, when a step is more than the last digit: "32 ticks". */
export const tickWords = (x, S) => (S.tick > 1.5 * 10 ** -S.digits ? plural(Math.round(x / S.tick), "tick") : "");
const U = { timeZone: "UTC" };
export const dayWords = (t, year = true) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year && { year: "numeric" }), ...U }).replace("Sept", "Sep");
export const clockWords = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", ...U });
/** 24 in 100, under 1 in 100, over 99 in 100. Whole numbers: the ghosts don't know more. */
export const inHundred = (p) => (p <= 0 ? "0 in 100" : p < 0.01 ? "under 1 in 100" : p > 0.99 && p < 1 ? "over 99 in 100" : `${Math.round(100 * p)} in 100`);
/** Three odds as whole numbers that add up to 100. */
export function hundred(a) { const x = a.map((p) => 100 * p), f = x.map(Math.floor); let left = 100 - f.reduce((s, v) => s + v, 0); for (const i of x.map((v, j) => [v - f[j], j]).sort((p, q) => q[0] - p[0]).map((z) => z[1])) { if (left <= 0) break; f[i]++; left--; } return f; }
/** Target, stop and neither of a ticket as whole numbers: { target, stop, neither }. */
export const oddsOf = (T) => { const [target, stop, neither] = hundred([T.target, T.stop, T.neither]); return { target, stop, neither }; };
/** The same three as words: "under 1" where some ghosts did it, but fewer than 1 in 100. In the headline and beside the picture that is "<1". */
export const oddsWords = (T, few = "under 1") => { const o = oddsOf(T); for (const k in o) o[k] = !o[k] && T.counts[k] ? few : String(o[k]); return o; };
const times = (n) => (/^\D*1$/.test(n) ? "time" : "times");
/** Bars as time: 2 h 10 min, 45 min, 6 days. */
export function lastsWords(bars, S) { const m = bars * S.tf; if (S.whole) return S.tf === 1440 ? plural(bars, "day") : plural(bars, "bar"); return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`; }
export const barWords = (tf) => (tf >= 1440 ? (tf === 1440 ? "daily" : tf === 10080 ? "weekly" : `${Math.round(tf / 1440)}-day`) : tf >= 60 && tf % 60 === 0 ? `${tf / 60}-hour` : `${tf}-minute`);
export const partWords = (x) => (x < 0.05 ? "almost none" : x > 0.95 ? "nearly all" : `${(Math.round(x * 10) / 10).toFixed(1)}`);
export const points = (x) => { const v = 100 * x; return v < 0.05 ? "0" : v < 9.95 ? v.toFixed(1) : String(Math.round(v)); };
export const rWords = (x) => { const v = Math.round(Math.abs(x) * 100) / 100; return `${v && x < 0 ? "−" : v ? "+" : ""}${v.toFixed(2)}R`; };
/** What to call a market: the name of its file without the counter a browser adds, and without what TradingView and MetaTrader write behind it. */
export const marketName = (file) => { const n = file.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/\.(Last|Bid|Ask|scid_BarData(_\w+)?)$/i, "").replace(/(\s*\(\d+\)|\s+-?\s*copy)+$/i, "").replace(/_\d{8,12}_\d{8,12}$/, "").replace(/^([^,]+_[^,]+), \d*[SHDWM]?(_[0-9a-f]{4,6})?$/, "$1").trim(); return n || file; };

/** What a ticket is kept under: a future by its root, so that CLG27, CLJ27 and the continuous CL1! share one. */
export const rootName = (name) => { const m = /^(?:(.+_))?([A-Z0-9]{2,4}?)(?:[FGHJKMNQUVXZ](?:\d{1,2}|20\d\d)|\d!| \d\d-\d\d)(?:-[A-Z]+)?$/.exec(name); return m && /[A-Z]/.test(m[2]) ? (m[1] ?? "") + m[2] : name; };

const DAY = 864e5;
/** When row d of the file begins, on the clock of the times in S. Rows after the last one are the next trading days. */
export function rowStart(S, d) {
  if (d < S.n) return timeOf(S, Math.max(0, d), 0);
  const step = S.tf * 6e4, open = new Set(), of = (t) => new Date(t).getUTCDay(); for (let r = Math.max(0, S.n - 30); r < S.n; r++) open.add(of(timeOf(S, r, 0)));
  // what shuts on weekends shuts on 25 December and 1 January too
  const feast = (t) => { const x = new Date(S.whole ? t : t + S.M * step - 1), m = x.getUTCMonth(), n = x.getUTCDate(); return open.size < 6 && ((m === 11 && n === 25) || (m === 0 && n === 1)); };
  let t = timeOf(S, S.n - 1, 0); for (let left = d - S.n + 1; left > 0; left--) do t += S.whole ? step : DAY; while (S.tf <= 1440 && (!open.has(of(t)) || feast(t)));
  return t;
}
/** When bar k of row d closes. The last bar of a day can be shorter than the others: 15:30 to 16:00. */
export const closeAt = (S, d, k) => rowStart(S, d) + Math.min((k + 1) * S.tf, minutesOf(S, d)) * 6e4;
/** The clock at the close of bar i after the moment; 0 is the moment itself, below 0 the bars before it. A daily bar is called by its date. */
export function timeAfter(V, i) {
  const { S } = V; if (S.whole) return rowStart(S, V.d + i);
  const j = V.k + i, r = Math.floor(j / S.M); return V.d + r < 0 ? rowStart(S, 0) : closeAt(S, V.d + r, j - r * S.M);
}
/** That time in words: 16:00, 16:00 on 5 Jan when it is another day, or 5 Jan for daily bars. */
export function whenWords(V, i, { day = true } = {}) {
  const t = timeAfter(V, i), now = timeAfter(V, 0); if (V.S.whole) return dayWords(t, false);
  const clock = clockWords(t), late = clock === "00:00", d = Math.floor((late ? t - 1 : t) / DAY), d0 = Math.floor((clockWords(now) === "00:00" && i <= 0 ? now - 1 : now) / DAY);
  return `${late ? "midnight" : clock}${day && d !== d0 ? ` on ${dayWords(d * DAY, false)}` : ""}`;
}
/** Which clock the times are on, for behind a time: "UTC", "New York time", "on the file's clock". */
export const clockName = (S) => (S.whole ? "" : /^the clock of the file/.test(S.clock) ? `on the file's clock${/winter/.test(S.clock) ? ", winter time" : ""}` : S.clock);
/** The moment in words: 11 Oct 2026, 09:00. */
export const momentWords = (V, year = true) => { const t = timeAfter(V, 0); return V.S.whole ? dayWords(t, year) : `${dayWords(t, year)}, ${clockWords(t)}`; };
/** Does this market ever close? 24 hours of bars a day, and the end of a day is only midnight. */
export const neverCloses = (S) => !S.whole && S.M * S.tf === 1440;
/** The lines traders draw. Once a session is over, its high is "yesterday's" to the engine and "today's" to the person who just traded it, so it gets a name that is right for both. */
export const linesNow = (V) => lines(V).map((l) => (V.k === V.S.M - 1 && !neverCloses(V.S) ? { ...l, name: l.name.replace("Yesterday's", "Last session's") } : l));
const zone = (S) => (S.clock === "UTC" ? " UTC" : "");
/** Does the trade run to the end of a day? */
export const atClose = (V) => { const { S } = V, end = V.k + V.len + 1; return end % S.M === 0 || (S.early?.d === V.d && end === barsOf(S, V.d)); };
/** What the end of the clock is called: midnight UTC, the close, 15:55, or 5 Jan. */
export function endName(V, { until = false } = {}) {
  const { S } = V, end = V.k + V.len, w = whenWords(V, V.len), other = / on (.+)$/.exec(w)?.[1];
  if (S.whole) return w;
  if (until || !atClose(V)) return w;
  return neverCloses(S) ? (w.startsWith("midnight") ? `midnight${zone(S)}${other ? ` on ${other}` : ""}` : w) : `the close${other ? ` on ${other}` : ""}`;
}

// ---- one way to read a time, a length and a line, for the page and the command line
/** The day and bar that had closed by a time ("2026-12-18 10:15", the same with a Z for UTC, or milliseconds) on the clock of the times in S. Null when the file starts later. */
export function barAt(S, at) {
  let t = at; if (typeof at === "string") { const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2})(?::\d{2})?\s*(Z|UTC)?)?$/i.exec(at.trim()); if (!m) return null; t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 23), +(m[5] ?? 59)); if (m[6] && (t = fromUtc(S, t)) === null) return null; }
  for (let d = S.n - 1; d >= 0; d--) { const a = rowStart(S, d); if (a > t) continue; if (S.whole) return { d, k: 0 };
    for (let k = d === S.last.d ? S.last.k : S.M - 1; k >= 0; k--) if ((S.real[d * S.M + k] || (d === S.last.d && k === S.last.k)) && closeAt(S, d, k) <= t) return { d, k }; }
  return null;
}
/** A clock time as people type it: "15:55", "1555", "3:55 pm", "4pm". As "15:55", or nothing. */
export function clockText(x) {
  const m = /^(\d{1,2})(?::?(\d{2}))?\s*(?:([ap])\.?m?\.?)?$/i.exec(String(x).trim()); if (!m || (!m[2] && !m[3])) return "";
  let h = +m[1]; const half = m[3]?.toLowerCase(); if (half && (h < 1 || h > 12)) return ""; if (half) h = (h % 12) + (half === "p" ? 12 : 0); return h > 24 || +(m[2] ?? 0) > 59 ? "" : `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
}
/**
 * How many bars until a clock time ("15:55") after the bar at { d, k }: the next time a day of this market gets there, so
 * 10:00 on a Friday afternoon is Monday's. A time at which the market is shut means its close. 0 when it is less than a bar away.
 */
export function barsUntil(S, { d, k }, clock) {
  const text = clockText(clock); if (!text || S.whole) return 0;
  const step = S.tf * 6e4, count = (want) => {
    for (let r = d; r < d + 3; r++) { const all = barsOf(S, r), long = minutesOf(S, r) * 6e4, off = (((want - rowStart(S, r)) % DAY) + DAY) % DAY || DAY, i = off >= long ? all : Math.floor(off / step), n = (r - d) * S.M + i - 1 - k; if (n > 0) return n; if (n === 0 && off > long) return 0; }
    return 0;
  };
  const want = (+text.slice(0, 2) * 60 + +text.slice(3)) * 6e4, n = count(want);
  // "3:55" in the afternoon is 15:55 today, not tomorrow before dawn. "03:55" is what it says
  if (/^\d:?\d{2}$/.test(String(clock).trim()) && k + n >= S.M) { const pm = count(want + DAY / 2); if (pm && k + pm < S.M) return pm; }
  return n;
}
/** What time it is on the file's clock. A clock nobody can place is taken to be the reader's own (`mine`: minutes behind UTC, as getTimezoneOffset() says). */
export const nowOn = (S, now, mine = 0) => fromUtc(S, now) ?? now + (S.zone ?? -mine * 6e4);
/**
 * Where a day stands that is typed by hand, for byHand(): { k, start, row, price, high, low }. `at` is what the person typed: { price, high, low, clock }, with no clock for
 * right now. `now` is nowOn(). Says in words what doesn't fit.
 */
export function handAt(S, { price, high, low, clock = "" }, now) {
  const no = (w) => { throw new GhostError(w); }, text = clock ? clockText(clock) : clockWords(now); if (S.whole) no("Today can only be typed in for bars smaller than a day."); if (!text) no("The time should look like 14:05.");
  if (![price, high, low].every((x) => x > 0)) no("Type the price, today's high and today's low."); if (!(high > low)) no("Today's high has to be above today's low."); if (price > high || price < low) no(`The price should lie between today's low and high, ${priceWords(low, S.digits)} to ${priceWords(high, S.digits)}.`);
  const last = Math.exp(S.C[S.last.d * S.M + S.last.k]); if (price > 2 * last || price < last / 2) no(`The file ends at ${priceWords(last, S.digits)}. Is this the same market?`);
  let t = Math.floor(now / DAY) * DAY + (+text.slice(0, 2) * 60 + +text.slice(3)) * 6e4; if (t > now + 18e5) t -= DAY; // nobody types a time that is still to come
  let row = S.last.d, start = rowStart(S, row); while (start + minutesOf(S, row) * 6e4 < t) start = rowStart(S, ++row);
  if (t < start && row === S.last.d) no(`The file already ends on ${dayWords(rowStart(S, row), false)}. Slide back to that time instead.`); if (t < start) no(`This market is shut at ${text}. Its next day begins ${dayWords(start, false)}, ${clockWords(start)}.`);
  const k = Math.floor((t - start) / (S.tf * 6e4)) - 1; if (k < 0) no(`The day is less than one bar old. Try again after ${clockWords(start + S.tf * 6e4)}.`);
  return { price, high, low, k: Math.min(k, S.M - 1), start, row };
}
/** What to know about a day that was typed: which bar it is counted from, and how old the file is. */
export function handWords(S) {
  const { missed } = S.hand, end = S.last.d - 1; return `Counted from ${clockWords(closeAt(S, S.last.d, S.last.k))}, the last full bar. ${missed ? `The file ends ${plural(missed, "trading day")} earlier, on ${dayWords(closeAt(S, end, S.M - 1) - 1, false)}. ${missed > 10 ? "That is old: how lively the market is now may have changed. Export it again when you can." : "Up to ten is fine."}` : "The file holds every day before it."}`;
}
/** That time as the page shows it: "15:55" for a "3:55" typed after noon. */
export const untilText = (S, at, clock) => { const text = clockText(clock), h = +text.slice(0, 2); return text && h < 12 && barsUntil(S, at, clock) !== barsUntil(S, at, text) ? `${h + 12}${text.slice(2)}` : text; };
/**
 * How many bars a trade runs: the ones asked for, or up to `until`, or to the end of the day. Today's end stays the end while an hour
 * is left, as in hoursOf(). Where the market shuts also while three bars are left. Later than that, it is the end of the next day.
 */
export function lengthAt(S, { d, k }, { until = "", bars = null } = {}) {
  if (bars) return bars; if (S.whole) return 10;
  const n = until ? barsUntil(S, { d, k }, until) : 0; if (n) return n;
  const left = barsOf(S, d) - 1 - k, goesOn = neverCloses(S) && rowStart(S, d + 1) - rowStart(S, d) < 1.5 * DAY; return minutesOf(S, d) - (k + 1) * S.tf >= 60 || (left >= 3 && !goesOn) ? left : S.M - 1 - k + S.M;
}
/** How long the trade has left, in words: by the clock when it ends today, else in the market's own hours, with the day's last bar as short as it is. */
export function leftWords(V) {
  const { S, k, len } = V; if (S.whole) return lastsWords(len, S); if (k + len < S.M) return lastsWords(Math.round((timeAfter(V, len) - timeAfter(V, 0)) / 6e4), { tf: 1 });
  const day = S.mins ?? S.M * S.tf, by = (i) => Math.floor(i / S.M) * day + Math.min(((i % S.M) + 1) * S.tf, day); return lastsWords(by(k + len) - by(k), { tf: 1 });
}
/** How much of a usual day's movement the trade still has before it: 1 for a whole day and more. */
function ahead(V) {
  if (V.S.whole) return 1; if (V.ahead === undefined) { const { S, k, len } = V, a = V.past.slice(-60).map((q) => { const i = q * S.M + k; return (S.all2[Math.min(i + len, S.n * S.M - 1) + 1] - S.all2[i + 1]) / S.RV[q]; }).sort((x, y) => x - y); V.ahead = a[a.length >> 1]; } return Math.min(1, V.ahead);
}
/** The stop nobody chose, as a part of the usual day: a fifth, and less when little of the day is left. */
export const partNow = (V, part = 0.2) => part * Math.min(1, Math.max(0.35, Math.sqrt(ahead(V) / 0.3)));
/** The prices of a ticket. stop and target are distances; without them the stop is `part` of the usual day and the target `R` times that. */
export function ticketAt(V, { side = "long", stop = null, target = null, part = V.S.whole ? 1 : partNow(V), R = 2 } = {}) {
  const { S, price } = V, up = side === "short" ? -1 : 1, s = stop ?? Math.max(S.tick, part * V.usual * price), at = (dir, x) => { const p = snap(price + dir * x, S); return (p - price) * dir > S.tick / 4 ? p : tidy(price + dir * S.tick, S.digits); };
  const a = at(-up, s); return { stop: a, target: at(up, target ?? R * (stop ?? Math.abs(a - price))) };
}
/** What a person means by a number for a line: a price when it is near the entry, else a distance. Null on the wrong side. */
export function linePrice(V, side, kind, v) {
  const p = V.price, up = (kind === "target") === (side !== "short") ? 1 : -1, at = snap(v > p * 0.5 && v < p * 2 ? v : p + up * v, V.S);
  return v > 0 && at > 0 && (at - p) * up > V.S.tick / 4 ? at : null;
}
/** Where a market with a night session ends its day session, six and a half hours after the bell: "16:00". Null elsewhere. */
export function dayClose(S) { if (!S.bell) return null; const i = S.bell + 390 / S.tf; return i < S.M ? clockWords(((S.open + i) * S.tf) % 1440 * 6e4) : null; }
/** A file whose prices have too few digits to move: words that say so, or nothing. By its usual day of late, and (before anything else is asked of the file) by all its days. */
const flatWords = (steps) => (steps < 5 ? `This market moves only ${plural(Math.max(1, Math.round(steps)), "price step")} on a usual day in this file. Export it with more decimals.` : "");
export const tooFlat = (V) => flatWords((V.usual * V.price) / V.S.tick);
export function flatFile(set) {
  const days = new Map(); for (const b of set.bars) { const d = Math.floor(b.t / DAY), x = days.get(d); if (!x) days.set(d, [b.h, b.l]); else { x[0] = Math.max(x[0], b.h); x[1] = Math.min(x[1], b.l); } }
  const a = [...days.values()].map(([h, l]) => h - l).sort((x, y) => x - y); return flatWords(a[a.length >> 1] / set.tick);
}

// ---- the sentences. Each takes the engine's ticket T; parts are [words, colour key].
/** The headline: stop first, then target, then neither, each in its colour. With V it says the end when that is another day. */
export function headline(T, V = null) {
  const o = oddsWords(T, "<1"), end = V && !V.S.whole ? endName(V, { until: (V.k + V.len + 1) % V.S.M !== 0 }) : "";
  return [["With no edge: "], [`stop first ${o.stop} ${times(o.stop)} in 100`, "stop"], [", "], [`target first ${o.target}`, "target"], [", "], [`neither ${o.neither}`, "none"], [/ on /.test(end) ? ` by ${end}.` : "."]];
}
/** The headline once the real day has run. `at` is what race() in picture.mjs returns. */
export function cameHeadline(T, V, at) {
  const o = oddsWords(T, "<1"), daily = V.S.whole, one = daily ? "This time" : "This day";
  if (at.end !== "neither") return [[`${one} `], [`your ${at.end} came first`, at.end], [`, ${daily ? "on" : "at"} ${whenWords(V, at.bar)}. ${didWords(T, at.end)}`]];
  return at.whole ? [[`${one} neither came by ${endName(V)}. ${didWords(T, "neither")}`]] : [[`Neither had come by ${whenWords(V, at.bar)}, where the file ends.`]];
}
/**
 * Do the ghosts lose more than luck explains? Only then the page prints their result as a loss. In theory luck comes out even before
 * costs, long and short. What is counted above that is partly how ghosts are mirrored and filled, and partly what these days happened to
 * do. So no plus is printed as a result, but where the count is far above even, the sentence says so.
 */
export const loses = (mean, give) => mean < 0 && !evenly(mean, give);
/** About even: closer to zero than its margin, or than 0.05R. */
export const evenly = (mean, give) => Math.abs(mean) <= Math.max(give, 0.05);
const down = (T) => loses(T.mean, T.meanGive), costs = (T) => (T.costR < 0.005 ? "under 0.01R" : `${T.costR.toFixed(2)}R`);
/** Far above even: then the sentence gives the count, and says what luck should come to. */
const tooGood = (T) => T.mean + T.costR > Math.max(T.meanGive, 0.1);
/** Why fewer targets than stops can still come out even: with a far target, those that hit neither tend to end on the right side. */
const lateGain = (T) => T.ratio > 1 && T.neither >= 0.1 && T.openWorth > 0.05;
/** The ghosts' own result: money in the first view, so nobody can say that luck makes any. */
export const meanWords = (T) => (down(T) ? `The average ghost loses ${Math.abs(T.mean).toFixed(2)}R ${T.costR > 0 ? "after your costs" : "before costs"}, give or take ${T.meanGive.toFixed(2)}.` : `Before costs ${tooGood(T) ? `luck should be even. On these days it ended ${(T.mean + T.costR).toFixed(2)}R ahead, long and short alike` : `luck is close to even${lateGain(T) ? `: the ${oddsOf(T).neither} tend to end ahead` : ""}`}.${T.costR > 0 ? ` Costs take ${costs(T)}.` : ""}`);
/** What follows from it, in few words, for the line under the headline. Where many ghosts touched both lines in one bar, that comes first: it may be all there is. */
export const needShort = (T) => (bothWords(T) ? bothWords(T) : down(T) ? `You need ${inHundred(T.need)} to come out even, ${points(T.beat)} points more.` : T.costR > 0 ? "Your entry has to earn more than that." : "Put in your costs to see what you must beat.");
export const needWords = (T) => (down(T) ? `To come out even you need ${inHundred(T.need)}, ${points(T.beat)} points more than they get.` : T.costR > 0 ? "Luck itself comes out close to even. Your entry has to earn more than the costs." : "Put in your costs to see how much better than the ghosts you must be.");
/** The ghosts' average as one number, or in words when there is none to print: [number, what it is]. */
export const luckWords = (T) => (down(T) ? [rWords(T.mean), `a trade ${T.costR > 0 ? "after your costs" : "before costs"}, give or take ${T.meanGive.toFixed(2)}`] : T.costR >= 0.005 ? [rWords(-T.costR), "a trade: your costs"] : ["About even", tooGood(T) ? "in theory, before costs" : "before costs"]);
/** The count behind it, for the table: the only place where it stands with a plus. */
export const rawMean = (T) => { const raw = T.mean + T.costR; return { words: `${rWords(raw)}, give or take ${T.meanGive.toFixed(2)}`, note: raw > T.meanGive ? "Before costs. Long and short both show it, so it is no direction to trade. Some of it is how ghosts are mirrored, the rest is what these days happened to do." : "Before costs." }; };
/** What the clock does to the textbook's figure. */
export const clockEffect = (T, name) => { const o = oddsOf(T), book = textbook(T), gap = book - o.target; return o.neither >= 2 && gap >= 1 ? `${name} takes the rest.` : o.neither < 2 ? `Almost every ghost is out before the end, so the clock changes little here.${gap && Math.abs(gap) <= give(T) ? ` The gap to ${book} is within the margin.` : ""}` : ""; };
/** The figure from the textbook, which knows no clock. */
export const textbook = (T) => Math.round(100 / (1 + T.ratio));
export const painWords = (T) => (T.pain === null ? "" : `Half of the ghosts that got there had first gone ${partWords(T.pain)} of the way to the stop.`);
/** Bars so large that they hold both lines: said from 3 in 100 on. */
export const bothWords = (T) => (T.counts.both >= 0.03 * T.counts.of ? `${T.counts.both.toLocaleString("en-US")} of the ${T.counts.of.toLocaleString("en-US")} touched both lines in one bar and count as stops. Smaller bars would tell.` : "");
/** The same beside the number of the stops. */
export const bothShort = (T, more = " lines in one bar") => (bothWords(T) ? `${T.counts.both.toLocaleString("en-US")} hit both${more}` : "");
/** How often the ghosts came out the way a real day did. */
export const didWords = (T, end) => { const n = oddsWords(T, "<1")[end]; return T.counts[end] ? `Ghosts did that ${n} ${times(n)} in 100.` : "No ghost did that."; };
/** Ghosts that opened beyond a line. */
export const jumpWords = (T) => { let n = 0; for (let i = 0; i < T.outs.length; i++) if (T.outs[i] > 0 ? T.worth[i] > T.ratio + 1e-9 : T.outs[i] < 0 && T.worth[i] < -1 - 1e-9) n++; return n ? `${plural(n, "ghost")} jumped over a line. Stops and targets that are jumped fill at the open.` : ""; };
export const spokenOdds = (T) => { const o = oddsWords(T); return `Stop first ${o.stop} in 100, target first ${o.target} in 100, neither ${o.neither} in 100.`; };

// ---- the same trade at every hour, from byHour() in desk.mjs
/**
 * What byHour() is asked for a ticket: the stop and the target as parts of the usual day, and the same end. A ticket nobody touched
 * is a part of the day (`part`) and a number of R; one that was typed or dragged comes as distances in price.
 */
export function hourTicket(V, { stop = null, target = null, part = partNow(V), R = 2, until = "", over: past = false, all = false } = {}) {
  const { S } = V, u = V.usual * V.price, own = stop !== null || S.tick > 0.04 * part * u, z = own ? ticketAt(V, stop !== null ? { stop, target: target ?? R * stop } : { part, R }) : null, over = !!until && (past || V.k + V.len >= S.M);
  return { stop: z ? (V.price - z.stop) / u : part, target: z ? (z.target - V.price) / u : R * part, until, over, all: all || !hoursOf(S, { until, over }).length };
}
/** The end of these trades in words: midnight UTC, the close, 15:55. */
export const hoursEnd = (S, H) => { const x = H.times[0]; return x ? endName({ S, d: S.last.d - 1, k: x.k, len: x.len }, { until: !!H.until }).replace(/ on .+$/, "") : H.until || "the close"; };
/** What the steps between the times are called. */
export const hourUnit = (xs) => (xs.every((x) => /:00$/.test(x.at)) ? "hour" : xs.every((x) => /:[03]0$/.test(x.at)) ? "half hour" : "entry time");
/**
 * One hour as whole numbers that add up to 100: { target, stop, neither }. The target stands on its column, beside its count, so it is
 * always its own share rounded; the other two share what is left. The columns, the table, the pictures and the words all use this.
 */
export function hourOdds(x) { const target = Math.round(100 * x.target + 1e-9), left = 100 - target, stop = Math.max(0, Math.round(100 * x.stop + (left - 100 * x.stop - 100 * x.neither) / 2)); return { target, stop, neither: left - stop }; }
/** The same as words, "<1" where some trades did it, but fewer than 1 in 200. */
export const hourSays = (x, few = "under 1") => { const o = hourOdds(x); for (const k in o) o[k] = !o[k] && x.counts[k] ? few : String(o[k]); return o; };
/** The target at the first hour, at the one you stand at (`me`, "14:00") and at the last: parts as in headline(). */
export function hoursLine(xs, me = null) {
  if (xs.every((x) => !x.counts.target)) return [["This target never came first, at any of these hours."]];
  const list = [...new Set([xs[0], xs.find((x) => x.at === me) ?? xs[0], xs.at(-1)])], parts = [["The target came first "]];
  list.forEach((x, i) => { const n = hourSays(x).target; parts.push([`${n} ${times(n)}${i ? "" : " in 100"}`, "target"], [`${i ? "" : " when entered"} at ${x.at}${x.at === me ? ", where you stand" : ""}${i === list.length - 1 ? "." : list.length > 2 || x.at === me ? ", " : " "}${i === list.length - 2 ? "and " : ""}`]); });
  return parts;
}
const far = ({ mean, sure }) => (Math.abs(mean) > Math.max(sure, 0.05) ? Math.sign(mean) : 0);
/** The hours whose average came out below even by more than luck explains, and the ones above it. A plus has to stand when the trades are booked at the close of the bar as well. */
const lowHours = (H) => H.times.filter((x) => far(x) < 0), highHours = (H) => H.times.filter((x) => far(x) > 0 && far(x.close) > 0);
/**
 * What the averages of these hours can bear, before costs:
 * "even": every hour is about even by the page's own rule. "calm": some are not, but no further off than luck brings when that many
 * hours are looked at at once. "low": some hours, or all together, lost more than luck explains. "booked": they lie above even
 * because of how the stop is booked: at its line, while the bars that touched it closed beyond it. Booked at those closes they are
 * even. The same is said, before anything about a plus, where that booking alone makes more than the 0.05R that count as even. "odd": above even, and not
 * for that reason. In none of them is a plus given as a result: the table has the raw count.
 */
export function hoursKind(H) {
  const { times: xs, sum } = H, more = sum.mean - sum.close.mean, low = lowHours(H).length || far(sum) < 0; if (more > 0.05 && !low) return "booked"; if (highHours(H).length || (far(sum) > 0 && far(sum.close) > 0)) return "odd";
  if ((far(sum) > 0 || xs.some((x) => far(x) > 0)) && more >= Math.max(0.02, sum.mean / 2)) return "booked";
  return low ? "low" : xs.every((x) => evenly(x.mean, x.give.mean)) ? "even" : "calm";
}
/** The other half of it: what the average made before costs, and where the missing hits went. Each part only where this file shows it. */
export function hoursMoney(H) {
  const { times: xs, sum, gap } = H, by = (f) => xs.reduce((a, b) => (f(b) > f(a) ? b : a)), size = (x) => Math.abs(x.mean), n = xs.length, unit = hourUnit(xs), units = plural(n, unit), kind = hoursKind(H), at = (list) => (list.length === n ? (n > 1 ? `at all ${units}` : "") : `at ${list.length} of ${units}`), rest = "That is how these days ran, not what luck pays.";
  const off = [...lowHours(H), ...(kind === "odd" ? highHours(H) : [])], worst = off.reduce((a, b) => (a && size(a) >= size(b) ? a : b), null), most = (Math.ceil(100 * size(by(size)) - 1e-9) / 100).toFixed(2);
  const money = {
    even: () => `Before costs the average came out about even${n > 1 ? ` at every ${unit}` : ""}.`,
    calm: () => (n > 1 ? `Before costs no ${unit} stood out: the average stayed within ${most}R of even, as luck alone does over ${units}.` : `Before costs the average came out within ${most}R of even, as luck alone does.`),
    low: () => (!off.length ? `Before costs all ${units} together came out ${Math.abs(sum.mean).toFixed(2)}R a trade below even, give or take ${sum.give.toFixed(2)}.` : `Before costs the average came out below even ${at(off)}${n > 1 ? ", by up to" : "by"} ${size(worst).toFixed(2)}R a trade, give or take ${worst.give.mean.toFixed(2)}${off.length < n ? ", and about even at the others" : ""}.`),
    booked: () => `No average is given: the stop is booked at its line, but the bars that hit it closed ${sum.beyond.toFixed(2)}R beyond it on average.`,
    odd: () => (off.length ? `Before costs the average was further from even than luck explains${n > 1 ? ` ${at(off)}` : ""}. ${rest}` : `Before costs all ${units} together were further from even than luck explains. ${rest}`),
  }[kind]();
  // more trades end in between, and that takes from the targets and from the stops
  const hi = by((x) => x.target), lo = by((x) => -x.target), drop = hi.target - lo.target, open = lo.neither - hi.neither, sure = Math.max(...xs.map((x) => x.give.target)), same = kind === "even" && Math.abs(gap.mean) <= gap.give;
  const why = drop >= 0.05 && open >= drop ? (same ? "Fewer hits is not less money: more trades just end in between." : hi.stop - lo.stop >= 0.02 ? "The missing hits did not turn into stops: those got rarer too, and more trades ended in between." : "Where the hits are few, more trades end in between.") : flatHours(H, sure, drop) ? "The hour hardly matters for this trade: almost every one is over before the end." : "";
  return [money, why].filter(Boolean).join(" ");
}
const flatHours = ({ times: xs }, sure = Math.max(...xs.map((x) => x.give.target)), drop = Math.max(...xs.map((x) => x.target)) - Math.min(...xs.map((x) => x.target))) => xs.length > 1 && drop <= 2 * sure && xs.every((x) => x.neither < 0.05);
/** The answer as a headline, for the picture people post: the first hour and the last, whatever they say. */
export function hoursHead(H) {
  const xs = H.times, [a, b] = [xs[0], xs.at(-1)].map((x) => hourSays(x, "<1").target), hour = hourUnit(xs) === "entry time" ? "entry time" : "hour";
  return xs.every((x) => !x.counts.target) ? "Same trade. This target never came first." : flatHours(H) ? `Same trade. The ${hour} hardly matters.` : `Same trade. Target first: ${a} in 100 at ${xs[0].at}${xs.length > 1 ? `, ${b} at ${xs.at(-1).at}` : ""}.`;
}
/** The margins in words. The target has its own, the other two can be less sure. */
export function hoursGive(H) { const top = (k) => Math.max(1, ...H.times.map((x) => Math.round(100 * x.give[k]))), t = top("target"), rest = Math.max(top("stop"), top("neither")); return t === rest ? `Give or take ${t} in 100.` : `Target first is give or take ${t} in 100, the other two up to ${rest}.`; }
export const hoursGiveTarget = (H) => Math.max(1, ...H.times.map((x) => Math.round(100 * x.give.target)));
/** One hour's average in words. As in the sentence above, a plus is never given as a result. */
export function hourMean(x, H) {
  const kind = hoursKind(H), m = Math.abs(x.mean).toFixed(2);
  if (kind === "booked") return "No average: price ran past the stop in the bars that hit it.";
  if (evenly(x.mean, x.give.mean)) return "The average came out about even before costs.";
  return !lowHours(H).includes(x) && !highHours(H).includes(x) ? `The average was ${m}R from even before costs, no more than luck does over ${plural(H.times.length, hourUnit(H.times))}.` : x.mean < 0 ? `The average came out ${m}R below even before costs, give or take ${x.give.mean.toFixed(2)}.` : "The average was further from even than luck explains.";
}
/** What the raw averages in the table are, and what they are not. */
export function hoursRaw(H) {
  const { sum, times: xs } = H, kind = hoursKind(H), high = kind === "booked" || (sum.mean > 0 && sum.mean - sum.close.mean >= 0.02);
  return ["The average is a raw count in R, before costs, long and short together, with every stop booked at its line.", high ? `Booked at the close of the bar that hit it, all of them together come to ${rWords(sum.close.mean)}, not ${rWords(sum.mean)}: the rest is bookkeeping, not money.` : "", xs.length > 7 ? "One average in 20 lies outside its margin by luck alone." : ""].filter(Boolean).join(" ");
}
/** A number of R: 2.0, and 0.04 for a target far smaller than its stop. */
export const ratioWords = (R) => R.toFixed(R < 0.095 ? 2 : 1);
/** How far 1 in 3 of an hour's trades got before the stop: "1.5R", and with its margin "1.5R (1.3 to 1.7)". */
export const reachWords = (x) => `${ratioWords(x.third)}R`;
export const reachGive = (x) => `${reachWords(x)} (${x.thirdGive.map(ratioWords).join(" to ")})`;
export const reachNote = "The last row is how far 1 in 3 of the trades got before the stop, whatever target you set.";
/** The trade in words: "Stop 23.4 (0.20 of a usual day), target 2.0R, flat by midnight UTC". `away` is the stop in price, today. */
export const hoursTrade = (S, H, away = "") => `Stop ${away ? `${away} (${H.stop.toFixed(2)} of a usual day)` : `${H.stop.toFixed(2)} of a usual day`}, target ${ratioWords(H.target / H.stop)}R, flat by ${hoursEnd(S, H)}`;
/** How many days were counted: "250 real days", or "104 to 242 real days" where some hours have fewer bars. */
export const hoursDays = (H) => { const a = H.times.map((x) => x.days), lo = Math.min(...a), hi = Math.max(...a); return `${lo < hi ? `${lo} to ` : ""}${plural(hi, "real day")}`; };
/** The days that were counted: "16 Apr to 21 Dec 2026". */
export const hoursSpan = (H) => { const [a, b] = [H.from, H.to].map((t) => dayWords(t)); return `${a.slice(-4) === b.slice(-4) ? a.slice(0, -5) : a} to ${b}`; };
/** Is the rest of this day quieter or livelier, against its usual day, than the past days were at the same minute? -1, 1, or 0. */
export function moodOf(V) { const { S, past, by, usual } = V, a = Array.from(past, (j, i) => (by[i] * usualRange(S, j)) / usual).sort((x, y) => x - y), m = a[a.length >> 1]; return m < 0.95 ? -1 : m > 1.05 ? 1 : 0; }
/**
 * Why the odds of this one moment (`T`) are not the number in the column of its hour. Two trades of different length come first: on a
 * half day the market shuts earlier than in the column. Nothing when they agree or when you stand between two hours.
 */
export function hoursGap(V, T, H, where = "The picture above says") {
  const x = H.times.find((y) => y.k === V.k); if (!x) return ""; const here = oddsWords(T).target, mine = hourSays(x).target, says = `${where} ${here}`;
  if (x.len !== V.len) return `${says}, for a trade that runs ${leftWords(V)}, to ${endName(V, { until: !!H.until })}. The one at ${x.at} here runs ${leftWords({ S: V.S, d: V.S.last.d - 1, k: x.k, len: x.len })}.`;
  if (here === mine) return ""; const mood = moodOf(V), d = T.target - x.target;
  return mood && d * mood > 0 && Math.abs(d) >= 0.02 ? `${says}, because it is about this one day, and that one looks ${mood < 0 ? "quieter" : "livelier"} than usual. This counts ${x.days} days of all kinds.` : `${says}: it is about this one day. This counts ${x.days} days of all kinds.`;
}
/** Hours that could not be counted, and bars that hold both lines. */
export function hoursNote(H) {
  const sum = (f) => H.times.reduce((s, x) => s + f(x), 0), both = sum((x) => x.counts.both), all = sum((x) => x.trades), n = H.few.length;
  return [n ? `Fewer than 60 days have a bar at ${n > 3 ? `${n} of the hours` : H.few.join(" and ")}, so ${n > 1 ? "they are" : "it is"} left out.` : "", both >= 0.03 * all ? `${both.toLocaleString("en-US")} of the ${all.toLocaleString("en-US")} trades touched both lines in one bar and count as stops. Smaller bars would tell.` : ""].filter(Boolean).join(" ");
}

// ---- the report card
const ROWS = [["quiet", "quiet days"], ["middle", "days in between"], ["busy", "busy days"]], WHAT = ["target first", "stop first", "neither"];
/** How far off the ghosts and the shuffled candles were in each kind of day: whole points, the same numbers as in the table. */
export const misses = (g) => ROWS.map(([key, name]) => {
  const came = hundred(g[key].happened), said = hundred(g[key].said), other = g[key].shuffled && hundred(g[key].shuffled), far = (a) => a.map((v, i) => Math.abs(v - came[i])), ours = far(said), theirs = other && far(other), top = (a) => a.indexOf(Math.max(...a));
  return { key, name, came, said, other, ours: Math.max(...ours), theirs: theirs ? Math.max(...theirs) : 0, at: top(ours), atOther: theirs ? top(theirs) : 0 };
});
const since = (g) => plural(g.days, g.tf > 1440 ? "bar" : "day");
/** The furthest the odds were out, over quiet days, busy days and those in between and all three odds: the same rule as in the exam. */
const worst = (g) => { const m = misses(g), out = (n) => `${n} ${n === 1 ? "point" : "points"}`; return { ours: out(Math.max(...m.map((x) => x.ours))), theirs: g.all.shuffled ? Math.max(...m.map((x) => x.theirs)) : null }; };
/** One line of the report card, always by the same rule. */
export function gradeLine(g) {
  if (!g.enough) return `Only ${plural(g.days, g.tf > 1440 ? "past bar" : "past day")} could be checked. Too few to trust these odds yet.`;
  const { ours } = worst(g); return `Checked on the last ${since(g)}, quiet and busy ones apart: at worst these odds were ${ours} of 100 out.`;
}
/** The same for the card: short enough to be read at half its size. */
export const gradeCard = (g) => { const { ours, theirs } = worst(g); return `Checked on the last ${since(g)} (${g.forecasts.toLocaleString("en-US")} forecasts): at worst ${ours} of 100 out.${theirs !== null ? ` Shuffled candles: ${theirs}.` : ""}`; };
/** The same for a phone. */
export const gradeShort = (g) => (g.enough ? `Checked on ${since(g)}: at worst ${worst(g).ours} of 100 out.` : gradeLine(g));
/** The check of the reader's own trade, from proof() in desk.mjs. `at` is its clock time. */
export const proofLine = (p, at = "") => { const [said, came] = [p.said, p.came].map((x) => Math.round(100 * x)); return `Checked on the last ${plural(p.days, "day")}: ${at ? `at ${at}, ` : ""}with a stop and target like yours, it said target first ${said} ${times(String(said))} in 100, and ${came} came, give or take ${Math.max(1, Math.round(100 * p.give))}.`; };
export const proofShort = (p) => `Your trade on ${plural(p.days, "day")}: it said ${Math.round(100 * p.said)} in 100, ${Math.round(100 * p.came)} came.`;
/** Where the ghosts and the shuffled candles were furthest apart, both ways, for the report card itself. */
export function kindWords(g) {
  if (!g.enough || !g.all.shuffled) return ""; const m = misses(g), best = m.reduce((a, b) => (b.theirs - b.ours > a.theirs - a.ours ? b : a)), worst = m.reduce((a, b) => (b.ours - b.theirs > a.ours - a.theirs ? b : a)), one = (x, i) => `On ${x.name} it said ${WHAT[i]} ${x.said[i]} ${times(String(x.said[i]))} in 100, ${x.came[i]} came, and shuffled candles said ${x.other[i]}.`;
  return [best.theirs > best.ours ? one(best, best.atOther) : "", worst.ours > worst.theirs ? one(worst, worst.at) : ""].filter(Boolean).join(" ");
}
/** Where the odds were 5 points out or more, in plain words. */
export function missWords(g) {
  const far = g.enough ? misses(g).filter((m) => m.ours >= 5).sort((a, b) => b.ours - a.ours) : []; if (!far.length) return "";
  return `${far.map((m, i) => `${i ? "on" : "On"} ${m.name} it was ${m.ours} points out (${WHAT[m.at]}: said ${m.said[m.at]}, came ${m.came[m.at]})`).join(", ")}. Trust it less then.`;
}
/** Who was closer on this file, the ghosts or the shuffled candles. */
export function betterWords(g) {
  if (!g.better || !g.enough) return "";
  const { is, give } = g.better;
  return is + give < 0 ? "On this file the ghosts came closer than shuffled candles, by more than luck allows." : is - give > 0 ? "On this file shuffled candles came closer than the ghosts. Trust them more than us here." : is < 0 ? "On this file the ghosts came a little closer than shuffled candles. The gap is small enough to be luck." : "On this file shuffled candles came as close as the ghosts, or a little closer. The gap is small enough to be luck.";
}
/** What the report card counted. Daily bars have no clock time, so they get their own sentence. */
export const countedWords = (g) => `It went back over the last ${since(g)} and said the odds ${g.forecasts.toLocaleString("en-US")} times: 3 stops by 3 targets, long and short, ${g.tf >= 1440 ? `from each close, ${g.tf === 1440 ? "ten trading days" : "ten bars"} ahead` : `at ${g.bell ? "six times of the day session" : "several clock times"}, to the end of the day`}.`;
export const rivalWords = (g) => `Shuffled candles are the popular way: made-up ${g.tf >= 1440 ? `weeks, drawn from single ${g.tf === 1440 ? "days" : "bars"} among the last 59` : "days, drawn from single candles of the last 59 days at about the same time of day"}. Quiet and busy are what the ghosts called them before ${g.tf >= 1440 ? "they went on" : "the day went on"}.`;
/** The sentence people paste. */
export function shareWords(V, T, { side = "long", stop, target, name = "" }) {
  const o = oddsWords(T), p = V.price, g = V.S.digits, c = clockName(V.S);
  return `${name ? `${name}: ` : ""}${side} from ${priceWords(p, g)}, ${momentWords(V)}${c ? ` ${c}` : ""}. With no edge, the stop at ${priceWords(stop, g)} comes first ${o.stop} times in 100, the target at ${priceWords(target, g)} ${o.target}, neither ${o.neither}. ${plural(T.days, V.S.whole ? "past start" : "real past day")}, each also upside down, give or take ${give(T)}.${T.costR > 0 ? ` ${meanWords(T)}` : ""}`;
}
export const give = (T) => Math.max(1, Math.round(100 * T.give));

// ---- opening a file
const TFS = [1, 2, 3, 5, 10, 15, 30, 60];
/**
 * The days a file needs: 62 to learn from, the day you stand on, and one more, because at a day's close the trade runs through the
 * next day, and a past day only counts when all of its replay was over. Of daily bars it is 73: ten days ahead instead of one.
 */
export const LEAST = RULES.minDays + RULES.month + 2;
/**
 * A file with too few days: what it holds, what is needed, and which export would do. Nothing when there are enough. A file that ends
 * in the middle of a day does with one day less. `inside`: the person named a moment or an end of their own, which can do with one
 * less too.
 */
export function tooShort(S, bars, { inside = false } = {}) {
  const over = inside && !S.whole ? 0 : Math.floor((S.last.k + lengthAt(S, S.last)) / S.M); if (S.n >= LEAST - 1 + over) return "";
  if (S.whole) return `${plural(bars, `${barWords(S.tf)} bar`)} are too few. It needs ${LEAST - 1 + over}. Export a longer history.`;
  const next = TFS.find((x) => x > S.tf && x <= 60 && Math.floor((S.n * x) / S.tf) >= 90), size = (tf) => (tf === 60 ? "1-hour" : `${tf}-minute`);
  return `${plural(bars, "bar")} of ${S.tf === 60 ? "one hour" : plural(S.tf, "minute")} are ${plural(S.n, "day")}. It needs ${LEAST}. ${next ? `The same export with ${size(next)} bars gives about ${Math.floor((S.n * next) / S.tf)}.` : "Export a longer history, or daily bars."}`;
}
/** Do two files hold the same market? The same bars at the same times. */
export function sameTape(A, B) {
  if (A.tf !== B.tf || A.M !== B.M) return false; const rows = new Map(); for (let d = Math.max(0, A.n - 90); d < A.n; d++) rows.set(timeOf(A, d, 0), d);
  let n = 0, same = 0; for (let d = Math.max(0, B.n - 90); d < B.n; d++) { const r = rows.get(timeOf(B, d, 0)); if (r === undefined) continue; for (let k = 0; k < B.M; k += Math.max(1, B.M >> 4)) if (A.real[r * A.M + k] && B.real[d * B.M + k]) { n++; if (Math.abs(A.C[r * A.M + k] - B.C[d * B.M + k]) < 1e-7) same++; } }
  return n >= 20 && same > 0.9 * n;
}
