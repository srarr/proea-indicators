// Writes the example: the best of 100 settings on ten years of the Australian dollar, and the five years after.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/demo.mjs     writes example/*.csv in the shape of a TradingView "List of trades" export
//
// It is one of the 115 picks of real-prices.mjs, chosen to show the case that fools people: it looks real on its own
// (p = 2%) and luck explains it once the 100 tries are counted.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { RULES, trades } from "./real-prices.mjs";

const SIZE = 100000, SETTING = [15, 1.5], PAIR = "AUDUSD";
const [head, ...lines] = readFileSync(new URL("../overlap/data/h10-daily.csv", import.meta.url), "utf8").trim().split("\n").map((l) => l.split(","));
const rows = lines.filter((l) => l[head.indexOf(PAIR)]), days = rows.map((l) => l[0]), p = rows.map((l) => Number(l[head.indexOf(PAIR)]));
const pos = RULES.reversion.run(p, SETTING);
export function csv(from, to) {
  let cum = 0;
  const out = ["Trade #,Type,Date and time,Signal,Price USD,Position size (qty),Net P&L USD,Net P&L %,Cumulative P&L USD,Cumulative P&L %"];
  trades(p, days, pos, from, to).forEach((t, i) => {
    const pnl = Math.round(t.pnl * SIZE * 100) / 100, qty = Math.round(SIZE / t.in), side = t.dir > 0 ? "long" : "short", pct = (100 * t.pnl).toFixed(2);
    cum += pnl;
    out.push(`${i + 1},Exit ${side},${days[t.exit]} 12:00,Average,${t.out.toFixed(4)},${qty},${pnl.toFixed(2)},${pct},${cum.toFixed(2)},${(cum / SIZE * 100).toFixed(2)}`,
      `${i + 1},Entry ${side},${days[t.entry]} 12:00,${t.dir > 0 ? "Below band" : "Above band"},${t.in.toFixed(4)},${qty},${pnl.toFixed(2)},${pct},${cum.toFixed(2)},${(cum / SIZE * 100).toFixed(2)}`);
  });
  return `${out.join("\n")}\n`;
}
if (process.argv[1]?.endsWith("demo.mjs")) {
  mkdirSync(new URL("./example/", import.meta.url), { recursive: true });
  writeFileSync(new URL("./example/aud-usd-best-of-100.csv", import.meta.url), csv("1990-01-01", "2000-01-01"));
  writeFileSync(new URL("./example/aud-usd-the-next-five-years.csv", import.meta.url), csv("2000-01-01", "2005-01-01"));
}
