// How often each test cries wolf, how often it finds a real edge, and which drawdown line holds after the backtest.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/study.mjs            prints the tables and writes study.json (a few minutes on four cores; --check takes seconds)
//   node kill-sheet/study.mjs --check    runs a tenth of it and fails when a rate has moved away from study.json
//
// Every strategy here is made up, so the truth is known: "no edge" pays exactly nothing on average, and "real edge" is
// the same strategy plus an average that a z-test on bell-curve trades would find 80% of the time. Seeded: the same run, the same table.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { LIMITS, behind, bestOf, drawdown, killLine, luck, oddsOf, quantile, random, replays, shuffles, tail } from "./kill-sheet.mjs";

const OUT = new URL("./study.json", import.meta.url);
/** JSON with one row a line, so that a change to it can be read. */
const perLine = (v) => JSON.stringify(v, null, 1).replace(/[{[][^{}[\]]*[}\]]/g, (m) => m.replace(/\n\s*/g, " "));
const SIZES = [60, 100, 200, 500], FAMILY = [30, 60, 100, 200], TRIES = [1, 10, 100];
const RUNS = { luck: 6000, monteCarlo: 600, line: 500, family: 400, hard: 4000, search: 200 };
// trades in the backtest and as many after it, with the edge per trade in standard deviations
const LINES = [[80, 0.2], [150, 0.12], [300, 0.12], [300, 0.2]], SHORT = [[30, 0.4], [50, 0.3]], ROUGH = [[100, 0.2], [300, 0.12]];
// an edge of one standard error of its own backtest: the kind that a test finds by luck about 1 time in 4
const WEAK = [[80, 0.112], [150, 0.082], [300, 0.058]];

/** Seven kinds of strategy, each with an average trade of exactly zero and a spread near 1 (their own units). */
const KINDS = {
  plain: { label: "Bell curve", draw: (N) => () => N() },
  fat: { label: "Wild trades (fat tails)", draw: (N) => () => N() / Math.sqrt((N() ** 2 + N() ** 2 + N() ** 2 + N() ** 2) / 4) },
  trend: { label: "Trend follower: wins 30%", draw: (N, R) => () => (R() < 0.3 ? Math.exp(N() * 0.7 - 0.245) * (7 / 3) : -(1 + 0.15 * N())) },
  scalp: { label: "Scalper: wins 80%", draw: (N, R) => () => (R() < 0.8 ? 1 + 0.2 * N() : -4 * (1 + 0.2 * N())) },
  grid: { label: "Grid: wins 95%", draw: (N, R) => () => (R() < 0.95 ? 1 + 0.2 * N() : -19 * (1 + 0.2 * N())) },
  streaky: { label: "Streaky: trades lean on the last one", draw: (N) => { let p = N(); return () => (p = 0.25 * p + Math.sqrt(1 - 0.0625) * N()); } },
  volatile: { label: "Calm and wild spells", draw: (N) => { let h = 1, e = 0; return () => { h = 0.05 + 0.12 * e * e + 0.83 * h; e = Math.sqrt(h) * N(); return e; }; } },
};
const SPREAD = { plain: 1, fat: Math.SQRT2, trend: 1.839, scalp: 2.05, grid: 4.47, streaky: 1, volatile: 1 };

const normal = (R) => () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());

/** Designs that break an assumption of the test. Each makes a whole list of n trades with an average of exactly zero. */
const HARD = {
  martingale: { label: "Doubles its size after a loss, up to 8 times", list: (n, N, R) => { const x = new Float64Array(n); let size = 1; for (let i = 0; i < n; i++) { const won = R() < 0.5; x[i] = won ? size : -size; size = won || size >= 256 ? 1 : size * 2; } return x; } },
  spells: { label: "Good and bad spells of about 20 trades", list: (n, N, R) => { const x = new Float64Array(n); let up = R() < 0.5; for (let i = 0; i < n; i++) { if (R() < 0.05) up = !up; x[i] = N() + (up ? 0.35 : -0.35); } return x; } },
  storms: { label: "Wild and calm weather that lasts", list: (n, N) => { let h = 0.6 * N(); return Float64Array.from({ length: n }, () => { h = 0.95 * h + 0.6 * Math.sqrt(1 - 0.95 ** 2) * N(); return Math.exp(h) * N(); }); } },
  rare: { label: "Wins 90%, and loses 100 wins at once 3 times in 1,000", list: (n, N, R) => Float64Array.from({ length: n }, () => { const u = R(); return (u < 0.9 ? 100 : u < 0.997 ? -600 : -10600) * (1 + 0.1 * N()); }) },
  pyramid: { label: "Ten entries closed together, in a file that doesn't say so", list: (n, N, R) => pyramid(n, 10, N, R) },
};
/** A coin picks the side, one unit is added every five bars of a random walk, and all of them close at the same price. */
function pyramid(n, deep, N, R) {
  const x = new Float64Array(n);
  for (let i = 0; i < n; i += deep) {
    const side = R() < 0.5 ? 1 : -1, at = [];
    let price = 0;
    for (let k = 0; k < deep; k++) { at.push(price); for (let b = 0; b < 5; b++) price += N(); }
    for (let k = 0; k < deep && i + k < n; k++) x[i + k] = side * (price - at[k]);
  }
  return x;
}

/** Shuffling the order, and asking how often the shuffled Sharpe is as good. */
function shuffleP(x, R, paths = 199) {
  const start = 60 * Math.sqrt(sumSq(x) / x.length); // an account the strategy could be traded on
  const sharpe = (a) => {
    let e = start, m = 0, v = 0;
    const r = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) { r[i] = a[i] / e; e = Math.max(e + a[i], start / 100); m += r[i]; }
    m /= a.length;
    for (const q of r) v += (q - m) ** 2;
    return m / Math.sqrt(v / a.length);
  };
  const own = sharpe(x), a = Float64Array.from(x);
  let as = 0;
  for (let b = 0; b < paths; b++) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (sharpe(a) >= own) as++;
  }
  return (as + 1) / (paths + 1);
}
/** Redrawing the trades with replacement, and asking how often the total is a loss. */
function redrawP(x, R, paths = 199) {
  let lost = 0;
  for (let b = 0; b < paths; b++) { let t = 0; for (let i = 0; i < x.length; i++) t += x[Math.floor(R() * x.length)]; if (t <= 0) lost++; }
  return (lost + 1) / (paths + 1);
}
const sumSq = (x) => { let s = 0; for (const v of x) s += v * v; return s; };
const plainT = (x) => { const q = luck0(x); return tail(q); };
function luck0(x) { const n = x.length; let m = 0, v = 0; for (const a of x) m += a; m /= n; for (const a of x) v += (a - m) ** 2; const t = (m / Math.sqrt(v / (n - 1))) * Math.sqrt(n), df = n - 1; return (t * (1 - 1 / (4 * df))) / Math.sqrt(1 + (t * t) / (2 * df)); }

function luckJob({ kind, n, runs, few, seed }) {
  const R = random(seed), draw = () => KINDS[kind].draw(normal(R), R), out = {};
  for (const edge of [0, 1]) {
    const hit = { sheet: 0, t: 0, shuffle: 0, redraw: 0, refused: 0 }, alive = TRIES.map(() => 0), dead = TRIES.map(() => 0);
    for (let k = 0; k < runs; k++) {
      const next = draw(), x = new Float64Array(n);
      for (let i = 0; i < 20; i++) next();
      for (let i = 0; i < n; i++) x[i] = next() + (edge * 2.4865 * SPREAD[kind]) / Math.sqrt(n);
      const q = luck(x);
      if (q.p === null) hit.refused++; else { if (q.p < LIMITS.level) hit.sheet++; TRIES.forEach((t, i) => { const c = bestOf(q.p, t); if (c < LIMITS.level) alive[i]++; else if (c >= 0.5) dead[i]++; }); }
      if (plainT(x) < LIMITS.level) hit.t++;
      if (k < few && shuffleP(x, R) < LIMITS.level) hit.shuffle++;
      if (k < few && redrawP(x, R) < LIMITS.level) hit.redraw++;
    }
    out[edge ? "found" : "alarm"] = { sheet: hit.sheet / runs, t: hit.t / runs, shuffle: hit.shuffle / few, redraw: hit.redraw / few, refused: hit.refused / runs, ...Object.fromEntries(TRIES.flatMap((t, i) => [[`alive${t}`, alive[i] / runs], [`dead${t}`, dead[i] / runs]])) };
  }
  return out;
}

/** The best of `tries` strategies without an edge, judged with its real number of tries. How often is it ALIVE? */
function familyJob({ kind, n, tries, runs, seed }) {
  const R = random(seed);
  let alive = 0;
  for (let k = 0; k < runs; k++) {
    let best = null, top = -Infinity;
    for (let t = 0; t < tries; t++) {
      const next = KINDS[kind].draw(normal(R), R), x = new Float64Array(n);
      for (let i = 0; i < 20; i++) next();
      let m = 0, v = 0;
      for (let i = 0; i < n; i++) m += x[i] = next();
      m /= n; for (const a of x) v += (a - m) ** 2;
      const score = m / Math.sqrt(v); if (score > top) { top = score; best = x; }
    }
    const q = luck(best);
    if (q.p !== null && bestOf(q.p, tries) < LIMITS.level) alive++;
  }
  return { alive: alive / runs };
}
function hardJob({ kind, n, runs, seed }) {
  const R = random(seed), N = normal(R);
  let alarm = 0;
  for (let k = 0; k < runs; k++) { const q = luck(HARD[kind].list(n, N, R)); if (q.p !== null && q.p < LIMITS.level) alarm++; }
  return { alarm: alarm / runs };
}

const LINE_NAMES = ["backtest", "double", "shuffle", "flat", "pace", "looks", "watch", "sheet"], STATES = ["healthy", "faded", "turned", "slow", "half", "twice"];
/**
 * A backtest of n trades, then n more. How often is each line crossed when nothing is broken (healthy), when the edge is
 * gone from the first trade (faded) or has turned against you by as much (turned), when it drains away evenly (slow) or
 * is gone from the middle on (half), and when a healthy strategy trades on for twice as long (twice)? Only the backtests
 * that the sheet draws a line for count; `alive` is the same for the ones it calls ALIVE, which are the ones people trade.
 * `flat` is the line that people draw from the same redraws, without the climb, at the point that healthy strategies pass
 * as often. `pace` is no line: it asks once, at the end, whether a strategy that still works would do this badly less than
 * 1 time in 50.
 */
/** The rarest that the live trades ever look when somebody looks after every trade, from the tenth on. */
function rarest(live, own, n) { let s = 0, low = 1; for (let k = 1; k <= live.length; k++) { s += live[k - 1]; if (k >= 10) low = Math.min(low, oddsOf(own, s / k, k, n)); } return low; }
function lineJob({ kind, n, edge: size, runs, seed }) {
  const R = random(seed), N = normal(R), zero = () => Object.fromEntries(STATES.map((k) => [k, Object.fromEntries(LINE_NAMES.map((m) => [m, 0]))])), hit = zero(), good = zero(), hard = HARD[kind], sd = hard ? spreadOf(hard, R) : SPREAD[kind];
  let drawn = 0, alive = 0;
  const odds = SAID.map(() => 0);
  for (let k = 0; k < runs; k++) {
    const edge = size * sd, next = hard ? null : KINDS[kind].draw(N, R), whole = hard?.list(3 * n, N, R);
    let from = 0;
    if (next) for (let i = 0; i < 20; i++) next();
    const more = (length, left) => { const at = from; from = hard ? n : 0; return Float64Array.from({ length }, (_, i) => (hard ? whole[at + i] : next()) + left(i) * edge); };
    const past = more(n, () => 1), q = luck(past), s = Math.floor(R() * 2 ** 31), own = killLine(past, q, { paths: 400, seed: s });
    if (!own) continue;
    const was = drawdown(past).worst, sure = q.p < LIMITS.level, lines = { backtest: was, double: 2 * was, shuffle: quantile(shuffles(past, { paths: 400, seed: s }), 0.95), flat: quantile(replays(past, { paths: 400, seed: s }).deep, 0.989), watch: own.watch, sheet: own.line };
    drawn++; if (sure) alive++;
    const left = { healthy: () => 1, faded: () => 0, turned: () => -1, slow: (i) => 1 - i / n, half: (i) => (i < n / 2 ? 1 : 0), twice: () => 1 };
    for (const state of STATES) {
      const live = more(state === "twice" ? 2 * n : n, left[state]), fall = drawdown(live).worst, late = behind(live, own.climb).worst, mean = live.reduce((a, b) => a + b, 0) / live.length;
      if (state === "healthy" && sure) SAID.forEach((one, i) => { if (oddsOf(own, mean, live.length, n) < 1 / one) odds[i]++; });
      for (const m of LINE_NAMES) if (m === "looks" ? rarest(live, own, n) < LIMITS.pace : m === "pace" ? oddsOf(own, mean, live.length, n) < LIMITS.pace : (m === "watch" || m === "sheet" ? late : fall) > lines[m]) { hit[state][m]++; if (sure) good[state][m]++; }
    }
  }
  const share = (h, by) => Object.fromEntries(Object.entries(h).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([m, v]) => [m, v / by]))]));
  return { drawn: drawn / runs, sure: alive / runs, ...share(hit, drawn), alive: share(good, alive >= 20 ? alive : NaN), odds: Object.fromEntries(SAID.map((one, i) => [one, alive >= 20 ? odds[i] / alive : NaN])) };
}
/** Live results that the sheet calls 1 in 10, 1 in 15 and 1 in 50: how often do they come after a sheet that said ALIVE? */
const SAID = [10, 15, 50];
const spreadOf = (h, R) => { const N = normal(R); let s = 0; for (let k = 0; k < 200; k++) s += sumSq(h.list(400, N, R)); return Math.sqrt(s / 80000); };
/**
 * The best of 10 or 100 unrelated versions that all have the same real edge, traded on: how often is it stopped, with and
 * without its tries, and how often is it caught when the edge is gone?
 */
function pickedJob({ kind, n, edge: size, tries, runs, seed }) {
  const R = random(seed), zero = () => ({ counted: 0, ignored: 0, backtest: 0, faded: 0, turned: 0, watch: 0, looks: 0 }), hit = zero(), good = zero();
  let drawn = 0, sure = 0, said = 0, was = 0;
  for (let k = 0; k < runs; k++) {
    let best = null;
    for (let t = 0; t < tries; t++) {
      const next = KINDS[kind].draw(normal(R), R), edge = size * SPREAD[kind];
      for (let i = 0; i < 20; i++) next();
      const x = Float64Array.from({ length: n }, () => next() + edge), q = luck(x), score = q.sd > 0 ? q.mean / q.sd : -Infinity;
      if (!best || score > best.score) best = { x, q, score, next, edge };
    }
    const own = killLine(best.x, best.q, { count: tries, paths: 400, seed: k }), one = killLine(best.x, best.q, { count: 1, paths: 400, seed: k });
    if (!own) continue;
    const passed = bestOf(best.q.p, tries) < LIMITS.level, add = (what) => { hit[what]++; if (passed) good[what]++; };
    drawn++; if (passed) sure++; said += own.pace / best.edge; was += best.q.mean / best.edge;
    const live = Float64Array.from({ length: n }, () => best.next() + best.edge), less = (by) => live.map((v) => v - by * best.edge);
    if (behind(live, own.climb).worst > own.line) add("counted");
    if (behind(live, own.climb).worst > own.watch) add("watch");
    if (rarest(live, own, n) < LIMITS.pace) add("looks");
    if (behind(live, one.climb).worst > one.line) add("ignored");
    if (drawdown(live).worst > drawdown(best.x).worst) add("backtest");
    if (behind(less(1), own.climb).worst > own.line) add("faded");
    if (behind(less(2), own.climb).worst > own.line) add("turned");
  }
  if (drawn < 20) drawn = NaN;
  return { drawn: (drawn || 0) / runs, ...Object.fromEntries(Object.entries(hit).map(([k, v]) => [k, v / drawn])), alive: Object.fromEntries(Object.entries(good).map(([k, v]) => [k, sure >= 20 ? v / sure : NaN])), said: said / drawn, was: was / drawn };
}

/** Many versions without an edge, the best one picked on all of its trades: how often does its last third make money? */
function thirdJob({ kind, n, tries, runs, seed }) {
  const R = random(seed); let good = 0;
  for (let k = 0; k < runs; k++) {
    let best = null;
    for (let t = 0; t < tries; t++) { const next = KINDS[kind].draw(normal(R), R); for (let i = 0; i < 20; i++) next(); const x = Float64Array.from({ length: n }, next); let s = 0; for (const v of x) s += v; if (!best || s > best.s) best = { x, s }; }
    let s = 0; for (const v of best.x.slice(Math.ceil((2 * n) / 3))) s += v;
    if (s > 0) good++;
  }
  return { good: good / runs };
}
const JOBS = { third: thirdJob, luck: luckJob, line: lineJob, family: familyJob, hard: hardJob, picked: pickedJob };
if (!isMainThread) {
  parentPort.on("message", (job) => parentPort.postMessage({ job, out: JOBS[job.what](job) }));
} else {
  const check = process.argv.includes("--check"), f = check ? 0.1 : 1, jobs = [], started = Date.now();
  Object.keys(KINDS).forEach((kind, i) => {
    SIZES.forEach((n, j) => jobs.push({ what: "luck", kind, n, runs: RUNS.luck * f, few: RUNS.monteCarlo * f, seed: 1000 + i * 10 + j, load: n * 1200 }));
    LINES.forEach(([n, edge], j) => jobs.push({ what: "line", kind, n, edge, runs: RUNS.line * f, seed: 2000 + i * 10 + j, load: n * 2000 }));
    if (!check) { FAMILY.forEach((n, j) => [10, 100].forEach((tries) => jobs.push({ what: "family", kind, n, tries, runs: RUNS.family, seed: 3000 + i * 10 + j + tries, load: n * tries }))); SHORT.forEach(([n, edge], j) => jobs.push({ what: "line", set: "short", kind, n, edge, runs: RUNS.line, seed: 6000 + i * 10 + j, load: n * 2000 })); WEAK.forEach(([n, edge], j) => jobs.push({ what: "line", set: "weak", kind, n, edge, runs: 2 * RUNS.line, seed: 8000 + i * 10 + j, load: n * 4000 })); [1, 10, 100].forEach((tries) => { jobs.push({ what: "picked", kind, n: 150, edge: 0.12, tries, runs: tries > 10 ? RUNS.search : 2 * RUNS.line, seed: 4000 + i + tries * 10, load: 3e4 * tries + 3e5 }); if (tries > 1) jobs.push({ what: "third", kind, n: 150, tries, runs: RUNS.line, seed: 9000 + i + tries * 10, load: 1e3 * tries }); }); jobs.push({ what: "picked", set: "weak", kind, n: 150, edge: 0.03, tries: 10, runs: RUNS.line, seed: 9500 + i, load: 3e5 }); }
  });
  if (!check) Object.keys(HARD).forEach((kind, i) => { [100, 400].forEach((n, j) => jobs.push({ what: "hard", kind, n, runs: RUNS.hard, seed: 5000 + i * 10 + j, load: n })); ROUGH.forEach(([n, edge], j) => jobs.push({ what: "line", set: "hard", kind, n, edge, runs: RUNS.line, seed: 7000 + i * 10 + j, load: n * 2000 })); });
  jobs.sort((a, b) => b.load - a.load);
  const results = [], total = jobs.length;
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData });
    const next = () => { const job = jobs.shift(); if (job) w.postMessage(job); else { w.terminate(); resolve(); } };
    w.on("message", (m) => { results.push(m); next(); });
    w.on("error", reject);
    next();
  })));
  const round = (v) => Math.round(v * 1000) / 1000, tidy = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "object" ? tidy(v) : round(v)]));
  const rows = (what) => results.filter((r) => r.job.what === what).sort((a, b) => a.job.seed - b.job.seed).map(({ job: { kind, n, tries, edge, set }, out }) => ({ kind, ...(set ? { set } : {}), label: (KINDS[kind] ?? HARD[kind]).label, n, ...(tries ? { tries } : {}), ...(edge ? { edge } : {}), ...tidy(out) }));
  const lined = rows("line"), all = { luck: rows("luck"), line: lined.filter((r) => !r.set), short: lined.filter((r) => r.set === "short"), weak: lined.filter((r) => r.set === "weak"), rough: lined.filter((r) => r.set === "hard"), family: rows("family"), hard: rows("hard"), picked: rows("picked").filter((r) => !r.set), faint: rows("picked").filter((r) => r.set), third: rows("third") };
  // a cell counts when it has something to average: a grid that wins 95% rarely gets a line at all
  const values = (list, get) => list.map(get).filter((v) => v !== null && Number.isFinite(v)), mean = (list, get) => { const v = values(list, get); return round(v.reduce((s, x) => s + x, 0) / v.length); }, worst = (list, get) => Math.max(...values(list, get));
  const lineRates = (list, of) => Object.fromEntries(LINE_NAMES.map((m) => [m, { worst: worst(list, (r) => of(r).healthy[m]), ...Object.fromEntries(STATES.map((k) => [k, mean(list, (r) => of(r)[k][m])])) }]));
  const summary = {
    luck: Object.fromEntries(["sheet", "t", "redraw", "shuffle"].map((m) => [m, { alarm: mean(all.luck, (r) => r.alarm[m]), worstAlarm: worst(all.luck, (r) => r.alarm[m]), found: mean(all.luck, (r) => r.found[m]), worstFound: Math.min(...all.luck.map((r) => r.found[m])) }])),
    tries: Object.fromEntries(TRIES.map((t) => [t, { alive: mean(all.luck, (r) => r.found[`alive${t}`]), dead: mean(all.luck, (r) => r.found[`dead${t}`]) }])),
    odds: Object.fromEntries(SAID.map((one) => [one, mean(all.line, (r) => r.odds[one])])), line: lineRates(all.line, (r) => r.alive), every: lineRates(all.line, (r) => r),
  };
  if (!check) {
    summary.family = Object.fromEntries([10, 100].map((t) => { const list = all.family.filter((r) => r.tries === t); return [t, { alive: mean(list, (r) => r.alive), worst: worst(list, (r) => r.alive) }]; }));
    summary.picked = Object.fromEntries([1, 10, 100].map((t) => { const list = all.picked.filter((r) => r.tries === t), of = (keys, get) => Object.fromEntries(keys.map((k) => [k, mean(list, (r) => get(r)[k])])), hits = ["counted", "ignored", "backtest", "faded", "turned", "watch", "looks"]; return [t, { ...of(["drawn", ...hits, "said", "was"], (r) => r), alive: of(hits, (r) => r.alive) }]; }));
    summary.short = lineRates(all.short, (r) => r.alive).sheet; summary.weak = lineRates(all.weak, (r) => r.alive).sheet;
    summary.faint = Object.fromEntries(["drawn", "said", "was"].map((k) => [k, mean(all.faint, (r) => r[k])])); summary.third = Object.fromEntries([10, 100].map((t) => [t, mean(all.third.filter((r) => r.tries === t), (r) => r.good)])); summary.rough = Object.fromEntries(Object.keys(HARD).map((k) => [k, lineRates(all.rough.filter((r) => r.kind === k), (r) => r.alive).sheet]));
    summary.hard = Object.fromEntries(Object.keys(HARD).map((k) => [k, worst(all.hard.filter((r) => r.kind === k), (r) => r.alarm)]));
    const pct = (v) => `${(100 * v).toFixed(1)}%`;
    console.table(all.luck.map((r) => ({ strategy: r.label, trades: r.n, ...Object.fromEntries(["sheet", "t", "redraw", "shuffle"].map((m) => [m, `${pct(r.alarm[m])} / ${pct(r.found[m])}`])), refused: pct(r.alarm.refused) })));
    console.table(all.line.map((r) => ({ strategy: r.label, trades: r.n, ...Object.fromEntries(LINE_NAMES.map((m) => [m, `${pct(r.alive.healthy[m])} / ${pct(r.alive.faded[m])}`])) })));
    console.table(all.family.map((r) => ({ strategy: r.label, trades: r.n, tries: r.tries, alive: pct(r.alive) }))); console.table(all.hard.map((r) => ({ design: r.label, trades: r.n, alarm: pct(r.alarm) })));
  }
  console.log(JSON.stringify(summary, null, 1), `\n${total} jobs in ${Math.round((Date.now() - started) / 1000)} s`);
  if (check) {
    const old = JSON.parse(readFileSync(OUT, "utf8")).summary, near = (a, b, by) => Math.abs(a - b) <= by, [a, b] = [old, summary];
    const ok = near(a.luck.sheet.alarm, b.luck.sheet.alarm, 0.01) && near(a.luck.sheet.found, b.luck.sheet.found, 0.03) && near(a.luck.shuffle.found, b.luck.shuffle.found, 0.03) && near(a.tries[100].alive, b.tries[100].alive, 0.03) && near(a.line.sheet.healthy, b.line.sheet.healthy, 0.025) && near(a.line.sheet.faded, b.line.sheet.faded, 0.06) && near(a.line.flat.faded, b.line.flat.faded, 0.06);
    console.log(ok ? "The rates match study.json." : "The rates have moved away from study.json."); process.exitCode = ok ? 0 : 1;
  } else writeFileSync(OUT, `${perLine({ made: "node kill-sheet/study.mjs", runs: RUNS, sizes: SIZES, lines: LINES, level: LIMITS.level, summary, ...all })}\n`);
}
