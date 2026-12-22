// What the study's trades came to, by the hour of entry: how they ended, and the average result in R before costs.
// The trades are the study's own (stop: a fifth of a usual day's range, target: 2R, flat by midnight UTC, long and short).
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/by-hour.mjs            prints the table and writes by-hour.json (about 40 seconds)
//   node ghost-days/by-hour.mjs --check    the same, and compares with by-hour.json instead of writing it
import { readFileSync, writeFileSync } from "node:fs";
import { grade, GRADE, line, moment } from "./ghost.mjs";
import { FROM, HOURS, prices } from "./study.mjs";

export const STOP = 0.2, RATIO = 2;

/**
 * One trade's result in R, in the study's own distances: percent of the price, so that up and down are equally far. A bar that opens
 * beyond the stop fills there, a target fills at its price, and what reached neither ends at the close.
 */
function result(S, { d, k, side, y }) {
  const V = moment(S, { d, k, len: S.M - 1 - k }), a = d * S.M + k, risk = STOP * V.usual, away = (v) => ((side ? -1 : 1) * (v - S.C[a])) / risk;
  if (y === 0) return RATIO;
  if (y === 2) return away(S.C[a + S.M - 1 - k]);
  for (let i = 1; i < S.M - k; i++) if (Math.min(away(S.H[a + i]), away(S.L[a + i])) <= -1 + 1e-9) return Math.min(-1, away(S.O[a + i]));
  throw new Error("a stop that was never reached");
}

export function byHour() {
  const rows = [], at = {};
  for (const m of Object.keys(FROM)) {
    const S = line(prices(m)), from = Math.max(0, S.days.findIndex((t) => t >= Date.parse(FROM[m]))); HOURS.forEach((h) => { at[(h * 60) / S.tf - 1] = h; });
    let g; for (g of grade(S, { most: S.n - from, at: Object.keys(at).map(Number), compare: false }));
    for (const r of g.rows) if (GRADE.stops[r.i] === STOP && GRADE.ratios[r.r] === RATIO) rows.push({ hour: at[r.k], week: `${m} ${Math.floor(r.d / 7)}`, y: r.y, R: result(S, r) });
  }
  const four = (x) => +x.toFixed(4), mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  return HOURS.map((hour) => {
    const a = rows.filter((r) => r.hour === hour), R = mean(a.map((r) => r.R)), weeks = new Map(); for (const r of a) weeks.set(r.week, (weeks.get(r.week) ?? 0) + r.R - R); // days next to each other are alike, so the margin comes from whole weeks
    return { hour, trades: a.length, ended: [0, 1, 2].map((y) => four(a.filter((r) => r.y === y).length / a.length)), R: four(R), give: four((1.96 * Math.sqrt([...weeks.values()].reduce((s, v) => s + v * v, 0))) / a.length), neither: four(mean(a.filter((r) => r.y === 2).map((r) => r.R))) };
  });
}

if (process.argv[1]?.endsWith("by-hour.mjs")) {
  const file = new URL("by-hour.json", import.meta.url), t = byHour(), out = `${JSON.stringify(t, null, 1)}\n`, in100 = (x) => String(Math.round(100 * x)).padStart(3);
  console.log("entered  target  stop  neither  average R, before costs"); for (const x of t) console.log(`${String(x.hour).padStart(2, "0")}:00     ${x.ended.map(in100).join("    ")}     ${x.R.toFixed(3)} ± ${x.give.toFixed(3)}`);
  if (!process.argv.includes("--check")) writeFileSync(file, out); else { const same = readFileSync(file, "utf8") === out; console.log(same ? "by-hour.json is the same, every number." : "by-hour.json is out of date: run node ghost-days/by-hour.mjs"); process.exitCode = same ? 0 : 1; }
}
