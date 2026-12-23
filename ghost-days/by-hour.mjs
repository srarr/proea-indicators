// What the study's trades came to, by the hour of entry: how they ended, how far 1 in 3 got, what a quiet or a busy day changes, and the
// average result in R before costs. And the same trade at 14:00 with a tighter and a wider stop.
// The trades are the study's own (stop: a fifth of a usual day's range, target: 2R, flat by midnight UTC, long and short).
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/by-hour.mjs            prints the tables and writes by-hour.json and by-stop.json (about a minute)
//   node ghost-days/by-hour.mjs --check    the same, and compares with the two files instead of writing them
import { readFileSync, writeFileSync } from "node:fs";
import { grade, GRADE, line, moment } from "./ghost.mjs";
import { FROM, HOURS, prices } from "./study.mjs";

export const STOP = 0.2, RATIO = 2, NOON = 14;

/**
 * One trade's result in R, in the study's own distances: percent of the price, so that up and down are equally far. A bar that opens
 * beyond the stop fills there, a target fills at its price, and what reached neither ends at the close.
 */
function result(S, { d, k, side, y, stop = STOP }) {
  const V = moment(S, { d, k, len: S.M - 1 - k }), a = d * S.M + k, risk = stop * V.usual, away = (v) => ((side ? -1 : 1) * (v - S.C[a])) / risk;
  if (y === 0) return RATIO;
  if (y === 2) return away(S.C[a + S.M - 1 - k]);
  for (let i = 1; i < S.M - k; i++) if (Math.min(away(S.H[a + i]), away(S.L[a + i])) <= -1 + 1e-9) return Math.min(-1, away(S.O[a + i]));
  throw new Error("a stop that was never reached");
}

/** How far it went its way before the stop or the close, in R. A bar that touches both counts as the stop, as in the study. */
function reach(S, { d, k, side }) {
  const V = moment(S, { d, k, len: S.M - 1 - k }), a = d * S.M + k, risk = STOP * V.usual, away = (v) => ((side ? -1 : 1) * (v - S.C[a])) / risk; let far = 0;
  for (let i = 1; i < S.M - k; i++) { const [lo, hi] = [away(S.H[a + i]), away(S.L[a + i])].sort((x, y) => x - y); if (lo <= -1 + 1e-9) break; far = Math.max(far, hi); }
  return far;
}

const four = (x) => +x.toFixed(4), mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, share = (a) => [0, 1, 2].map((y) => four(a.filter((r) => r.y === y).length / a.length));
/** The average in R and its 95% margin. Days next to each other are alike, so the margin comes from whole weeks. */
function money(a) { const R = mean(a.map((r) => r.R)), weeks = new Map(); for (const r of a) weeks.set(r.week, (weeks.get(r.week) ?? 0) + r.R - R); return { R: four(R), give: four((1.96 * Math.sqrt([...weeks.values()].reduce((s, v) => s + v * v, 0))) / a.length) }; }

/** { hours, stops }: the trade at every hour, and at 14:00 with each of the study's stops, the target always 2R. */
export function count() {
  const rows = [], sizes = [], at = {};
  for (const m of Object.keys(FROM)) {
    const S = line(prices(m)), from = Math.max(0, S.days.findIndex((t) => t >= Date.parse(FROM[m]))); HOURS.forEach((h) => { at[(h * 60) / S.tf - 1] = h; });
    let g; for (g of grade(S, { most: S.n - from, at: Object.keys(at).map(Number), compare: false }));
    for (const r of g.rows) if (at[r.k] === NOON && GRADE.ratios[r.r] === RATIO) { const stop = GRADE.stops[r.i]; sizes.push({ stop, week: `${m} ${Math.floor(r.d / 7)}`, y: r.y, p: r.p, R: result(S, { ...r, stop }) }); }
    const mine = g.rows.filter((r) => GRADE.stops[r.i] === STOP && GRADE.ratios[r.r] === RATIO);
    for (const k of Object.keys(at)) { // a third of the days each, by how lively the day looked at that minute, before anything came
      const a = mine.filter((r) => r.k === +k), by = a.map((r) => r.lively).sort((x, y) => x - y), cut = [1, 2].map((i) => by[Math.floor((i * by.length) / 3)]);
      for (const r of a) rows.push({ hour: at[r.k], week: `${m} ${Math.floor(r.d / 7)}`, y: r.y, p: r.p, R: result(S, r), far: reach(S, r), day: r.lively < cut[0] ? "quiet" : r.lively < cut[1] ? "middle" : "busy" });
    }
  }
  const hours = HOURS.map((hour) => {
    const a = rows.filter((r) => r.hour === hour), { R, give } = money(a);
    const third = a.map((r) => r.far).sort((x, y) => x - y)[Math.floor((2 * a.length) / 3)], on = (n) => { const b = a.filter((r) => r.day === n); return { came: share(b), said: [0, 1, 2].map((c) => four(mean(b.map((r) => r.p[c])))) }; };
    return { hour, trades: a.length, ended: share(a), third: four(third), quiet: on("quiet"), middle: on("middle"), busy: on("busy"), R, give, neither: four(mean(a.filter((r) => r.y === 2).map((r) => r.R))) };
  });
  return { hours, stops: GRADE.stops.map((stop) => { const a = sizes.filter((r) => r.stop === stop); return { stop, trades: a.length, ended: share(a), said: [0, 1, 2].map((c) => four(mean(a.map((r) => r.p[c])))), ...money(a) }; }) };
}

if (process.argv[1]?.endsWith("by-hour.mjs")) {
  const { hours: t, stops } = count(), files = [["by-hour.json", t], ["by-stop.json", stops]].map(([name, v]) => [name, new URL(name, import.meta.url), `${JSON.stringify(v, null, 1)}\n`]), in100 = (x) => String(Math.round(100 * x)).padStart(3);
  console.log("entered  target  stop  neither   1 in 3 gets   target on quiet days (said)   on busy days (said)   average R, before costs");
  for (const x of t) console.log(`${String(x.hour).padStart(2, "0")}:00     ${x.ended.map(in100).join("    ")}      ${x.third.toFixed(2)}R        ${[x.quiet, x.busy].map((v) => `${in100(v.came[0])} (${in100(v.said[0]).trim()})`).join("                   ")}               ${x.R.toFixed(3)} ± ${x.give.toFixed(3)}`);
  console.log("\nat 14:00, stop of a usual day's range  target  stop  neither   average R, before costs");
  for (const x of stops) console.log(`${String(x.stop).padEnd(36)} ${x.ended.map(in100).join("    ")}      ${x.R.toFixed(3)} ± ${x.give.toFixed(3)}`);
  for (const [name, file, out] of files) if (!process.argv.includes("--check")) writeFileSync(file, out); else { const same = readFileSync(file, "utf8") === out; console.log(same ? `${name} is the same, every number.` : `${name} is out of date: run node ghost-days/by-hour.mjs`); if (!same) process.exitCode = 1; }
}
