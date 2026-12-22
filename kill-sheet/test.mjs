#!/usr/bin/env node
// Checks the Kill Sheet: the reader, the numbers, the packed page, the pictures and what README.md says.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/test.mjs     Node 20+, no dependencies, no network, about ten seconds
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { EXAMPLE, html } from "./build.mjs";
import { cardSvg } from "./card.mjs";
import { csv } from "./demo.mjs";
import { KillSheetError, LIMITS, bestOf, chanceOf, drawdown, killSheet, luck, luckyMean, parseTrades, quiet, random, replays, shuffles, tail, triesTo, vitals } from "./kill-sheet.mjs";
import { chanceWords, killLines, moneyWords, shareText } from "./words.mjs";

const at = (f) => fileURLToPath(new URL(f, import.meta.url)), read = (f) => readFileSync(at(f), "utf8");
const EX = read("example/aud-usd-best-of-100.csv"), README = read("README.md");
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
const pnl = (text) => parseTrades(text).trades.map((t) => t.pnl);
const run = promisify(execFile);

/* ---------- reading ---------- */

test("reads TradingView's list of trades, old names and new, and pairs entry with exit", () => {
  const now = parseTrades(EX);
  assert.equal(now.source, "tradingview"); assert.equal(now.currency, "USD"); assert.equal(now.trades.length, 168); near(now.capital, 100000, 1000);
  const old = parseTrades("Trade #,Type,Signal,Date/Time,Price USDT,Contracts,Profit USDT,Profit %,Cum. Profit USDT,Cum. Profit %\n1,Entry Long,L,2024-01-02 10:00,100,2,,,,\n1,Exit Long,X,2024-01-03 10:00,110,2,20,10,20,2\n2,Entry Short,S,2024-01-04 10:00,110,2,,,,\n2,Exit Short,X,2024-01-05 10:00,115,2,-10,-4.5,10,1\n3,Entry Long,L,2024-01-06 10:00,115,2,,,,\n3,Exit Long,Open,2024-01-07 10:00,116,2,2,1,12,1.2\n");
  assert.deepEqual(old.trades.map((t) => [t.pnl, t.dir, t.in, t.out]), [[20, 1, 100, 110], [-10, -1, 110, 115]]);
  assert.equal(old.currency, "USDT"); assert.equal(old.capital, 1000); assert.match(old.warnings.join(), /1 open trade was left out/);
});

test("reads the ways people write money", () => {
  assert.deepEqual(pnl("Date,P&L\n2024-01-01,\"$1,234.50\"\n2024-01-02,(90.00)\n2024-01-03,−5\n2024-01-04,+7.25"), [1234.5, -90, -5, 7.25]);
  assert.deepEqual(pnl("Datum;Profit\n01.02.2024;1.234,56 €\n02.02.2024;-12,5\n03.02.2024;7"), [1234.56, -12.5, 7]);
  assert.deepEqual(pnl("Date\tPnL\n2024-01-01\t1.5\n2024-01-02\t-2"), [1.5, -2]);
  assert.deepEqual(pnl("5\n-3\n2.5"), [5, -3, 2.5]);
  assert.deepEqual(pnl("pnl\r\n5\r\n-3\r\n"), [5, -3]);
  assert.deepEqual(pnl("\uFEFFpnl\n5\n-3\n"), [5, -3]);
});

test("puts trades in the order they closed, and says when a date could be read two ways", () => {
  assert.deepEqual(pnl("Date,Profit\n2024-03-01,3\n2024-01-01,1\n2024-02-01,2"), [1, 2, 3]);
  assert.match(parseTrades("Date,Profit\n03/04/2024,3\n05/04/2024,1").warnings.join(), /either way/);
  assert.deepEqual(pnl("Date,Profit\n13/02/2024,2\n01/03/2024,3\n05/01/2024,1"), [1, 2, 3]);
});

test("says plainly what is wrong with a file it can't use", () => {
  for (const bad of ["", "a,b\n1,2\n", "Date,Profit\n2024-01-01,abc\n"]) assert.throws(() => parseTrades(bad), KillSheetError, JSON.stringify(bad));
  assert.throws(() => parseTrades("1\n".repeat(LIMITS.maxTrades + 1)), /limit/);
});

/* ---------- the numbers ---------- */

test("the normal tail and the tries agree with the textbook", () => {
  near(tail(0), 0.5, 1e-7); near(tail(1.959963985), 0.025, 1e-7); near(tail(-1.644853627), 0.95, 1e-7); near(tail(6) / 9.865876e-10, 1, 1e-5);
  near(bestOf(0.05, 14), 1 - 0.95 ** 14, 1e-12); near(triesTo(0.01, 0.5), Math.log(0.5) / Math.log(0.99), 1e-9);
  for (const p of [0.001, 0.02, 0.3]) near(bestOf(p, triesTo(p, 0.5)), 0.5, 1e-9);
});

test("with no skew and no streaks, luck is Student's t", () => {
  // 40 trades: +2 and −1 in equal numbers and a mixed order. t = 0.5 / (1.5192 / √40) = 2.0817, one-sided p with 39 df = 0.0220
  const x = Float64Array.from({ length: 40 }, (_, i) => ("0110100110010110100101100110100101101001"[i] === "1" ? 2 : -1)), q = luck(x);
  near(q.p, 0.022, 0.0015);
  assert.equal(q.rho, 0);
  near(chanceOf(q, q.mean), q.p, 1e-12);
});

test("scaling the money changes nothing, more tries never help, and more cost never helps", () => {
  const a = killSheet(parseTrades(EX)), b = luck(Float64Array.from(a.x, (v) => v * 1000));
  near(a.luck.p, b.p, 1e-9);
  let was = 0; for (let k = 1; k <= 1000; k++) { const v = vitals(a, { tries: k }); assert.ok(v.chance >= was); was = v.chance; }
  was = 0; for (let c = 0; c <= 240; c += 20) { const v = vitals(a, { cost: c }); assert.ok(v.chance >= was); was = v.chance; }
});

test("each number on the sheet is the point where the state changes", () => {
  const s = killSheet(parseTrades(EX)), state = (o) => vitals(s, o).state;
  assert.equal(state({ tries: s.tries.evidence }), "alive"); assert.equal(state({ tries: s.tries.evidence + 1 }), "doubt");
  assert.equal(state({ tries: s.tries.coin - 1 }), "doubt"); assert.equal(state({ tries: s.tries.coin }), "dead");
  assert.equal(state({ cost: s.cost.evidence - 0.01 }), "alive"); assert.equal(state({ cost: s.cost.evidence + 0.01 }), "doubt");
  assert.equal(vitals(s, { cost: s.cost.profit + 0.01 }).why, "profit"); assert.notEqual(vitals(s, { cost: s.cost.profit - 0.01 }).why, "profit");
  assert.equal(vitals(s, { best: s.best.count }).why, "profit"); assert.notEqual(vitals(s, { best: s.best.count - 1 }).why, "profit");
});

test("luck's usual best is the average that the best of N reaches half the time", () => {
  const s = killSheet(parseTrades(EX));
  for (const k of [1, 10, 100]) near(bestOf(chanceOf(s.luck, luckyMean(s.luck, k)), k), 0.5, 1e-6);
});

test("the fall, the quiet stretch and the redraws", () => {
  const d = drawdown([5, -3, -4, 2, 6, -1]);
  assert.deepEqual([d.worst, d.from, d.to], [7, 0, 2]);
  assert.equal(quiet([5, -3, 1, -2, 3]), 4);
  const x = Array.from(killSheet(parseTrades(EX)).x), a = replays(x, { paths: 200 }), b = replays(x, { paths: 200 });
  assert.deepEqual(a.deep, b.deep);
  const end = x.reduce((s, v) => s + v, 0), mix = shuffles(x, { paths: 50 });
  assert.ok(mix[0] > 0 && mix.length === 50 && Number.isFinite(end));
});

test("too few trades, wins or losses: it refuses instead of guessing", () => {
  const s = (n, win, lose) => luck(Float64Array.from({ length: n }, (_, i) => (i % win ? 1 : -lose)));
  assert.equal(s(29, 3, 1).why, "trades"); assert.equal(s(60, 20, 1).why, "losses");
  assert.equal(luck(Float64Array.from({ length: 40 }, (_, i) => (i < 3 ? 50 : -1))).why, "wins");
  const none = killSheet(parseTrades("1\n1\n1\n1\n1"));
  assert.equal(vitals(none).state, "doubt"); assert.equal(none.tries, null);
  const lost = killSheet(parseTrades(Array.from({ length: 40 }, (_, i) => (i % 2 ? 1 : -2)).join("\n")));
  assert.equal(vitals(lost).state, "dead"); assert.deepEqual(killLines(lost), ["Dead on arrival: it made no profit"]);
});

test("a strategy that sizes from its account is judged by its share of the account, a steady one in money", () => {
  const R = random(7), rows = ["Trade #,Type,Date and time,Signal,Price USD,Position size (qty),Net P&L USD,Net P&L %,Cumulative P&L USD,Cumulative P&L %"], flat = [rows[0]];
  let cum = 0, sum = 0;
  for (let i = 0; i < 120; i++) {
    const m = 0.02 + 0.08 * (R() - 0.5), d = new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10), out = 100 * (1 + m);
    for (const [to, qty, total] of [[rows, (10000 + cum) / 100, cum], [flat, 100, sum]]) {
      const p = qty * (out - 100), t = total + p;
      to.push(`${i + 1},Exit long,${d} 15:00,X,${out},${qty},${p.toFixed(4)},${(100 * m).toFixed(2)},${t.toFixed(4)},${(t / 100).toFixed(2)}`, `${i + 1},Entry long,${d} 10:00,L,100,${qty},,,,`);
      if (to === rows) cum = t; else sum = t;
    }
  }
  const grown = killSheet(parseTrades(rows.join("\n"))), steady = killSheet(parseTrades(flat.join("\n")));
  assert.equal(grown.compounding, true); assert.equal(steady.compounding, false);
  near(Math.log(grown.luck.p) / Math.log(steady.luck.p), 1, 0.15);
  assert.ok(grown.drawdown.share && grown.drawdown.line < 1);
});

/* ---------- the words, the page, the pictures ---------- */

test("money and odds in words", () => {
  assert.deepEqual([moneyWords(41804.4, "USD", true), moneyWords(-2.149, "EUR"), moneyWords(1500, "THB"), moneyWords(0.00123, "USD")], ["+$41,804", "−€2.15", "1,500 THB", "$0.0012"]);
  assert.deepEqual([0.0199, 0.33, 0.87, 0.999, 0.00001].map(chanceWords), ["1 time in 50", "33 times in 100", "87 times in 100", "almost every time", "1 time in 100,000"]);
  const words = shareText(killSheet(parseTrades(EX)), { tries: 100 });
  for (const w of ["35 tries", "$249", "21 best trades", "$26,655"]) assert.ok(words.includes(w), w);
});

test("the page is what the sources give, holds the example, and can't reach the network", () => {
  const page = read("kill-sheet.html");
  assert.equal(page, html({ example: { ...EXAMPLE, csv: EX, after: read("example/aud-usd-the-next-five-years.csv") } }), "run node kill-sheet/build.mjs");
  assert.match(page, /default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'/);
  assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|<script src|<link|import\(/);
  assert.equal(page.match(/<\/script>/g).length, 1);
});

test("a file name or a trade list can't break out of the page or the picture", () => {
  const evil = "</script><img src=x onerror=alert(1)>\u2028", page = html({ example: { name: evil, csv: `pnl\n1\n${evil}` } }, evil);
  assert.equal(page.match(/<\/script>/g).length, 1); assert.doesNotMatch(page, /<img/);
  assert.doesNotMatch(cardSvg(killSheet(parseTrades(EX)), { name: evil, tries: 5 }), /<img|<script/);
});

test("the example is what demo.mjs makes, and it tells the story the pages tell", () => {
  assert.equal(EX, csv("1990-01-01", "2000-01-01"));
  const next = parseTrades(read("example/aud-usd-the-next-five-years.csv")).trades.reduce((s, t) => s + t.pnl, 0), s = killSheet(parseTrades(EX));
  assert.equal(moneyWords(next, "USD"), "−$16,418");
  const root = readFileSync(at("../README.md"), "utf8");
  for (const [name, page] of [["README.md", README], ["../README.md", root]])
    for (const w of [moneyWords(s.net, "USD"), "$16,418", String(s.tries.coin), moneyWords(s.cost.profit, "USD"), moneyWords(s.drawdown.line, "USD"), moneyWords(s.drawdown.backtest, "USD")]) assert.ok(page.includes(w), `${name} should say ${w}`);
  assert.ok(root.includes(chanceWords(vitals(s, { tries: 100 }).chance)));
});

test("README.md's tables are the studies' own numbers", () => {
  const study = JSON.parse(read("study.json")).summary, real = JSON.parse(read("real-prices.json")).groups, pct = (v, d = 1) => `${Number((100 * v).toFixed(d))}%`.replace("-", "−");
  const row = (name) => README.split("\n").find((l) => l.startsWith(`| ${name} |`))?.replace(/\*\*/g, "") ?? assert.fail(`no row for ${name}`);
  for (const [name, m] of [["**Kill Sheet**", "sheet"], ["Plain t-test", "t"], ["Shuffling the trades, comparing the Sharpe", "shuffle"]]) { const q = study.luck[m]; assert.ok(row(name).endsWith(`| ${pct(q.alarm)} | ${pct(q.worstAlarm)} | ${pct(q.found)} |`), name); }
  for (const [name, m] of [["The backtest's worst fall", "backtest"], ["1.5 times that", "half"], ["2 times that", "double"], ["The 95% line of shuffled trades", "shuffle"], ["**The kill line**", "sheet"]]) { const q = study.line[m]; assert.ok(row(name).endsWith(`| ${pct(q.passed)} | ${pct(q.faded)} | ${pct(q.turned)} |`), name); }
  assert.ok(README.includes(`(${pct(study.line.sheet.worst)} for its`));
  for (const [name, i] of [["All the picks", 0], ["Luck usually matches it", 4], ["In between", 3], ["Still under 5% after the real number of tries", 2]]) { const g = real[i]; assert.ok(row(name).endsWith(`| ${g.count} | ${pct(g.picked, 2)} | ${pct(g.after, 2)} | ${pct(g.made)} |`), `${name}: ${pct(g.picked, 2)} ${pct(g.after, 2)} ${pct(g.made)}`); }
});

test("the pictures are up to date, and the studies still give their rates", async () => {
  const said = await Promise.all([["hero.mjs", "--check"], ["study.mjs", "--check"]].map((a) => run(process.execPath, [at(a[0]), a[1]])));
  assert.match(said[0].stdout, /up to date/); assert.match(said[1].stdout, /match/);
});

test("the command line: the sheet, a report, a card, JSON, and clear errors", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir }), ex = at("example/aud-usd-best-of-100.csv");
  const a = cli(ex, "--tries", "100", "--html", "r.html", "--card", "c.svg");
  assert.equal(a.status, 0, a.stderr); assert.match(a.stdout, /DEAD {2}With 100 tries, luck does this well 87 times in 100/); assert.doesNotMatch(a.stdout, /\x1b/);
  assert.match(readFileSync(join(dir, "r.html"), "utf8"), /id="kill-sheet"/); assert.match(readFileSync(join(dir, "c.svg"), "utf8"), /^<svg/);
  const j = JSON.parse(cli(ex, "--json", "--tries", "2").stdout); assert.equal(j.state, "alive"); assert.equal(j.tries.coin, 35);
  writeFileSync(join(dir, "bad.csv"), "a,b\n1,2\n");
  for (const [args, code, words] of [[["bad.csv"], 1, /No profit and loss column/], [["none.csv"], 1, /no such file/], [[], 2, /Give one file/], [["bad.csv", "--tries", "0"], 2, /whole number/], [["bad.csv", "--nope"], 2, /Unknown option/]]) { const r = cli(...args); assert.equal(r.status, code, args.join(" ")); assert.match(r.stderr, words); assert.doesNotMatch(r.stderr, /\n\s+at /); }
});
