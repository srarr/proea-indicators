// Ghost Days' harder exam: would something simpler do as well, once it also knows how lively today is?
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/rivals.mjs            grades both rivals on the study's days and writes rivals.json (some minutes)
//   node ghost-days/rivals.mjs --check    the same, and compares with rivals.json instead of writing it
//
// This was not in the plan (PREREG.md). It came after the first result: shuffled candles know nothing about today, so beating
// them says little about whole days. Both rivals here get the ghosts' own forecast of how lively the rest of the day is.
//   shuffled, scaled   every candle is stretched like the ghost of its day, then the candles are shuffled as before
//   formula            a random walk with no memory whose size is that forecast: the textbook answer for two lines and a clock
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { grade, GRADE, line } from "./ghost.mjs";
import { FROM, HOURS, prices, week } from "./study.mjs";

const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A random walk that starts at 0 and has the variance `v` by the end: how often it touches +up first, -down first, or neither. */
export function formula(up, down, v) {
  const L = up + down, never = up / L, first = down / L; let lateUp = 0, lateDown = 0;
  for (let n = 1; n < 400; n++) { const w = Math.exp((-n * n * Math.PI * Math.PI * v) / (2 * L * L)); if (w < 1e-12) break; const a = (2 / (n * Math.PI)) * w; lateDown += a * Math.sin((n * Math.PI * down) / L); lateUp += a * Math.sin((n * Math.PI * up) / L); }
  const win = Math.max(0, first - lateUp), lose = Math.max(0, never - lateDown); return [win, lose, Math.max(0, 1 - win - lose)];
}
/** Shuffled candles, each stretched as much as the ghost of the day it came from. */
export function scaled(V, stops, ratios, { replays = 1000, days = 59 } = {}) {
  const { S, d, k, len, past, by } = V, rnd = seeded(d * 7 + k), from = Math.max(0, past.length - days), span = past.length - from;
  const lv = [...new Set(stops.flatMap((s) => [s, ...ratios.map((r) => r * s)]))].sort((a, b) => a - b), n = lv.length, tu = new Int32Array(n), td = new Int32Array(n), at = stops.map((s) => lv.indexOf(s)), to = stops.map((s) => ratios.map((r) => lv.indexOf(r * s)));
  const out = stops.map(() => ratios.map(() => [0, 0, 0]));
  for (let r = 0; r < replays; r++) {
    let c = 0, u = 0, w = 0; tu.fill(0); td.fill(0);
    for (let i = 1; i <= len && (u < n || w < n); i++) {
      const s = Math.min(S.M - 1, Math.max(1, ((k + i) % S.M) + Math.floor(rnd() * 5) - 2)), q = from + Math.floor(rnd() * span), z = past[q] * S.M + s, p = S.C[z - 1], g = by[q], hi = c + (S.H[z] - p) * g, lo = c + (S.L[z] - p) * g;
      while (u < n && hi >= lv[u]) tu[u++] = i;
      while (w < n && -lo >= lv[w]) td[w++] = i;
      c += (S.C[z] - p) * g;
    }
    stops.forEach((_, a) => ratios.forEach((_, b) => { const i = to[a][b], j = at[a]; for (const [x, y] of [[tu[i], td[j]], [td[i], tu[j]]]) out[a][b][x && (!y || x < y) ? 0 : y ? 1 : 2] += 0.5 / replays; }));
  }
  return out;
}
const err = (p, y) => p.reduce((s, v, c) => s + (v - (y === c ? 1 : 0)) ** 2, 0);
const KINDS = ["quiet", "middle", "busy"], WAYS = { ghosts: "p", scaled: "s", formula: "f" };
export function exam(market, { replays = 1000, since = FROM[market] } = {}) {
  const S = line(prices(market)), from = Math.max(0, S.days.findIndex((t) => t >= Date.parse(since))), told = new Map(), { stops, ratios } = GRADE;
  const also = (V) => { const ss = stops.map((s) => s * V.usual); told.set(`${V.d} ${V.k}`, { s: scaled(V, ss, ratios, { replays }), f: ss.map((s) => ratios.map((r) => formula(r * s, s, Math.exp(V.lively)))) }); return V.by; };
  let g; for (g of grade(S, { most: S.n - from, compare: false, at: HOURS.map((h) => (h * 60) / S.tf - 1), also }));
  const R = g.rows.map((r) => { const t = told.get(`${r.d} ${r.k}`); return { ...r, s: t.s[r.i][r.r], f: t.f[r.i][r.r] }; }), by = [...R].sort((a, b) => a.lively - b.lively), cut = Math.floor(R.length / 3), part = { quiet: by.slice(0, cut), middle: by.slice(cut, 2 * cut), busy: by.slice(2 * cut) };
  const mean = (a, f) => a.reduce((s, r) => s + f(r), 0) / a.length, three = (a, f) => [0, 1, 2].map((c) => mean(a, (r) => f(r, c)));
  const miss = (key) => KINDS.flatMap((n) => [0, 1, 2].map((c) => ({ kind: n, odds: ["target", "stop", "neither"][c], ...week(part[n], (r) => r[key][c] - (r.y === c ? 1 : 0)) }))).sort((a, b) => Math.abs(b.is) - Math.abs(a.is))[0];
  return {
    days: g.days, forecasts: R.length,
    error: Object.fromEntries(Object.entries(WAYS).map(([n, key]) => [n, mean(R, (r) => err(r[key], r.y))])),
    better: Object.fromEntries(["scaled", "formula"].map((n) => [n, week(R, (r) => err(r.p, r.y) - err(r[WAYS[n]], r.y))])), // below zero: the ghosts' error is smaller
    worst: Object.fromEntries(Object.entries(WAYS).map(([n, key]) => [n, miss(key)])),
    kinds: Object.fromEntries(KINDS.map((n) => [n, { happened: three(part[n], (r, c) => +(r.y === c)), ...Object.fromEntries(Object.entries(WAYS).map(([w, key]) => [w, three(part[n], (r, c) => r[key][c])])) }])),
  };
}
const short = (r) => JSON.parse(JSON.stringify(r, (k, v) => (typeof v === "number" && !Number.isInteger(v) ? +v.toPrecision(5) : v)));
if (process.argv[1]?.endsWith("rivals.mjs")) {
  const [, , one, market] = process.argv;
  if (one === "--json") process.stdout.write(JSON.stringify(short(exam(market))));
  else {
    const all = Object.fromEntries(await Promise.all(Object.keys(FROM).map(async (m) => [m, JSON.parse((await promisify(execFile)(process.execPath, ["--max-old-space-size=4000", fileURLToPath(import.meta.url), "--json", m], { maxBuffer: 1e8 })).stdout)]))), file = new URL("rivals.json", import.meta.url), text = `${JSON.stringify(all, null, 1)}\n`, p = (x) => (100 * x).toFixed(1).padStart(5);
    for (const [m, r] of Object.entries(all)) {
      console.log(`\n${m.toUpperCase()}  ${r.days} days, ${r.forecasts} forecasts`);
      for (const n of Object.keys(WAYS)) console.log(`  ${n.padEnd(8)} error ${r.error[n].toFixed(4)}   largest miss ${p(Math.abs(r.worst[n].is))} ±${p(r.worst[n].give)} (${r.worst[n].kind} days, ${r.worst[n].odds})${r.better[n] ? `   ghosts minus this ${r.better[n].is.toFixed(4)} ±${r.better[n].give.toFixed(4)}` : ""}`);
      for (const n of KINDS) console.log(`  ${n.padEnd(8)} happened ${r.kinds[n].happened.map(p).join(" ")}   ghosts ${r.kinds[n].ghosts.map(p).join(" ")}   scaled ${r.kinds[n].scaled.map(p).join(" ")}   formula ${r.kinds[n].formula.map(p).join(" ")}`);
    }
    if (one === "--check") { const same = readFileSync(file, "utf8") === text; console.log(same ? "\nrivals.json is the same, every number." : "\nrivals.json is DIFFERENT."); process.exitCode = same ? 0 : 1; } else writeFileSync(file, text);
  }
}
