// How many separate tries is a grid of settings worth? The measurement behind separate() in kill-sheet.mjs.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/settings.mjs      prints the table and writes settings.json (about two minutes, four cores)
//
// Real daily moves of six dollar pairs, each turned up or down by a coin: the same wild and calm days, and no edge to
// find. Every setting of a textbook rule trades them for ten years, and the best one is kept. How small is its luck
// number? If the best of 100 settings is below 5% as often as the best of 10 unrelated strategies, the grid was worth 10.
// No trade pays a cost here, so the average trade is exactly nothing. The same for one setting on all six pairs, with one
// coin a day for all of them, for one setting under 93 filters, and for a grid of 1,196 settings.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { LIMITS, bestOf, luck, random, separate } from "./kill-sheet.mjs";
import { RULES, trades } from "./real-prices.mjs";

const RUNS = 3600, DENSE = 480, SIZES = [10, 20, 50, 1000], STARTS = [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010], LEVELS = [0.05, 0.2, 0.5];
const [head, ...lines] = readFileSync(new URL("../overlap/data/h10-daily.csv", import.meta.url), "utf8").trim().split("\n").map((l) => l.split(","));
const PRICES = head.slice(1).map((pair, k) => { const rows = lines.filter((l) => l[k + 1]); return { pair, days: rows.map((l) => l[0]), p: rows.map((l) => Number(l[k + 1])) }; });
const JOBS = PRICES.flatMap((q) => STARTS.filter((s) => q.days[0] <= `${s}-01-01`).map((s) => [q, s]));
const tOf = (t) => { const n = t.length, m = t.reduce((a, x) => a + x.pnl, 0) / n; return (m / Math.sqrt(t.reduce((a, x) => a + (x.pnl - m) ** 2, 0) / (n - 1))) * Math.sqrt(n); };

/** One made-up decade: the luck number of the best of n settings, for each rule and size, and of all rules together. */
function decade(k) {
  const [{ days, p }, start] = JOBS[k % JOBS.length], R = random(1000 + k), a = `${start}-01-01`, b = `${start + 10}-01-01`;
  const from = Math.max(1, days.findIndex((x) => x >= a) - 260), end = days.findIndex((x) => x >= b), to = end < 0 ? days.length : end, np = [p[from - 1]], nd = [days[from - 1]], out = {};
  for (let i = from; i < to; i++) { const r = Math.log(p[i] / p[i - 1]); np.push(np.at(-1) * Math.exp(R() < 0.5 ? r : -r)); nd.push(days[i]); }
  const pOf = (w) => (w ? luck(Float64Array.from(w.t, (x) => x.pnl)).p : null);
  let top = null;
  for (const [name, rule] of Object.entries(RULES)) {
    const all = rule.grid.map((s) => { const t = trades(np, nd, rule.run(np, s), a, b, 0); return t.length < 30 ? null : { t, score: tOf(t) }; });
    for (const n of SIZES) {
      const order = all.map((_, i) => i);
      if (n < all.length) for (let i = 0; i < n; i++) { const j = i + Math.floor(R() * (order.length - i)); [order[i], order[j]] = [order[j], order[i]]; }
      let win = null;
      for (const i of order.slice(0, n)) if (all[i] && (!win || all[i].score > win.score)) win = all[i];
      out[`${name} ${n}`] = pOf(win);
      if (n >= all.length && win && (!top || win.score > top.score)) top = win;
    }
  }
  out.together = pOf(top);
  return out;
}

const DAYS = lines.map((l) => l[0]), ONE = { reversion: [20, 2], breakout: [20, 10], cross: [10, 50] }, FILTERS = [0, 1, -1].flatMap((side) => Array.from({ length: 31 }, (_, m) => ({ side, days: m + 1 })));
/** One made-up decade of all six pairs: the best pair for one setting, and the best filter of one setting on one pair. */
function wider(k) {
  const start = [1980, 1985, 1990, 1995, 2000, 2005, 2010][k % 7], R = random(900000 + k), a = `${start}-01-01`, b = `${start + 10}-01-01`, from = DAYS.findIndex((x) => x >= `${start - 1}-01-01`), to = DAYS.findIndex((x) => x >= b), some = lines.slice(from, to < 0 ? undefined : to), coin = some.map(() => (R() < 0.5 ? 1 : -1)), best = {};
  const push = (key, t) => { if (t.length < 30) return; const score = tOf(t); if (!best[key] || score > best[key].score) best[key] = { t, score }; };
  PRICES.forEach(({ pair }, c) => {
    const days = [], p = []; let last = null;
    some.forEach((l, i) => { if (!l[c + 1]) return; const q = Number(l[c + 1]); p.push(last === null ? q : p.at(-1) * Math.exp(coin[i] * Math.log(q / last))); last = q; days.push(l[0]); });
    if (days[0] > a) return;
    for (const [name, s] of Object.entries(ONE)) {
      const t = trades(p, days, RULES[name].run(p, s), a, b, 0);
      push(`${name} pairs`, t);
      if (c === k % PRICES.length) for (const f of FILTERS) push(`${name} filters`, t.filter((x) => (!f.side || x.dir === f.side) && f.days & (1 << (new Date(days[x.entry]).getUTCDay() - 1))));
    }
  });
  return Object.fromEntries(Object.entries(best).map(([key, w]) => [key, luck(Float64Array.from(w.t, (x) => x.pnl)).p]));
}
/** The best of 1,196 settings of one Bollinger rule, for the claim that a very long search of one rule makes. */
function dense(k) {
  const [{ days, p }, start] = JOBS[k % JOBS.length], R = random(700000 + k), a = `${start}-01-01`, b = `${start + 10}-01-01`, from = Math.max(1, days.findIndex((x) => x >= a) - 260), end = days.findIndex((x) => x >= b), to = end < 0 ? days.length : end, np = [p[from - 1]], nd = [days[from - 1]];
  for (let i = from; i < to; i++) { const r = Math.log(p[i] / p[i - 1]); np.push(np.at(-1) * Math.exp(R() < 0.5 ? r : -r)); nd.push(days[i]); }
  let win = null;
  for (let n = 5; n <= 50; n++) for (let j = 0; j < 26; j++) { const t = trades(np, nd, RULES.reversion.run(np, [n, 0.5 + 0.1 * j]), a, b, 0); if (t.length < 30) continue; const score = tOf(t); if (!win || score > win.score) win = { t, score }; }
  return win && luck(Float64Array.from(win.t, (x) => x.pnl)).p;
}

if (!isMainThread) {
  const out = [], wide = [], long = [];
  for (let k = workerData.from; k < RUNS; k += workerData.step) { out.push(decade(k)); wide.push(wider(k)); }
  for (let k = workerData.from; k < DENSE; k += workerData.step) long.push(dense(k));
  parentPort.postMessage({ out, wide, long });
} else {
  const step = Math.min(4, availableParallelism());
  const back = await Promise.all(Array.from({ length: step }, (_, from) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { from, step } }); w.on("message", ok); w.on("error", no); }))), rows = back.flatMap((b) => b.out), wide = back.flatMap((b) => b.wide), long = back.flatMap((b) => b.long).filter((x) => x !== null).sort((a, b) => a - b);
  const of = (list, key) => list.map((r) => r[key]).filter((x) => x != null).sort((a, b) => a - b), r3 = (v) => Number(v.toFixed(3));
  /** How often a grid without an edge is called ALIVE, when it is counted by the rule. */
  const fooled = (v, count) => r3(v.filter((x) => bestOf(x, count) < LIMITS.level).length / v.length);
  const worth = (key, list = rows) => { const v = of(list, key); return Object.fromEntries(LEVELS.map((q) => [q, Number((Math.log1p(-q) / Math.log1p(-v[Math.floor(q * v.length)])).toFixed(1))])); };
  const table = Object.entries(RULES).flatMap(([rule, r]) => SIZES.map((n) => ({ rule, label: r.label, settings: Math.min(n, r.grid.length), root: Number(Math.sqrt(Math.min(n, r.grid.length)).toFixed(1)), worth: worth(`${rule} ${n}`), alive: fooled(of(rows, `${rule} ${n}`), separate(Math.min(n, r.grid.length))) })));
  const apart = Object.keys(ONE).flatMap((rule) => [["pairs", 6], ["filters", FILTERS.length]].map(([what, n]) => ({ rule, label: RULES[rule].label, what, count: n, worth: worth(`${rule} ${what}`, wide), alive: fooled(of(wide, `${rule} ${what}`), n), asSettings: fooled(of(wide, `${rule} ${what}`), Math.sqrt(n)) })));
  const EXAMPLE_P = 0.0199336, dense1 = { settings: 1196, runs: long.length, asGood: r3(long.filter((x) => x <= EXAMPLE_P).length / long.length) };
  const total = Object.values(RULES).reduce((s, r) => s + r.grid.length, 0), k = Object.keys(RULES).length;
  const together = { rules: k, settings: total, root: Number(Math.sqrt(total * k).toFixed(1)), worth: worth("together"), alive: fooled(of(rows, "together"), separate(total, k)) };
  const like = rows.map((r) => r["reversion 1000"]).filter((x) => x !== null), example = Number((like.filter((x) => x <= EXAMPLE_P).length / like.length).toFixed(3));
  console.table(table.map((r) => ({ rule: r.label, settings: r.settings, "square root": r.root, "worth at 5%": r.worth[0.05], "at 20%": r.worth[0.2], "at 50%": r.worth[0.5], "called ALIVE": r.alive }))); console.table(apart.map((r) => ({ ...r, worth: Object.values(r.worth).join(" / ") }))); console.log(dense1);
  console.log("together", together, "\nThe best of the 100 Bollinger settings looks as good as the example by luck:", example);
  writeFileSync(new URL("./settings.json", import.meta.url), `${JSON.stringify({ made: "node kill-sheet/settings.mjs", runs: RUNS, table, together, example, apart, dense: dense1 }, null, 1)}\n`);
}
