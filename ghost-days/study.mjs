// Ghost Days' study: were the odds right? Three markets, prices read from the public chain, every forecast graded.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/study.mjs            the whole study: prints the tables and writes study.json (about five minutes)
//   node ghost-days/study.mjs --check    the same, and compares with study.json instead of writing it
//   node ghost-days/study.mjs eth 2024-01-01   one market from one day
//
// The settings were fixed on ETH before 2024. Then this ran once, on days no setting had seen: ETH from 2024, all of BTC and
// all of ARB. PREREG.md is the plan that was written before.
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";
import { grade, GRADE, line, usualRange } from "./ghost.mjs";
import { unpack } from "./chain.mjs";

export const HOURS = [2, 6, 10, 14, 18, 21];
export const FROM = { eth: "2024-01-01", btc: "2000-01-01", arb: "2000-01-01" };
export const prices = (market, join = 1) => ({ ...unpack(gunzipSync(readFileSync(new URL(`data/${market}.bin.gz`, import.meta.url))), { join }), name: market });
/** Grade one market. `since` is the first day that is graded; days before it only teach. */
export function run(market, { since = "2000-01-01", until = "2100-01-01", replays = 1000, join = 1 } = {}) {
  const set = prices(market, join); set.bars = set.bars.filter((b) => b.t < Date.parse(until));
  const S = line(set), from = Math.max(0, S.days.findIndex((t) => t >= Date.parse(since))), at = HOURS.map((h) => (h * 60) / S.tf - 1);
  let g; for (g of grade(S, { most: S.n - from, replays, at, also: (V) => Float64Array.from(V.past, (j) => V.usual / usualRange(S, j)) }));
  return { S, g };
}
const err = (p, y) => p.reduce((s, v, c) => s + (v - (y === c ? 1 : 0)) ** 2, 0);
/** A mean with its 95% error, from whole weeks. */
export function week(rows, f) { const m = new Map(); for (const r of rows) { const w = Math.floor(r.d / 7), z = m.get(w) ?? [0, 0]; z[0] += f(r); z[1]++; m.set(w, z); } const v = [...m.values()], n = rows.length, is = v.reduce((s, z) => s + z[0], 0) / n; return { is, give: (1.96 * Math.sqrt(v.reduce((s, z) => s + (z[0] - is * z[1]) ** 2, 0))) / n }; }
export function report({ S, g }) {
  const R = g.rows, ds = R.map((r) => r.d), lo = ds.reduce((a, b) => Math.min(a, b), 1e9), hi = ds.reduce((a, b) => Math.max(a, b), 0), mid = (lo + hi) / 2, day = (d) => new Date(S.days[d]).toISOString().slice(0, 10), h1 = R.filter((r) => r.d <= mid), h2 = R.filter((r) => r.d > mid);
  const mean = (f, a = R) => a.reduce((s, r) => s + f(r), 0) / a.length, clock = (r) => { const R0 = [1, 2, 3][r.r]; return [1 / (1 + R0), R0 / (1 + R0), 0]; };
  const vs = (a) => ({ shuffled: week(a, (r) => err(r.p, r.y) - err(r.q, r.y)), plain: week(a, (r) => err(r.p, r.y) - err(r.x, r.y)) });
  return {
    from: day(lo), to: day(hi), days: g.days, forecasts: R.length,
    error: { ghosts: mean((r) => err(r.p, r.y)), shuffled: mean((r) => err(r.q, r.y)), plainDays: mean((r) => err(r.x, r.y)), noClock: mean((r) => err(clock(r), r.y)) },
    all: vs(R), firstHalf: vs(h1), secondHalf: vs(h2), quiet: g.quiet, middle: g.middle, busy: g.busy, total: g.all, steps: g.steps,
    byHour: [...new Set(R.map((r) => r.k))].map((k) => { const a = R.filter((r) => r.k === k), t = (key) => [0, 1, 2].map((c) => mean((r) => (key === "y" ? +(r.y === c) : r[key][c]), a)); return { hour: ((k + 1) * S.tf) / 60, happened: t("y"), said: t("p"), shuffled: t("q") }; }),
    // each kind of trade by the hour it is entered: [target, stop, neither] in parts of one, and the 95% error of the target
    byEntry: GRADE.stops.flatMap((stop, i) => GRADE.ratios.flatMap((ratio, j) => [...new Set(R.map((r) => r.k))].map((k) => { const a = R.filter((r) => r.k === k && r.i === i && r.r === j), t = (key) => [0, 1, 2].map((c) => mean((r) => (key === "y" ? +(r.y === c) : r[key][c]), a)); return { hour: ((k + 1) * S.tf) / 60, stop, ratio, trades: a.length, happened: t("y"), said: t("p"), shuffled: t("q"), give: week(a, (r) => +(r.y === 0)).give }; }))),
    worstMiss: Math.max(...["quiet", "middle", "busy"].flatMap((n) => [0, 1, 2].map((c) => Math.abs(g[n].said[c] - g[n].happened[c])))), worstMissShuffled: Math.max(...["quiet", "middle", "busy"].flatMap((n) => [0, 1, 2].map((c) => Math.abs(g[n].shuffled[c] - g[n].happened[c])))),
  };
}
const three = (a) => a.map((x) => (100 * x).toFixed(1).padStart(5)).join(" "), pm = (z) => `${z.is > 0 ? "+" : ""}${z.is.toFixed(4)} ±${z.give.toFixed(4)}`;
export function print(name, r) {
  console.log(`\n${name}  ${r.from} to ${r.to}: ${r.days} days, ${r.forecasts} forecasts`);
  console.log(`  error  ghosts ${r.error.ghosts.toFixed(4)}  whole days by usual range ${r.error.plainDays.toFixed(4)}  shuffled candles ${r.error.shuffled.toFixed(4)}  no clock ${r.error.noClock.toFixed(4)}`);
  for (const [n, k] of [["all", "all"], ["1st half", "firstHalf"], ["2nd half", "secondHalf"]]) console.log(`  ghosts minus shuffled, ${n.padEnd(9)} ${pm(r[k].shuffled)}   minus plain days ${pm(r[k].plain)}`);
  for (const n of ["quiet", "middle", "busy", "total"]) console.log(`  ${n.padEnd(7)} happened ${three(r[n].happened)}   ghosts said ${three(r[n].said)}   shuffled said ${three(r[n].shuffled)}`);
  console.log(`  largest miss in quiet, middle or busy days: ghosts ${(100 * r.worstMiss).toFixed(1)}, shuffled ${(100 * r.worstMissShuffled).toFixed(1)} points`);
  console.log(`  said -> happened (target): ${r.steps.map((s) => `${(100 * s.said).toFixed(0)}->${(100 * s.happened).toFixed(0)}`).join("  ")}`);
}
const short = (r) => JSON.parse(JSON.stringify(r, (k, v) => (typeof v === "number" && !Number.isInteger(v) ? +v.toPrecision(5) : v)));
/** One table over all markets: a stop of 0.2 of a usual day and a target of 2R, by the hour of entry (UTC). */
export function byHour(all, stop = 0.2, ratio = 2) {
  return HOURS.map((hour) => { const a = Object.values(all).map((r) => r.byEntry.find((x) => x.hour === hour && x.stop === stop && x.ratio === ratio)), n = a.reduce((s, x) => s + x.trades, 0), t = (key) => [0, 1, 2].map((c) => a.reduce((s, x) => s + x[key][c] * x.trades, 0) / n); return { hour, trades: n, happened: t("happened"), said: t("said"), shuffled: t("shuffled") }; });
}
const in100 = (x) => Math.round(100 * x), last = (r) => `${r.from.slice(0, 4)} to ${r.to.slice(0, 4)}`;
/** The README's tables, made from study.json. test.mjs checks that the README holds them word for word. */
export function tables(all) {
  const M = Object.entries(all).map(([m, r]) => [m.toUpperCase(), r]);
  return {
    hours: ["| Entered at (UTC) | Textbook | Target first | The ghosts had said | Shuffled candles said | Neither by the close |", "|---|--:|--:|--:|--:|--:|", ...byHour(all).map((x) => `| ${String(x.hour).padStart(2, "0")}:00 | 33 | **${in100(x.happened[0])}** | ${in100(x.said[0])} | ${in100(x.shuffled[0])} | ${in100(x.happened[2])} |`)].join("\n"),
    exam: ["| | " + M.map(([m, r]) => `${m}, ${last(r)}`).join(" | ") + " |", "|---|" + M.map(() => "--:|").join(""), `| How much | ${M.map(([, r]) => `${r.days.toLocaleString("en-US")} days, ${r.forecasts.toLocaleString("en-US")} forecasts`).join(" | ")} |`, `| Largest miss of the ghosts, in points | ${M.map(([, r]) => `**${(100 * r.worstMiss).toFixed(1)}**`).join(" | ")} |`, `| Largest miss of shuffled candles | ${M.map(([, r]) => (100 * r.worstMissShuffled).toFixed(1)).join(" | ")} |`, `| Quiet days: neither came, in 100 | ${M.map(([, r]) => `**${in100(r.quiet.happened[2])}**`).join(" | ")} |`, `| The ghosts had said | ${M.map(([, r]) => in100(r.quiet.said[2])).join(" | ")} |`, `| Shuffled candles had said | ${M.map(([, r]) => in100(r.quiet.shuffled[2])).join(" | ")} |`, `| Error of the ghosts (Brier, lower is better) | ${M.map(([, r]) => r.error.ghosts.toFixed(3)).join(" | ")} |`, `| Error of shuffled candles | ${M.map(([, r]) => r.error.shuffled.toFixed(3)).join(" | ")} |`, `| Difference, with its 95% margin | ${M.map(([, r]) => `${r.all.shuffled.is.toFixed(3).replace("-", "−")} ± ${r.all.shuffled.give.toFixed(3)}`).join(" | ")} |`].join("\n"),
  };
}
if (process.argv[1]?.endsWith("study.mjs")) {
  const [, me, one, since, until] = process.argv, check = one === "--check";
  if (one === "--json") process.stdout.write(JSON.stringify(short(report(run(since, { since: FROM[since] })))));
  else if (one && !check) print(one.toUpperCase(), report(run(one, { since: since ?? FROM[one], until })));
  else {
    const all = Object.fromEntries(await Promise.all(Object.keys(FROM).map(async (m) => [m, JSON.parse((await promisify(execFile)(process.execPath, ["--max-old-space-size=4000", fileURLToPath(import.meta.url), "--json", m], { maxBuffer: 1e8 })).stdout)]))), file = new URL("study.json", import.meta.url), text = `${JSON.stringify(all, null, 1)}\n`;
    for (const m of Object.keys(all)) print(m.toUpperCase(), all[m]);
    console.log("\nA target of 2R, stop 0.2 of a usual day, all three markets, by the hour of entry (UTC). In 100: target, stop, neither"); for (const x of byHour(all)) console.log(`  ${String(x.hour).padStart(2, "0")}:00  happened ${three(x.happened)}   ghosts said ${three(x.said)}   shuffled said ${three(x.shuffled)}   ${x.trades} trades`);
    if (check) { const same = readFileSync(file, "utf8") === text; console.log(same ? "\nstudy.json is the same, every number." : "\nstudy.json is DIFFERENT."); process.exitCode = same ? 0 : 1; } else writeFileSync(file, text);
  }
}
