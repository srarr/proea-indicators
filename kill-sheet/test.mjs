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
import { deflateRawSync } from "node:zlib";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { EXAMPLE, html } from "./build.mjs";
import { cardSvg } from "./card.mjs";
import { csv } from "./demo.mjs";
import { heroWords } from "./hero.mjs";
import { LIMITS, behind, bestOf, chanceOf, drawdown, judged, killLine, killSheet, lineOf, liveOf, luck, luckyMean, quiet, random, replays, separate, shuffles, tail, triesTo, turns, versionsFor, vitals } from "./kill-sheet.mjs";
import { KillSheetError, MAX_TRADES, parseTrades, readBytes } from "./reader.mjs";
import { chanceWords, expectWords, killLines, lineWords, liveWords, moneyWords, shareText, whyWords } from "./words.mjs";

const at = (f) => fileURLToPath(new URL(f, import.meta.url)), read = (f) => readFileSync(at(f), "utf8");
const EX = read("example/aud-usd-best-of-100.csv"), README = read("README.md");
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
const NEXT = read("example/aud-usd-the-next-five-years.csv"), pnl = (text) => parseTrades(text).trades.map((t) => t.pnl), warned = (text) => parseTrades(text).warnings.join(" ");
const EXAMPLE_SHEET = killSheet(parseTrades(EX), { tries: 100 });
const run = promisify(execFile);

/* ---------- reading ---------- */

test("reads TradingView's list of trades, old names and new, and pairs entry with exit", () => {
  const now = parseTrades(EX);
  assert.equal(now.source, "tradingview"); assert.equal(now.currency, "USD"); assert.equal(now.trades.length, 168); near(now.capital, 100000, 1000);
  const old = parseTrades("Trade #,Type,Signal,Date/Time,Price USDT,Contracts,Profit USDT,Profit %,Cum. Profit USDT,Cum. Profit %\n1,Entry Long,L,2024-01-02 10:00,100,2,,,,\n1,Exit Long,X,2024-01-03 10:00,110,2,20,10,20,2\n2,Entry Short,S,2024-01-04 10:00,110,2,,,,\n2,Exit Short,X,2024-01-05 10:00,115,2,-10,-4.5,10,1\n3,Entry Long,L,2024-01-06 10:00,115,2,,,,\n3,Exit Long,Open,2024-01-07 10:00,116,2,2,1,12,1.2\n");
  assert.deepEqual(old.trades.map((t) => [t.pnl, t.dir, t.in, t.out]), [[20, 1, 100, 110], [-10, -1, 110, 115]]);
  assert.equal(old.currency, "USDT"); assert.equal(old.capital, 1000); assert.match(old.warnings.join(), /1 open trade left out/);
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
  assert.throws(() => parseTrades("1\n".repeat(MAX_TRADES + 1)), KillSheetError);
});

test("takes the net profit in money, never a percent, a target or a running total", () => {
  const rows = (head, cells) => `${head}\n${cells.join("\n")}\n`;
  assert.deepEqual(pnl(rows("Date,Gross profit,Net P&L,Take profit", ["2024-01-01,9,5,100", "2024-01-02,-1,-3,90"])), [5, -3]);
  assert.deepEqual(pnl(rows("Date,Unrealized P&L,Realized P&L,Cum. P&L", ["2024-01-01,9,5,5", "2024-01-02,-1,-3,2"])), [5, -3]);
  assert.match(warned(rows("Date,Gross profit", ["2024-01-01,9", "2024-01-02,-1"])), /costs are missing/);
  assert.throws(() => parseTrades(rows("Date,Net P&L %", ["2024-01-01,9", "2024-01-02,-1"])), /only has the profit as a percent/);
});

test("a file with a hole in it is an error or a warning, never a quiet wrong number", () => {
  assert.throws(() => parseTrades("Date,Note,P&L\n2024-01-01,a,1,250.00\n2024-01-02,b,-3"), /more|cells/);
  assert.match(warned("Date,P&L\n2024-01-01,5\n2024-01-02,??\n2024-01-03,-3"), /1 row left out/);
  const total = "Date,P&L\n2024-01-01,5\n2024-01-02,-3\nTotal,2\n"; assert.deepEqual(pnl(total), [5, -3]); assert.match(warned(total), /total/);
  const euro = "Datum;P&L\n01.02.2024;1.250\n02.02.2024;-3.100\n03.02.2024;2.400"; assert.deepEqual(pnl(euro), [1250, -3100, 2400]); assert.match(warned(euro), /thousands/);
  assert.deepEqual(pnl("Date,Note,P&L\n2024-01-01,6\" ruler,5\n2024-01-02,b,-3"), [5, -3]);
  assert.equal(parseTrades("Date,P&L THX\n2024-01-01,5\n2024-01-02,-3").currency ?? null, null);
});

test("two exports in one file, several exits of one trade, and MetaTrader's deals with their costs", () => {
  const one = EX.trim().split("\n"), two = `${EX.trim()}\n${one.slice(1).join("\n")}\n`;
  assert.equal(parseTrades(two).trades.length, 336);
  const mt5 = "Time\tDeal\tSymbol\tType\tDirection\tVolume\tPrice\tOrder\tCommission\tFee\tSwap\tProfit\tBalance\n2024.01.01 00:00:00\t1\t\tbalance\t\t\t\t\t0\t0\t0\t10000\t10000\n2024.01.02 10:00:00\t2\tEURUSD\tbuy\tin\t1\t1.1\t2\t-3\t0\t0\t0\t9997\n2024.01.02 12:00:00\t3\tEURUSD\tsell\tout\t1\t1.101\t3\t-3\t0\t-1\t100\t10093\n2024.01.03 10:00:00\t4\tEURUSD\tsell\tin\t1\t1.1\t4\t-3\t0\t0\t0\t10090\n2024.01.03 12:00:00\t5\tEURUSD\tbuy\tout\t1\t1.1005\t5\t-3\t0\t0\t-50\t10037\n";
  const read5 = parseTrades(mt5); assert.equal(read5.trades.length, 2); assert.match(read5.warnings.join(" "), /Commission and swap/);
  near(read5.trades.reduce((t, x) => t + x.pnl, 0), 37, 6.01);
});

test("a workbook with a List of trades sheet reads exactly like the CSV, and so does UTF-16", async () => {
  const same = async (bytes) => assert.deepEqual((await readBytes(bytes)).trades, parseTrades(EX).trades);
  await same(workbook(EX)); await same(Buffer.from(EX)); await same(Buffer.from(`\uFEFF${EX}`, "utf16le"));
  assert.equal((await readBytes(workbook(EX))).capital, 100000);
  await assert.rejects(readBytes(Buffer.from("<!DOCTYPE html><html></html>")), KillSheetError);
  await assert.rejects(readBytes(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])), KillSheetError);
});

/** A small .xlsx in the layout of a strategy report: a summary, the trades, and the properties with the capital. */
function workbook(csvText) {
  const xml = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"), col = (i) => String.fromCharCode(65 + i);
  const sheet = (rows) => `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => (v === "" ? "" : /^-?\d+(\.\d+)?$/.test(v) ? `<c r="${col(x)}${y + 1}"><v>${v}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"><is><t>${xml(v)}</t></is></c>`)).join("")}</row>`).join("")}</sheetData></worksheet>`;
  const names = ["Performance", "List of trades", "Properties"], sheets = [[["", "All"], ["Net profit", "1"]], csvText.trim().split("\n").map((l) => l.split(",")), [["name", "value"], ["Initial capital", "100000"]]];
  const files = [["xl/workbook.xml", `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="x" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`], ...sheets.map((r, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(r)])];
  const parts = [], dir = []; let at = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text), zip = deflateRawSync(raw), n = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(zip.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(zip.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, zip); dir.push(c, n); at += 30 + n.length + zip.length;
  }
  const end = Buffer.alloc(22), size = dir.reduce((t, b) => t + b.length, 0); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...dir, end]);
}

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

test("a search counts as the square root of its versions times its ideas", () => {
  assert.equal(separate(1), 1); assert.equal(separate(100), 10); assert.equal(separate(100, 4), 20); near(separate(100, 100), 100, 1e-9); near(separate(100, 500), 100, 1e-9);
  for (const [k, ideas] of [[10, 1], [20, 4], [100, 100]]) near(separate(versionsFor(k, ideas), ideas), k, 1e-9);
});

test("each number on the sheet is the point where the state changes, with everything else that is set", () => {
  const s = EXAMPLE_SHEET, state = (o) => vitals(s, o).state;
  for (const ideas of [1, 3]) { const t = turns(s, "tries", { ideas }); assert.equal(state({ tries: t.doubt - 1, ideas }), "alive"); assert.equal(state({ tries: t.doubt, ideas }), "doubt"); assert.equal(state({ tries: t.dead - 1, ideas }), "doubt"); assert.equal(state({ tries: t.dead, ideas }), "dead"); }
  assert.deepEqual([s.tries.settings.doubt, s.tries.settings.dead], [turns(s, "tries", {}).doubt, turns(s, "tries", {}).dead]);
  const one = turns(s, "cost", {}); assert.equal(state({ cost: one.doubt - 0.01 }), "alive"); assert.equal(state({ cost: one.doubt + 0.01 }), "doubt");
  const many = turns(s, "cost", { tries: 100 }); assert.equal(state({ tries: 100, cost: many.dead - 0.01 }), "doubt"); assert.equal(state({ tries: 100, cost: many.dead + 0.01 }), "dead"); near(many.dead, s.cost.dead, 1e-6); assert.ok(many.dead < one.dead);
  assert.equal(vitals(s, { cost: s.cost.profit + 0.01 }).why, "profit"); assert.notEqual(vitals(s, { cost: s.cost.profit - 0.01 }).why, "profit");
  assert.equal(vitals(s, { best: s.best.count }).why, "profit"); assert.notEqual(vitals(s, { best: s.best.count - 1 }).why, "profit");
});

test("luck's usual best is the average that the best of N reaches half the time, and the pace is what is left", () => {
  const s = EXAMPLE_SHEET;
  for (const k of [1, 10, 100]) near(bestOf(chanceOf(s.luck, luckyMean(s.luck, k)), k), 0.5, 1e-6);
  near(s.line.pace, s.luck.mean - luckyMean(s.luck, 10), 1e-6); near(s.line.pace, s.cost.dead, 0.5); near(lineOf(s, { tries: 1 }).pace, s.luck.mean, 1e-9);
  assert.equal(lineOf(s, { tries: 5000 }), null); assert.equal(judged(s, { tries: 1 }).asked.count, 1);
});

test("the kill line: how far behind the pace, crossed or not, and what standing still does", () => {
  assert.deepEqual([behind([1, 1, 1], 1).worst, behind([0, 0, 0, 0], 2).now, behind([5, -3, 1], 1).worst], [0, 8, 4]);
  const s = EXAMPLE_SHEET, live = liveOf(s, parseTrades(NEXT)); assert.equal(live.crossed, null); assert.equal(moneyWords(live.net, "USD"), "−$16,418"); near(live.now, 19511, 2); assert.ok(live.room > 0.5 && live.room < 0.7); near(s.line.climb, s.line.pace / 2, 1e-9);
  const still = liveOf(s, { trades: Array.from({ length: 2000 }, () => ({ pnl: 0 })) }); near(still.crossed, s.line.line / s.line.climb, 1.01); assert.match(liveWords(s, still), /Switch it off/); assert.ok(still.warned < still.crossed);
  // a line drawn on 97% of the redraws: about 3 in 100 of them go past it
  const x = Array.from(s.x), r = replays(x, { paths: 1000, seed: 5, pace: s.luck.mean / 2 }), k = killLine(x, s.luck, { count: 1 }); near(r.slow.filter((v) => v > k.line).length / 1000, 1 - LIMITS.line, 0.02);
});

test("the fall, the quiet stretch and the redraws", () => {
  const d = drawdown([5, -3, -4, 2, 6, -1]);
  assert.deepEqual([d.worst, d.from, d.to], [7, 0, 2]);
  assert.equal(quiet([5, -3, 1, -2, 3]), 4);
  const x = Array.from(EXAMPLE_SHEET.x), a = replays(x, { paths: 200 }), b = replays(x, { paths: 200 });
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
  assert.ok(grown.drawdown.share && grown.line.line < 1); assert.equal(steady.drawdown.share, false);
  assert.match(lineWords(grown), /% behind half its own pace/); assert.equal(killSheet(parseTrades(rows.join("\n")), { size: "money" }).compounding, false);
});

/* ---------- the words, the page, the pictures ---------- */

test("money and odds in words", () => {
  assert.deepEqual([moneyWords(41804.4, "USD", true), moneyWords(-2.149, "EUR"), moneyWords(1500, "THB"), moneyWords(0.00123, "USD")], ["+$41,804", "−€2.15", "1,500 THB", "$0.0012"]);
  assert.deepEqual([0.0199, 0.33, 0.87, 0.999, 0.00001].map(chanceWords), ["1 time in 50", "33 times in 100", "87 times in 100", "almost every time", "1 time in 100,000"]);
  const words = shareText(EXAMPLE_SHEET); for (const w of ["1 time in 50", "100 versions", "1 time in 5", "Expect $71", "1,186 settings", "35 unrelated", "$249", "21 best trades", moneyWords(EXAMPLE_SHEET.line.line, "USD")]) assert.ok(words.includes(w), w);
});

test("the sentence under the state names what did it", () => {
  const s = EXAMPLE_SHEET, why = (k) => whyWords(s, vitals(s, k), k);
  assert.match(why({ tries: 100 }), /^With 100 versions, luck does this well 1 time in 5\.$/); assert.match(why({ tries: 5000 }), /usually does this well/);
  assert.match(why({ cost: 260 }), /^At \+\$260 a trade, nothing is left/); assert.match(why({ best: 21 }), /^Without its 21 best trades, nothing is left/); assert.match(why({ cost: 230, best: 10 }), /cost and without/);
  assert.equal(expectWords(s, lineOf(s, { tries: 1 })), null); assert.equal(expectWords(s, s.line), "Expect $71 a trade, not $249.");
});

test("the page is what the sources give, holds the example, and can't reach the network", () => {
  const page = read("kill-sheet.html");
  assert.equal(page, html({ example: { ...EXAMPLE, csv: EX, after: NEXT } }), "run node kill-sheet/build.mjs");
  assert.match(page, /default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'/);
  assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|<script src|<link|import\(/);
  assert.equal(page.match(/<\/script>/g).length, 1);
});

test("a file name or a trade list can't break out of the page or the picture", () => {
  const evil = "</script><img src=x onerror=alert(1)>\u2028", page = html({ example: { name: evil, csv: `pnl\n1\n${evil}` } }, evil);
  assert.equal(page.match(/<\/script>/g).length, 1); assert.doesNotMatch(page, /<img/);
  assert.doesNotMatch(cardSvg(EXAMPLE_SHEET, { name: evil }), /<img|<script/);
});

test("the example is what demo.mjs makes, and it tells the story the pages tell", () => {
  assert.equal(EX, csv("1990-01-01", "2000-01-01"));
  assert.equal(NEXT, csv("2000-01-01", "2005-01-01"));
  const s = EXAMPLE_SHEET, root = readFileSync(at("../README.md"), "utf8"), many = killSheet(parseTrades(EX), { tries: 256, ideas: 3 });
  for (const [name, page] of [["README.md", README], ["../README.md", root]])
    for (const w of [heroWords(), moneyWords(s.net, "USD"), "$16,418", "1,186", "35 unrelated", moneyWords(s.line.pace, "USD"), moneyWords(s.cost.profit, "USD"), moneyWords(s.line.line, "USD"), moneyWords(s.drawdown.backtest, "USD"), chanceWords(s.asked.chance)]) assert.ok(page.includes(w), `${name} should say ${w}`);
  assert.deepEqual([s.tries.settings.dead, s.tries.ideas.dead, s.tries.settings.doubt, s.tries.ideas.doubt], [1186, 35, 7, 3]);
  assert.ok(README.includes(`Counted as 256 versions of 3 ideas, luck does this well ${chanceWords(many.asked.chance)}`));
  assert.ok(EXAMPLE.reveal.includes("$249") && EXAMPLE.reveal.includes("$71") && EXAMPLE.reveal.includes("115 picks") && EXAMPLE.reveal.includes("56 made money"));
});

test("README.md's tables are the studies' own numbers", () => {
  const study = JSON.parse(read("study.json")).summary, real = JSON.parse(read("real-prices.json")), grid = JSON.parse(read("settings.json")), pct = (v, d = 1) => `${Number((100 * v).toFixed(d))}%`.replace("-", "−");
  const row = (name) => README.split("\n").find((l) => l.startsWith(`| ${name} |`))?.replace(/\*\*/g, "") ?? assert.fail(`no row for ${name}`), ends = (name, ...cells) => assert.ok(row(name).endsWith(`| ${cells.join(" | ")} |`), `${name}: ${cells.join(" | ")}`), says = (w) => assert.ok(README.replace(/\n/g, " ").includes(w), w);
  for (const [name, m] of [["**Kill Sheet**", "sheet"], ["Plain t-test", "t"], ["Redrawing the trades with replacement", "redraw"], ["Shuffling the trades, comparing the Sharpe", "shuffle"]]) { const q = study.luck[m]; ends(name, pct(q.alarm), pct(q.worstAlarm), pct(q.found)); }
  for (const t of [1, 10, 100]) ends(String(t), pct(study.tries[t].alive), pct(study.tries[t].dead));
  for (const [name, m] of [["The backtest's worst fall", "backtest"], ["2 times that", "double"], ["The 95% line of shuffled trades", "shuffle"], ["A flat line that is as patient", "flat"], ["**The kill line**", "sheet"]]) { const q = study.line[m]; ends(name, pct(q.healthy), pct(q.faded), pct(q.turned), pct(q.slow)); }
  for (const [name, i] of [["All the picks", 0], ["ALIVE", 1], ["IN DOUBT", 2], ["DEAD", 3]]) { const g = real.groups[i]; assert.equal(g.name, name); ends(name, g.count, pct(g.picked, 2), pct(g.said, 2), pct(g.after, 2), `${g.made} of ${g.count}`); }
  for (const r of grid.table) if ([20, 68, 88, 100].includes(r.settings)) ends(`${r.settings} settings, ${r.label.toLowerCase().replace("bollinger", "Bollinger")}`, r.root, r.worth["0.05"], r.worth["0.2"], r.worth["0.5"]);
  ends(`All ${grid.together.settings} settings of the 3 rules`, grid.together.root, ...["0.05", "0.2", "0.5"].map((q) => grid.together.worth[q]));
  const { family, picked, hard, line } = study;
  says(`ALIVE ${pct(family[100].alive)} of the time (${pct(family[100].worst)} in the worst kind`); says(`showed ${picked.was.toFixed(1)} times the edge it had`); says(`number was ${picked.said.toFixed(2)} of it, in the ${Math.round(100 * picked.drawn)} of 100 cases`); says(`(${pct(line.sheet.worst)} for its worst kind)`);
  says(`${pct(picked.ignored)} of the healthy ones cross the line. Held to half of what the sheet expects, ${pct(picked.counted)}`); says(`After twice that, ${pct(line.sheet.twice)} of the healthy ones`); says(`up to ${pct(hard.martingale)} of the time`); says(`up to ${pct(hard.spells)}.`); says(`up to ${pct(hard.ladder)}.`);
  says(`promised ${Math.round(real.groups[0].picked / real.groups[0].after)} times what came. The sheet promised ${Math.round(real.groups[0].said / real.groups[0].after)} times`); says(`${real.inside.aliveBefore1985} of those ${real.groups[1].count} picks`); says(`(p = ${real.inside.p})`);
  const root = readFileSync(at("../README.md"), "utf8"); for (const w of [study.line.backtest.healthy, study.line.sheet.healthy, study.luck.shuffle.found, study.luck.sheet.found]) assert.ok(root.includes(pct(w)), pct(w));
  assert.ok(root.includes(`${picked.was.toFixed(1)} times the edge it had`) && root.includes(`${picked.said.toFixed(2)} of it`));
});

test("the pictures are up to date, and the studies still give their rates", async () => {
  const said = await Promise.all([["hero.mjs", "--check"], ["study.mjs", "--check"]].map((a) => run(process.execPath, [at(a[0]), a[1]])));
  assert.match(said[0].stdout, /up to date/); assert.match(said[1].stdout, /match/);
});

test("the command line: the sheet, a report, a card, JSON, and clear errors", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir }), ex = at("example/aud-usd-best-of-100.csv");
  const a = cli(ex, "--tries", "100", "--html", "r.html", "--card", "c.svg");
  assert.equal(a.status, 0, a.stderr); assert.match(a.stdout, /IN DOUBT {2}With 100 versions, luck does this well 1 time in 5\.\nExpect \$71 a trade, not \$249\./); assert.doesNotMatch(a.stdout, /\x1b/);
  assert.match(readFileSync(join(dir, "r.html"), "utf8"), /id="kill-sheet"/); assert.match(readFileSync(join(dir, "c.svg"), "utf8"), /^<svg/);
  const j = JSON.parse(cli(ex, "--json", "--tries", "2").stdout); assert.equal(j.state, "alive"); assert.equal(j.tries.ideas.dead, 35); assert.equal(j.expect.unit, "money");
  const l = cli(ex, "--tries", "100", "--live", at("example/aud-usd-the-next-five-years.csv")); assert.match(l.stdout, /LIVE {2}68 trades since: −\$16,418.*kill line is at \$[\d,]+\./);
  writeFileSync(join(dir, "bad.csv"), "a,b\n1,2\n");
  for (const [args, code, words] of [[["bad.csv"], 1, /No profit and loss column/], [["none.csv"], 1, /There is no file/], [[], 2, /Give one file/], [["bad.csv", "--tries", "0"], 2, /whole number/], [["bad.csv", "--nope"], 2, /Unknown option/], [["bad.csv", "--tries", "2", "--ideas", "3"], 2, /can't be more/]]) { const r = cli(...args); assert.equal(r.status, code, args.join(" ")); assert.match(r.stderr, words); assert.doesNotMatch(r.stderr, /\n\s+at /); }
});
