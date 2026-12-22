// How often each test cries wolf, how often it finds a real edge, and which drawdown line holds after the backtest.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/study.mjs            prints the tables and writes study.json (about half a minute on four cores)
//   node kill-sheet/study.mjs --check    runs a tenth of it and fails when a rate has moved away from study.json
//
// Every strategy here is made up, so the truth is known: "no edge" pays exactly nothing on average, and "real edge" is
// the same strategy plus an average that a perfect test would find 80% of the time. Seeded: the same run, the same table.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { LIMITS, drawdown, luck, quantile, random, replays, shuffles, tail } from "./kill-sheet.mjs";

const OUT = new URL("./study.json", import.meta.url);
const SIZES = [60, 100, 200, 500];
const RUNS = { luck: 6000, shuffle: 600, line: 600 };
// trades in the backtest, trades after it, and the edge per trade in standard deviations. The line's 97.5% point was
// picked on other sizes, edges and seeds than these.
const LINES = [[80, 80, 0.2], [150, 150, 0.12], [300, 100, 0.12], [300, 300, 0.2]];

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
const SPREAD = { plain: 1, fat: Math.SQRT2, trend: 1.99, scalp: 2.05, grid: 4.47, streaky: 1, volatile: 1 };

const normal = (R) => () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());

/** What "Monte Carlo" means in many tools: shuffle the trades, and ask how often the shuffled Sharpe is as good. */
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
const sumSq = (x) => { let s = 0; for (const v of x) s += v * v; return s; };
const plainT = (x) => { const q = luck0(x); return tail(q); };
function luck0(x) { const n = x.length; let m = 0, v = 0; for (const a of x) m += a; m /= n; for (const a of x) v += (a - m) ** 2; const t = (m / Math.sqrt(v / (n - 1))) * Math.sqrt(n), df = n - 1; return (t * (1 - 1 / (4 * df))) / Math.sqrt(1 + (t * t) / (2 * df)); }

function luckJob({ kind, n, runs, shuffleRuns, seed }) {
  const R = random(seed), draw = () => KINDS[kind].draw(normal(R), R), out = {};
  for (const edge of [0, 1]) {
    const hit = { sheet: 0, t: 0, shuffle: 0, refused: 0 };
    for (let k = 0; k < runs; k++) {
      const next = draw(), x = new Float64Array(n);
      for (let i = 0; i < 20; i++) next();
      for (let i = 0; i < n; i++) x[i] = next() + (edge * 2.4865 * SPREAD[kind]) / Math.sqrt(n);
      const q = luck(x);
      if (q.p === null) hit.refused++; else if (q.p < LIMITS.level) hit.sheet++;
      if (plainT(x) < LIMITS.level) hit.t++;
      if (k < shuffleRuns && shuffleP(x, R) < LIMITS.level) hit.shuffle++;
    }
    out[edge ? "found" : "alarm"] = { sheet: hit.sheet / runs, t: hit.t / runs, shuffle: hit.shuffle / shuffleRuns, refused: hit.refused / runs };
  }
  return out;
}

const LINE_NAMES = ["backtest", "half", "double", "shuffle", "watch", "sheet"];
/**
 * A backtest of n trades, then `after` more. How often does the fall pass each line when nothing is broken (healthy),
 * when the edge has faded to nothing (faded), and when it has turned against you by as much (turned)?
 */
function lineJob({ kind, n, after, edge: size, runs, seed }) {
  const R = random(seed), hit = Object.fromEntries(["healthy", "faded", "turned"].map((k) => [k, Object.fromEntries(LINE_NAMES.map((m) => [m, 0]))]));
  for (let k = 0; k < runs; k++) {
    const next = KINDS[kind].draw(normal(R), R), edge = size * SPREAD[kind];
    for (let i = 0; i < 20; i++) next();
    const past = Float64Array.from({ length: n }, () => next() + edge), was = drawdown(past).worst, s = Math.floor(R() * 2 ** 31), deep = replays(past, { paths: 400, seed: s, length: after }).deep;
    const lines = { backtest: was, half: 1.5 * was, double: 2 * was, shuffle: quantile(shuffles(past, { paths: 400, seed: s }), 0.95), watch: quantile(deep, LIMITS.watch), sheet: quantile(deep, LIMITS.line) };
    for (const [state, sign] of [["healthy", 1], ["faded", 0], ["turned", -1]]) {
      const fall = drawdown(Float64Array.from({ length: after }, () => next() + sign * edge)).worst;
      for (const m of LINE_NAMES) if (fall > lines[m]) hit[state][m]++;
    }
  }
  return Object.fromEntries(Object.entries(hit).map(([k, h]) => [k, Object.fromEntries(Object.entries(h).map(([m, v]) => [m, v / runs]))]));
}

if (!isMainThread) {
  parentPort.on("message", (job) => parentPort.postMessage({ job, out: (job.what === "luck" ? luckJob : lineJob)(job) }));
} else {
  const check = process.argv.includes("--check"), f = check ? 0.1 : 1, jobs = [];
  Object.keys(KINDS).forEach((kind, i) => {
    SIZES.forEach((n, j) => jobs.push({ what: "luck", kind, n, runs: RUNS.luck * f, shuffleRuns: RUNS.shuffle * f, seed: 1000 + i * 10 + j }));
    LINES.forEach(([n, after, edge], j) => jobs.push({ what: "line", kind, n, after, edge, runs: RUNS.line * f, seed: 2000 + i * 10 + j }));
  });
  jobs.sort((a, b) => b.n - a.n);
  const results = [], total = jobs.length, started = Date.now();
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData });
    const next = () => { const job = jobs.shift(); if (job) w.postMessage(job); else { w.terminate(); resolve(); } };
    w.on("message", (m) => { results.push(m); next(); });
    w.on("error", reject);
    next();
  })));
  const luckRows = [], lineRows = [], round = (v) => Math.round(v * 1000) / 1000, tidy = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, round(v)]));
  for (const kind of Object.keys(KINDS)) {
    for (const n of SIZES) { const r = results.find((q) => q.job.what === "luck" && q.job.kind === kind && q.job.n === n); luckRows.push({ kind, label: KINDS[kind].label, n, alarm: tidy(r.out.alarm), found: tidy(r.out.found) }); }
    for (const [n, after, edge] of LINES) { const r = results.find((q) => q.job.what === "line" && q.job.kind === kind && q.job.n === n && q.job.after === after); lineRows.push({ kind, label: KINDS[kind].label, n, after, edge, healthy: tidy(r.out.healthy), faded: tidy(r.out.faded), turned: tidy(r.out.turned) }); }
  }
  const mean = (rows, get) => round(rows.reduce((s, r) => s + get(r), 0) / rows.length), worst = (rows, get) => Math.max(...rows.map(get));
  const summary = {
    luck: Object.fromEntries(["sheet", "t", "shuffle"].map((m) => [m, { alarm: mean(luckRows, (r) => r.alarm[m]), worstAlarm: worst(luckRows, (r) => r.alarm[m]), found: mean(luckRows, (r) => r.found[m]) }])),
    line: Object.fromEntries(LINE_NAMES.map((m) => [m, { passed: mean(lineRows, (r) => r.healthy[m]), worst: worst(lineRows, (r) => r.healthy[m]), faded: mean(lineRows, (r) => r.faded[m]), turned: mean(lineRows, (r) => r.turned[m]) }])),
  };
  const pct = (v) => `${(100 * v).toFixed(1)}%`.padStart(6);
  console.log("Calls luck an edge (should be 5%) / finds a real edge     Kill Sheet        plain t-test      shuffled trades   refused");
  for (const r of luckRows) console.log(`${r.label.padEnd(38)}${String(r.n).padStart(4)}   ${["sheet", "t", "shuffle"].map((m) => `${pct(r.alarm[m])} /${pct(r.found[m])}`).join("   ")}   ${pct(r.alarm.refused)}`);
  console.log("\nHow often a healthy strategy falls past each line after the backtest (backtest trades > trades after it)");
  console.log(`${"".padEnd(50)}${["backtest", "1.5 times", "2 times", "shuffled", "watch", "kill line"].map((w) => w.padStart(11)).join("")}`);
  for (const r of lineRows) console.log(`${r.label.padEnd(38)}${`${r.n} > ${r.after}`.padEnd(12)}${LINE_NAMES.map((m) => pct(r.healthy[m]).padStart(11)).join("")}`);
  console.log(JSON.stringify(summary, null, 1), `\n${total} jobs in ${Math.round((Date.now() - started) / 1000)} s`);
  if (check) {
    const old = JSON.parse(readFileSync(OUT, "utf8")).summary, near = (a, b, by) => Math.abs(a - b) <= by;
    const ok = near(old.luck.sheet.alarm, summary.luck.sheet.alarm, 0.01) && near(old.luck.sheet.found, summary.luck.sheet.found, 0.03) && near(old.luck.shuffle.found, summary.luck.shuffle.found, 0.03) && near(old.line.sheet.passed, summary.line.sheet.passed, 0.03) && near(old.line.backtest.passed, summary.line.backtest.passed, 0.05);
    console.log(ok ? "The rates match study.json." : "The rates have moved away from study.json."); process.exitCode = ok ? 0 : 1;
  } else writeFileSync(OUT, `${JSON.stringify({ made: "node kill-sheet/study.mjs", runs: RUNS, sizes: SIZES, lines: LINES, level: LIMITS.level, summary, luck: luckRows, line: lineRows }, null, 1)}\n`);
}
