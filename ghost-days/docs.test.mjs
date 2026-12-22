// Holds the numbers in the READMEs to the study and to the engine: node --test ghost-days/docs.test.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { unpack } from "./chain.mjs";
import { line, moment, ticket } from "./ghost.mjs";
import { examWords, heroWords, hoursWords, ODDS, WORST } from "./hero.mjs";
import { byHour, tables } from "./study.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), flat = (s) => s.replace(/\s+/g, " "), all = JSON.parse(read("study.json")), M = Object.values(all), in100 = (x) => Math.round(100 * x);
const own = flat(read("README.md")), front = flat(read("../README.md")), hours = byHour(all), at = (h) => in100(hours.find((x) => x.hour === h).happened[0]);

const demoGrade = JSON.parse(read("data/demo-grade.json")), worstOf = (g, way = "said") => Math.max(...["quiet", "middle", "busy"].flatMap((k) => g[k][way].map((v, i) => Math.abs(v - g[k].happened[i]))));
test("the tables are the study's, word for word", () => { const t = tables(all); for (const x of [t.hours, t.exam]) assert.ok(read("README.md").includes(x), x); });
test("the sentences beside them are the study's too", () => {
  const days = M.reduce((a, r) => a + r.days, 0).toLocaleString("en-US"), trades = hours.reduce((a, x) => a + x.trades, 0).toLocaleString("en-US"), n = M.reduce((a, r) => a + r.forecasts, 0).toLocaleString("en-US");
  assert.ok(own.includes(`We counted ${trades} random entries on ${days} real days`) && own.includes(`Entered at 02:00, the target came first ${at(2)} times in 100. At 14:00, ${at(14)}. At 21:00, ${at(21)}.`) && own.includes(`${n} forecasts`));
  assert.ok(own.includes(`${trades} random entries on`)); const p = hours.find((x) => x.hour === 14).happened[0], q = p + 0.06;
  // how often a real difference of 6 in 100 shows (two-sided, 5 in 100) after n trades, counted trade by trade: exact, no table
  const shows = (n) => { const line = p + 1.96 * Math.sqrt((p * (1 - p)) / n); let logP = n * Math.log(1 - q), sum = 0; for (let k = 0; k <= n; k++) { if (k / n > line) sum += Math.exp(logP); logP += Math.log((n - k) / (k + 1)) + Math.log(q / (1 - q)); } return sum; };
  assert.ok(front.includes(`With 10 hours left that is ${at(14)} in 100, not 33. It takes many trades to show: 200 tell a ${at(14) + 6} from a ${at(14)} only half the time, 400 about 4 times in 5.`) && front.includes(`Over all days it was ${at(14)} there.`)); assert.ok(Math.abs(shows(200) - 0.5) < 0.05 && Math.abs(shows(400) - 0.8) < 0.04, `${shows(200)} ${shows(400)}`);
  assert.ok(front.includes(`We wrote the pass mark down first, a miss of 3 points. The largest was ${(100 * Math.max(...M.map((r) => r.worstMiss))).toFixed(1)}. ETH only just passed`) && all.eth.worstMiss === Math.max(...M.map((r) => r.worstMiss)) && heroWords().includes(`${days} real days of ETH, BTC and ARB`));
  assert.ok(own.includes(`they said neither ${in100(M.reduce((a, r) => a + r.quiet.shuffled[2] * r.days, 0) / M.reduce((a, r) => a + r.days, 0))} times in 100 where it came ${in100(M.reduce((a, r) => a + r.quiet.happened[2] * r.days, 0) / M.reduce((a, r) => a + r.days, 0))}`));
});
test("what the hours came to in money is by-hour.json's, and its trades are the study's", () => {
  const t = JSON.parse(read("by-hour.json")), two = (x) => `${x.toFixed(2)}R`, R = t.map((x) => x.R), said = `Before costs the average trade came to ${two(Math.min(...R))} to ${two(Math.max(...R))} at every hour`; // that it is up to date: node ghost-days/by-hour.mjs --check (about 40 seconds)
  const h = (v) => t.find((x) => x.hour === v), far = (v) => `${h(v).third.toFixed(1)}R`, [q, b] = [h(14).quiet, h(14).busy].map((v) => [in100(v.came[0]), in100(v.said[0])]);
  assert.ok(t.every((x, i) => !i || (x.ended[1] < t[i - 1].ended[1] && x.ended[2] > t[i - 1].ended[2])) && front.includes(`2R comes first ${at(21)} times in 100, but 1 trade in 3 still gets to ${far(21)} before its stop.`) && own.includes(`before its stop: ${far(2)} from 02:00, ${far(14)} from 14:00, ${far(21)} from 21:00.`));
  assert.ok(front.includes(`At 14:00 on quiet days the ghosts said ${q[1]} in 100 and ${q[0]} came: a miss of ${q[1] - q[0]}. On busy days they said ${b[1]}, and ${b[0]} came.`) && t.every((x) => x.quiet.came[0] < x.busy.came[0] && x.quiet.said[0] < x.busy.said[0]));
  for (const x of t) assert.ok(own.includes(`| ${String(x.hour).padStart(2, "0")}:00 | **${in100(x.quiet.came[0])}** | ${in100(x.quiet.said[0])} | **${in100(x.busy.came[0])}** | ${in100(x.busy.said[0])} |`), `${x.hour}:00, quiet and busy`);
  t.forEach((x, i) => { assert.equal(x.hour, hours[i].hour); assert.equal(x.trades, hours[i].trades); x.ended.forEach((v, c) => assert.ok(Math.abs(v - hours[i].happened[c]) < 2e-4, `${x.hour}:00`)); });
  assert.ok(own.includes(said) && front.includes("Before costs, random entries came out close to even at every hour.") && Math.max(...R) < 0.05, said);
  const row = (stop) => byHour(all, stop).map((x) => Math.abs(x.happened[0] - 1 / 3)); row(0.1).forEach((v, i) => assert.ok(v < row(0.2)[i] && row(0.2)[i] < row(0.35)[i])); // "a tighter stop moves every row toward 33"
  // costs of 0.1% of the price, in and out, are more than that while a usual day moves less than 16%
  assert.ok(0.001 / (0.2 * 0.16) > Math.max(...R));
});
test("the stop sizes are by-stop.json's, and the front page repeats them", () => {
  const T = JSON.parse(read("by-stop.json")), study = (stop) => byHour(all, stop).find((x) => x.hour === 14), rows = read("README.md").split("\n");
  for (const x of T) { x.ended.forEach((v, c) => assert.ok(Math.abs(v - study(x.stop).happened[c]) < 2e-4, String(x.stop))); assert.ok(rows.some((l) => l.endsWith(`| **${in100(x.ended[1])}** | ${in100(x.said[1])} | **${in100(x.ended[0])}** | ${in100(x.said[0])} | ${in100(x.ended[2])} | ${x.R.toFixed(2)}R ± ${x.give.toFixed(2)} |`)), String(x.stop)); assert.ok(x.R < 0.05); }
  assert.ok(front.includes(`At 14:00, a stop of a tenth of a usual day was hit before 2R ${in100(T[0].ended[1])} times in 100, a third of a day ${in100(T[2].ended[1])} times.`));
});
test("every gate of the plan holds in the study's file", () => {
  for (const r of M) { assert.ok(r.worstMiss < 0.03); for (const half of [r.firstHalf, r.secondHalf]) assert.ok(half.shuffled.is + half.shuffled.give < 0); assert.ok(r.all.plain.is + r.all.plain.give < 0); }
});
test("the picture shows the study's numbers, and its words stand under both READMEs' pictures", () => {
  // that it is up to date: node ghost-days/hero.mjs --check (it plays the study's trades again, about 15 seconds)
  assert.deepEqual(ODDS.map((x) => x[0]), [at(2), at(14), at(21)]); for (const o of ODDS) assert.equal(o[0] + o[1] + o[2], 100);
  for (const mode of ["light", "dark"]) { const svg = read(`../assets/ghost-days-${mode}.svg`); for (const [n] of ODDS) assert.ok(svg.includes(`>${n}</text>`), String(n)); }
  assert.ok(read("README.md").includes(`alt="${heroWords()}"`) && read("../README.md").includes(`alt="${heroWords()}"`) && read("../README.md").includes(`alt="${examWords()}"`) && read("README.md").includes(`alt="${hoursWords()}"`));
  for (const mode of ["light", "dark"]) { const svg = read(`../assets/ghost-days-exam-${mode}.svg`); for (const r of M) for (const k of ["worstMiss", "worstMissShuffled"]) assert.ok(svg.includes(`>${(100 * r[k]).toFixed(1)}</text>`), k); }
});
test("the front picture's three numbers stand still: only the final ones are in it", () => {
  for (const mode of ["light", "dark"]) assert.deepEqual([...read(`../assets/ghost-days-${mode}.svg`).matchAll(/font-size="66"[^>]*>(\d+)</g)].map((x) => +x[1]), ODDS.map((x) => x[0]));
});
test("the exam's title is its own numbers, and the front page explains them", () => { assert.ok(+WORST.ghosts < 3 && +WORST.ghosts < +WORST.formula && +WORST.formula < +WORST.shuffled); for (const mode of ["light", "dark"]) assert.ok(read(`../assets/ghost-days-exam-${mode}.svg`).includes(`At worst, ghosts miss by ${WORST.ghosts} points, a formula by ${WORST.formula}, shuffled candles by ${WORST.shuffled}.`)); assert.ok(front.includes(`The page above says ${Math.round(100 * worstOf(demoGrade))} and ${Math.round(100 * worstOf(demoGrade, "shuffled"))} for ETH, because it checks itself on its last ${demoGrade.days} days. These are ${all.eth.days.toLocaleString("en-US")}.`)); });
test("60 days give the margin the README names", () => {
  const S = line(unpack(gunzipSync(readFileSync(new URL("data/demo.bin.gz", import.meta.url))), { join: 3 })), g = [];
  for (let d = 200; d < 330; d += 10) { const V = moment(S, { d, k: 31, most: 60 }), u = V.usual * V.price; g.push(ticket(V, { stop: 0.2 * u, target: 0.4 * u }).give); }
  const is = 100 * g.reduce((a, b) => a + b) / g.length; assert.ok(Math.abs(is - 6) < 1, String(is)); assert.ok(own.includes("With 60 days, 33 in 100 means somewhere between 27 and 39."));
});
