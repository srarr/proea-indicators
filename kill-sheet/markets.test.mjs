// Checks the stricter half of ALIVE: a rising market and trades that run together don't pass for skill, and README.md says how often.
// Run: node --test kill-sheet/markets.test.mjs. Node 20+, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CASES, trades } from "./markets.mjs";
import { killSheet, luck, random, turns, vitals } from "./kill-sheet.mjs";
import { killLines, whyWords } from "./words.mjs";

const RATES = JSON.parse(readFileSync(new URL("./markets.json", import.meta.url), "utf8")).rates;
const README = readFileSync(new URL("./README.md", import.meta.url), "utf8"), flat = README.replace(/\s+/g, " ");
const sheet = (set, more = {}) => killSheet(set, { paths: 20, size: "money", ...more }), DAY = 864e5;
/** The first made-up history of this kind whose trades alone pass the luck test. */
const lucky = (name, from = 1) => { for (let k = from; ; k++) { const set = trades(CASES[name], random(k)), s = sheet(set); if (s.luck.p < 0.02) return { set, s }; } };

test("a coin that bought while the market rose is in doubt, and the sheet says why", () => {
  const { s } = lucky("stocks"), v = vitals(s);
  assert.deepEqual([v.state, v.why, v.by], ["doubt", "market", "market"]);
  assert.ok(v.chance > 0.05 && v.chance > s.luck.p); assert.equal(s.asked.chance, v.chance); assert.equal(s.asked.by, "market");
  assert.match(whyWords(s, v), /^The market rose \d+% in that time\. Take that out, and luck does this well \d+ times? in \d+\.$/);
  assert.match(killLines(s)[0], /^The market rose \d+%/);
  assert.equal(turns(s, "tries").doubt, null); // in doubt from the first version on
  assert.match(whyWords(s, vitals(s, { tries: 100 }), { tries: 100 }), /with 100 versions luck does this well|usually does this well/);
});

test("the market can take ALIVE away, but it can't kill, and it never helps", () => {
  const { s } = lucky("often"); assert.ok(vitals(s).chance > 0.05); assert.equal(vitals(s).state, "doubt");
  // the same trades sold instead of bought, in the same market: what the market cost them is not given back
  const { set } = lucky("stocks"), sold = { ...set, trades: set.trades.map((t) => ({ ...t, dir: -1, pnl: -t.pnl })) }, q = sheet(sold);
  assert.ok(q.market.gift < 0); assert.equal(vitals(q).by, null); assert.equal(vitals(q).chance, q.luck.p);
});

test("both sides of a rising market, and a market without prices, are judged as before", () => {
  const { s } = lucky("edgeSides"); assert.equal(vitals(s).state, "alive"); assert.ok(!s.warnings.some((w) => w.includes("market's own move")));
  const bare = trades(CASES.stocks, random(1)); const b = sheet({ ...bare, trades: bare.trades.map(({ pnl, exit }) => ({ pnl, exit })) });
  assert.equal(b.market, null); assert.equal(b.stretches, null); assert.ok(!b.alive || b.warnings.some((w) => w.includes("can't take the market's own move out")));
});

test("ten stocks bought on the same days are not ten tests", () => {
  const { s } = lucky("basket"), v = vitals(s); assert.ok(s.stretches.count < s.trades / 3); assert.equal(v.state, "doubt"); assert.ok(["market", "together"].includes(v.by));
  // both sides taken, so no market's rise to take out: what is left is that they ran together
  const pair = Array.from({ length: 60 }, (_, d) => { const up = Math.sin(d * 12.9898) * 43758.5453 % 1 + 0.12; return Array.from({ length: 10 }, (_, m) => ({ entry: d * 7 * DAY, exit: (d * 7 + 4) * DAY, in: 100, out: 100 + up, dir: 1, qty: 10, pnl: 10 * up, sym: `S${m}` })); }).flat();
  const one = sheet({ source: "other", currency: "USD", warnings: [], capital: null, trades: pair }); assert.equal(one.stretches.count, 60);
  if (one.luck.p < 0.05) assert.notEqual(vitals(one).state, "alive");
  // the same day trades of one market, one after another, share no time and stay what they are
  const day = sheet({ source: "other", currency: "USD", warnings: [], capital: null, trades: pair.filter((t) => t.sym === "S0").map((t) => ({ ...t, sym: null })) }); assert.equal(day.stretches, null);
});

test("trades from too few stretches of time can't be tested, and one trade in a market says nothing about its rise", () => {
  const R = random(5), few = Array.from({ length: 12 }, (_, w) => Array.from({ length: 8 }, (_, m) => { const p = 1 + 6 * (R() - 0.5); return { entry: w * 30 * DAY, exit: (w * 30 + 20) * DAY, in: 100, out: 100 + p, dir: 1, qty: 1, pnl: p, sym: `S${m}` }; })).flat();
  const s = sheet({ source: "other", currency: "USD", warnings: [], capital: null, trades: few }), v = vitals(s);
  assert.ok(s.luck.p > 0 && s.luck.p < 0.05); assert.deepEqual([v.state, v.by, v.chance], ["doubt", "together", null]); assert.match(whyWords(s, v), /come from only 12 separate stretches of 20 days\. The test needs 30\.$/);
  const once = Array.from({ length: 60 }, (_, k) => { const p = 1 + 8 * (R() - 0.4); return { entry: k * 10 * DAY, exit: (k * 10 + 5) * DAY, in: 50, out: 50 + p, dir: 1, qty: 1, pnl: p, sym: `T${k}` }; });
  const alone = sheet({ source: "other", currency: "USD", warnings: [], capital: null, trades: once }); assert.equal(alone.market, null);
  assert.match(alone.warnings.join(" "), /60 trades are in markets with fewer than five trades, so the market's own move can't be seen there\. If you only bought and the market rose, the rise can be all there is\./);
  // the study's case is the second one with other names: the same luck, and nothing to take out
  const { s: open } = lucky("once"); assert.deepEqual([open.market, vitals(open).state], [null, "alive"]); assert.match(open.warnings.join(" "), /in markets with fewer than five trades/);
  // and with calls on it: each strike has a price of its own, so the rise stays in, and the sheet says it
  const { s: calls } = lucky("calls"); assert.deepEqual([calls.market, vitals(calls).state], [null, "alive"]); assert.match(calls.warnings.join(" "), /Options have a price for each strike, so the market's own move can't be taken out\./);
  const five = lucky("five").s; assert.ok(five.market.gift > 0); assert.doesNotMatch(five.warnings.join(" "), /fewer than five/);
});

test("each market has its own pace and its own point value", () => {
  const R = random(8), list = []; for (let k = 0; k < 40; k++) for (const [sym, at, point, up] of [["ES", 4000, 50, 4], ["CL", 80, 1000, -0.05]]) { const a = at + k * up, b = a + up * 0.6 + (R() - 0.5) * at * 0.01; list.push({ entry: (k * 5 + 1) * DAY, exit: (k * 5 + 4) * DAY, in: a, out: b, dir: 1, qty: 1, pnl: (b - a) * point, sym }); }
  const s = sheet({ source: "other", currency: "USD", warnings: [], capital: null, trades: list }), of = (sym) => list.reduce((a, t, i) => a + (t.sym === sym ? s.market.gifts[i] : 0), 0);
  assert.ok(of("ES") > 0 && of("CL") < 0); assert.equal(s.market.move, null); assert.ok(Math.abs(s.market.gift - of("ES") - of("CL")) < 1e-6);
});

test("README.md prints this study's own table, and ALIVE stays near 1 in 20", () => {
  const pct = (v) => `${Number((100 * v).toFixed(1))}%`;
  for (const r of Object.values(RATES)) assert.ok(README.includes(`| ${r.label} | ${pct(r.alone)} | ${pct(r.stamp)} |`), `row: | ${r.label} | ${pct(r.alone)} | ${pct(r.stamp)} |`);
  for (const [k, r] of Object.entries(RATES)) if (!r.real && !CASES[k].open) assert.ok(r.stamp < 0.07, r.label);
  // the open ones stand among the ways to break it, here and on the front page, with these numbers, and so does what five trades in a market cost
  const front = readFileSync(new URL("../README.md", import.meta.url), "utf8"), [open, calls, five] = ["once", "calls", "five"].map((k) => pct(RATES[k].stamp)); for (const k of ["once", "calls"]) assert.ok(CASES[k].open && RATES[k].stamp > 0.2, k);
  assert.ok(README.includes(`| The same, with each stock traded once | ${open} | **Open.**`)); assert.ok(front.includes(`with each stock traded only once it is ${open}`)); assert.ok(flat.includes(`| ${pct(RATES.stocks.alone)} | ${pct(RATES.stocks.stamp)} since version 2.5.0, when the file has prices. With only five trades in each stock, the fewest that are compared, ${five} |`));
  assert.ok(README.includes(`| The same, with call options instead of the stock | ${calls} | **Open.**`)); assert.ok(front.includes(`With call options instead of the stock it is ${calls}`)); assert.ok(front.includes(`${pct(RATES.stocks.stamp)} of the backtests are called ALIVE when the file has prices, and ${five} with only five trades in each stock`)); assert.match(front, /doesn't count as skill\. Options are left out of this test\./);
  assert.deepEqual(Object.keys(RATES), Object.keys(CASES)); assert.ok(flat.includes("node kill-sheet/markets.mjs"));
  assert.ok(luck(Float64Array.from({ length: 40 }, (_, i) => (i % 2 ? 1 : -1))).p > 0.4);
});
