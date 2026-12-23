// Ghost Days: is today's price, high and low enough, when the file is some days old?
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/by-hand.mjs            takes the study's days, forgets every bar of the day but its range, and writes by-hand.json
//   node ghost-days/by-hand.mjs --check    the same, and compares with by-hand.json instead of writing it
//
// Every fourth held-back day of the study, at its six hours, with its nine kinds of trade. Three ways to ask, all graded on what came:
//   bars    the file holds today up to this minute
//   typed   it ends at the last close, and today is typed: price, high, low
//   old     the same, but the file ends ten trading days ago
import { readFileSync, writeFileSync } from "node:fs";
import { byHand } from "./desk.mjs";
import { GRADE, line, moment, ticket, timeOf } from "./ghost.mjs";
import { FROM, HOURS, prices, week } from "./study.mjs";

const WAYS = ["bars", "typed", "old"], STEP = 4, OLD = 10, err = (p, y) => p.reduce((s, v, c) => s + (v - (y === c ? 1 : 0)) ** 2, 0);
/** What came: 0 target first, 1 stop first, 2 neither. A bar that touches both counts as the stop. */
function came(S, a, len, up, down, long) { const c = S.C[a]; for (let i = a + 1; i <= a + len; i++) { const hi = S.H[i] - c, lo = c - S.L[i]; if ((long ? lo : hi) >= down) return 1; if ((long ? hi : lo) >= up) return 0; } return 2; }
/** The file as it was when day d began, or `ago` trading days before. */
const until = (S, d) => ({ ...S, n: d, last: { d: d - 1, k: S.M - 1 } });
export function check(market, { step = STEP } = {}) {
  const S = line(prices(market)), first = Math.max(140, S.days.findIndex((t) => t >= Date.parse(FROM[market]))), rows = []; let days = 0, apart = 0;
  for (let d = first; d < S.n - 1; d += step) {
    days++;
    for (const hour of HOURS) {
      const k = (hour * 60) / S.tf - 1, a = d * S.M, now = moment(S, { d, k, len: S.M - 1 - k }), price = now.price; let h = -Infinity, l = Infinity; for (let j = a; j <= a + k; j++) { h = Math.max(h, S.H[j]); l = Math.min(l, S.L[j]); }
      const typed = { price, high: Math.exp(h), low: Math.exp(l), k, start: timeOf(S, d, 0), row: d }, at = { d: undefined, k: undefined, len: S.M - 1 - k };
      const V = { bars: now, typed: moment(byHand(until(S, d), typed), at), old: moment(byHand(until(S, d - OLD), typed), at) };
      for (const part of GRADE.stops) for (const ratio of GRADE.ratios) for (const side of ["long", "short"]) {
        const stop = part * now.usual * price, target = ratio * stop, long = side === "long", up = Math.abs(Math.log(1 + ((long ? 1 : -1) * target) / price)), down = Math.abs(Math.log(1 - ((long ? 1 : -1) * stop) / price));
        const r = { d, y: came(S, a + k, S.M - 1 - k, up, down, long), lively: now.lively - 2 * Math.log(now.usual) }; for (const w of WAYS) { const T = ticket(V[w], { side, stop, target }); r[w] = [T.target, T.stop, T.neither]; } apart += Math.max(...[0, 1, 2].map((c) => Math.abs(r.typed[c] - r.bars[c]))); rows.push(r);
      }
    }
  }
  const mean = (a, f) => a.reduce((s, r) => s + f(r), 0) / a.length, by = [...rows].sort((a, b) => a.lively - b.lively), cut = Math.floor(rows.length / 3), part = [by.slice(0, cut), by.slice(cut, 2 * cut), by.slice(2 * cut)];
  return {
    days, forecasts: rows.length, apart: apart / rows.length, // how far the typed odds lie from those with every bar, on average: the largest of the three
    error: Object.fromEntries(WAYS.map((w) => [w, mean(rows, (r) => err(r[w], r.y))])),
    worse: Object.fromEntries(["typed", "old"].map((w) => [w, week(rows, (r) => err(r[w], r.y) - err(r.bars, r.y))])),
    worst: Object.fromEntries(WAYS.map((w) => [w, Math.max(...part.flatMap((a) => [0, 1, 2].map((c) => Math.abs(mean(a, (r) => r[w][c] - (r.y === c ? 1 : 0))))))])),
  };
}
if (process.argv[1]?.endsWith("by-hand.mjs")) {
  const all = JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(FROM).map((m) => [m, check(m)])), (k, v) => (typeof v === "number" && !Number.isInteger(v) ? +v.toPrecision(4) : v))), file = new URL("by-hand.json", import.meta.url), text = `${JSON.stringify(all, null, 1)}\n`;
  for (const [m, r] of Object.entries(all)) { console.log(`\n${m.toUpperCase()}  ${r.days} days, ${r.forecasts} forecasts. Typed odds lie ${(100 * r.apart).toFixed(1)} points from those with every bar`); for (const w of WAYS) console.log(`  ${w.padEnd(6)} error ${r.error[w].toFixed(4)}   largest miss ${(100 * r.worst[w]).toFixed(1)}${r.worse[w] ? `   against every bar ${r.worse[w].is > 0 ? "+" : ""}${r.worse[w].is.toFixed(4)} ±${r.worse[w].give.toFixed(4)}` : ""}`); }
  if (process.argv[2] === "--check") { const same = readFileSync(file, "utf8") === text; console.log(same ? "\nby-hand.json is the same, every number." : "\nby-hand.json is DIFFERENT."); process.exitCode = same ? 0 : 1; } else writeFileSync(file, text);
}
