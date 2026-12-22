// Ghost Days' words: prices, times and odds the way the page, the card and the command line all say them.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One unit everywhere: 33 in 100. The three odds are always whole numbers that add up to 100 (`hundred`). What the page and
// the command line must do alike stands here too: which bar a time means, how long a trade runs, where its lines lie.
import { lines, timeOf } from "./ghost.mjs";
import { barsOf, fromUtc, minutesOf } from "./desk.mjs";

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
/** That time as the page shows it: "15:55" for a "3:55" typed after noon. */
export const untilText = (S, at, clock) => { const text = clockText(clock), h = +text.slice(0, 2); return text && h < 12 && barsUntil(S, at, clock) !== barsUntil(S, at, text) ? `${h + 12}${text.slice(2)}` : text; };
/**
 * How many bars a trade runs: the ones asked for, or up to `until`, or to the end of the day. Where the market shuts, today's
 * close stays the end while three bars are left. Null leaves it to the engine: midnight, or the next one when it is near.
 */
export function lengthAt(S, { d, k }, { until = "", bars = null } = {}) {
  if (bars) return bars; if (S.whole) return 10;
  const n = until ? barsUntil(S, { d, k }, until) : 0; if (n) return n;
  const left = barsOf(S, d) - 1 - k; return neverCloses(S) && rowStart(S, d + 1) - rowStart(S, d) < 1.5 * DAY ? null : left >= 3 ? left : S.M - 1 - k + S.M;
}
/** How long the trade has left, in words: by the clock when it ends today. */
export const leftWords = (V) => { const { S } = V, m = Math.round((timeAfter(V, V.len) - timeAfter(V, 0)) / 6e4); return S.whole || V.k + V.len >= S.M ? lastsWords(V.len, S) : lastsWords(m, { tf: 1 }); };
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
  return [["If your entry knows nothing: "], [`stop first ${o.stop} ${times(o.stop)} in 100`, "stop"], [", "], [`target first ${o.target}`, "target"], [", "], [`neither ${o.neither}`, "none"], [/ on /.test(end) ? ` by ${end}.` : "."]];
}
/** The headline once the real day has run. `at` is what race() in picture.mjs returns. */
export function cameHeadline(T, V, at) {
  const o = oddsWords(T, "<1"), daily = V.S.whole, one = daily ? "This time" : "This day";
  if (at.end !== "neither") return [[`${one} `], [`your ${at.end} came first`, at.end], [`, ${daily ? "on" : "at"} ${whenWords(V, at.bar)}. ${didWords(T, at.end)}`]];
  return at.whole ? [[`${one} neither came by ${endName(V)}. ${didWords(T, "neither")}`]] : [[`Neither had come by ${whenWords(V, at.bar)}, where the file ends.`]];
}
/**
 * Do the ghosts lose more than luck explains? Only then the page prints their result. In theory luck comes out even before costs,
 * long and short, and what is counted above that is how tight stops are counted, not money. So no plus is printed as a result.
 */
export const loses = (mean, give) => mean < 0 && -mean > Math.max(give, 0.05);
const down = (T) => loses(T.mean, T.meanGive), costs = (T) => (T.costR < 0.005 ? "under 0.01R" : `${T.costR.toFixed(2)}R`);
/** The ghosts' own result: money in the first view, so nobody can say that luck makes any. */
export const meanWords = (T) => (down(T) ? `The average ghost loses ${Math.abs(T.mean).toFixed(2)}R ${T.costR > 0 ? "after your costs" : "before costs"}, give or take ${T.meanGive.toFixed(2)}.` : T.costR > 0 ? `Luck comes out about even before costs, and yours take ${costs(T)} of every trade.` : "Before costs luck comes out about even.");
/** What follows from it, in few words, for the line under the headline. Where many ghosts touched both lines in one bar, that comes first: it may be all there is. */
export const needShort = (T) => (bothWords(T) ? bothWords(T) : down(T) ? `You need ${inHundred(T.need)} to come out even, ${points(T.beat)} points more.` : T.costR > 0 ? "Your entry has to earn more than that." : "Put in your costs to see what you must beat.");
export const needWords = (T) => (down(T) ? `To come out even you need ${inHundred(T.need)}, ${points(T.beat)} points more than they get.` : T.costR > 0 ? "Luck itself comes out about even. Your entry has to earn more than the costs." : "Put in your costs to see how much better than the ghosts you must be.");
/** The ghosts' average as one number, or in words when there is none to print: [number, what it is]. */
export const luckWords = (T) => (down(T) ? [rWords(T.mean), `a trade ${T.costR > 0 ? "after your costs" : "before costs"}, give or take ${T.meanGive.toFixed(2)}`] : T.costR >= 0.005 ? [rWords(-T.costR), "a trade: your costs"] : ["About even", "before costs"]);
/** The count behind it, for the table: the only place where it stands with a plus. */
export const rawMean = (T) => { const raw = T.mean + T.costR; return { words: `${rWords(raw)}, give or take ${T.meanGive.toFixed(2)}`, note: raw > T.meanGive ? "Before costs. Long and short both show it, so it is how tight stops are counted, not money." : "Before costs." }; };
/** What the clock does to the textbook's figure. */
export const clockEffect = (T, name) => { const o = oddsOf(T), book = textbook(T), gap = book - o.target; return o.neither >= 2 && gap >= 1 ? `${name} takes the rest.` : o.neither < 2 ? `Almost every ghost is out before the end, so the clock changes little here.${gap && Math.abs(gap) <= give(T) ? ` The gap to ${book} is within the margin.` : ""}` : ""; };
/** The figure from the textbook, which knows no clock. */
export const textbook = (T) => Math.round(100 / (1 + T.ratio));
export const painWords = (T) => (T.pain === null ? "" : `Half of the ghosts that got there first went ${partWords(T.pain)} of the way to the stop.`);
/** Bars so large that they hold both lines: said from 3 in 100 on. */
export const bothWords = (T) => (T.counts.both >= 0.03 * T.counts.of ? `${T.counts.both.toLocaleString("en-US")} of the ${T.counts.of.toLocaleString("en-US")} touched both lines in one bar and count as stops. Smaller bars would tell.` : "");
/** The same beside the number of the stops. */
export const bothShort = (T, more = " lines in one bar") => (bothWords(T) ? `${T.counts.both.toLocaleString("en-US")} hit both${more}` : "");
/** How often the ghosts came out the way a real day did. */
export const didWords = (T, end) => { const n = oddsWords(T, "<1")[end]; return T.counts[end] ? `Ghosts did that ${n} ${times(n)} in 100.` : "No ghost did that."; };
/** Ghosts that opened beyond a line. */
export const jumpWords = (T) => { let n = 0; for (let i = 0; i < T.outs.length; i++) if (T.outs[i] > 0 ? T.worth[i] > T.ratio + 1e-9 : T.outs[i] < 0 && T.worth[i] < -1 - 1e-9) n++; return n ? `${plural(n, "ghost")} jumped over a line. Stops and targets that are jumped fill at the open.` : ""; };
export const spokenOdds = (T) => { const o = oddsWords(T); return `Stop first ${o.stop} in 100, target first ${o.target} in 100, neither ${o.neither} in 100.`; };

// ---- the report card
const ROWS = [["quiet", "quiet days"], ["middle", "days in between"], ["busy", "busy days"]], WHAT = ["target first", "stop first", "neither"];
/** How far off the ghosts and the shuffled candles were in each kind of day: whole points, the same numbers as in the table. */
export const misses = (g) => ROWS.map(([key, name]) => {
  const came = hundred(g[key].happened), said = hundred(g[key].said), other = g[key].shuffled && hundred(g[key].shuffled), far = (a) => a.map((v, i) => Math.abs(v - came[i])), ours = far(said), theirs = other && far(other), top = (a) => a.indexOf(Math.max(...a));
  return { key, name, came, said, other, ours: Math.max(...ours), theirs: theirs ? Math.max(...theirs) : 0, at: top(ours), atOther: theirs ? top(theirs) : 0 };
});
const since = (g) => plural(g.days, g.tf > 1440 ? "bar" : "day");
/** One line of the report card, always by the same rule: all days, all nine kinds of trade, target first. */
export function gradeLine(g) {
  if (!g.enough) return `Only ${plural(g.days, g.tf > 1440 ? "past bar" : "past day")} could be checked. Too few to trust these odds yet.`;
  const [said, came, other] = [g.all.said, g.all.happened, g.all.shuffled].map((a) => a && hundred(a)[0]);
  return `Checked on the last ${since(g)}, 9 kinds of trade: it said target first ${said} ${times(String(said))} in 100, and ${came} came.${g.all.shuffled ? ` Shuffled candles said ${other}.` : ""}`;
}
/** The same for the card: short enough to be read at half its size. */
export const gradeCard = (g) => `Target first, checked on the last ${since(g)} (${g.forecasts.toLocaleString("en-US")} forecasts): said ${hundred(g.all.said)[0]} in 100, ${hundred(g.all.happened)[0]} came.${g.all.shuffled ? ` Shuffled candles said ${hundred(g.all.shuffled)[0]}.` : ""}`;
/** The same for a phone. */
export const gradeShort = (g) => (g.enough ? `Checked on ${since(g)}: it said ${hundred(g.all.said)[0]} in 100, ${hundred(g.all.happened)[0]} came.` : gradeLine(g));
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
  return `${name ? `${name}: ` : ""}${side} from ${priceWords(p, g)}, ${momentWords(V)}${c ? ` ${c}` : ""}. If the entry knows nothing, the stop at ${priceWords(stop, g)} comes first ${o.stop} times in 100, the target at ${priceWords(target, g)} ${o.target}, neither ${o.neither}. ${plural(T.days, V.S.whole ? "past start" : "real past day")}, each also upside down, give or take ${give(T)}.${T.costR > 0 ? ` ${meanWords(T)}` : ""}`;
}
export const give = (T) => Math.max(1, Math.round(100 * T.give));

// ---- opening a file
const TFS = [1, 2, 3, 5, 10, 15, 30, 60];
/** A file with too few days: what it holds, what is needed, and which export would do. Nothing when there are enough. */
export function tooShort(S, bars) {
  const need = 62, n = S.n - 1; if (n >= need || S.whole) return S.whole && n < need + 10 ? `${plural(bars, `${barWords(S.tf)} bar`)} are too few. It needs ${need + 10}. Export a longer history.` : "";
  const next = TFS.find((x) => x > S.tf && x <= 60 && Math.floor((S.n * x) / S.tf) >= 90), size = (tf) => (tf === 60 ? "1-hour" : `${tf}-minute`);
  return `${plural(bars, "bar")} of ${S.tf === 60 ? "one hour" : plural(S.tf, "minute")} are ${plural(S.n, "day")}. It needs ${need}. ${next ? `The same export with ${size(next)} bars gives about ${Math.floor((S.n * next) / S.tf)}.` : "Export a longer history, or daily bars."}`;
}
/** Do two files hold the same market? The same bars at the same times. */
export function sameTape(A, B) {
  if (A.tf !== B.tf || A.M !== B.M) return false; const rows = new Map(); for (let d = Math.max(0, A.n - 90); d < A.n; d++) rows.set(timeOf(A, d, 0), d);
  let n = 0, same = 0; for (let d = Math.max(0, B.n - 90); d < B.n; d++) { const r = rows.get(timeOf(B, d, 0)); if (r === undefined) continue; for (let k = 0; k < B.M; k += Math.max(1, B.M >> 4)) if (A.real[r * A.M + k] && B.real[d * B.M + k]) { n++; if (Math.abs(A.C[r * A.M + k] - B.C[d * B.M + k]) < 1e-7) same++; } }
  return n >= 20 && same > 0.9 * n;
}
