// Holds the numbers in the READMEs to the study and to the engine: node --test ghost-days/docs.test.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { openFile } from "./desk.mjs";
import { PICTURED, ruleMoments } from "./app.mjs";
import { DEMO, DEMOS } from "./build.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { unpack } from "./chain.mjs";
import { grade, line, moment, ticket, timeOf } from "./ghost.mjs";
import { examWords, heroWords, hoursWords, MEAN, ODDS, WORST } from "./hero.mjs";
import { byHour, tables } from "./study.mjs";
import { RATIO, STOP } from "./by-hour.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), flat = (s) => s.replace(/\s+/g, " "), all = JSON.parse(read("study.json")), M = Object.values(all), in100 = (x) => Math.round(100 * x);
const own = flat(read("README.md")), front = flat(read("../README.md")), hours = byHour(all), at = (h) => in100(hours.find((x) => x.hour === h).happened[0]);

// the report card of the page in the front page's picture: newer days change the page's own, and not the picture
const pictured = unpack(gunzipSync(readFileSync(new URL("data/demo.bin.gz", import.meta.url))), { join: DEMO.join }); let demoGrade; for (demoGrade of grade(openFile({ ...pictured, bars: pictured.bars.filter((b) => b.t < PICTURED) }), { replays: 200 }));
const worstOf = (g, way = "said") => Math.max(...["quiet", "middle", "busy"].flatMap((k) => g[k][way].map((v, i) => Math.abs(v - g[k].happened[i]))));
test("the tables are the study's, word for word", () => { const t = tables(all); for (const x of [t.hours, t.exam]) assert.ok(read("README.md").includes(x), x); });
test("the sentences beside them are the study's too", () => {
  const days = M.reduce((a, r) => a + r.days, 0).toLocaleString("en-US"), trades = hours.reduce((a, x) => a + x.trades, 0).toLocaleString("en-US"), n = M.reduce((a, r) => a + r.forecasts, 0).toLocaleString("en-US");
  assert.ok(own.includes(`We counted ${trades} blind entries on ${days} real days`) && own.includes(`Entered at 02:00, the target came first ${at(2)} times in 100. At 14:00, ${at(14)}. At 21:00, ${at(21)}.`) && own.includes(`${n} forecasts`));
  assert.ok(hours.every((x) => x.trades === 2 * M.reduce((a, r) => a + r.days, 0)) && hours.length === 6 && own.includes("a long and a short every day at six hours")); const p = hours.find((x) => x.hour === 14).happened[0], q = p + 0.06;
  // how often a real difference of 6 in 100 shows (two-sided, 5 in 100) after n trades, counted trade by trade: exact, no table
  const shows = (n) => { const line = p + 1.96 * Math.sqrt((p * (1 - p)) / n); let logP = n * Math.log(1 - q), sum = 0; for (let k = 0; k <= n; k++) { if (k / n > line) sum += Math.exp(logP); logP += Math.log((n - k) / (k + 1)) + Math.log(q / (1 - q)); } return sum; };
  assert.ok(front.includes(`With 10 hours left that means more than ${at(14)} in 100, not more than 33.`) && front.includes("The stop is a fifth of a usual day's range, the target 2R") && [STOP, RATIO].join() === "0.2,2" && front.includes(`To tell a setup at ${at(14) + 6} in 100 from luck at ${at(14)} takes about 400 trades. With 200 it is a coin flip.`)); assert.ok(Math.abs(shows(200) - 0.5) < 0.05 && Math.abs(shows(400) - 0.8) < 0.04, `${shows(200)} ${shows(400)}`);
  assert.ok(front.includes("ETH passed only just.") && all.eth.worstMiss === Math.max(...M.map((r) => r.worstMiss)) && heroWords().includes("over 1,000 real days of each") && M.every((r) => r.days > 1000));
  assert.ok(own.includes(`they said neither ${in100(M.reduce((a, r) => a + r.quiet.shuffled[2] * r.days, 0) / M.reduce((a, r) => a + r.days, 0))} times in 100 where it came ${in100(M.reduce((a, r) => a + r.quiet.happened[2] * r.days, 0) / M.reduce((a, r) => a + r.days, 0))}`));
});
test("what the hours came to in money is by-hour.json's, and its trades are the study's", () => {
  const t = JSON.parse(read("by-hour.json")), two = (x) => `${x.toFixed(2)}R`, R = t.map((x) => x.R), said = `Before costs the average trade came to ${two(Math.min(...R))} to ${two(Math.max(...R))} at every hour`; // that it is up to date: node ghost-days/by-hour.mjs --check (about 40 seconds)
  const h = (v) => t.find((x) => x.hour === v), far = (v) => `${h(v).third.toFixed(1)}R`, [q, b] = [h(14).quiet, h(14).busy].map((v) => [in100(v.came[0]), in100(v.said[0])]);
  assert.ok(t.every((x, i) => !i || (x.ended[1] < t[i - 1].ended[1] && x.ended[2] > t[i - 1].ended[2])) && front.includes(`With 3 hours left, 1 trade in 3 got ${far(21)} before its stop. With 22 hours left it was ${far(2)}.`) && front.includes(`so 10 hours left says ${in100(h(14).ended[0])} here and 18 above.`) && own.includes(`before its stop: ${far(2)} from 02:00, ${far(14)} from 14:00, ${far(21)} from 21:00.`));
  assert.ok(front.includes(`At 14:00 on quiet days the ghosts said ${q[1]} in 100 and ${q[0]} came: a miss of ${q[1] - q[0]}. On busy days they said ${b[1]}, and ${b[0]} came.`) && t.every((x) => x.quiet.came[0] < x.busy.came[0] && x.quiet.said[0] < x.busy.said[0]));
  for (const x of t) assert.ok(own.includes(`| ${String(x.hour).padStart(2, "0")}:00 | **${in100(x.quiet.came[0])}** | ${in100(x.quiet.said[0])} | **${in100(x.busy.came[0])}** | ${in100(x.busy.said[0])} |`), `${x.hour}:00, quiet and busy`);
  t.forEach((x, i) => { assert.equal(x.hour, hours[i].hour); assert.equal(x.trades, hours[i].trades); x.ended.forEach((v, c) => assert.ok(Math.abs(v - hours[i].happened[c]) < 2e-4, `${x.hour}:00`)); });
  assert.ok(own.includes(said) && front.includes("before costs they all came out close to even, at every hour") && h(21).ended[2] > 0.5 && MEAN.every((x) => x === "0.0R") && [2, 14, 21].every((v) => h(v).R < 0.05) && Math.max(...R) < 0.05, said);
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
test("the caption under the page's picture is the example's own count", () => {
  // the page opens at 14:00 on 18 December 2026, with a stop of 1.6% and a target of 2R: what the engine says there, and at the two other targets the hand stops at
  const S = openFile({ ...unpack(gunzipSync(readFileSync(new URL("data/demo.bin.gz", import.meta.url))), { join: DEMO.join }), name: DEMO.name }), k = (14 * 60) / S.tf - 1, d = S.days.findIndex((_, i) => new Date(timeOf(S, i, k)).toISOString().startsWith("2026-12-18T13:45")), V = moment(S, { d, k }), stop = V.price - 1400.6, said = (R) => ticket(V, { side: "long", stop, target: R * stop });
  const [two, one, far] = [2, 1, 2.6].map(said), n = (x) => [x.target, x.stop, x.neither].map(in100); assert.equal(two.days, 319); assert.deepEqual(n(two), [18, 40, 42]); assert.equal(n(one)[0], 38); assert.ok(n(two)[1] - n(one)[1] <= 2); assert.equal(n(far)[0], 11); assert.ok(front.includes(`**The textbook says a 2R target comes first 33 times in 100. After a quiet morning, with 10 hours left, it was ${n(two)[0]}.**`) && own.includes(`and ${two.mean.toFixed(2)}R, give or take ${two.meanGive.toFixed(2)}, on the trade the page opens with.`));
  assert.ok(front.includes("Pull the target in from 2R to 1R, and it comes first 38 times in 100 instead of 18. The stop comes first about as often as before.") && front.includes("40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight.") && front.includes("and it comes first 38 times in 100. Then to 2.6R: 11 times."));
});
test("newer days don't move the example: it opens where the pictures and the film were made, by the same rule", () => {
  const iso = (x) => new Date(x.at).toISOString().slice(0, 16), rule = (set, before) => ruleMoments(set, before).map(iso), days = (t) => read("data/README.md").split("\n").find((l) => l.startsWith(`| \`${t}.bin.gz\` |`));
  for (const { file } of DEMOS) {
    const set = unpack(gunzipSync(readFileSync(new URL(`data/${file}.bin.gz`, import.meta.url))), { join: DEMO.join }), old = { ...set, bars: set.bars.filter((b) => b.t < PICTURED) }, [a, z] = [set.bars[0], set.bars.at(-1)].map((b) => new Date(b.t).toISOString().slice(0, 10));
    assert.deepEqual(rule(set), ["2026-12-18T14:00", "2026-12-11T08:00"], file); assert.deepEqual(rule(old, Infinity), rule(set)); assert.equal(set.bars.length % 96, 0); assert.ok(days(file).endsWith(`| ${set.bars.length / 96}, ${a} to ${z} |`), `${file}: ${a} to ${z}, and data/README.md says ${days(file)}`);
    // the rule alone, on a file that ends on a Monday: the Friday before has a whole Saturday behind it, the Sunday isn't a weekday
    assert.deepEqual(rule({ bars: old.bars.filter((b) => b.t < Date.UTC(2026, 11, 15)) }), ["2026-12-11T14:00", "2026-12-04T08:00"]); assert.deepEqual(rule({ bars: old.bars.slice(-960).map((b) => ({ ...b, t: b.t + 364 * 864e5 })) }), ["2027-12-17T14:00", "2027-12-10T08:00"]);
  }
});
test("the front picture's three numbers stand still: only the final ones are in it", () => {
  for (const mode of ["light", "dark"]) assert.deepEqual([...read(`../assets/ghost-days-${mode}.svg`).matchAll(/font-size="66"[^>]*>(\d+)</g)].map((x) => +x[1]), ODDS.map((x) => x[0]));
});
test("the exam's title is its own numbers, and the front page explains them", () => { assert.ok(+WORST.ghosts < 3 && +WORST.ghosts < +WORST.formula && +WORST.formula < +WORST.shuffled); for (const mode of ["light", "dark"]) assert.ok(read(`../assets/ghost-days-exam-${mode}.svg`).includes(`Ghosts and a good formula stay close. Shuffled candles miss by up to ${WORST.shuffled} points.`)); assert.ok(front.includes(`The picture at the top opens with ${Math.round(100 * worstOf(demoGrade))} for ETH, because the tool checks itself on its last ${demoGrade.days} days. These are ${all.eth.days.toLocaleString("en-US")}.`)); });
test("60 days give the margin the README names", () => {
  const S = line(unpack(gunzipSync(readFileSync(new URL("data/demo.bin.gz", import.meta.url))), { join: 3 })), g = [];
  for (let d = 200; d < 330; d += 10) { const V = moment(S, { d, k: 31, most: 60 }), u = V.usual * V.price; g.push(ticket(V, { stop: 0.2 * u, target: 0.4 * u }).give); }
  const is = 100 * g.reduce((a, b) => a + b) / g.length; assert.ok(Math.abs(is - 6) < 1, String(is)); assert.ok(own.includes("With 60 days, 33 in 100 means somewhere between 27 and 39."));
});
