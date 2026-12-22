// The best of many long-only settings on markets that rose: ten US industries since 1930, put through the sheet, then
// traded on the five years after. And a coin that only buys, on the same prices.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/industries.mjs                downloads the prices (1 MB), prints the result, writes industries.json
//   node kill-sheet/industries.mjs --zip my.zip   the same with the file you downloaded yourself
//   node kill-sheet/industries.mjs --check        no network: works every summary out again from the rows in
//                                                 industries.json, and runs the made-up prices again
//   node kill-sheet/industries.mjs --made-up      the whole study on made-up prices. Writes nothing
//
// Behind a proxy, set NODE_USE_ENV_PROXY=1. On a busy computer with four cores the full run took 17 and 34 minutes,
// --check 22 to 39 seconds.
//
// THE DESIGN was committed before the first run on the real prices. industries.md has it in words, with what would count
// against the sheet, and the results under it. Everything that could be turned to get a nicer answer stands in DESIGN.
//
// Data: "10 Industry Portfolios [Daily]", value-weighted returns with dividends, from Kenneth French's data library. The
// file is its authors' copyright, so it isn't in this repository. The library adds a month every month, so its checksum
// changes; what has to stay is the checksum of the parsed rows up to `last`. If those changed too, the library revised the
// past, and this stops.
// Picks: for each industry, each of the three textbook rules of real-prices.mjs with its short side left out, and each start
// year: every setting of the same grid trades ten years, and the one with the largest t-statistic is kept, if it has 30
// trades and made money. Its trades go to the sheet as the best of that grid. Then it trades the next five years.
// Before and after: `alone` is the state from the luck test on the trades as they stand, which was all the sheet asked
// until version 2.5.0. `says` is what it says now, with the market's own move taken out as well.
// The market's move in the next five years: the average day of those same five years, for as many days as each trade held.
// Overlap: ten industries rise and fall together, and so do three rules on one of them. So nothing here counts picks as
// separate evidence. Every interval is worked out from the start years: 17, whose five years after don't overlap. Their
// ten years do, by half, and interval() takes that in. And the whole study runs again on worlds in which nothing can be
// timed: the real days in their real order, with each industry's distance from its own average day turned up or down by
// one coin a day for all ten (flipped()). The wild days, the rise and the way industries move together stay. So what
// comes out of those worlds is luck, picking and overlap, all of it.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { inflateRawSync } from "node:zlib";
import { LIMITS, bestOf, killSheet, lineOf, random, separate, vitals } from "./kill-sheet.mjs";
import { RULES, trades } from "./real-prices.mjs";

export const DESIGN = {
  url: "https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp/10_Industry_Portfolios_daily_CSV.zip",
  zip: "2726b844b8097e5622b53c6701987509f729e4ce6d74230bb0c4f62e74c00231", // the file of December 2026
  rows: "df535de6f03c081274e8df642e11597dfbf4e7f32dbda5ea05e947a6533a8e18", days: 25921, first: "1926-07-01", last: "2025-01-31", // the parsed rows from `first` to `last`
  names: ["NoDur", "Durbl", "Manuf", "Enrgy", "HiTec", "Telcm", "Shops", "Hlth", "Utils", "Other"],
  cost: 0.001, pick: 10, after: 5, starts: Array.from({ length: 17 }, (_, k) => 1930 + 5 * k), least: 30,
  coins: { half: { label: "In the market half of the time", hold: 10, gap: 10 }, often: { label: "In the market five days in six", hold: 17, gap: 3 } }, each: 40, // coins for one industry and start year, and they pay no cost
  worlds: 300,
};
const OUT = new URL("./industries.json", import.meta.url), SIZE = 10000;

/* ---------- the prices ---------- */

/** The first file in a zip, with Node alone: the central directory says where it starts and how long it is. */
export function unzip(b) {
  let end = b.length - 22; while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("This is not a zip file.");
  const at = b.readUInt32LE(end + 16);
  if (b.readUInt32LE(at) !== 0x02014b50) throw new Error("The zip file is damaged.");
  const how = b.readUInt16LE(at + 10), size = b.readUInt32LE(at + 20), local = b.readUInt32LE(at + 42), from = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), body = b.subarray(from, from + size);
  return (how === 0 ? body : inflateRawSync(body)).toString("latin1");
}
/** The value-weighted table of the library's file: the days up to `last`, and each industry's return on each of them in %. */
export function parse(text, last = DESIGN.last) {
  const lines = text.split(/\r?\n/), top = lines.findIndex((l) => /Average Value Weighted Returns -- Daily/.test(l)), names = (lines[top + 1] ?? "").split(",").slice(1).map((s) => s.trim());
  if (top < 0 || !names.length) throw new Error("The file has no table of value-weighted daily returns.");
  const days = [], r = names.map(() => []);
  for (let i = top + 2; /^\s*\d{8},/.test(lines[i] ?? ""); i++) {
    const [d, ...v] = lines[i].split(",").map((s) => s.trim()), day = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
    if (day > last) break;
    if (v.length !== names.length || v.some((x) => !(Number(x) > -99))) throw new Error(`${day} has a missing return.`); // the library writes -99.99 or -999
    days.push(day); v.forEach((x, k) => r[k].push(Number(x)));
  }
  return { names, days, r };
}
export const sha = (b) => createHash("sha256").update(b).digest("hex");
export const rowsHash = ({ names, days, r }) => sha([names.join(), ...days.map((d, i) => [d, ...r.map((v) => v[i])].join())].join("\n"));

async function real() {
  const at = process.argv.indexOf("--zip"), b = at > 0 ? readFileSync(process.argv[at + 1]) : Buffer.from(await fetch(DESIGN.url).then((q) => { if (!q.ok) throw new Error(`The library answered ${q.status}.`); return q.arrayBuffer(); }));
  const file = sha(b), set = parse(unzip(b)), rows = rowsHash(set);
  if (rows !== DESIGN.rows) throw new Error(`The rows up to ${DESIGN.last} are not the ones this study was made for (${rows}). The library has revised the past, so its result would be another one.`);
  console.log(file === DESIGN.zip ? "The same file as ours." : `The library has published since (${file.slice(0, 12)}…). The rows up to ${DESIGN.last} are the same.`);
  return set;
}

/** Made-up prices with the same names and length: weekdays, one swing that all ten share, 11% a year, nothing to time. */
export function madeUp(seed = 1) {
  const R = random(seed), N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), days = [], r = DESIGN.names.map(() => []);
  for (let t = Date.parse(DESIGN.first); t <= Date.parse(DESIGN.last); t += 864e5) { const w = new Date(t).getUTCDay(); if (w === 0 || w === 6) continue; days.push(new Date(t).toISOString().slice(0, 10)); const all = N(); for (const v of r) v.push(Math.round(100 * (0.042 + 1.1 * (0.85 * all + 0.53 * N()))) / 100); }
  return { names: DESIGN.names, days, r };
}
/** The same days in a world where nothing can be timed: see the header. A day's move from the average is kept or turned around. */
export function flipped({ names, days, r }, seed) {
  const R = random(seed), coin = days.map(() => (R() < 0.5 ? 1 : -1));
  return { names, days, r: r.map((v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return v.map((x, i) => m + coin[i] * (x - m)); }) };
}

/* ---------- the picks ---------- */

const index = (r) => { const p = []; let v = 100; for (const x of r) p.push((v *= 1 + x / 100)); return p; };
const total = (t) => t.reduce((s, x) => s + x.pnl, 0), mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const tOf = (t) => { const n = t.length, m = total(t) / n; return (m / Math.sqrt(t.reduce((s, x) => s + (x.pnl - m) ** 2, 0) / (n - 1))) * Math.sqrt(n); };
/** A rule with its short side left out: in the market or out of it. */
export const long = (pos) => { const out = new Int8Array(pos.length); for (let i = 0; i < pos.length; i++) if (pos[i] > 0) out[i] = 1; return out; };
/** For each day, the highest of the `n` days before it, or with `side` -1 the lowest. */
const extreme = (p, n, side) => { const out = new Float64Array(p.length).fill(NaN), q = []; let head = 0; for (let i = 0; i < p.length; i++) { if (i >= n) { while (q[head] < i - n) head++; out[i] = p[q[head]]; } while (q.length > head && side * p[q.at(-1)] <= side * p[i]) q.pop(); q.push(i); } return out; };
/**
 * The long side of the channel breakout again, with each high and low worked out once for all settings. The worlds use it,
 * because it is much faster. The real picks use the rule of real-prices.mjs itself, and industries.test.mjs holds the two
 * together.
 */
export function quick() {
  let of = null, kept = new Map();
  const get = (p, n, side) => { if (of !== p) { of = p; kept = new Map(); } const k = side * n; if (!kept.has(k)) kept.set(k, extreme(p, n, side)); return kept.get(k); };
  return { ...RULES, breakout: { ...RULES.breakout, run(p, [a, b]) { const high = get(p, a, 1), low = get(p, b, -1); let pos = 0; return p.map((c, i) => { if (i < a) return 0; if (c > high[i]) pos = 1; else if (pos && c < low[i]) pos = 0; return pos; }); } } };
}
/** The trades in the form that the sheet reads, $10,000 in each. */
const listOf = (t, days) => ({ source: "other", currency: "USD", warnings: [], capital: null, trades: t.map((x) => ({ entry: Date.parse(days[x.entry]), exit: Date.parse(days[x.exit]), in: x.in, out: x.out, dir: 1, qty: SIZE / x.in, pnl: SIZE * x.pnl })) });
/** What the sheet says, from the chance for one version: on the trades alone, and with the harder of its two tests. */
export const stateOf = (p, worst, tries) => { const n = separate(tries); return p === null ? "doubt" : bestOf(p, n) >= 0.5 ? "dead" : worst === null || bestOf(worst, n) >= LIMITS.level ? "doubt" : "alive"; };
const from = (days, day) => { const i = days.findIndex((d) => d >= day); if (i < 0) throw new Error(`The prices end before ${day}.`); return i; };
const start0 = (y) => `${y}-01-01`;

/** Every pick of the study, one row each. */
export function picks({ names, days, r }, rules = RULES) {
  const { starts, pick, after, cost, least } = DESIGN, rows = [], spans = starts.map((s) => [s, from(days, start0(s)), from(days, start0(s + pick)), from(days, start0(s + pick + after))]);
  names.forEach((industry, k) => {
    const p = index(r[k]);
    for (const [rule, { grid, run }] of Object.entries(rules)) {
      const runs = grid.map((s) => ({ s, pos: long(run(p, s)) }));
      for (const [start, lo, mid, hi] of spans) {
        // the day before the window is there for the position it starts with, the day after it to close what is open
        const cut = (v, a, b) => (v.subarray ? v.subarray(a - 1, b + 1) : v.slice(a - 1, b + 1)), P = cut(p, lo, mid), D = cut(days, lo, mid);
        let best = null;
        for (const { s, pos } of runs) { const t = trades(P, D, cut(pos, lo, mid), start0(start), start0(start + pick), cost); if (t.length < least) continue; const score = tOf(t); if (!best || score > best.score) best = { s, pos, t, score }; }
        if (!best || total(best.t) <= 0) continue;
        const tries = grid.length, sheet = killSheet(listOf(best.t, D), { tries, paths: 20, size: "money" }), v = vitals(sheet, { tries }), out = lineOf(sheet, { tries, market: true, paths: 20 }), a = SIZE * pick, n = sheet.trades;
        const next = trades(cut(p, mid, hi), cut(days, mid, hi), cut(best.pos, mid, hi), start0(start + pick), start0(start + pick + after), cost), held = next.map((t) => t.exit - t.entry), day = mean(r[k].slice(mid + 1, hi + 1)) / 100;
        rows.push({
          industry, rule, start, setting: best.s, tries, trades: n, p: sheet.luck.p, worst: v.worst, alone: stateOf(sheet.luck.p, sheet.luck.p, tries), says: v.state,
          picked: sheet.net / a, pickedOut: sheet.market.rest / a, said: ((sheet.line?.pace ?? 0) * n) / a, saidOut: ((out?.pace ?? 0) * n) / a,
          after: total(next) / after, afterOut: (total(next) - held.reduce((s, d) => s + Math.expm1(d * Math.log1p(day)), 0)) / after, afterTrades: next.length,
          inMarket: held.reduce((s, d) => s + d, 0) / (hi - mid), hold: (p[hi] / p[mid]) ** (1 / after) - 1,
        });
      }
    }
  });
  return rows;
}

/* ---------- the coin ---------- */

/** How often a coin that only buys passes, for one industry and one start year: [the trades alone, ALIVE], for each kind of coin. */
export function coins({ days, r }, k, start, each = DESIGN.each) {
  const p = index(r[k]), lo = from(days, start0(start)), n = from(days, start0(start + DESIGN.pick)) - lo, P = p.slice(lo - 1, lo + n + 1), D = days.slice(lo - 1, lo + n + 1), out = {};
  Object.entries(DESIGN.coins).forEach(([kind, { hold, gap }], c) => {
    const R = random(1e7 + 1e6 * c + 1000 * k + start); let alone = 0, alive = 0;
    for (let e = 0; e < each; e++) {
      const t = [];
      // the coin of markets.mjs: `hold` days in and `gap` days out on average, anything from nothing to twice that
      for (let i = 1 + Math.floor(R() * gap * 2); i < n;) { const x = Math.min(n, i + 1 + Math.floor(R() * hold * 2)); t.push({ entry: i, exit: x, in: P[i], out: P[x], pnl: P[x] / P[i] - 1 }); i = x + 1 + Math.floor(R() * gap * 2); }
      const s = killSheet(listOf(t, D), { paths: 20, size: "money" });
      if (s.alive && s.luck.p !== null && s.luck.p < LIMITS.level) alone++;
      if (s.alive && vitals(s).state === "alive") alive++;
    }
    out[kind] = [alone, alive];
  });
  return out;
}

/* ---------- the numbers ---------- */

/** The 97.5% point of Student's t for 1 to 16 degrees of freedom. */
const T975 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12];
/**
 * The average of `list` ({ start, v }) and a 95% interval that counts start years, not picks. Everything inside one start
 * year may be one event. Neighbours share half of their ten years, so when they lean the same way that is added, and only
 * half of the start years count for Student's t. When they don't, the interval stays as wide as without it. With fewer than
 * six start years there is no interval. `worth` is how many separate picks would pin the average down as well. A share
 * can't be under `floor`.
 */
export function interval(list, floor = -Infinity) {
  const by = new Map(); for (const { start, v } of list) { const q = by.get(start) ?? [0, 0]; q[0] += v; q[1]++; by.set(start, q); }
  const N = list.length, S = [...by.values()].reduce((a, q) => a + q[0], 0), G = by.size, m = S / N;
  if (G < 6) return { mean: N ? m : null, low: null, high: null, starts: G, worth: null };
  const e = new Map([...by].map(([s, q]) => [s, q[0] - m * q[1]])), own = [...e.values()].reduce((a, x) => a + x * x, 0), beside = [...e].reduce((a, [s, x]) => a + x * (e.get(s + 5) ?? 0), 0);
  const v = ((G / (G - 1)) * Math.max(own, own + 2 * beside)) / N ** 2, half = T975[(beside > 0 ? Math.ceil(G / 2) : G) - 2] * Math.sqrt(v), one = list.reduce((a, q) => a + (q.v - m) ** 2, 0) / (N - 1);
  return { mean: m, low: Math.max(floor, m - half), high: m + half, starts: G, worth: v > 0 ? one / v : null };
}
const over = (rows, f, floor) => interval(rows.map((q) => ({ start: q.start, v: f(q) })), floor);
/** How much better one kind of pick did than another inside the same start year: one number for each start year that has both. */
const apart = (rows, a, b, f) => { const gaps = DESIGN.starts.flatMap((start) => { const [x, y] = [a, b].map((keep) => rows.filter((q) => q.start === start && keep(q))); return x.length && y.length ? [{ start, v: mean(x.map(f)) - mean(y.map(f)) }] : []; }); return gaps.length ? interval(gaps) : { mean: null, low: null, high: null, starts: 0, worth: null }; };

const is = (s) => (q) => q.says === s, wasAlive = (q) => q.alone === "alive", lostIt = (q) => wasAlive(q) && q.says !== "alive";
export const GROUPS = { "All the picks": () => true, ALIVE: is("alive"), "IN DOUBT": is("doubt"), DEAD: is("dead"), "The trades alone pass": wasAlive, "They pass alone, and the market made them": lostIt };
const FIELDS = ["picked", "said", "after", "pickedOut", "saidOut", "afterOut", "inMarket", "hold"];
/** One number for each question, for one set of picks: the real ones, or those of one world where nothing can be timed. */
export function brief(rows) {
  const alive = rows.filter(is("alive")), of = (g, f) => (g.length ? mean(g.map((q) => q[f])) : null), rule = (k) => { const g = rows.filter((q) => q.rule === k); return g.length ? g.filter(is("alive")).length / g.length : null; };
  return { picks: rows.length, alone: rows.filter(wasAlive).length / rows.length, alive: alive.length / rows.length, dead: rows.filter(is("dead")).length / rows.length, ...Object.fromEntries(Object.keys(RULES).map((k) => [k, rule(k)])), said: of(rows, "said"), after: of(rows, "after"), afterOut: of(rows, "afterOut"), aliveSaid: of(alive, "said"), aliveAfter: of(alive, "after"), aliveOut: of(alive, "afterOut"), gap: apart(rows, is("alive"), (q) => !is("alive")(q), (q) => q.afterOut).mean };
}
/** Every summary, from the rows, the coins' counts and the worlds: what --check works out again. */
export function summary({ rows, coins: cells, worlds }) {
  const groups = Object.fromEntries(Object.entries(GROUPS).map(([name, keep]) => {
    const g = rows.filter(keep); if (!g.length) return [name, { count: 0 }];
    return [name, { count: g.length, starts: new Set(g.map((q) => q.start)).size, ...Object.fromEntries(FIELDS.map((f) => [f, mean(g.map((q) => q[f]))])), made: g.filter((q) => q.after > 0).length, madeOut: g.filter((q) => q.afterOut > 0).length, interval: { after: over(g, (q) => q.after), afterOut: over(g, (q) => q.afterOut), late: over(g, (q) => q.after - q.said), lateOut: over(g, (q) => q.afterOut - q.saidOut) } }];
  }));
  const own = brief(rows), against = Object.fromEntries(Object.keys(own).filter((k) => k !== "picks").map((k) => {
    const w = worlds.map((q) => q[k]).filter((v) => v !== null).sort((a, b) => a - b), n = w.length, at = (q) => w[Math.min(n - 1, Math.max(0, Math.round(q * (n - 1))))];
    return [k, { real: own[k], worlds: n, mean: mean(w), low: at(0.025), high: at(0.975), p: own[k] === null ? null : Math.min(1, (2 * (1 + Math.min(w.filter((v) => v >= own[k]).length, w.filter((v) => v <= own[k]).length))) / (n + 1)) }];
  }));
  const years = DESIGN.starts.map((start) => { const g = rows.filter((q) => q.start === start); return { start, picks: g.length, alone: g.filter(wasAlive).length, alive: g.filter(is("alive")).length, after: g.length ? mean(g.map((q) => q.after)) : null, afterOut: g.length ? mean(g.map((q) => q.afterOut)) : null }; });
  const coin = Object.fromEntries(Object.entries(DESIGN.coins).map(([kind, { label }]) => { const share = (w) => interval(cells.map((c) => ({ start: c.start, v: c[kind][w] / DESIGN.each })), 0), byYear = DESIGN.starts.map((s) => mean(cells.filter((c) => c.start === s).map((c) => c[kind][1] / DESIGN.each))); return [kind, { label, alone: share(0), alive: share(1), worst: Math.max(...byYear), worstStart: DESIGN.starts[byYear.indexOf(Math.max(...byYear))] }]; }));
  const later = (keep) => { const g = rows.filter((q) => is("alive")(q) && keep(q)); return { count: g.length, starts: new Set(g.map((q) => q.start)).size, after: g.length ? mean(g.map((q) => q.after)) : null, afterOut: g.length ? mean(g.map((q) => q.afterOut)) : null }; };
  return {
    searches: DESIGN.names.length * Object.keys(RULES).length * DESIGN.starts.length, silent: rows.filter((q) => q.p === null).length,
    share: Object.fromEntries([["alone", wasAlive], ["alive", is("alive")], ["dead", is("dead")]].map(([k, keep]) => [k, over(rows, (q) => +keep(q), 0)])), groups,
    gaps: { rest: apart(rows, is("alive"), (q) => !is("alive")(q), (q) => q.afterOut), kept: apart(rows, is("alive"), lostIt, (q) => q.afterOut) },
    aliveBefore1975: later((q) => q.start < 1975), aliveFrom1975: later((q) => q.start >= 1975), years, coin, against,
  };
}
/**
 * The six questions that were fixed before the run, each with what would count against the sheet: true when it does, false
 * when the numbers speak for the sheet, null when they can't tell.
 */
export function verdicts({ groups, gaps, coin, against }) {
  const alive = groups.ALIVE, sign = (i) => (i.mean === null ? null : i.mean <= 0 ? true : i.low > 0 ? false : null), high = (i) => (i.low > LIMITS.level ? true : i.high <= LIMITS.level ? false : null), se = (against.alive.high - against.alive.low) / 3.92 / Math.sqrt(against.alive.worlds);
  const hopes = ["All the picks", "ALIVE"].flatMap((k) => (groups[k].count ? [groups[k].interval.late, groups[k].interval.lateOut] : []));
  return {
    coin: Object.values(coin).some((c) => high(c.alive)) ? true : Object.values(coin).every((c) => high(c.alive) === false) ? false : null,
    worlds: against.alive.mean - 2 * se > LIMITS.level ? true : against.alive.mean + 2 * se <= LIMITS.level ? false : null,
    aliveEarns: alive.count ? sign(alive.interval.afterOut) : null, aliveLeads: sign(gaps.rest),
    tooHopeful: hopes.some((i) => i.high !== null && i.high < 0) ? true : hopes.every((i) => i.low !== null && i.low >= 0) ? false : null,
    secondPass: sign(gaps.kept),
  };
}

/* ---------- running it ---------- */

/** Numbers with as many digits as they are worth, so that the file can be read. */
export const short = (v) => (typeof v === "number" ? Number(v.toPrecision(4)) : Array.isArray(v) ? v.map(short) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v);
const perLine = (v) => JSON.stringify(v, null, 1).replace(/[{[][^{}[\]]*[}\]]/g, (m) => m.replace(/\n\s*/g, " "));
/** Three workers at most: the coins of each industry and start year, and `worlds` whole studies in which nothing can be timed. */
async function spread(set, worlds, each) {
  const step = Math.min(3, availableParallelism()), got = await Promise.all(Array.from({ length: step }, (_, at) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { industries: true, set, worlds, each, at, step } }).on("message", ok).on("error", no))));
  const put = (key, n) => Array.from({ length: n }, (_, i) => got[i % step][key][Math.floor(i / step)]);
  return { cells: put("cells", DESIGN.names.length * DESIGN.starts.length), worlds: put("worlds", worlds) };
}
async function whole(set, worlds, each = DESIGN.each) { const rows = short(picks(set)), q = await spread(set, worlds, each); return { rows, coins: q.cells, worlds: short(q.worlds) }; }
/** The made-up run that --check repeats: all the picks, a quarter of the coins and three worlds. */
async function trial() { const set = madeUp(), each = DESIGN.each / 4, { rows, coins: cells, worlds } = await whole(set, 3, each); return short({ alone: rows.filter(wasAlive).length, alive: rows.filter(is("alive")).length, picks: rows.length, after: mean(rows.map((q) => q.after)), afterOut: mean(rows.map((q) => q.afterOut)), coin: Object.fromEntries(Object.keys(DESIGN.coins).map((k) => [k, [0, 1].map((w) => mean(cells.map((c) => c[k][w] / each)))])), worlds: worlds.map((w) => w.alive) }); }

if (!isMainThread && workerData?.industries) {
  const { set, worlds, each, at, step } = workerData, all = DESIGN.names.flatMap((industry, k) => DESIGN.starts.map((start) => ({ industry, k, start }))), out = { cells: [], worlds: [] }, rules = quick();
  for (let i = at; i < all.length; i += step) { const { k, ...cell } = all[i]; out.cells.push({ ...cell, ...coins(set, k, cell.start, each) }); }
  for (let w = at; w < worlds; w += step) out.worlds.push(brief(picks(flipped(set, 5e6 + w), rules)));
  parentPort.postMessage(out);
} else if (isMainThread && process.argv[1]?.endsWith("industries.mjs")) {
  const has = (w) => process.argv.includes(w), t0 = Date.now();
  if (has("--check")) {
    const was = JSON.parse(readFileSync(OUT, "utf8")), again = short(summary(was)), wrong = [];
    if (JSON.stringify(again) !== JSON.stringify(was.summary)) wrong.push("a summary is not what its rows say");
    if (JSON.stringify(verdicts(again)) !== JSON.stringify(was.verdicts)) wrong.push("a verdict is not what its summary says");
    for (const q of was.rows) if (stateOf(q.p, q.p, q.tries) !== q.alone || stateOf(q.p, q.worst, q.tries) !== q.says) wrong.push(`${q.industry} ${q.rule} ${q.start}: the state is not what its chance says`);
    const now = await trial(), flat = (v) => (typeof v === "object" ? Object.values(v).flatMap(flat) : [v]);
    if (flat(now).some((v, i) => !(Math.abs(v - flat(was.trial)[i]) <= 1e-3 * Math.max(1, Math.abs(v))))) wrong.push(`the made-up prices give ${JSON.stringify(now)}, and gave ${JSON.stringify(was.trial)}`);
    if (wrong.length) { console.error(wrong.join("\n")); process.exit(1); }
    console.log(`Agrees with industries.json: ${was.rows.length} picks, ${was.worlds.length} worlds, and the made-up prices (${Math.round((Date.now() - t0) / 1000)} seconds).\nThe real prices were not read: the full run needs the download.`);
  } else {
    const set = has("--made-up") ? madeUp() : await real().catch((e) => { console.error(e.message); process.exit(1); }), got = await whole(set, has("--made-up") ? 12 : DESIGN.worlds), sum = short(summary(got)), say = verdicts(sum), pct = (v) => (v === null || v === undefined ? "" : `${(100 * v).toFixed(2)}%`), span = (i) => `${pct(i.mean)} (${pct(i.low)} to ${pct(i.high)}, ${i.starts} start years)`;
    console.table(Object.fromEntries(Object.entries(sum.groups).map(([k, g]) => [k, g.count ? { picks: g.count, starts: g.starts, picked: pct(g.picked), said: pct(g.said), after: pct(g.after), made: g.made, "picked, market out": pct(g.pickedOut), "said, market out": pct(g.saidOut), "after, market out": pct(g.afterOut), "made, market out": g.madeOut } : { picks: 0 }])));
    for (const [k, i] of Object.entries(sum.share)) console.log(`share ${k}: ${span(i)}, worth ${Math.round(i.worth)} separate picks`);
    for (const [k, g] of Object.entries(sum.groups)) if (g.count) for (const [f, i] of Object.entries(g.interval)) console.log(`${k}, ${f}: ${span(i)}`);
    for (const [k, i] of Object.entries(sum.gaps)) console.log(`gap ${k}: ${span(i)}`);
    console.table(sum.years); console.table(Object.fromEntries(Object.entries(sum.against).map(([k, q]) => [k, q])));
    for (const c of Object.values(sum.coin)) console.log(`${c.label}: the trades alone ${span(c.alone)}, ALIVE ${span(c.alive)}, at most ${pct(c.worst)} (from ${c.worstStart})`);
    console.log({ silent: sum.silent, before1975: sum.aliveBefore1975, from1975: sum.aliveFrom1975, verdicts: say, seconds: Math.round((Date.now() - t0) / 1000) });
    if (!has("--made-up")) writeFileSync(OUT, `${perLine({ made: "node kill-sheet/industries.mjs", rowsHash: DESIGN.rows, last: DESIGN.last, cost: DESIGN.cost, years: { pick: DESIGN.pick, after: DESIGN.after }, trial: await trial(), verdicts: say, summary: sum, coins: got.coins, worlds: got.worlds, rows: got.rows })}\n`);
  }
}
