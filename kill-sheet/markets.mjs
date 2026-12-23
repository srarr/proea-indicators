// What a rising market, and many trades at the same time, do to the stamp: how often ALIVE goes to a strategy that knows
// nothing, and how many real edges are still found.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/markets.mjs            prints the table and writes markets.json (about a minute on four cores)
//   node kill-sheet/markets.mjs --check    runs a tenth of it and fails when a rate has moved away from markets.json
//
// Every price here is made up, so the truth is known. A coin says when to buy and for how long. Without an edge it knows
// nothing about the days it holds. With one, those days pay a little more, by as much as a z-test finds 80% of the time.
// `alone` is the luck test on the trades as they stand. `stamp` is what the sheet says: that test, and the stricter one.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { LIMITS, killSheet, random, tail, vitals } from "./kill-sheet.mjs";

const OUT = new URL("./markets.json", import.meta.url), DAY = 864e5, RUNS = 1200;
const like = (year, swing) => ({ mu: Math.log1p(year) / 252, sd: swing / Math.sqrt(252) });
const STOCKS = like(0.09, 0.18), GOLD = like(0.09, 0.16), COIN = like(0.5, 0.65), FLAT = { mu: 0, sd: 0.012 };
/** `hold` and `gap` are the average days in and out of the market, `edge` what a day in the market pays, in its own swings. `per`: that many trades in one stock, then another one. `calls`: each trade buys a 60-day call at the price of that day instead of the stock. */
export const CASES = {
  flat: { label: "A market that goes nowhere", ...FLAT },
  stocks: { label: "Rises 9% a year, like a stock index", ...STOCKS, years: 15 },
  often: { label: "The same, holding five days in six", ...STOCKS, years: 15, hold: 17, gap: 3 },
  gold: { label: "Rises 9% a year, like gold", ...GOLD, years: 15 },
  crypto: { label: "Rises 50% a year, like bitcoin", ...COIN, years: 8, hold: 6, gap: 6 },
  sides: { label: "Rises 9% a year, long and short", ...STOCKS, years: 15, both: true },
  basket: { label: "Ten stocks at once, going nowhere", ...FLAT, sd: 0.016, years: 4, hold: 5, gap: 5, many: 10 },
  risers: { label: "Ten stocks at once, rising 9% a year", ...like(0.09, 0.25), years: 4, hold: 5, gap: 5, many: 10 },
  edgeSides: { label: "Long and short", ...FLAT, both: true, edge: 0.072, real: true },
  edgeSeldom: { label: "Holds one day in five", ...FLAT, hold: 5, gap: 20, edge: 0.112, real: true },
  edgeHalf: { label: "Holds half of the time", ...FLAT, edge: 0.072, real: true },
  edgeOften: { label: "Holds five days in six", ...FLAT, hold: 17, gap: 3, edge: 0.056, real: true },
  edgeBasket: { label: "Ten stocks at once", ...FLAT, sd: 0.016, years: 4, hold: 5, gap: 5, many: 10, edge: 0.055, real: true },
  // the second case with other names, or with options in the place of the stock. `open` ones are ways through that nothing stops yet
  once: { label: "Rises 9% a year, each stock traded once", ...STOCKS, years: 15, per: 1, open: true },
  five: { label: "Rises 9% a year, each stock traded five times", ...STOCKS, years: 15, per: 5, times: 4 }, // four times the runs: five trades are the fewest that the sheet compares, so this row has to be exact
  calls: { label: "Rises 9% a year, bought with call options", ...STOCKS, years: 15, calls: true, open: true },
};

/** What a call with `left` days to go is worth at a fair price: Black and Scholes, without interest, so nobody pays for the rise. */
const call = (at, strike, left, sd) => { const v = sd * Math.sqrt(left), d = Math.log(at / strike) / v + v / 2; return at * tail(-d) - strike * tail(v - d); };
/** One made-up history: prices of `many` markets that share half of their swings, and the coin's trades on them. */
export function trades({ mu, sd, years = 10, hold = 10, gap = 10, both = false, many = 1, per = 0, calls = false, edge = 0 }, R) {
  const N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), days = 252 * years, plans = [], side = Array.from({ length: many }, () => new Int8Array(days + 1));
  for (let m = 0; m < many; m++) for (let i = 1 + Math.floor(R() * gap * 2); i < days;) {
    const out = Math.min(days, i + 1 + Math.floor(R() * hold * 2)), dir = both && R() < 0.5 ? -1 : 1;
    side[m].fill(dir, i + 1, out + 1); plans.push({ m, i, out, dir }); i = out + 1 + Math.floor(R() * gap * 2);
  }
  const price = Array.from({ length: many }, () => [100]);
  for (let d = 1; d <= days; d++) { const all = N(); for (let m = 0; m < many; m++) price[m].push(price[m][d - 1] * Math.exp(mu - sd * sd / 2 + edge * sd * side[m][d] + sd * (many > 1 ? Math.SQRT1_2 * (all + N()) : all))); }
  const list = plans.map(({ m, i, out, dir }, k) => { const at = price[m][i], qty = 10000 / at, [a, b] = calls ? [call(at, at, 60 / 1.4, sd), call(price[m][out], at, 60 / 1.4 - (out - i), sd)] : [at, price[m][out]]; return { entry: i * DAY * 1.4, exit: out * DAY * 1.4, in: a, out: b, dir, qty, pnl: dir * qty * (b - a), sym: per ? `S${Math.floor(k / per)}` : many > 1 ? `S${m}` : null, ...(calls ? { option: true } : {}) }; });
  return { source: "other", currency: "USD", warnings: [], capital: null, trades: list.sort((p, q) => p.exit - q.exit) };
}

if (!isMainThread) {
  const { runs, part, parts } = workerData, got = {};
  Object.entries(CASES).forEach(([name, how], c) => {
    const g = (got[name] = { n: 0, alone: 0, stamp: 0, trades: 0 });
    for (let r = part; r < runs * (how.times ?? 1); r += parts) {
      const s = killSheet(trades(how, random(1e6 * (c + 1) + r)), { paths: 20, size: "money" });
      g.n++; g.trades += s.trades; g.alone += s.alive && s.luck.p !== null && s.luck.p < LIMITS.level ? 1 : 0; g.stamp += s.alive && vitals(s).state === "alive" ? 1 : 0;
    }
  });
  parentPort.postMessage(got);
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/").split("/").at(-1))) {
  const check = process.argv.includes("--check"), runs = check ? RUNS / 10 : RUNS, parts = Math.max(1, Math.min(8, availableParallelism()));
  const done = await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((yes, no) => new Worker(new URL(import.meta.url), { workerData: { runs, part, parts } }).on("message", yes).on("error", no))));
  const share = (v) => Math.round(1000 * v) / 1000, rates = {};
  for (const [name, { label, real, times }] of Object.entries(CASES)) {
    const all = { n: 0, alone: 0, stamp: 0, trades: 0 };
    for (const d of done) for (const k of Object.keys(all)) all[k] += d[name][k];
    rates[name] = { label, real: !!real, ...(times ? { runs: all.n } : {}), trades: Math.round(all.trades / all.n), alone: share(all.alone / all.n), stamp: share(all.stamp / all.n) };
    console.log(`${real ? "real edge" : "knows nothing"}  ${label.padEnd(45)} ${String(rates[name].trades).padStart(4)} trades   test alone ${(100 * rates[name].alone).toFixed(1).padStart(5)}%   stamp ${(100 * rates[name].stamp).toFixed(1).padStart(5)}%`);
  }
  if (check) {
    const was = JSON.parse(readFileSync(OUT, "utf8")).rates;
    // four standard errors of a share from this many runs, and a floor for shares near nothing
    const off = Object.keys(CASES).filter((k) => ["alone", "stamp"].some((w) => Math.abs(rates[k][w] - was[k][w]) > 4 * Math.sqrt(Math.max(0.02, was[k][w] * (1 - was[k][w])) / runs)));
    if (off.length) { console.error(`Moved away from markets.json: ${off.join(", ")}`); process.exit(1); }
    console.log("Agrees with markets.json.");
  } else writeFileSync(OUT, `${JSON.stringify({ runs, level: LIMITS.level, rates }, null, 1).replace(/\{\s+"label"[^}]*\}/g, (m) => m.replace(/\n\s*/g, " "))}\n`);
}
