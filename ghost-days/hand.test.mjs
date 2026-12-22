// Today typed by hand, and the numbers the README gives for it and for the harder rivals: node --test ghost-days/hand.test.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// That the two files are up to date is asked elsewhere: node ghost-days/rivals.mjs --check and node ghost-days/by-hand.mjs --check.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { DEMO } from "./build.mjs";
import { unpack } from "./chain.mjs";
import { byHand, odds, openFile, soFar } from "./desk.mjs";
import { GhostError, moment, timeOf } from "./ghost.mjs";
import { handAt, handWords, nowOn } from "./words.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), json = (f) => JSON.parse(read(f)), flat = (s) => s.replace(/\s+/g, " "), DAY = 864e5, MIN = 6e4;
const S = openFile({ ...unpack(gunzipSync(readFileSync(new URL("data/demo.bin.gz", import.meta.url))), { join: DEMO.join }), name: DEMO.name }), end = timeOf(S, S.last.d, S.last.k) + S.tf * MIN, last = Math.exp(S.C[S.last.d * S.M + S.last.k]);
const typed = (over = {}) => ({ price: last, high: last * 1.01, low: last * 0.995, clock: "14:10", ...over }), noon = Math.ceil(end / DAY) * DAY + 14 * 36e5 + 10 * MIN; // the first whole day after the file, at 14:10

test("the harder exam: every number of the README, and the ghosts ahead in every market", () => {
  const R = json("rivals.json"), study = json("study.json"), own = flat(read("README.md")), front = flat(read("../README.md")), M = ["eth", "btc", "arb"], one = (x) => (100 * Math.abs(x)).toFixed(1), pm = (z) => `${z.is < 0 ? "−" : "+"}${Math.abs(z.is).toFixed(4)} ± ${z.give.toFixed(4)}`;
  for (const m of M) { assert.equal(one(R[m].worst.ghosts.is), one(study[m].worstMiss), m); assert.equal(R[m].forecasts, study[m].forecasts); for (const w of ["formula", "scaled"]) { assert.ok(R[m].better[w].is + R[m].better[w].give < 0, `${m}: ${w}`); assert.ok(Math.abs(R[m].worst[w].is) > Math.abs(R[m].worst.ghosts.is), `${m}: ${w}`); } }
  const row = (words, f) => assert.ok(own.includes(`| ${words} | ${M.map(f).join(" | ")} |`), words);
  row("Largest miss of the ghosts, in points", (m) => `**${one(R[m].worst.ghosts.is)}** ± ${one(R[m].worst.ghosts.give)}`);
  row("Largest miss of a plain formula, told how lively today is", (m) => `${one(R[m].worst.formula.is)} ± ${one(R[m].worst.formula.give)}`); row("Largest miss of shuffled candles, told the same", (m) => `${one(R[m].worst.scaled.is)} ± ${one(R[m].worst.scaled.give)}`);
  row("Error of the ghosts less that of the formula, with its 95% margin", (m) => pm(R[m].better.formula)); row("Error of the ghosts less that of those candles", (m) => pm(R[m].better.scaled));
  const most = (w) => one(Math.max(...M.map((m) => Math.abs(R[m].worst[w].is)))); assert.ok(front.includes(`Shuffled candles then missed by up to ${most("scaled")} points, a plain formula by up to ${most("formula")}. The ghosts still came closer in all three markets, by more than luck allows.`));
  for (const m of M) assert.ok(-R[m].better.formula.is < 0.25 * -(study[m].all.shuffled.is), `${m}: the gap to the formula is a small part of the gap to shuffled candles`);
});
test("what typing today costs: every number of the README", () => {
  const B = json("by-hand.json"), study = json("study.json"), own = flat(read("README.md")), front = flat(read("../README.md")), M = ["eth", "btc", "arb"], one = (x) => (100 * Math.abs(x)).toFixed(1), pm = (z) => `${z.is < 0 ? "−" : "+"}${Math.abs(z.is).toFixed(4)} ± ${z.give.toFixed(4)}`;
  const row = (words, f) => assert.ok(own.includes(`| ${words} | ${M.map(f).join(" | ")} |`), words);
  row("Every bar: largest miss, in points", (m) => one(B[m].worst.bars)); row("Price, high and low, typed: largest miss", (m) => one(B[m].worst.typed)); row("The same, and the file ends ten trading days ago", (m) => one(B[m].worst.old));
  row("Error added by typing, with its 95% margin", (m) => pm(B[m].worse.typed)); row("Error added by typing on the old file", (m) => pm(B[m].worse.old));
  // "about a tenth" and "about a quarter" of what the ghosts are ahead of shuffled candles
  const part = (k) => M.reduce((a, m) => a + B[m].worse[k].is / -study[m].all.shuffled.is, 0) / 3; assert.ok(part("typed") > 0.05 && part("typed") < 0.15, String(part("typed"))); assert.ok(part("old") > 0.17 && part("old") < 0.3, String(part("old")));
  assert.ok(own.includes("Typing costs about a tenth of what the ghosts are ahead of shuffled candles, and a file that is ten days old about a quarter.") && front.includes("It costs [about a tenth](ghost-days/README.md#today-by-hand) of what the ghosts are ahead."));
});
test("a typed day is one more day at the end, and nothing of the past changes", () => {
  const at = handAt(S, typed(), noon), Z = byHand(S, at), n = Z.last.d; assert.equal(at.k, Math.floor((14 * 60 + 10) / S.tf) - 1); assert.equal(new Date(at.start).toISOString().slice(11, 16), "00:00"); assert.equal(at.start, noon - (14 * 60 + 10) * MIN);
  assert.equal(Z.last.k, at.k); assert.ok(Math.abs(Math.exp(Z.C[n * Z.M + at.k]) - last) < 1e-9 && Math.abs(Math.exp(Z.H[n * Z.M + at.k]) - last * 1.01) < 1e-9); assert.equal(S.hand, undefined, "the file itself stays as it was");
  for (const k of ["O", "H", "L", "C", "cum"]) assert.deepEqual([...Z[k].subarray(0, n * Z.M)], [...S[k].subarray(0, n * S.M)], k);
  const V = moment(Z, Z.last), T = odds(V, { side: 1, stop: 0.2 * V.usual * V.price, target: 0.4 * V.usual * V.price, cost: 0 }); assert.equal(V.price.toFixed(6), last.toFixed(6)); assert.ok(T.days > 200 && T.days <= n); assert.ok(Math.abs(T.target + T.stop + T.neither - 1) < 1e-9);
});
test("the wider today's range, the livelier the rest of today", () => {
  const f = soFar(S, 27); assert.ok(f(0.01) < f(0.02) && f(0.02) < f(0.04)); const far = (w) => { const Z = byHand(S, handAt(S, typed({ high: last * (1 + w), low: last * (1 - w) }), noon)), V = moment(Z, Z.last), u = 0.02 * last; return odds(V, { side: 1, stop: u, target: 2 * u, cost: 0 }).neither; }; assert.ok(far(0.004) > far(0.015) && far(0.015) > far(0.05));
});
test("the clock: today, just after midnight, and a file some days old", () => {
  const next = handAt(S, typed(), noon + 3 * DAY), Z = byHand(S, next); assert.equal(next.row - handAt(S, typed(), noon).row, 3); assert.equal(Z.hand.missed, byHand(S, handAt(S, typed(), noon)).hand.missed + 3); assert.match(handWords(Z), /^Counted from 14:00, the last full bar\. The file ends \d trading days earlier, on /);
  const night = Math.ceil(end / DAY) * DAY + 2 * DAY + 5 * MIN; assert.equal(handAt(S, typed({ clock: "23:40" }), night).start, night - 5 * MIN - DAY, "23:40 typed at 00:05 is yesterday's"); assert.match(handWords(byHand(S, handAt(S, typed(), noon + 40 * DAY))), /That is old/);
  assert.equal(nowOn({ ...S, clock: "the clock of the file", zone: 3 * 36e5 }, 1e12), 1e12 + 3 * 36e5); assert.equal(nowOn({ ...S, clock: "New York time" }, Date.UTC(2026, 0, 15, 12)), Date.UTC(2026, 0, 15, 7));
});
test("what doesn't fit is said in words", () => {
  const says = (o, now, want) => assert.throws(() => handAt(S, typed(o), now), (e) => e instanceof GhostError && want.test(e.message) ? true : (() => { throw new Error(`${e.message} is not ${want}`); })());
  says({ price: NaN }, noon, /^Type the price/); says({ high: last * 0.9, low: last * 0.95 }, noon, /has to be above today's low/); says({ price: last * 1.5, high: last * 1.6, low: last * 1.52 }, noon, /should lie between/); says({ price: last * 5, high: last * 5.1, low: last * 4.9 }, noon, /same market/);
  says({ clock: "later" }, noon, /look like 14:05/); says({ clock: "00:05" }, noon, /less than one bar old/); says({}, end - 5 * DAY, /already ends/);
});
test("the command line answers from a file that ended days ago", () => {
  const dir = mkdtempSync(join(tmpdir(), "ghost-hand-")), csv = join(dir, "prices.csv"), cli = fileURLToPath(new URL("cli.mjs", import.meta.url)), iso = (t) => new Date(t).toISOString().slice(0, 19).replace("T", " ");
  try {
    // made up here, so that no market data is written: 90 days of 15 minutes that end three days ago
    let s = 7, p = 100; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647 - 0.5; }, out = ["time,open,high,low,close"], stop = Math.floor(Date.now() / DAY) * DAY - 2 * DAY;
    for (let t = stop - 90 * DAY; t < stop; t += 15 * MIN) { const o = p, v = [o]; for (let i = 0; i < 4; i++) v.push((p *= Math.exp(0.004 * r()))); out.push([iso(t), o, Math.max(...v), Math.min(...v), p].map((x) => (typeof x === "number" ? x.toFixed(3) : x)).join(",")); } writeFileSync(csv, out.join("\n"));
    const f = (x) => (p * x).toFixed(3), clock = new Date(Date.now() - 3 * 36e5).toISOString().slice(11, 16), args = [cli, csv, "--price", f(1), "--high", f(1.01), "--low", f(0.99), "--time", clock > "00:20" ? clock : "00:20", "--stop", "0.6", "--target", "1.2"];
    const say = execFileSync(process.execPath, args, { encoding: "utf8" }); assert.match(say, /[Tt]arget first/); assert.match(say, /Counted from \d\d:\d\d, the last full bar\. The file ends \d trading days? earlier/);
    const J = JSON.parse(execFileSync(process.execPath, [...args, "--json"], { encoding: "utf8" })); assert.ok(J.today); const both = spawnSync(process.execPath, [...args, "--at", "2026-01-01 10:00"], { encoding: "utf8" }); assert.notEqual(both.status, 0); assert.match(both.stderr + both.stdout, /--at/);
  } finally { rmSync(dir, { recursive: true }); }
});
