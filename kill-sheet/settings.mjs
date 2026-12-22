// How many separate tries is a grid of settings worth? The measurement behind separate() in kill-sheet.mjs.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/settings.mjs      prints the table and writes settings.json (about a minute and a half, four cores)
//
// Real daily moves of six dollar pairs, each turned up or down by a coin: the same wild and calm days, and no edge to
// find. Every setting of a textbook rule trades them for ten years, and the best one is kept. How small is its luck
// number? If the best of 100 settings is below 5% as often as the best of 10 unrelated strategies, the grid was worth 10.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { luck, random } from "./kill-sheet.mjs";
import { RULES, trades } from "./real-prices.mjs";

const RUNS = 3600, SIZES = [10, 20, 50, 1000], STARTS = [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010], LEVELS = [0.05, 0.2, 0.5];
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
    const all = rule.grid.map((s) => { const t = trades(np, nd, rule.run(np, s), a, b); return t.length < 30 ? null : { t, score: tOf(t) }; });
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

if (!isMainThread) {
  const out = [];
  for (let k = workerData.from; k < RUNS; k += workerData.step) out.push(decade(k));
  parentPort.postMessage(out);
} else {
  const step = Math.min(4, availableParallelism());
  const rows = (await Promise.all(Array.from({ length: step }, (_, from) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { from, step } }); w.on("message", ok); w.on("error", no); })))).flat();
  const worth = (key) => { const v = rows.map((r) => r[key]).filter((x) => x !== null).sort((a, b) => a - b); return Object.fromEntries(LEVELS.map((q) => [q, Number((Math.log1p(-q) / Math.log1p(-v[Math.floor(q * v.length)])).toFixed(1))])); };
  const table = Object.entries(RULES).flatMap(([rule, r]) => SIZES.map((n) => ({ rule, label: r.label, settings: Math.min(n, r.grid.length), root: Number(Math.sqrt(Math.min(n, r.grid.length)).toFixed(1)), worth: worth(`${rule} ${n}`) })));
  const total = Object.values(RULES).reduce((s, r) => s + r.grid.length, 0), k = Object.keys(RULES).length;
  const together = { rules: k, settings: total, root: Number(Math.sqrt(total * k).toFixed(1)), worth: worth("together") };
  const like = rows.map((r) => r["reversion 1000"]).filter((x) => x !== null), example = Number((like.filter((x) => x <= 0.0199336).length / like.length).toFixed(3));
  console.table(table.map((r) => ({ rule: r.label, settings: r.settings, "square root": r.root, "worth at 5%": r.worth[0.05], "at 20%": r.worth[0.2], "at 50%": r.worth[0.5] })));
  console.log("together", together, "\nThe best of the 100 Bollinger settings looks as good as the example by luck:", example);
  writeFileSync(new URL("./settings.json", import.meta.url), `${JSON.stringify({ made: "node kill-sheet/settings.mjs", runs: RUNS, table, together, example }, null, 1)}\n`);
}
