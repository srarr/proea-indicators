#!/usr/bin/env node
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node research/cisd-on-random-prices/test.mjs        (about half a minute: it runs the whole study once)
//
// Checks the counting rule on small charts made by hand, the study's numbers, and that the Pine script and the READMEs
// state the same rule and the same numbers. Node 20+, no dependencies, no network.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FURTHER, TOO_FEW, coinLine, findSetups, resultInR, row, verdict } from "./coin-line.mjs";
import { chart, chartSvg, headline, study } from "./run.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const pine = read("../../indicators/fractal-model/fractal-model.pine");
const folder = read("../../indicators/fractal-model/README.md");
const readme = read("README.md");
const chinese = read("../../indicators/fractal-model/README.zh-CN.md");

// Four chart candles make one higher-timeframe candle: [open, high, low, close] each.
const bars = (list) => list.map(([o, h, l, c]) => ({ o, h, l, c }));
const C1 = [[100, 104, 99, 103], [103, 110, 102, 108], [108, 109, 100, 100], [100, 102, 99, 101]]; // range 99 to 110
// C2 dips to 96, under C1's low, and closes at 102. The run that made the low opened at 101.
const C2 = [[101, 102, 98, 99], [99, 100, 96, 97], [97, 100, 97, 100], [100, 103, 99, 102]];
const quiet = [102, 104, 100, 102];
const only = (list) => {
  const found = findSetups(bars([...C1, ...C2, ...list]), 4);
  assert.ok(found.length >= 1, "no setup found");
  return found[0];
};
const flip = (list) => list.map(([o, h, l, c]) => [200 - o, 200 - l, 200 - h, 200 - c]);

test("the setup: reference, stop, target, coin and CISD", () => {
  const s = only([quiet]);
  assert.deepEqual([s.dir, s.bar, s.reference, s.stop, s.target, s.cisd], [1, 8, 102, 96, 110, true]);
  assert.equal(s.coin, 6 / 14); // risk 6, reward 8
});

test("target first", () => {
  const s = only([quiet, [102, 110, 101, 109]]);
  assert.deepEqual([s.result, s.closedAt, s.both], ["target", 9, false]);
  assert.equal(resultInR(s).toFixed(4), (8 / 6).toFixed(4));
});

test("stop first, and a touch is enough", () => {
  const s = only([quiet, [102, 103, 96, 97]]);
  assert.deepEqual([s.result, s.closedAt, s.both], ["stop", 9, false]);
  assert.equal(resultInR(s), -1);
});

test("both in one candle counts as the stop", () => {
  const s = only([quiet, [102, 111, 95, 100]]);
  assert.deepEqual([s.result, s.both], ["stop", true]);
  assert.equal(coinLine([s]).both_in_one_candle, 1);
});

test("C3's first chart candle already counts", () => {
  assert.deepEqual([only([[102, 110, 101, 109]]).result, only([[102, 110, 101, 109]]).closedAt], ["target", 8]);
});

test("still open: shown apart, in no row", () => {
  const s = only([quiet, quiet]);
  assert.equal(s.result, "open");
  assert.equal(coinLine([s]).still_open, 1);
  assert.equal(coinLine([s]).all.setups, 0);
});

test("a two-sided sweep is no setup", () => {
  const both = C2.map((b) => [...b]);
  both[3] = [100, 111, 99, 102]; // now C2 trades above C1's high too
  assert.equal(findSetups(bars([...C1, ...both, quiet]), 4).length, 0);
});

test("a close on C1's edge is not inside, and an equal low is no sweep", () => {
  const edge = C2.map((b) => [...b]);
  edge[3] = [100, 101, 98, 99];
  assert.equal(findSetups(bars([...C1, ...edge, quiet]), 4).length, 0);
  const equal = [[101, 102, 99, 100], [100, 101, 99, 100], [100, 102, 99, 101], [101, 103, 100, 102]];
  assert.equal(findSetups(bars([...C1, ...equal, quiet]), 4).length, 0);
});

test("no CISD when C2 closes without a close past the run's open", () => {
  const slow = C2.map((b) => [...b]);
  slow[3] = [100, 103, 99, 100.5]; // the wick passes 101, the close doesn't
  const s = findSetups(bars([...C1, ...slow, quiet]), 4)[0];
  assert.deepEqual([s.dir, s.cisd], [1, false]);
});

test("a gap to or past the stop or the target is skipped", () => {
  for (const open of [96, 95, 110, 112]) assert.equal(only([[open, open + 1, open - 1, open]]).result, "skipped");
  assert.equal(coinLine([only([[95, 96, 94, 95]])]).skipped, 1);
});

test("the short side is the long side upside down", () => {
  const long = [...C1, ...C2, quiet, [102, 110, 101, 109]];
  const [up] = findSetups(bars(long), 4);
  const [down] = findSetups(bars(flip(long)), 4);
  assert.deepEqual([down.dir, down.stop, down.target, down.cisd, down.result], [-1, 200 - up.stop, 200 - up.target, up.cisd, up.result]);
  assert.equal(down.coin, up.coin);
});

test("a row's arithmetic and its words", () => {
  const made = (result, coin) => ({ result, coin });
  const r = row([...Array(20).fill(made("target", 0.4)), ...Array(20).fill(made("stop", 0.4)), made("open", 0.9)]);
  assert.deepEqual([r.setups, r.reached, r.coin.toFixed(6), r.gap.toFixed(6)], [40, 0.5, "0.400000", "0.100000"]);
  assert.equal(r.smallest.toFixed(6), ((2 * Math.sqrt(40 * 0.24)) / 40).toFixed(6));
  assert.equal(verdict(r), TOO_FEW);
  assert.equal(verdict(row(Array(40).fill(made("target", 0.4)))), FURTHER);
  assert.equal(verdict(row(Array(29).fill(made("target", 0.4)))), null);
});

test("nothing later changes a setup that is already closed", () => {
  const long = chart(5, 16 * 40, "changing");
  const done = findSetups(long, 16).filter((s) => s.closedAt !== null && s.closedAt < 400);
  const early = findSetups(long.slice(0, 400), 16).filter((s) => s.closedAt !== null);
  assert.ok(done.length > 3);
  assert.deepEqual(early, done);
});

const again = study();

test("the study writes the same results.json and chart.svg again", () => {
  assert.equal(`${JSON.stringify(again, null, 2)}\n`, read("results.json"));
  assert.equal(chartSvg(again), read("chart.svg"));
});

test("reached stays within 1.5 points of the coin in every row with 5,000 setups or more", () => {
  let rows = 0;
  for (const kind of again.results)
    for (const r of [kind.all, kind.with_cisd, kind.without_cisd]) {
      if (r.setups < 5000) continue;
      rows++;
      assert.ok(Math.abs(r.reached_pct - r.coin_pct) <= 1.5, `${kind.chart_candles_per_higher_candle} ${kind.volatility}: ${r.gap_points}`);
      assert.ok(Math.abs(r.average_r) <= 0.05, `average ${r.average_r} R`);
    }
  assert.equal(rows, 24);
});

test("the headline pairing says 50% with a CISD and 34% without", () => {
  const h = headline(again);
  assert.deepEqual([Math.round(h.with_cisd.reached_pct), Math.round(h.without_cisd.reached_pct)], [50, 34]);
});

test("the rule is word for word the same in the script, in coin-line.mjs and in both READMEs", () => {
  const rule = (text) => text.split("\n").filter((l) => /^\/\/ (Setup|Reference|Stop|Result|Coin|Smallest gap[^:]*|CISD): /.test(l)).map((l) => l.slice(3));
  const lines = rule(pine);
  assert.equal(lines.length, 7);
  assert.deepEqual(rule(read("coin-line.mjs")), lines);
  for (const line of lines) {
    assert.ok(folder.includes(line), `indicators/fractal-model/README.md lacks: ${line}`);
    assert.ok(readme.includes(line), `README.md lacks: ${line}`);
  }
  for (const words of [TOO_FEW, FURTHER, "Loaded bars, before costs. A count, not a backtest."]) assert.ok(pine.includes(words), words);
});

test("every table row carries the numbers of results.json, all three rows together", () => {
  const count = (r) => r.setups.toLocaleString("en-US");
  const shares = (r) => `${r.reached_pct.toFixed(1)}% | ${r.coin_pct.toFixed(1)}% | ${r.average_r.toFixed(2).replace("-0.00", "0.00")}`;
  const table = (kind, start, names, line) => [kind.all, kind.with_cisd, kind.without_cisd].map((r, i) => `${start} ${names[i]} | ${line(r)} |`).join("\n");
  const english = ["All setups", "With CISD", "Without CISD"];
  for (const kind of again.results) {
    const start = `| ${kind.chart_candles_per_higher_candle} | ${kind.volatility} |`;
    assert.ok(readme.includes(table(kind, start, english, (r) => `${shares(r)} | ${count(r)}`)), `README.md: ${start}`);
  }
  const countFirst = (r) => `${count(r)} | ${shares(r)}`;
  assert.ok(folder.includes(table(headline(again), "|", english, countFirst)), "the script's README");
  assert.ok(chinese.includes(table(headline(again), "|", ["全部形态", "有 CISD", "没有 CISD"], countFirst)), "the Chinese README");
});

test("the other numbers in the READMEs are results.json's too", () => {
  const h = headline(again);
  const one = (x) => `${x.toFixed(1)}%`;
  const fine = again.with_120_price_steps;
  assert.ok(readme.includes(`read ${one(fine.all.reached_pct)}, ${one(fine.with_cisd.reached_pct)} and ${one(fine.without_cisd.reached_pct)}.`), "the 120-tick sentence");
  assert.ok(readme.includes(`with a CISD aims at ${h.with_cisd.median_reward_to_risk} times its risk, the middle one without at ${h.without_cisd.median_reward_to_risk} times.`), "the middle setups");
  for (const l of again.too_few_printed_pct)
    assert.ok(readme.includes(`| ${l.setups.toLocaleString("en-US")} | ${l.true_gap_0_points}% | ${l.true_gap_5_points}% | ${l.true_gap_10_points}% |`), `${l.setups} setups`);
  assert.equal(Math.round(again.too_few_printed_pct.find((l) => l.setups === 100).true_gap_5_points / 10), 8);
  const charts = again.results.map((k) => k.one_chart.any_row_further_pct);
  const range = `${Math.round(Math.min(...charts))} to ${Math.round(Math.max(...charts))} charts in 100`;
  for (const text of [readme, folder]) assert.ok(text.includes(range), range);
  // the sample table in the script's README: chart 1, 600 higher-timeframe candles
  const sample = coinLine(findSetups(chart(1, 16 * 600, "constant"), 16));
  for (const [name, r] of [["All setups", sample.all], ["With CISD", sample.with_cisd], ["Without CISD", sample.without_cisd]]) {
    assert.ok(folder.includes(`| ${name} | ${r.setups} | ${one(100 * r.reached)} | ${one(100 * r.coin)} | ${r.gap > 0 ? "+" : ""}${(100 * r.gap).toFixed(1)} (${(100 * r.smallest).toFixed(1)}) |`), name);
    assert.equal(verdict(r), TOO_FEW);
  }
});

test("the script: closed candles only, no future value, the old alerts, no banned words", () => {
  const start = pine.indexOf("if barstate.isconfirmed\n");
  const end = pine.indexOf('plotshape(evSweepLow');
  assert.ok(start > 0 && end > start);
  for (const m of pine.matchAll(/^ *(ev[A-Z]\w+) := /gm)) assert.ok(m.index > start && m.index < end, `${m[1]} is set outside the closed-candle block`);
  assert.ok(pine.lastIndexOf("alert(") > start && pine.lastIndexOf(" alert('") < end);
  const calls = pine.match(/request\.security\(.*\)/g);
  assert.equal(calls.length, 1);
  for (const value of calls[0].match(/\[(open.*)\]/)[1].split(", ")) assert.match(value, /^(open|high|low|close)\[[12]\]$/);
  const alerts = [...pine.matchAll(/alertcondition\(ev\w+, "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alerts.length, 10);
  assert.deepEqual(alerts.slice(0, 4), ["Bullish CISD after C1's low was swept", "Bearish CISD after C1's high was swept", "C2 closed back inside C1 (bullish)", "C2 closed back inside C1 (bearish)"]);
  for (const name of alerts) assert.ok(folder.includes(name), `the README's alert table lacks: ${name}`);
  for (const text of [pine, read("chart.svg"), read("run.mjs")]) assert.doesNotMatch(text, /inside luck|win rate|\bedge\b|profitable|guaranteed/i);
});
