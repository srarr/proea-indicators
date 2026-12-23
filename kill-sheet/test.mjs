#!/usr/bin/env node
// Checks the Kill Sheet: the reader, the numbers, the packed page, the pictures and what README.md says.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/test.mjs     Node 20+, no dependencies, no network, about ten seconds
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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
import { LIMITS, behind, bestOf, chanceOf, drawdown, judged, killLine, killSheet, lineOf, lining, liveOf, luck, luckyMean, quiet, random, replays, separate, shuffles, sizeFor, standsAt, tail, together, triesTo, turns, versionsFor, vitals } from "./kill-sheet.mjs";
import { KillSheetError, MAX_TRADES, only, parseTrades, readBytes, sample } from "./reader.mjs";
import { browser } from "./stand-in.mjs";
import { askWords, catchWords, chanceWords, costPoint, expectWords, killLines, limitWords, lineWords, liveWords, moneyWords, nowWords, postLength, rareWords, shareText, slowWords, stampWords, usedUp, versionsWords, whyWords } from "./words.mjs";

const at = (f) => fileURLToPath(new URL(f, import.meta.url)), read = (f) => readFileSync(at(f), "utf8");
const EX = read("example/aud-usd-best-of-100.csv"), README = read("README.md");
/** A strategy that risks a share of an account of 10,000: `edge(i)` is what trade i adds to it. */
const growing = (n, edge) => { let e = 10000; return ["Trade #,Type,Date and time,Signal,Price USD,Position size (qty),Net P&L USD,Net P&L %,Cumulative P&L USD,Cumulative P&L %", ...Array.from({ length: n }, (_, i) => { const p = e * edge(i), q = e / 100, d = (k) => new Date(Date.UTC(2019, 0, 1 + 2 * i + k)).toISOString().slice(0, 10); e += p; return [["Exit long", 1, 100 + p / q], ["Entry long", 0, 100]].map(([type, k, price]) => `${i + 1},${type},${d(k)} 12:00,x,${price.toFixed(6)},${q.toFixed(4)},${p.toFixed(2)},1,${(e - 10000).toFixed(2)},${((e - 10000) / 100).toFixed(4)}`).join("\n"); })].join("\n"); };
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
  const euro = "Datum;P&L\n01.02.2024;1.250\n02.02.2024;-3.100\n03.02.2024;2.400"; assert.deepEqual(pnl(euro), [1250, -3100, 2400]); assert.match(warned(euro), /1\.250 was read as 1250/);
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

const NAMES = {
  "simplified Chinese": ["交易 #,类型,日期和时间,信号,价格 USD,仓位大小（数量）,净损益 USD,净损益 %,累计P&L USD,累计P&L %", { "Entry long": "多头进场", "Exit long": "多头出场", "Entry short": "空头进场", "Exit short": "空头出场" }],
  "traditional Chinese": ["交易 #,類型,日期和時間,訊號,價格 USD,Size (qty),淨損益 USD,淨損益 %,累積損益 USD,累積損益 %", { "Entry long": "多頭進場", "Exit long": "多頭出場", "Entry short": "空頭進場", "Exit short": "空頭出場" }],
  Japanese: ["トレード番号,タイプ,日時,シグナル,価格 USD,ポジションサイズ（数量）,純損益 USD,純損益 %,累積損益 USD,累積損益 %", { "Entry long": "ロングエントリー", "Exit long": "ロング決済", "Entry short": "ショートエントリー", "Exit short": "ショート決済" }],
  "a language that doesn't exist": ["Bem #,Wot,Dul fen hin,Sib,Pral USD,Gron,Vek USD,Vek %,Sumvek USD,Sumvek %", { "Entry long": "in-hoi", "Exit long": "ut-hoi", "Entry short": "in-lau", "Exit short": "ut-lau" }],
};
const inWords = (text, [head, words]) => [head, ...text.trim().split("\n").slice(1).map((l) => l.replace(/(?:Entry|Exit) (?:long|short)/, (w) => words[w]))].join("\n");

test("TradingView's list in any language is the English one: the columns are found by what adds up", async () => {
  const want = parseTrades(EX);
  for (const [name, lang] of Object.entries(NAMES)) {
    const text = inWords(EX, lang), got = parseTrades(text), [head] = text.split("\n");
    assert.deepEqual([got.trades, got.capital, got.currency, got.source], [want.trades, want.capital, want.currency, "tradingview"], name);
    assert.ok(got.warnings.some((w) => w.includes(`read from the column ${head.split(",")[6]}, because ${head.split(",")[8]} adds it up`)), name); // it says which column it took
    const rows = text.split("\n"), back = [rows[0]];
    for (let i = rows.length - 2; i > 0; i -= 2) back.push(rows[i], rows[i + 1]);
    assert.deepEqual(parseTrades(back.join("\n")).trades, want.trades, `${name}, newest first`);
    assert.deepEqual((await readBytes(workbook(text))).trades, want.trades, `${name}, as a workbook`);
  }
  // decimal commas and semicolons, as Europe writes them
  const eu = inWords(EX, NAMES["a language that doesn't exist"]).replaceAll(",", ";").replaceAll(".", ",");
  assert.deepEqual(parseTrades(eu).trades, want.trades);
  // the position that is still open, by the words that real exports use
  for (const [name, open] of [["simplified Chinese", "开盘价"], ["Japanese", "未決済"]]) {
    const last = EX.trim().split("\n").at(-2).split(",")[3], rows = inWords(EX, NAMES[name]).split("\n"), at = rows.length - 2;
    assert.ok(rows[at].includes(last));
    rows[at] = rows[at].replace(last, open);
    assert.equal(parseTrades(rows.join("\n")).trades.length, 167); assert.match(warned(rows.join("\n")), /1 open trade left out/);
  }
});

test("a short, one-sided, filtered or shuffled list in another language is read right or turned away, never counted twice", async () => {
  const HEADS = { now: "Bem #,Wot,Dul,Sib,Pral USD,Gron (q),Gron (v),Vek USD,Vek %,Upa USD,Upa %,Nid USD,Nid %,Sumvek USD,Sumvek %", old: "Bem #,Wot,Sib,Dul,Pral USD,Gron,Vek USD,Vek %,Sumvek USD,Sumvek %,Upa USD,Upa %,Nid USD,Nid %" };
  // [long or short, bought or sold at, closed at]; ten pieces each, 1.50 in costs; `same` opens and closes on one bar
  const list = (trades, { layout = "now", same = false } = {}) => {
    let sum = 0;
    return trades.map(([way, a, b], i) => {
      const won = Math.round(1000 * (way === "hoi" ? b - a : a - b)) / 100 - 1.5, t = [day(i + 1, "10:00"), day(i + 1, same ? "10:00" : "12:00")], put = (word, at, name, price) => (layout === "now" ? [i + 1, `${word}-${way}`, at, name, price, 10, 10 * a, won, (won / a / 10 * 100).toFixed(2), Math.abs(won) + 1, 1, -Math.abs(won) - 2, -1, sum, (sum / 1000).toFixed(2)] : [i + 1, `${word}-${way}`, name, at, price, 10, won, (won / a / 10 * 100).toFixed(2), sum, (sum / 1000).toFixed(2), Math.abs(won) + 1, 1, -Math.abs(won) - 2, -1]).join(",");
      sum = Math.round(100 * (sum + won)) / 100;
      return [put("ut", t[1], ["z", "y"][i % 2], b), put("in", t[0], "q", a)];
    });
  }, text = (rows, layout = "now") => [HEADS[layout], ...rows.flat()].join("\n"), shown = (q) => q.trades.map((t) => [t.pnl, t.dir, t.in, t.out]);
  const T = [["hoi", 100, 103], ["lau", 103, 104], ["hoi", 104, 104], ["lau", 104, 101], ["hoi", 101, 100.5], ["hoi", 100.5, 102]], want = [[28.5, 1, 100, 103], [-11.5, -1, 103, 104], [-1.5, 1, 104, 104], [28.5, -1, 104, 101], [-6.5, 1, 101, 100.5], [13.5, 1, 100.5, 102]], longs = T.filter(([w]) => w === "hoi");
  for (const layout of ["now", "old"]) {
    const rows = list(T, { layout });
    assert.deepEqual(shown(parseTrades(text(rows, layout))), want, layout);
    assert.deepEqual(shown(parseTrades(text([...rows].reverse(), layout))), want, `${layout}, newest first`);
    assert.deepEqual(shown(parseTrades(text([3, 0, 5, 2, 4, 1].map((i) => rows[i]), layout))), want, `${layout}, sorted by another column`);
    assert.deepEqual(shown(await readBytes(workbook(text(rows, layout)))), want, `${layout}, as a workbook`);
    // two trades, one trade, and only longs, one of which made nothing
    assert.deepEqual(shown(parseTrades(text(rows.slice(0, 2), layout))), want.slice(0, 2)); assert.deepEqual(shown(parseTrades(text(rows.slice(0, 1), layout))), want.slice(0, 1));
    assert.deepEqual(shown(parseTrades(text(list(longs, { layout }), layout))), [[28.5, 1, 100, 103], [-1.5, 1, 104, 104], [-6.5, 1, 101, 100.5], [13.5, 1, 100.5, 102]]);
    // only the winners, as a filter in a spreadsheet leaves them: read right, and said
    const won = parseTrades(text([0, 3, 5].map((i) => rows[i]), layout)); assert.deepEqual(shown(won), [0, 3, 5].map((i) => want[i])); assert.match(won.warnings.join(" "), /3 trade numbers are missing from the list, so this is not the whole backtest/);
  }
  assert.match(warned(EX.replace(/^7,.*\n/gm, "")), /1 trade number is missing/);
  // all on one bar: which row is the exit can't be seen, so the profit is read and the direction is not claimed
  const bar = parseTrades(text(list(T, { same: true }))); assert.deepEqual(shown(bar), want.map(([w]) => [w, null, null, null]));
  // no trade that made money: the direction isn't known
  assert.deepEqual(parseTrades(text(list([["hoi", 100, 99], ["hoi", 99, 99.1], ["hoi", 99.1, 98]]))).trades.map((t) => [t.pnl, t.dir]), [[-11.5, null], [-0.5, null], [-12.5, null]]);
  // one entry with two exits under one number
  const parts = list(T), two = parts[0][0].split(","); two[2] = day(1, "13:00"); two[4] = 102; two[7] = 18.5; two[13] = 47;
  const split = parts.map((g, i) => (i ? g.map((l) => { const c = l.split(","); c[13] = Math.round(100 * (Number(c[13]) + 18.5)) / 100; return c.join(","); }) : [...g, two.join(",")]));
  assert.deepEqual(parseTrades(text(split)).trades.map((t) => t.pnl), [28.5, 18.5, -11.5, -1.5, 28.5, -6.5, 13.5]);
  // the exits alone, or a word nobody else uses
  assert.throws(() => parseTrades(text(list(T).map(([x]) => [x]))), /another language, and its columns can't be told apart\. Set TradingView to English/);
});

test("a list with a total under it, or with columns taken out, never counts a trade twice", () => {
  const head = "Trade #,Tipo,Data/Hora,Sinal,Preço USD,Qtd,Valor,Net P&L USD,Net P&L %,Run-up USD,Run-up %,Drawdown USD,Drawdown %,Cumulative P&L USD,Cumulative P&L %", won = [12.5, -4, 0, 7.25, -3];
  const rows = won.flatMap((w, i) => [["Saída comprada", "12:00", 100 + w], ["Entrada comprada", "10:00", 100]].map(([type, h, price]) => [i + 1, type, day(i + 1, h), "x", price, 1, 100, w, w, 20, 20, -20, -20, won.slice(0, i + 1).reduce((a, b) => a + b, 0), 1])), list = (keep, n = 5, more = []) => [head.split(","), ...rows.slice(0, 2 * n), ...more].map((r) => r.filter((_, i) => keep(i)).join(",")).join("\n");
  const total = parseTrades(list(() => true, 5, [["Total", "", "", "", "", "", "", 12.75, "", "", "", "", "", "", ""]])); assert.deepEqual(total.trades.map((t) => [t.pnl, t.dir]), won.map((w) => [w, 1])); assert.match(total.warnings.join(" "), /1 (?:total row|row under the list) left out/);
  // without the columns with a percent, with too few trades to see what adds up; and without the type
  for (const n of [1, 2, 5]) assert.deepEqual(pnl(list((i) => ![8, 10, 12, 14].includes(i), n)), won.slice(0, n));
  assert.match(warned(list((i) => ![8, 10, 12, 14].includes(i), 2)), /Each trade stands on two rows in this file\. One of them was read/);
  assert.deepEqual(pnl(EX.split("\n").filter(Boolean).map((l) => l.split(",").filter((_, i) => i !== 1).join(",")).join("\n")), pnl(EX));
  // two exits under one number, and nothing to tell them from the entry
  assert.throws(() => parseTrades("Trade #,Tipo,Net P&L USD,Nota\n1,ab,5,x\n1,cd,5,y\n1,ef,6,z\n2,ab,3,x\n2,cd,3,y\n2,ef,4,z"), /same trade number stands on more than one row with the same Net P&L USD/);
  // an account number on every row, and the same result twice, are two trades
  assert.deepEqual(pnl("Account,Symbol,P&L,Note\n77,ES,5,a\n77,ES,5,b\n77,ES,-3,c"), [5, 5, -3]);
});

test("a price or a size with three decimals is no thousand, when the rest of the file writes a dot", () => {
  const yen = parseTrades("Symbol,Side,Size,Entry price,Exit price,Exit time,Profit\nUSDJPY,Long,1.149,151.204,151.330,2026-01-05 10:00,14.48\nUSDJPY,Short,2.250,151.330,151.105,2026-01-06 10:00,50.63");
  assert.deepEqual(trade(yen), [[14.48, 1, 1.149, 151.204, 151.33], [50.63, -1, 2.25, 151.33, 151.105]]);
  // and a comma in a file that writes a comma
  assert.deepEqual(trade(parseTrades("Symbol;Side;Size;Entry price;Exit price;Exit time;Profit\nUSDJPY;Long;1,149;151,204;151,330;2026-01-05 10:00;14,48\nUSDJPY;Short;2,250;151,330;151,105;2026-01-06 10:00;50,63")), [[14.48, 1, 1.149, 151.204, 151.33], [50.63, -1, 2.25, 151.33, 151.105]]);
  // the P&L too, and it says how it was read
  const small = parseTrades("Date,Price,P&L\n2026-01-05,10.5,1.250\n2026-01-06,10.75,-2.125"); assert.deepEqual(small.trades.map((t) => t.pnl), [1.25, -2.125]); assert.match(small.warnings.join(" "), /1\.250 was read as 1\.25/);
});

test("a running total under the name of a profit is found out", () => {
  const rows = [5, -3, 8, 2, -1, 4].map((v, i, all) => `2024-01-0${i + 1},${all.slice(0, i + 1).reduce((a, b) => a + b, 0)}.00,${v}.00`);
  assert.deepEqual(pnl(`Date,Profit,Each\n${rows.join("\n")}`), [5, -3, 8, 2, -1, 4]);
  // two columns that are 0 in most rows agree by themselves
  const flat = Array.from({ length: 100 }, (_, i) => [day(1 + (i % 28)), ...(i % 50 === 9 ? [-4.12, -0.63] : [0, 0])].join(",")); assert.equal(pnl(`Date,Profit,Other\n${flat.join("\n")}`).reduce((a, b) => a + b, 0).toFixed(2), "-8.24");
  assert.match(warned(`Date,Profit,Each\n${rows.join("\n")}`), /read from the column Each, because Profit adds it up/);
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

/* ---------- whole reports, as the platforms write them ---------- */

const POSITIONS = [["2024.01.02 10:00:00", "100001", "EURUSD", "buy", "1", "1.10000", "", "", "2024.01.02 15:00:00", "1.10500", "-7.00", "-1.20", "500.00"], ["2024.01.03 10:00:00", "100002", "EURUSD", "sell", "1", "1.10500", "", "", "2024.01.03 15:00:00", "1.10800", "-7.00", "0.00", "-300.00"], ["2024.01.04 10:00:00", "100003", "XAUUSD", "buy", "1", "2050.10", "", "", "2024.01.04 15:00:00", "2062.41", "-7.40", "0.00", "1 231.00"]];
const DEALS = [["2024.01.01 00:00:00", "1", "", "balance", "", "", "", "", "0.00", "0.00", "0.00", "10 000.00", "10 000.00", ""], ...POSITIONS.flatMap(([t, id, sym, side, vol, open, , , t2, close, com, swap, profit], i) => [[t, String(2 * i + 2), sym, side, "in", vol, open, id, com, "0.00", "0.00", "0.00", "0", ""], [t2, String(2 * i + 3), sym, side === "buy" ? "sell" : "buy", "out", vol, close, `9${id}`, "0.00", "0.00", swap, profit, "0", "tp"]])];
const HISTORY = [["Trade History Report"], ["Name:", "", "", "Test"], ["Account:", "", "", "1 (USD, Demo)"], ["Positions"], ["Time", "Position", "Symbol", "Type", "Volume", "Price", "S / L", "T / P", "Time", "Price", "Commission", "Swap", "Profit"], ...POSITIONS, ["Orders"], ["Open Time", "Order", "Symbol", "Type", "Volume", "Price", "S / L", "T / P", "Time", "State", "", "Comment"], ...POSITIONS.map((p) => [p[0], p[1], p[2], p[3], "1 / 1", "market", "", "", p[0], "filled", "", ""]), ["Deals"], ["Time", "Deal", "Symbol", "Type", "Direction", "Volume", "Price", "Order", "Commission", "Fee", "Swap", "Profit", "Balance", "Comment"], ...DEALS, ["Balance:", "", "", "11 408.40"], ["Total Net Profit:", "", "", "1 408.40", "", "Gross Profit:", "", "", "1 715.40"]].map((r) => r.join("\t")).join("\r\n");

test("a whole MetaTrader 5 history: one of its three lists is the trades, and the costs are taken off", () => {
  const q = parseTrades(HISTORY); assert.deepEqual(q.trades.map((t) => Math.round(100 * t.pnl) / 100), [491.8, -307, 1223.6]); assert.match(q.warnings.join(" "), /Commission and swap/);
});

test("a whole Interactive Brokers statement: the closing fills only, with their realized result", () => {
  const head = "Trades,Header,DataDiscriminator,Asset Category,Currency,Symbol,Date/Time,Quantity,T. Price,C. Price,Proceeds,Comm/Fee,Basis,Realized P/L,MTM P/L,Code", fill = (sym, at, qty, price, real, code) => `Trades,Data,Order,Stocks,USD,${sym},"${at}",${qty},${price},${price},0,-1,0,${real},0,${code}`;
  const text = ["Statement,Header,Field Name,Field Value", "Statement,Data,BrokerName,Interactive Brokers", "Account Information,Header,Field Name,Field Value", "Account Information,Data,Base Currency,USD", head, fill("AAPL", "2024-01-16, 09:35:00", 100, 185, 0, "O"), fill("AAPL", "2024-01-16, 15:35:00", -100, 187, 198, "C"), fill("MSFT", "2024-01-17, 09:35:00", 50, 385, 0, "O"), fill("MSFT", "2024-01-17, 15:35:00", -50, 383, -102, "C"), "Trades,SubTotal,,Stocks,USD,AAPL,,0,,,0,-2,0,198,0,", "Trades,Total,,Stocks,USD,,,,,,0,-4,0,96,0,"].join("\n");
  assert.deepEqual(pnl(text), [198, -102]);
});

test("each number is read by its own marks, and a guess is said", () => {
  assert.deepEqual(pnl('Date,P&L\n2024-01-01,"1,234.50"\n2024-01-02,"1,234"\n2024-01-03,-0.5'), [1234.5, 1234, -0.5]);
  assert.deepEqual(pnl('Date,P&L\n2024-01-01,"1,23,456.50"\n2024-01-02,-500'), [123456.5, -500]);
  assert.match(warned("Datum;P&L\n01.02.2024;300\n02.02.2024;1,250"), /1,250 was read as 1\.25/);
  assert.throws(() => parseTrades("Date,Symbol,P&L\n2024-01-16,ES,300\n2024-01-17,ES,1,250.00"), /comma and no quotes/);
});

test("money before points, clocks beside dates, open trades and totals left out", () => {
  assert.deepEqual(pnl("Date,Pips,Profit\n2024-01-01,12,120\n2024-01-02,-5,-50"), [120, -50]);
  assert.deepEqual(pnl("Exit Date,Exit Time,P&L\n20240103,3:00 p.m.,3\n20240103,9:00 a.m.,2\n20240102,1:00 p.m.,1"), [1, 2, 3]);
  const open = parseTrades("Entry Date,Exit Date,P&L\n2024-01-01,2024-01-02,5\n2024-01-03,2024-01-04,-3\n2024-01-05,,9"); assert.deepEqual(open.trades.map((t) => t.pnl), [5, -3]); assert.match(open.warnings.join(" "), /open/);
});

/* ---------- MetaTrader's web pages, with made-up trades in the real layout ---------- */

// a cell is its text, or [text, how many columns it spans, whether it is hidden]
const webPage = (made, rows, end = "</table></div></body></html>") => `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">\n<html><head><title>Report</title><meta name="generator" content="${made}"><style type="text/css"><!-- td { font: 8pt Tahoma; } tr.a>td { color: red } --></style></head><body><div align=center><table cellspacing=1 border=0>\n${rows.map((r) => `<tr bgcolor=#E0E0E0 align=right>${r.map((c) => { const [text, span = 1, hidden = false] = [c].flat(); return `<td${span > 1 ? ` colspan=${span}` : ""}${hidden ? ' class="hidden"' : ""} title="a > b">${text === "" ? "&nbsp;" : String(text).replace(/&(?!nbsp)/g, "&amp;").replace(/</g, "&lt;")}</td>`; }).join("")}</tr>`).join("\n")}\n${end}`;
const HEAD4 = ["Ticket", "Open Time", "Type", "Size", "Item", "Price", "S / L", "T / P", "Close Time", "Price", "Commission", "Taxes", "Swap", "Profit"];
const STATEMENT = (last = "97.40") => webPage("MetaQuotes Software Corp.", [[["<b>Account: 7</b>", 2], ["Name: A & B", 5], ["Currency: USD", 2], ["2026 March 1, 10:00", 5]], [["Closed Transactions:", 14]], HEAD4,
  ["900", "2026.01.05 08:00:00", "balance", ["Deposit", 10], "2 000.00"],
  ["901", "2026.01.05 10:00:00", "buy", "0.10", "eurusd", "1.10000", "0.00000", "0.00000", "2026.01.05 12:00:00", "1.10100", "-0.70", "0.00", "0.00", "10.00"], [["&nbsp;", 9], "777", ["my robot[tp]", 3]],
  ["902", "2026.01.06 10:00:00", "sell", "0.10", "eurusd", "1.10200", "0.00000", "0.00000", "2026.01.07 12:00:00", "1.10500", "-0.70", "0.00", "-0.20", "-30.00"],
  ["903", "2026.01.08 10:00:00", "buy limit", "0.10", "eurusd", "1.09000", "0.00000", "0.00000", "2026.01.08 12:00:00", "1.10500", ["cancelled", 4]],
  ["904", "2026.01.09 10:00:00", "sell", "1.00", "eurjpy.x", "160.000", "0.000", "0.000", "2026.01.09 11:00:00", "159.812", "-1.00", "0.00", "0.00", "120.00"],
  [["&nbsp;", 10], "-2.40", "0.00", "-0.20", "100.00"], [["<b>Closed P/L:</b>", 12], [last, 2]], [["Open Trades:", 14]], HEAD4, ["905", "2026.01.10 10:00:00", "buy", "0.10", "eurusd", "1.10000", "0.00000", "0.00000", "", "1.20000", "-0.70", "0.00", "0.00", "1 000.00"], [["&nbsp;", 10], "-0.70", "0.00", "0.00", "1 000.00"], [["Summary:", 14]], [["Balance:", 2], ["2 097.40", 2], ["Equity:", 3], ["3 096.70", 7]], [["Total Net Profit:", 2], [last, 2]]]);
const TESTER4 = (rows) => webPage("MetaQuotes Software Corp.", [[["Symbol", 2], ["EURUSD (Euro vs US Dollar)", 4]], ["Initial deposit", "1000.00", "", "", "Spread", "2"], ["Total net profit", rows.filter((r) => r.length === 10).reduce((t, r) => t + Number(r[8]), 0).toFixed(2)]]).replace("</table></div></body></html>", `<tr><td colspan=2><tr></table><table>\n${webPage("", [["#", "Time", "Type", "Order", "Size", "Price", "S / L", "T / P", "Profit", "Balance"], ...rows]).split("border=0>\n")[1]}`);

test("a MetaTrader 4 statement: the closed trades with their costs, and nothing else on the page", async () => {
  const q = await readBytes(Buffer.from(STATEMENT())), said = q.warnings.join(" ");
  assert.deepEqual(q.trades.map((t) => [Math.round(100 * t.pnl), t.dir, t.qty, t.in, t.out, t.sym]), [[930, 1, 0.1, 1.1, 1.101, "EURUSD"], [-3090, -1, 0.1, 1.102, 1.105, "EURUSD"], [11900, -1, 1, 160, 159.812, "EURJPY.X"]]);
  assert.deepEqual([q.trades[0].entry, q.trades[0].exit, q.capital, q.currency], [Date.UTC(2026, 0, 5, 10), Date.UTC(2026, 0, 5, 12), 2000, "USD"]);
  assert.match(said, /1 open trade left out/); assert.match(said, /1 cancelled order left out/); assert.match(said, /Commission and swap were taken into the profit/); assert.doesNotMatch(said, /adds? up to|missing/);
  // one market with three decimals
  assert.deepEqual((await readBytes(Buffer.from(webPage("MetaQuotes Software Corp.", [["Closed Transactions:"], HEAD4, ["1", "2026.01.05 10:00:00", "buy", "0.10", "usdjpy", "151.204", "0.000", "0.000", "2026.01.05 12:00:00", "151.330", "0.00", "0.00", "0.00", "8.33"], ["2", "2026.01.06 10:00:00", "sell", "0.10", "usdjpy", "151.330", "0.000", "0.000", "2026.01.06 12:00:00", "151.105", "0.00", "0.00", "0.00", "14.89"]])))).trades.map((t) => [t.in, t.out]), [[151.204, 151.33], [151.33, 151.105]]);
  // the report's own total is the check, and a page without its end was cut off
  assert.match((await readBytes(Buffer.from(STATEMENT("250.00")))).warnings.join(" "), /says that the result is 250\.00, and the trades in its list add up to 97\.40/);
  assert.match((await readBytes(Buffer.from(STATEMENT().split("</table></div>")[0]))).warnings.join(" "), /looks cut off/);
});

test("MetaTrader 4's tester: the profit stands on the row that closes, and an order closed in two parts keeps its entry", async () => {
  const none = ["", 2], q = await readBytes(Buffer.from(TESTER4([["1", "2026.01.05 10:00", "buy", "1", "1.00", "1.10000", "1.09000", "1.12000", none], ["2", "2026.01.05 11:00", "modify", "1", "1.00", "1.10000", "1.10000", "1.12000", none], ["3", "2026.01.05 12:00", "close", "1", "0.40", "1.10100", "1.10000", "1.12000", "40.00", "1040.00"],
    ["4", "2026.01.06 10:00", "t/p", "2", "0.60", "1.12000", "1.10000", "1.12000", "1200.00", "2240.00"], ["5", "2026.01.07 10:00", "sell", "3", "0.10", "1.12000", "1.13000", "0.00000", none], ["6", "2026.01.07 12:00", "s/l", "3", "0.10", "1.13000", "1.13000", "0.00000", "-100.00", "2140.00"], ["7", "2026.01.08 10:00", "sell stop", "4", "0.10", "1.11000", "1.13000", "0.00000", none], ["8", "2026.01.08 11:00", "sell", "4", "0.10", "1.11000", "1.13000", "0.00000", none], ["9", "2026.01.09 12:00", "close at stop", "4", "0.10", "1.11000", "1.13000", "0.00000", "0.00", "2140.00"]]), "utf8"));
  assert.deepEqual(q.trades.map((t) => [t.pnl, t.dir, t.in, t.out, t.entry]), [[40, 1, 1.1, 1.101, Date.UTC(2026, 0, 5, 10)], [1200, 1, 1.1, 1.12, Date.UTC(2026, 0, 5, 10)], [-100, -1, 1.12, 1.13, Date.UTC(2026, 0, 7, 10)], [0, -1, 1.11, 1.11, Date.UTC(2026, 0, 8, 11)]]);
  assert.deepEqual([q.capital, q.warnings], [1000, []]);
  // a hole in the list shows in its own balance
  const cut = await readBytes(Buffer.from(TESTER4([["1", "2026.01.05 10:00", "buy", "1", "1.00", "1.10000", "0", "0", none], ["2", "2026.01.05 12:00", "close", "1", "1.00", "1.10100", "0", "0", "100.00", "1100.00"], ["5", "2026.01.07 10:00", "sell", "3", "0.10", "1.12000", "0", "0", none], ["6", "2026.01.07 12:00", "s/l", "3", "0.10", "1.13000", "0", "0", "-100.00", "1500.00"]])));
  assert.match(cut.warnings.join(" "), /balance in the report doesn't follow from its trades in 1 row/);
});

test("MetaTrader 5's history and tester, in UTF-16, in another language and as a sheet", async () => {
  const bytes = (t) => Buffer.from(`\uFEFF${t}`, "utf16le"), far = { Positions: "Позиции", Deals: "Сделки", Orders: "Ордера", Time: "Время", Position: "Позиция", Symbol: "Символ", Type: "Тип", Volume: "Объем", Price: "Цена", Commission: "Комиссия", Swap: "Своп", Profit: "Прибыль", Direction: "Направление", Deal: "Сделка", Balance: "Баланс", Order: "Ордер", Fee: "Сбор", Comment: "Комментарий" };
  const history = [["Trade History Report"], ["Account:", "7 (EUR, Demo-Server, demo, Hedge)"], ["Positions"], ["Time", "Position", "Symbol", "Type", "Volume", "Price", "S / L", "T / P", "Time", "Price", "Commission", "Swap", ["Profit", 2]], ...POSITIONS.map((p) => [...p.slice(0, 4), ["robot", 8, true], ...p.slice(4, 12), [p[12], 2]]), ["Open Positions"], ["Time", "Position", "Symbol", "Type", "Volume", "Price", "S / L", "T / P", "Market Price", "Swap", "Profit"], ["2024.01.05 10:00:00", "9", "EURUSD", "buy", "1", "1.1", "", "", "1.2", "0", "10 000.00"], ["Total Net Profit:", "1 408.40"]], abroad = history.map((r) => r.map((c) => (Array.isArray(c) ? [far[c[0]] ?? c[0], ...c.slice(1)] : far[c] ?? c)));
  const want = [[491.8, 1, 1.1, 1.105], [-307, -1, 1.105, 1.108], [1223.6, 1, 2050.1, 2062.41]], shown = (q) => q.trades.map((t) => [Math.round(100 * t.pnl) / 100, t.dir, t.in, t.out]);
  for (const rows of [history, abroad]) { const q = await readBytes(bytes(webPage("client terminal", rows))); assert.deepEqual(shown(q), want); assert.equal(q.currency, "EUR"); assert.doesNotMatch(q.warnings.join(" "), /says that/); }
  assert.deepEqual(shown(parseTrades({ rows: abroad.map((r) => r.filter((c) => !c[2] || !Array.isArray(c)).map((c) => (Array.isArray(c) ? c[0] : c))) })), want);

  // the tester's deals: a commission on the way in and on the way out, two parts, and a turn from long to short
  let balance = 1000;
  const deal = (at, side, way, size, price, com, won) => { balance += com + won; return [at, String(at.length + balance), "EURUSD", side, way, size, price, "1", com.toFixed(2), "0.00", won.toFixed(2), balance.toFixed(2), ""]; };
  const rows = [["Settings"], [["Currency:", 3], ["USD", 10]], ["Deals"], ["Time", "Deal", "Symbol", "Type", "Direction", "Volume", "Price", "Order", "Commission", "Swap", "Profit", "Balance", "Comment"], ["2026.01.01 00:00:00", "1", "", "balance", "", "", "", "", "0.00", "0.00", "1 000.00", "1 000.00", ""]], deals = [["2026.01.05 10:00:00", "buy", "in", "1.00", "1.10000", -4, 0], ["2026.01.05 12:00:00", "sell", "out", "0.50", "1.10200", -2, 100], ["2026.01.06 10:00:00", "sell", "in/out", "1.00", "1.10100", -4, 50], ["2026.01.07 10:00:00", "buy", "out", "0.50", "1.10100", -2, 0]].map((d, i) => { const r = deal(...d); r[1] = String(i + 2); return r; });
  for (const words of [(c) => c, (c) => far[c] ?? c]) {
    const q = await readBytes(bytes(webPage("strategy tester", [...rows, ...deals, [["", 8], "-12.00", "0.00", "150.00", "1 138.00"]].map((r) => r.map((c) => (Array.isArray(c) ? c : words(c)))))));
    assert.deepEqual(q.trades.map((t) => [Math.round(100 * t.pnl) / 100, t.dir, t.qty, t.in, t.out]), [[96, 1, 0.5, 1.1, 1.102], [46, 1, 0.5, 1.1, 1.101], [-4, -1, 0.5, 1.101, 1.101]]); // the last one made nothing and paid its costs
    assert.deepEqual([q.capital, q.currency], [1000, "USD"]);
  }
});

test("a web page that is no report is turned away with the way out, and a hostile one can't make it hang", async () => {
  const page = (t) => readBytes(Buffer.from(t)), says = (t, re) => assert.rejects(page(t), (e) => e instanceof KillSheetError && re.test(e.message));
  await says("<html><body><table><tr><td>Date</td><td>P&amp;L</td></tr><tr><td>2026-01-05</td><td>5</td></tr></table></body></html>", /web page, and not a report that MetaTrader saved\. Save the list of trades as CSV or XLSX/);
  await says(webPage("MetaQuotes Software Corp.", [["Total net profit", "5.00"]]), /no list of closed trades\. Save the whole report/);
  await says(webPage("MetaQuotes Software Corp.", [["Closed Transactions:"], HEAD4, ["905", "2026.01.10 10:00:00", "buy", "0.10", "eurusd", "1.10000", "0", "0", "", "1.20000", "0", "0", "0", "9.00"]]), /no closed trades/);
  const long = 400000, start = performance.now();
  for (const t of ["<a", "<td", '<td x="', "<tr><td colspan=200>a<td>b", "<!--", "&#", "&amp;amp;", "<style>", "<td a=a a=a ", "< ", "<td class='hidden' ", "<tr hidden><td>1", "1"]) await assert.rejects(page(`<html>${t.repeat(long / t.length)}`), KillSheetError, t);
  // a cell of digits as long as the page, where a profit should stand
  const cell = `${"1".repeat(long)}x`; await assert.rejects(page(STATEMENT().replace(/>(?:10|-30|120)\.00</g, `>${cell}<`)), KillSheetError); assert.deepEqual(pnl(`Date,P&L\n2026-01-05,${cell}\n2026-01-06,5`), [5]);
  assert.ok(performance.now() - start < 6000);
  await says('<meta charset="utf-8"><title>My trades</title><table><tr><td>Date</td><td>Profit</td></tr></table>', /This is a web page/);
  await assert.rejects(readBytes(Buffer.from('<?xml version="1.0"?><Workbook><Worksheet></Worksheet></Workbook>')), /This is an XML file, not a list of trades\. Save the list as CSV or XLSX/);
});

/* ---------- other platforms, with made-up trades under the real headers ---------- */

const trade = (q) => q.trades.map((t) => [Math.round(1e4 * t.pnl) / 1e4, t.dir, t.qty, t.in, t.out]), day = (i, h = "09:30:00") => `2026-01-${String(i).padStart(2, "0")} ${h}`;

test("a log of entries and exits: a trade that made nothing counts, and each exit gets its own entry", () => {
  const rows = [["AAA", "buy", 10, 5, "", 0, "entry"], ["AAA", "sell", 11, 5, "target", 5, "exit"], ["BBB", "sell", 20, 2, "", 0, "entry"], ["AAA", "buy", 12, 4, "", 0, "entry"], ["BBB", "buy", 20, 2, "stop", 0, "exit"], ["AAA", "sell", 11, 2, "", -2, "exit"], ["AAA", "sell", 12, 2, "", 0, "exit"], ["BBB", "buy", 20, 3, "", 0, "entry"]].map((r, i) => [`2026-01-${10 + i}`, ...r].join(",")), head = "timestamp,code,side,price,qty,reason,pnl,event";
  const want = [[5, 1, 5, 10, 11], [0, -1, 2, 20, 20], [-2, 1, 2, 12, 11], [0, 1, 2, 12, 12]], q = parseTrades([head, ...rows].join("\n"));
  assert.deepEqual(trade(q), want); assert.deepEqual(q.trades.map((t) => t.entry), [10, 12, 13, 13].map((d) => Date.UTC(2026, 0, d)));
  assert.match(q.warnings.join(" "), /1 open trade left out/); assert.doesNotMatch(q.warnings.join(" "), /exactly 0/);
  assert.deepEqual(trade(parseTrades([head, ...[...rows].reverse()].join("\n"))), want); // newest first
  // each trade under its own opening row, in the order they closed: a position closed in two parts has its opening row twice
  const parts = parseTrades([head, `${day(5)},AAA,buy,10,4,signal,0,entry`, `${day(7)},AAA,sell,12,1,part,2,exit`, `${day(6)},BBB,sell,20,2,signal,0,entry`, `${day(8)},BBB,buy,20,2,signal,0,exit`, `${day(5)},AAA,buy,10,4,signal,0,entry`, `${day(9)},AAA,sell,9,3,signal,-3,exit`].join("\n"));
  assert.deepEqual(trade(parts), [[2, 1, 1, 10, 12], [0, -1, 2, 20, 20], [-3, 1, 3, 10, 9]]); assert.deepEqual(parts.trades.map((t) => t.entry), [5, 6, 5].map((d) => Date.UTC(2026, 0, d, 9, 30))); assert.doesNotMatch(parts.warnings.join(" "), /open trade|opened before/);
  // the side of the position on both rows, and the words of an exchange
  assert.deepEqual(trade(parseTrades([head, ...rows.map((r) => (/exit$/.test(r) ? r.replace(/buy|sell/, (w) => (w === "buy" ? "sell" : "buy")) : r))].join("\n"))), want);
  // an exchange that books the fee of each row in its P&L: two buys are one position at the average price, and a turn closes and opens
  const x = parseTrades(["time,coin,dir,px,sz,ntl,fee,closedPnl", ...[["Open Long", 100, 1, 0.1, -0.1], ["Open Long", 110, 1, 0.1, -0.1], ["Close Long", 108, 1, 0.1, 2.9], ["Long > Short", 105, 3, 0.3, -0.3], ["Close Short", 100, 2, 0.2, 9.8]].map(([d, p, q, f, w], i) => `${day(i + 1)},ETH,${d},${p},${q},${p * q},${f},${w}`)].join("\n"));
  assert.deepEqual(trade(x), [[2.8, 1, 1, 105, 108], [-0.4, 1, 1, 105, 105], [9.8, -1, 2, 105, 100]]); assert.match(x.warnings.join(" "), /cost that stands on the row that opens a trade was taken into its profit/); assert.doesNotMatch(x.warnings.join(" "), /as it stands/);
  assert.throws(() => parseTrades([head, ...rows.map((r) => r.replace(/,0,entry$/, ",7,entry"))].join("\n")), /rows that open a trade have a number in the column pnl too/);
  assert.deepEqual(trade(parseTrades(`Time,Symbol,Action,Price,Size,Closed PnL\n${day(1)},X,Open Long,10,1,0\n${day(2)},X,Close Long,10,1,0\n${day(3)},X,Open Short,10,1,0\n${day(4)},X,Close Short,8,1,2`)), [[0, 1, 1, 10, 10], [2, -1, 1, 10, 8]]);
});

test("a fee beside the P&L comes off when the numbers prove that it isn't in yet, and never twice", () => {
  const list = (rows, head = "Symbol,Side,Qty,Entry price,Exit price,Entry time,Exit time,PnL,Commission") => parseTrades([head, ...rows.map((r, i) => [...r.slice(0, 5), day(i + 1), day(i + 1, "15:00:00"), ...r.slice(5)].join(","))].join("\n"));
  // 50 dollars a point, 4.50 for each contract
  const gross = [["ES", "Long", 1, 6000, 6010, 500, 4.5], ["ES", "Short", 2, 6000, 6005, -500, 9], ["ES", "Long", 1, 6000, 6001.5, 75, 4.5], ["ES", "Long", 3, 6000, 5998, -300, 13.5], ["ES", "Short", 1, 6000, 5990, 500, 4.5]], net = gross.map((r) => [...r.slice(0, 5), r[5] - r[6], r[6]]), taken = gross.map((r) => r[5] - r[6]);
  const a = list(gross), b = list(net);
  assert.deepEqual(a.trades.map((t) => t.pnl), taken); assert.match(a.warnings.join(" "), /Commission was taken off, 36 in all, because the column PnL is the price move times the size, before costs/);
  assert.deepEqual(b.trades.map((t) => t.pnl), taken); assert.deepEqual(b.warnings, []);
  // no proof, no change: too few trades, prices that don't give the P&L, or a loss and a size that always stand together
  for (const rows of [gross.slice(0, 2), gross.map((r, i) => [...r.slice(0, 5), r[5] * (1 + i / 9), r[6]]), gross.map(() => ["ES", "Long", 1, 6000, 6010, 500, 4.5])]) { const q = list(rows); assert.deepEqual(q.trades.map((t) => t.pnl), rows.map((r) => r[5])); assert.match(q.warnings.join(" "), /read as it stands\. If it is before the commission/); }
  // a rebate among the fees goes the other way
  const back = gross.map((r, i) => [...r.slice(0, 6), i === 2 ? -3.5 : r[6]]); assert.deepEqual(list(back).trades.map((t) => t.pnl), back.map((r) => r[5] - r[6]));
  // two costs, one of them in the P&L already
  assert.deepEqual(list(gross.map((r) => [...r.slice(0, 5), r[5] - r[6], r[6], 2 * r[2]]), "Symbol,Side,Qty,Entry price,Exit price,Entry time,Exit time,PnL,Commission,Exchange fee").trades.map((t) => t.pnl), gross.map((r) => r[5] - r[6] - 2 * r[2]));
});

test("TopstepX and QuantConnect write the P&L before the fees", () => {
  const top = parseTrades(`Id,ContractName,EnteredAt,ExitedAt,EntryPrice,ExitPrice,Fees,PnL,Size,Type,TradeDay,TradeDuration,Commissions\n1,MYMH6,01/15/2026 09:30:00 -06:00,01/15/2026 09:45:00 -06:00,49000,49200,2.96,400,4,Long,01/15/2026,00:15:00,\n2,MYMH6,01/16/2026 09:30:00 -06:00,01/16/2026 09:45:00 -06:00,49000,49100,1.48,-100,2,Short,01/16/2026,00:15:00,`);
  assert.deepEqual(trade(top), [[397.04, 1, 4, 49000, 49200], [-101.48, -1, 2, 49000, 49100]]); assert.match(top.warnings.join(" "), /Fees were taken off, 4\.44 in all, because this platform writes PnL before costs/);
  const lean = parseTrades(`Entry Time,Symbols,Exit Time,Direction,Entry Price,Exit Price,Quantity,P&L,Fees,MAE,MFE,Drawdown,IsWin,Order Ids\n2026-01-05T14:00:00Z,"XYZ",2026-01-06T14:00:00Z,Buy,42.52,38.268,40,-170.08,2,-180,3,183,0,"	1,2" \n2026-01-07T14:00:00Z,"XYZ",2026-01-08T14:00:00Z,Sell,40,39.25,40,30,2,-5,33,4,1,"	3,4" `);
  assert.deepEqual(trade(lean), [[-172.08, 1, 40, 42.52, 38.268], [28, -1, 40, 40, 39.25]]);
});

test("which way a trade went: Tradovate, Sierra Chart, backtesting.py, Bybit, Freqtrade, vectorbt and backtrader", () => {
  const vate = parseTrades("symbol,_priceFormat,_priceFormatType,_tickSize,buyFillId,sellFillId,qty,buyPrice,sellPrice,pnl,boughtTimestamp,soldTimestamp,duration\nMESH6,-2,0,0.25,1,2,1,6000.00,6010.00,$50.00,01/15/2026 09:35:00,01/15/2026 09:45:00,10min\nMESH6,-2,0,0.25,3,4,1,6010.00,6007.50,$(12.50),01/16/2026 10:35:00,01/16/2026 09:45:00,50min");
  assert.deepEqual(trade(vate), [[50, 1, 1, 6000, 6010], [-12.5, -1, 1, 6007.5, 6010]]);
  // a column for the buy and one for the sell say it only with the times, and not when both were on one day
  assert.deepEqual(trade(parseTrades("Ticker,Buy Date,Sell Date,Buy Price,Sell Price,Shares,P&L\nAAA,2026-01-05,2026-01-05,10,11,100,100\nBBB,2026-01-08,2026-01-06,10,11,100,100\nCCC,2026-01-07,2026-01-09,10,9,100,-100")), [[100, null, 100, 10, 11], [100, -1, 100, 11, 10], [-100, 1, 100, 10, 9]]);
  assert.deepEqual(parseTrades(`Open Time,Close Time,Buy Price,Sell Price,P&L\n${day(5)},${day(6)},10,11,1\n${day(7)},${day(8)},10,9,-1`).trades.map((t) => t.dir), [null, null]);
  const sierra = parseTrades(["Symbol\tTrade Type\tEntry DateTime\tExit DateTime\tEntry Price\tExit Price\tTrade Quantity\tMax Open Quantity\tFlatToFlat Profit/Loss (C)\tCumulative Profit/Loss (C)\tProfit/Loss (C)\tCommission (C)", ...[["Long", 6010, 495.5], ["Short", 6004, -204.5], ["Long", 6001, 45.5], ["Short", 5998, 95.5]].map(([way, out, won], i) => `ESH26_FUT_CME\t${way}\t2026-01-0${i + 5}  09:48:04.014 BP\t2026-01-0${i + 5}  09:58:04.014 EP\t6000\t${out}\t1\t1\t9${won} F\t9\t${won}\t4.5`)].join("\n"));
  assert.deepEqual(trade(sierra), [[495.5, 1, 1, 6000, 6010], [-204.5, -1, 1, 6000, 6004], [45.5, 1, 1, 6000, 6001], [95.5, -1, 1, 6000, 5998]]); assert.deepEqual(sierra.warnings, []);
  const bt = parseTrades(`,Size,EntryBar,ExitBar,EntryPrice,ExitPrice,SL,TP,PnL,Commission,ReturnPct,EntryTime,ExitTime,Duration,Tag\n${[[10, 100, 104.5, 40.91, 4.09], [-10, 104, 105, -14.18, 4.18], [20, 105, 103, -48.32, 8.32], [-5, 103, 90, 60.17, 4.83]].map(([q, a, b, w, c], i) => `${i},${q},${i},${i + 1},${a},${b},,,${w},${c},0.01,${day(i + 1)},${day(i + 2)},1 days,`).join("\n")}`);
  assert.deepEqual(trade(bt), [[40.91, 1, 10, 100, 104.5], [-14.18, -1, 10, 104, 105], [-48.32, 1, 20, 105, 103], [60.17, -1, 5, 103, 90]]); assert.deepEqual(bt.warnings, []);
  const bybit = parseTrades(`Contracts,Closing Direction,Qty,Entry Price,Exit Price,Closed P&L,Exit Type,Trade Time(UTC+0)\nBTCUSDT,Buy,0.01,60000,60500,-5.66,Trade,${day(3)}\nETHUSDT,Sell,2,2400,2430,54.69,Trade,${day(2)}\nBTCUSDT,Sell,0.01,60000,59000,-10.65,Trade,${day(1)}`);
  assert.deepEqual(trade(bybit), [[-10.65, 1, 0.01, 60000, 59000], [54.69, 1, 2, 2400, 2430], [-5.66, -1, 0.01, 60000, 60500]]); assert.deepEqual(bybit.symbols, [["BTCUSDT", 2], ["ETHUSDT", 1]]);
  const freq = parseTrades(`pair,stake_amount,max_stake_amount,amount,open_date,close_date,open_rate,close_rate,fee_open,fee_close,trade_duration,profit_ratio,profit_abs,exit_reason,is_open,enter_tag,leverage,is_short,funding_fees\nBTC/USDT,100.0,100.0,0.002,${day(1)}+00:00,${day(1, "14:00:00")}+00:00,50000.0,51000.0,0.001,0.001,270,0.018,1.79800001,roi,False,,1.0,False,0.0\nBTC/USDT,100.0,100.0,0.002,${day(2)}+00:00,${day(2, "14:00:00")}+00:00,50000.0,51000.0,0.001,0.001,270,-0.022,-2.20200001,stop_loss,False,,1.0,True,0.0\nETH/USDT,100.0,100.0,0.05,${day(3)}+00:00,,2000.0,,0.001,0.001,,0.01,1.5,,True,,1.0,False,0.0`);
  assert.deepEqual(trade(freq), [[1.798, 1, 0.002, 50000, 51000], [-2.202, -1, 0.002, 50000, 51000]]); assert.deepEqual(freq.warnings, ["1 open trade left out."]); // fee_open is a rate, not money
  const vector = parseTrades(`Exit Trade Id,Column,Size,Entry Timestamp,Avg Entry Price,Entry Fees,Exit Timestamp,Avg Exit Price,Exit Fees,PnL,Return,Direction,Status,Position Id\n${[["Long", 100, 104, 38.0, 1, 1.0], ["Short", 104, 105, -12.1, 1.05, 1.05], ["Long", 105, 101, -42.05, 1.05, 1], ["Long", 101, 108, 67.9, 1.05, 1.05]].map(([d, a, b, w, f, g], i) => `${i},0,10.0,${day(i + 1)},${a},${f},${day(i + 2)},${b},${g},${w},0.01,${d},Closed,${i}`).join("\n")}\n4,0,10.0,${day(9)},108,1.1,${day(10)},109,0,8.9,0.01,Long,Open,4`);
  assert.deepEqual(trade(vector), [[38, 1, 10, 100, 104], [-12.1, -1, 10, 104, 105], [-42.05, 1, 10, 105, 101], [67.9, 1, 10, 101, 108]]); assert.deepEqual(vector.warnings, ["1 open trade left out."]);
  // backtrader's days since the year 1, or its dates
  for (const [a, b] of [["739621.5", "739622.25"], ["2026-01-05 12:00:00", "2026-01-06 06:00:00"]]) { const q = parseTrades(`ref,dtopen,dtclose,price,pnl,pnlcomm,barlen\n1,${a},${b},100.0,12.0,10.0,5\n2,${a},${b},100.0,-5.0,-7.0,5`); assert.deepEqual(q.trades.map((t) => [t.pnl, t.entry, t.exit]), [10, -7].map((w) => [w, Date.UTC(2026, 0, 5, 12), Date.UTC(2026, 0, 6, 6)])); }
  // a journal that writes the side of the order that closed
  assert.deepEqual(parseTrades(`Side,Qty,Entry price,Exit price,Exit time,PnL\n${[[100, 104, "Sell", 4], [104, 100, "Buy", 4], [100, 103, "Sell", 3], [100, 99, "Sell", -1]].map(([a, b, d, w], i) => `${d},1,${a},${b},${day(i + 1)},${w}`).join("\n")}`).trades.map((t) => t.dir), [1, -1, 1, 1]);
});

test("NinjaTrader 8 and Binance futures: the profit after its commission, and fills with their coin behind the number", () => {
  const nt = parseTrades(`Trade number,Instrument,Account,Strategy,Market pos.,Qty,Entry price,Exit price,Entry time,Exit time,Entry name,Exit name,Profit,Cum. net profit,Commission,Clearing Fee,Exchange Fee,IP Fee,NFA Fee,MAE,MFE,ETD,Bars,\n${[["Long", 2, 21012.5, "$47.52", "$2.48"], ["Short", 2, 21010, "($42.48)", "$2.48"], ["Long", 1, 21040, "$78.76", "$1.24"], ["Long", 1, 20990, "($21.24)", "$1.24"], ["Short", 3, 20980, "$116.28", "$3.72"]].map(([d, q, b, w, c], i) => `${i + 1},MNQ 03-26,Sim101,Made up,${d},${q},21000,${b},1/${i + 15}/2026 9:35:00 AM,1/${i + 15}/2026 10:05:00 AM,In,Out,${w},$0.00,${c},$0.00,$0.00,$0.00,$0.00,$1.00,$1.00,$1.00,30,`).join("\n")}`);
  assert.deepEqual(trade(nt), [[47.52, 1, 2, 21000, 21012.5], [-42.48, -1, 2, 21000, 21010], [78.76, 1, 1, 21000, 21040], [-21.24, 1, 1, 21000, 20990], [116.28, -1, 3, 21000, 20980]]); assert.deepEqual([nt.warnings, nt.currency, nt.trades[0].sym], [[], "USD", "MNQ"]);
  // one position sold in two parts, the second at the price it was bought for
  const fills = [["ETHUSDT", "BUY", 2000, 1, 0, 0.8], ["ETHUSDT", "SELL", 2010.5, 0.4, 4.2, 0.32], ["ETHUSDT", "SELL", 2000, 0.6, 0, 0.48], ["BTCUSDT", "SELL", 60000, 0.01, 0, 0.24], ["BTCUSDT", "BUY", 59050, 0.01, 9.5, 0.24], ["ETHUSDT", "BUY", 1990, 2, 0, 1.6], ["ETHUSDT", "SELL", 1980.25, 2, -19.5, 1.58], ["BTCUSDT", "BUY", 58000, 0.02, 0, 0.46], ["BTCUSDT", "SELL", 58510.5, 0.02, 10.21, 0.47]];
  const made = (row, head) => parseTrades([head, ...fills.map((f, i) => row(f, day(i + 1))).reverse()].join("\n")), a = made(([s, d, p, q, w, f], t) => `${t},${s},${d},${p},${q}${s.slice(0, 3)},${p * q}USDT,${f.toFixed(4)}USDT,${w.toFixed(4)}USDT,10,Cross`, "Date(UTC),Symbol,Side,Price,Quantity,Amount,Fee,Realized Profit,Leverage,Margin Mode");
  assert.deepEqual(trade(a), [[3.56, 1, 0.4, 2000, 2010.5], [-0.96, 1, 0.6, 2000, 2000], [9.02, -1, 0.01, 60000, 59050], [-22.68, 1, 2, 1990, 1980.25], [9.28, 1, 0.02, 58000, 58510.5]]);
  assert.equal(a.currency, "USDT"); assert.match(a.warnings.join(" "), /4 rows with a profit of exactly 0 left out.*Fee was taken off/);
  const b = made(([s, d, p, q, w, f], t) => `${t},${s},${d},${p},${q},${p * q},${(f / 600).toFixed(8)},BNB,${w.toFixed(4)},USDT`, "Date(UTC),Symbol,Side,Price,Quantity,Amount,Fee,Fee Coin,Realized Profit,Quote Asset");
  assert.deepEqual(trade(parseTrades(`Symbol,Margin Mode,Position Side,Entry Price,Avg. Close Price,Max Open Interest,Closed Vol.,Closing PNL,Opened,Closed,Status\nBTCUSDT,Cross,Long,60000,61000,0.01,0.01,10,${day(5)},${day(6)},Closed\nETHUSDT,Cross,Short,2400,2430,1,1,-30,${day(7)},${day(8)},Closed`)), [[10, 1, 0.01, 60000, 61000], [-30, -1, 1, 2400, 2430]]);
  assert.deepEqual(b.trades.map((t) => t.pnl), [4.2, 0, 9.5, -19.5, 10.21]); assert.match(b.warnings.join(" "), /costs under Fee are in BNB, so they were not taken off/);
});

test("a file that was cut in half says so", () => {
  const whole = `Date,Symbol,P&L,Note\n${day(1)},ES,5.00,a\n${day(2)},ES,-3.00,b\n${day(3)},ES,4.00,c\n`;
  assert.deepEqual(parseTrades(whole).warnings, []);
  const cut = parseTrades(`${whole}${day(4)},ES,-12`); assert.deepEqual(cut.trades.map((t) => t.pnl), [5, -3, 4]); assert.match(cut.warnings.join(" "), /looks cut off: its last row has 3 cells and the header has 4\. That row was left out/);
  const kept = parseTrades(`${whole}${day(4)},ES,-12.50,d\n`.replace("Note", "Note,More").replace(/,([abc])\n/g, ",$1,x\n")); assert.deepEqual(kept.trades.map((t) => t.pnl), [5, -3, 4, -12.5]); assert.match(kept.warnings.join(" "), /looks cut off: its last row has 4 cells and the header has 5\. Export/); // its profit is whole
  assert.doesNotMatch(warned(EX), /cut off/); assert.match(warned(EX.trim().slice(0, -40)), /cut off/);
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
  const still = liveOf(s, { trades: Array.from({ length: 2000 }, () => ({ pnl: 0 })) }, s.line, { size: 1 }); near(still.crossed, s.line.line / s.line.climb, 1.01); assert.match(liveWords(s, still), /Switch it off/); assert.ok(still.warned < still.crossed);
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
  assert.match(lineWords(grown), /^Kill line: write down the account as a mark\. After each trade raise the mark by [\d.]+%, or to the account when that is higher\. Then, if the account is more than [\d.]+% under the mark, switch the strategy off\. So [\d.]+ trades that add nothing cross it too/); assert.equal(killSheet(parseTrades(rows.join("\n")), { size: "money" }).compounding, false);
});

test("entries that closed together are one trade, and a size that chases its losses is named", () => {
  const rows = ["Trade #,Type,Date and time,Signal,Price USD,Position size (qty),Net P&L USD"], R = random(3); let id = 0, size = 1;
  const add = (at, pnl, qty) => { id++; rows.push(`${id},Exit long,${at} 15:00,X,${100 + pnl / qty},${qty},${pnl}`, `${id},Entry long,${at} 10:00,L,100,${qty},`); }, day = (i) => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10);
  for (let i = 0; i < 40; i++) for (let k = 0; k < 5; k++) add(day(i), i % 3 ? 10 : -12, 1);
  const set = parseTrades(rows.join("\n")), s = killSheet(set); assert.equal(set.trades.length, 200); assert.equal(s.trades, 40); assert.equal(together(set).trades[1].pnl, 50); assert.match(s.warnings.join(" "), /200 in the file, 40 here/); assert.equal(s.net, set.trades.reduce((t, x) => t + x.pnl, 0));
  rows.length = 1; id = 0; for (let i = 0; i < 120; i++) { const win = R() < 0.55; add(day(i), win ? 10 * size : -10 * size, size); size = win ? 1 : Math.min(32, size * 2); }
  assert.match(killSheet(parseTrades(rows.join("\n"))).warnings.join(" "), /size goes up after a loss/); assert.doesNotMatch(EXAMPLE_SHEET.warnings.join(" "), /after a loss/);
});

test("live trades: the backtest's own are left out, and the sheet says how often a working strategy does this badly", () => {
  const s = EXAMPLE_SHEET, both = parseTrades(`${EX.trim()}\n${NEXT.trim().split("\n").slice(1).join("\n")}\n`), live = liveOf(s, both), alone = liveOf(s, parseTrades(NEXT));
  assert.deepEqual([live.left, live.trades, live.net.toFixed(2)], [168, 68, alone.net.toFixed(2)]); near(live.like, alone.like, 1e-9); assert.match(liveWords(s, live), /^168 of these trades are already in the backtest/);
  const none = liveOf(s, parseTrades(EX)); assert.equal(none.trades, 0); assert.match(liveWords(s, none), /No trade is left/);
  const list = (v) => ({ trades: Array.from({ length: 20 }, (_, i) => ({ pnl: v + (i % 2 ? 1 : -1), exit: null })) }), at1 = (l) => liveOf(s, l, s.line, { size: 1 }), good = at1(list(s.line.pace)); near(good.like, 0.5, 1e-6); assert.match(liveWords(s, good), /That is at or above the \$71\.02 to expect|That is at or above the \$71 to expect/);
  const thin = killSheet(parseTrades(EX)), under = liveOf(thin, list(0.7 * thin.line.pace), thin.line, { size: 1 }); assert.ok(under.like > 0.5 && under.full < thin.line.pace, "the odds leave room for a lucky backtest"); assert.match(liveWords(thin, under), /or \$174 a trade\. Expect \$249\. A strategy that still works, after a backtest like this one, does this badly \d+ times in 100\./);
  assert.match(liveWords(s, at1(list(-1200))), /That is rare\. Before the next trade, check|Switch it off/); assert.doesNotMatch(liveWords(s, at1(list(-1200))), /Stop/); assert.equal(at1({ trades: list(5).trades.slice(0, 9) }).like, null);
});

test("the size for the most you can lose, and how often the line would catch a dead edge", () => {
  const s = EXAMPLE_SHEET, one = lineOf(s, { tries: 1 });
  const big = -Math.min(...s.x); near(sizeFor(s, s.line, (s.line.line + big) / 4), 0.25, 1e-9); assert.equal(sizeFor(s, s.line, 1e9), 1); assert.equal(sizeFor(s, null, 100), null); assert.equal(sizeFor(s, s.line, 0), null);
  assert.ok(one.catches.gone > s.line.catches.gone && one.catches.turned > one.catches.gone); assert.match(catchWords(s, s.line), /Don't count on it here/);
  const R = random(11), long = killSheet({ source: "csv", currency: null, warnings: [], trades: Array.from({ length: 600 }, () => ({ pnl: 25 + 200 * (R() - 0.5), exit: null, entry: null, qty: null, in: null, out: null, dir: 0 })) }); assert.ok(long.line.catches.gone > 0.8, String(long.line.catches.gone)); assert.doesNotMatch(catchWords(long, long.line), /Don't count/);
});

/** `n` made-up trades at 100, each worth `m(i)` of the price on `qty(i, so far)` units, as TradingView lists them. */
const made = (n, m, { qty = () => 100, from = 0, prices = true, currency = "USD" } = {}) => {
  const rows = [`Trade #,Type,Date and time,Signal,Price ${currency},${prices ? "Position size (qty)," : ""}Net P&L ${currency}`]; let cum = 0;
  for (let i = 0; i < n; i++) { const d = new Date(Date.UTC(2020, 0, 1 + from + i)).toISOString().slice(0, 10), v = m(i), q = qty(i, cum), p = q * 100 * v; cum += p; rows.push(`${i + 1},Exit long,${d} 15:00,X,${prices ? 100 * (1 + v) : ""},${prices ? `${q},` : ""}${p}`, `${i + 1},Entry long,${d} 10:00,L,${prices ? 100 : ""},${prices ? `${q},` : ""}`); }
  return parseTrades(rows.join("\n"));
};

test("live trades at another size, on another account or in another currency are held to the same line", () => {
  const R = random(21), up = Array.from({ length: 200 }, () => 0.012 * (R() - 0.4)), down = Array.from({ length: 60 }, () => 0.012 * (R() - 0.75)), s = killSheet(made(200, (i) => up[i]));
  const live = (qty, o = { size: "read" }, more = {}) => liveOf(s, made(60, (i) => down[i], { qty: () => qty, from: 300, ...more }), s.line, o), full = live(100), small = live(17), blind = live(17, {}, { prices: false }), told = live(17, { size: 0.17 }, { prices: false });
  assert.ok(full.crossed > 5); assert.deepEqual([full.by, full.from], [1, null]);
  near(small.by, 0.17, 1e-6); assert.equal(small.from, "file"); assert.equal(small.crossed, full.crossed); near(small.like, full.like, 1e-9); near(small.net, 0.17 * full.net, 1e-6); assert.match(liveWords(s, small), /60 trades since, at 17% of the backtest's size: .* At the full size that is .*crossed the kill line/);
  // a size that isn't the backtest's own is shown and asked about, and nothing is judged before the answer; without prices there is nothing to show
  const sure = live(17, {}), same = live(100, {}); assert.deepEqual([same.ask, same.by, same.crossed], [null, 1, full.crossed]); assert.deepEqual([sure.ask, sure.why, sure.room, sure.crossed, askWords(sure)], ["size", null, null, null, "Confirm the live size."]); near(sure.shows, 0.17, 1e-6);
  assert.match(liveWords(s, sure), /They read as 17% of the backtest's size\. Is that what you trade\? Until you answer, nothing is held to the kill line\.$/); assert.doesNotMatch(liveWords(s, sure), /crossed|used up/);
  assert.deepEqual([blind.ask, blind.why, blind.shows, blind.room], ["size", "prices", null, null]); assert.match(liveWords(s, blind), /can't be read without prices in both files\. Give the live size\. 100% is the backtest's own/); assert.doesNotMatch(liveWords(s, full), /can't be read/); assert.equal(live(17, { size: "read" }, { prices: false }).ask, "size", "nothing to take"); assert.doesNotMatch(liveWords(s, told), /can't be read/); assert.deepEqual([told.by, told.from, told.crossed], [0.17, "you", full.crossed]);
  // the same trades, with the size changed on the way: the same verdict at the same trade, and one odd size doesn't hide either
  for (const [name, size, low, high] of [["small, then full", (i) => (i < 25 ? 10 : 100), 0.1, 1], ["cut after a loss", (i) => (i < 33 ? 100 : 20), 0.2, 1], ["one trade in five three times as large", (i) => (i % 5 ? 100 : 300), 1, 3]]) {
    const list = made(60, (i) => down[i], { qty: size, from: 300 }), l = liveOf(s, list, s.line, { size: "read" }); assert.equal(liveOf(s, list).ask, "size", name); assert.equal(l.crossed, full.crossed, name); near(l.like, full.like, 1e-9); near(l.low, low, 0.01); near(l.high, high, 0.01); assert.equal(l.from, "file");
  }
  const rose = made(60, (i) => down[i], { qty: (i) => (i < 25 ? 10 : 100), from: 300 }); assert.match(liveWords(s, liveOf(s, rose)), /They read as 10% to 100% of the backtest's size\. Is that what you trade\?/);
  assert.match(liveWords(s, liveOf(s, rose, s.line, { size: "read" })), /at 10% to 100% of the backtest's size.*At the full size that is .*crossed the kill line/);
  const off = live(17, { size: 1 }); near(off.shows, 0.17, 0.01); assert.match(liveWords(s, off), /The files show about 17% of the size, not 100%\. Check that first\./); assert.equal(live(17, { size: 0.16 }).shows, null);
  // sizes that change by design can't be compared trade by trade: always a question, and nothing is judged until it is answered
  const R2 = random(4), sizes = Array.from({ length: 260 }, () => 20 + 80 * R2()), vary = killSheet(made(200, (i) => up[i], { qty: (i) => sizes[i] })), part = (by, o) => liveOf(vary, made(60, (i) => down[i], { qty: (i) => by * sizes[200 + i], from: 300 }), vary.line, o);
  const asks = part(0.2), says = part(0.2, { size: 0.2 }), whole = part(1, { size: 1 }); assert.deepEqual([asks.ask, asks.why, asks.room, asks.crossed, part(1).ask, part(1, { size: "read" }).ask], ["size", "varies", null, null, "size", "size"]); near(asks.shows, 0.2, 0.06); assert.equal(says.crossed, whole.crossed);
  assert.match(liveWords(vary, asks), /look about \d+% as large as the backtest's.*Give the live size\. 100% is the backtest's own\. One size has to hold .*Until you answer, nothing is held to the kill line\./); assert.doesNotMatch(liveWords(vary, asks), /used up/);
  const eur = live(100, {}, { currency: "EUR" }); assert.equal(eur.ask, "currency"); assert.match(liveWords(s, eur), /in EUR\. The backtest is in USD/); assert.equal(eur.crossed, null);
  // a size that grows with the account needs the account it had when it went live
  const grow = killSheet(made(200, (i) => up[i], { qty: (i, cum) => (10000 + cum) / 100 }), { capital: 10000 }), bad = made(60, (i) => down[i], { qty: (i, cum) => (5000 + cum) / 100, from: 300 }); assert.equal(grow.compounding, true);
  const asked = liveOf(grow, bad), given = liveOf(grow, bad, grow.line, { account: 5000, size: "read" }); assert.equal(asked.ask, "account"); assert.equal(asked.room, null); assert.match(liveWords(grow, asked), /doesn't say how large the account was/); near(given.by, 1, 0.021); near(given.crossed, full.crossed, 3);
});

test("a list without dates, and an account that rises too slowly", () => {
  const R = random(5), lines = (n, m) => Array.from({ length: n }, () => (100 * (R() - 0.5) + m).toFixed(2)), own = lines(120, 25), s = killSheet(parseTrades(own.join("\n"))), next = lines(30, 25);
  const whole = liveOf(s, parseTrades([...own, ...next].join("\n"))), other = liveOf(s, parseTrades([...next, ...own].join("\n")));
  assert.deepEqual([whole.left, whole.trades], [120, 30]); assert.match(liveWords(s, whole), /^120 of these trades are already in the backtest/); assert.deepEqual([other.left, other.trades, other.undated, other.ask, whole.ask], [0, 150, true, "size", null]); assert.match(liveWords(s, other), /^Without dates .* all 150 are taken as live/);
  const slow = liveOf(s, parseTrades(Array.from({ length: 120 }, (_, i) => (i % 2 ? 3 : -2)).join("\n")), s.line, { size: 1 }); assert.ok(slow.crossed > 5 && slow.net > 0 && slow.creeps, JSON.stringify([slow.crossed, slow.net, slow.creeps])); assert.match(liveWords(s, slow), /Switch it off\. It has hardly fallen, but it is too slow/);
  assert.equal(Math.ceil(s.line.raw.line / s.line.raw.climb), Number(slowWords(s, s.line).match(/^(\d+) trades that add nothing/)[1])); near(behind(Array(200).fill(0), s.line.raw.climb).at.findIndex((v) => v > s.line.raw.line) + 1, Math.ceil(s.line.raw.line / s.line.raw.climb), 1);
  assert.match(`${limitWords(EXAMPLE_SHEET, EXAMPLE_SHEET.line)}. ${slowWords(EXAMPLE_SHEET, EXAMPLE_SHEET.line)}`, /^a fall of \$49,620, less \$35\.51 for each trade it lasts\. a slow fall of \$43,653 over 168 trades crosses it too$/);
});

const stamp = (d, h = 15, m = 0) => new Date(Date.UTC(2021, 0, 1 + d, h, m)).toISOString().replace("T", " ").slice(0, 19);
test("a market that moved is not a position that grew, and a micro is a tenth", () => {
  const R = random(12), moves = Array.from({ length: 360 }, (_, i) => (i < 300 ? 0.45 : -1.6) + 6 * (R() - 0.5));
  const list = (from, n, { price, point = 100, qty = () => 1, sizes = true }) => parseTrades([`Open time,Close time,${sizes ? "Quantity," : ""}Entry price,Exit price,Profit USD`, ...Array.from({ length: n }, (_, i) => { const q = qty(i), a = price(i); return `${stamp(from + i, 10)},${stamp(from + i)},${sizes ? `${q},` : ""}${a},${(a + moves[from + i]).toFixed(4)},${(q * point * moves[from + i] - 0.045 * point * q).toFixed(2)}`; })].join("\n"));
  const then = (i) => 1850 + 60 * Math.sin(i / 9), now = () => 4400;
  for (const [name, odd, sizes] of [["always one contract", 1, true], ["two contracts once", 2, true], ["no sizes in the file", 1, false]]) { const s = killSheet(list(0, 300, { price: then, qty: (i) => (i === 150 ? odd : 1), sizes })), l = liveOf(s, list(300, 60, { price: now, sizes })); assert.deepEqual([l.by, l.ask], [1, null], name); assert.ok(l.crossed, name); }
  const s = killSheet(list(0, 300, { price: then })), read = [undefined, { size: "read" }], full = liveOf(s, list(300, 60, { price: now })), micro = liveOf(s, list(300, 60, { price: now, point: 10, qty: (i) => (i < 20 ? 1 : 5) }), ...read);
  near(micro.low, 0.1, 1e-3); near(micro.high, 0.5, 5e-3); assert.equal(micro.crossed, full.crossed);
  // the same without quantities: a level from the money, where a cost makes losers look larger, and a step on the way
  const bare = killSheet(list(0, 300, { price: then, sizes: false })), small = liveOf(bare, list(300, 60, { price: now, point: 10, sizes: false }), ...read), step = liveOf(bare, list(300, 60, { price: now, qty: (i) => (i < 30 ? 1 : 5), sizes: false }), ...read);
  near(small.by, 0.1, 1e-3); assert.equal(small.high, small.low); assert.equal(small.crossed, full.crossed); near(step.low, 1, 0.01); near(step.high, 5, 0.6); near(step.crossed, full.crossed, 2);
});
test("live trades inside the backtest's dates count, unless they are the backtest's own", () => {
  const R = random(3), pay = (m) => (100 * (R() - 0.5) + m).toFixed(2), row = (d, h, p) => `${stamp(d, h)},${p}`, own = Array.from({ length: 150 }, (_, i) => row(i, 15, pay(18))), late = Array.from({ length: 60 }, (_, i) => row(100 + i, 16, pay(-40)));
  const s = killSheet(parseTrades(["Close time,PnL", ...own].join("\n"))), l = liveOf(s, parseTrades(["Close time,PnL", ...late].join("\n")), s.line, { size: 1 }), both = liveOf(s, parseTrades(["Close time,PnL", ...own, ...late.slice(50)].join("\n")));
  assert.deepEqual([l.left, l.over, l.trades], [0, 49, 60]); assert.ok(l.crossed); assert.match(liveWords(s, l), /^49 of these trades closed before the backtest ends and aren't in it, so they count as live\. For a fair line, cut the backtest/);
  assert.deepEqual([both.left, both.over, both.trades], [150, 0, 10]);
  // a limit order gives a live winner the backtest's own result, and a stop slips: the losers alone would tell a wrong story, so all of them count
  const own2 = Array.from({ length: 150 }, (_, i) => (i % 3 ? 40 : -50)), held = (slip) => parseTrades(["Close time,PnL", ...own2.map((p, i) => `${stamp(i)},${p < 0 ? p - slip : p}`).slice(slip ? 90 : 0)].join("\n")), h = liveOf(killSheet(held(0)), held(1)); assert.deepEqual([h.left, h.over, h.trades], [0, 60, 60]);
});
test("a broker's fills and tickets are one trade when they close together, in the backtest and live", () => {
  const list = (parts, close = (d, k) => stamp(d, 15, 0).replace(/00$/, `0${k}`), more = () => "") => parseTrades(["Symbol,Type,Volume,Open time,Close time,Profit", ...Array.from({ length: 40 }, (_, i) => Array.from({ length: parts }, (_, k) => `ES,buy,${2 / parts},${stamp(i, 10)},${close(i, k)},${((i % 3 ? 30 : -40) * 2) / parts}`).join("\n") + more(i))].join("\n"));
  const one = killSheet(list(1)), two = killSheet(list(2)); assert.deepEqual([one.trades, two.trades, two.net], [40, 40, one.net]); near(two.luck.p, one.luck.p, 1e-9); assert.match(two.warnings.join(" "), /joined into one trade: 80 in the file, 40 here/);
  assert.equal(together(list(2, (d) => stamp(d).slice(0, 10))).trades.length, 80, "a day is not a moment"); assert.equal(together(list(2, (d, k) => stamp(d, 15, 7 * k))).trades.length, 80, "minutes apart");
  assert.equal(together(list(1, undefined, (i) => `\nES,sell,2,${stamp(i, 10)},${stamp(i)},5`)).trades.length, 80, "the other side"); assert.equal(together(list(1, undefined, (i) => `\nES,buy,2,${stamp(i, 15)},${stamp(i, 15).replace(/00$/, "03")},5`)).trades.length, 80, "opened after the first one closed");
  const l = liveOf(one, list(2)); assert.equal(l.trades, 0); assert.match(liveOf(one, { ...list(2), trades: list(2).trades.map((t) => ({ ...t, exit: t.exit + 9e9, entry: t.entry + 9e9 })) }).notes.join(" "), /80 in the file, 40 here/);
});
test("an order that was filled in pieces, or sold in parts, is one trade in both files", () => {
  const R = random(8), moves = Array.from({ length: 260 }, () => 0.4 + 3 * (R() - 0.45)), row = (i, qty, close, m = moves[i]) => `${stamp(i, 10)},${close},${qty},50,${(50 + m).toFixed(4)},${(qty * m - 0.02 * qty).toFixed(4)}`;
  const list = (from, n, parts, close) => parseTrades(["Open time,Close time,Quantity,Entry price,Exit price,Profit USD", ...Array.from({ length: n }, (_, k) => Array.from({ length: parts }, (_, j) => row(from + k, 300 / parts, close(from + k, j))).join("\n"))].join("\n"));
  const whole = killSheet(list(0, 200, 1, (i) => stamp(i))), truth = liveOf(whole, list(200, 60, 1, (i) => stamp(i)));
  for (const [name, close] of [["half a minute apart", (i, j) => stamp(i).replace(/00$/, `${j * 20}`.padStart(2, "0"))], ["hours apart", (i, j) => stamp(i, 12 + j)], ["only the day", (i) => stamp(i).slice(0, 10)]]) {
    const l = liveOf(whole, list(200, 60, 3, close)); assert.deepEqual([l.trades, l.by, l.ask, l.crossed], [60, 1, null, truth.crossed], name); near(l.now, truth.now, 0.02 * whole.line.line); assert.match(l.notes.join(" "), /belong to one position were joined into one trade: 180 in the file, 60 here/);
    const b = killSheet(list(0, 200, 3, close)); assert.equal(b.trades, 200, name); near(b.luck.p, whole.luck.p, 1e-3);
  }
  // TradingView keeps the halves of a scaled exit as two trades: then a broker's list keeps them too, and only joins the fills
  const halves = parseTrades(["Trade #,Type,Signal,Date/Time,Price USD,Position size (qty),Net P&L USD", ...Array.from({ length: 120 }, (_, k) => [0, 1].map((h) => { const m = moves[k] * (h ? 1.4 : 0.6); return `${2 * k + h + 1},Exit long,Out,${stamp(k, 13 + h).slice(0, 16)},${(50 + m).toFixed(4)},100,${(100 * m - 2).toFixed(2)}\n${2 * k + h + 1},Entry long,In,${stamp(k, 10).slice(0, 16)},50,100,${(100 * m - 2).toFixed(2)}`; }).join("\n"))].join("\n")), s = killSheet(halves);
  const fills = parseTrades(["Open time,Close time,Quantity,Entry price,Exit price,Profit USD", ...Array.from({ length: 40 }, (_, k) => [0, 1].flatMap((h) => [0, 1].map((f) => row(200 + k, 50, stamp(200 + k, 13 + h).replace(/00$/, f ? "40" : "00"), moves[200 + k] * (h ? 1.4 : 0.6)))).join("\n"))].join("\n")), l = liveOf(s, fills);
  assert.equal(halves.source, "tradingview"); assert.equal(s.trades, 240); assert.deepEqual([l.trades, l.by], [80, 1]);
});
test("a size that changes by design is asked for, not guessed", () => {
  const R = random(31), n = 260, stop = Array.from({ length: n }, (_, i) => (0.006 + 0.004 * Math.sin(i / 11) ** 2) * (0.85 + 0.3 * R())), hit = Array.from({ length: n }, (_, i) => (i < 200 ? 0.25 : -0.7) + 2.4 * (R() - 0.5));
  // $500 at risk every time: a tighter stop buys more, and the live months are calmer
  const list = (from, k, { calm = 1, risk = 500, sizes = true } = {}) => parseTrades([`Open time,Close time,${sizes ? "Quantity," : ""}Entry price,Exit price,Profit USD`, ...Array.from({ length: k }, (_, j) => { const i = from + j, away = 100 * stop[i] * calm, q = risk / away, m = hit[i] * away; return `${stamp(i, 10)},${stamp(i)},${sizes ? `${q.toFixed(3)},` : ""}100,${(100 + m).toFixed(5)},${(q * m).toFixed(2)}`; })].join("\n"));
  for (const sizes of [true, false]) {
    const s = killSheet(list(0, 200, { sizes })), same = liveOf(s, list(200, 60, { sizes })), calm = liveOf(s, list(200, 60, { sizes, calm: 0.55 })), told = liveOf(s, list(200, 60, { sizes, calm: 0.55 }), s.line, { size: 1 });
    assert.deepEqual([same.ask, same.why, same.room], ["size", "varies", null]); assert.ok(told.crossed);
    assert.deepEqual([calm.ask, calm.room], ["size", null], `calm, ${sizes}`); near(calm.shows, 1 / 0.55, 0.35); assert.match(liveWords(s, calm), /can be your size or a different market\. Give the live size\. 100% is the backtest's own\. One size has to hold for the whole list: if yours grew, give only the trades since then\. Until you answer, nothing is held/);
    assert.doesNotMatch(liveWords(s, told), /Check that first/);
  }
});
test("the micro first and then the mini, a losing streak, an option that ends at 0, and quantities without prices", () => {
  const R = random(44), moves = Array.from({ length: 320 }, () => 3 + 40 * (R() - 0.45)), rows = (from, n, { q = () => 1, point = () => 50, fee = () => 17.5, pick = () => true, prices = true, sym = null } = {}) => parseTrades([`${sym ? "Symbol," : ""}Open time,Close time,Quantity,${prices ? "Entry price,Exit price," : ""}Profit USD`, ...Array.from({ length: n }, (_, k) => k).filter((k) => pick(moves[from + k])).map((k) => { const m = Math.round(4 * moves[from + k]) / 4; return `${sym ? `${sym(k)},` : ""}${stamp(from + k, 10)},${stamp(from + k)},${q(k)},${prices ? `4200,${4200 + m},` : ""}${(q(k) * (point(k) * m - fee(k))).toFixed(2)}`; })].join("\n"));
  const s = killSheet(rows(0, 200)), truth = liveOf(s, rows(200, 60)), grew = rows(200, 60, { point: (k) => (k < 40 ? 5 : 50), fee: (k) => (k < 40 ? 2.5 : 17.5), sym: (k) => (k < 40 ? "MESH1" : "ESH1") }), l = liveOf(s, grew, s.line, { symbol: "*", size: "read" });
  assert.equal(truth.crossed, null); assert.equal(liveOf(s, grew).ask, "symbol"); assert.deepEqual([l.crossed, l.ask], [null, null]); near(l.low, 0.1, 0.02); near(l.high, 1, 0.02); near(l.now, truth.now, 0.05 * s.line.line);
  // a few minis at the end of a list of micros: no one size fits them, whatever is said to be read
  const last = liveOf(s, rows(200, 60, { point: (k) => (k < 56 ? 5 : 50), fee: (k) => (k < 56 ? 2.5 : 17.5) }), s.line, { size: "read" }); assert.deepEqual([last.ask, last.why, last.room], ["size", "mixed", null]); assert.match(liveWords(s, last), /micro and the mini stand in one list, so no one size fits them\. Give only the trades of one kind/);
  // a backtest over two markets has no usual contract
  const two2 = { ...rows(0, 200, { sym: (k) => (k % 2 ? "ESH1" : "NQH1") }) }; assert.deepEqual([liveOf(killSheet(two2), rows(200, 60, { sym: () => "ESH1" })).why], ["markets"]);
  const lost = liveOf(s, rows(200, 60, { pick: (m) => m < 0 })); assert.ok(lost.trades > 12); assert.deepEqual([lost.by, lost.from], [1, null]);
  // twenty a trade beside two hundred, and no price to say what one is worth
  const bare = killSheet(rows(0, 200, { q: () => 200, prices: false })), asked = liveOf(bare, rows(200, 60, { q: () => 20, prices: false })), even = liveOf(bare, rows(200, 60, { q: () => 200, prices: false })), two = liveOf(s, rows(200, 2)), odd = liveOf(s, rows(200, 2, { q: () => 3 }));
  assert.deepEqual([asked.ask, asked.counts, asked.room], ["size", [20, 200], null]); assert.match(liveWords(bare, asked), /has about 20 a trade and the backtest 200, and there are no prices to tell what one of them is worth\. Give the live size/); assert.deepEqual([even.ask, even.why], ["size", "prices"]);
  assert.deepEqual([two.ask, two.why], ["size", "few"]); assert.match(liveWords(s, odd), /about 3 a trade and the backtest 1, and there are too few trades/);
  // sold for a premium, and most of them end at 0
  const sold = (from, n, q, win) => parseTrades(["Open time,Close time,Side,Quantity,Entry price,Exit price,Profit USD", ...Array.from({ length: n }, (_, k) => { const p = Math.round(100 * (1 + 2 * R())) / 100, o = R() < win ? 0 : Math.round(250 * p) / 100; return `${stamp(from + k, 10)},${stamp(from + k)},short,${q},${p},${o},${(q * (100 * (p - o) - 1.3)).toFixed(2)}`; })].join("\n"));
  const o = killSheet(sold(0, 200, 10, 0.72)), one = liveOf(o, sold(200, 40, 1, 0.72), o.line, { size: "read" }); assert.equal(one.ask, null); near(one.by, 0.1, 0.005);
});
test("the backtest on another clock is still the backtest, and bond prices are read in 32nds", () => {
  const R = random(6), at0 = (i, h) => new Date(Date.UTC(2021, 0, 1 + i, 15 + h)).toISOString().replace("T", " ").slice(0, 19), pay = Array.from({ length: 190 }, (_, i) => (100 * (R() - (i < 150 ? 0.35 : 0.8))).toFixed(2)), list = (from, to, h) => parseTrades(["Close time,PnL", ...Array.from({ length: to - from }, (_, k) => `${at0(from + k, typeof h === "function" ? h(from + k) : h)},${pay[from + k]}`)].join("\n"));
  const s = killSheet(list(0, 150, 0)), same = liveOf(s, list(0, 190, 0));
  for (const [h, late] of [[5, 300], [-8, -480], [(i) => (i % 100 < 60 ? 5 : 4), 300]]) { const l = liveOf(s, list(0, 190, h)); assert.deepEqual([l.trades, l.left, l.over, l.late, l.crossed], [40, 150, 0, late, same.crossed]); near(l.net, same.net, 1e-9); }
  assert.match(liveWords(s, liveOf(s, list(0, 190, 5))), /^The live file's clock is 5 hours ahead of the backtest's\. 150 of these trades are already in the backtest/); assert.equal(liveOf(s, list(150, 190, 5)).late, 0);
  const bond = parseTrades(["Entry time,Exit time,Qty,Entry price,Exit price,Profit", `${stamp(1, 10)},${stamp(1)},1,110'310,111'08,500`, `${stamp(2, 10)},${stamp(2)},1,111'085,110'317,-300`].join("\n")).trades, swiss = parseTrades(["Entry time,Exit time,Qty,Entry price,Exit price,Profit", `${stamp(1, 10)},${stamp(1)},1,110'310,111'980,500`].join("\n")).trades;
  assert.deepEqual(bond.map((t) => [t.in, t.out]), [[110 + 31 / 32, 111.25], [111 + 8.5 / 32, 110 + 31.75 / 32]]); assert.deepEqual([swiss[0].in, swiss[0].out], [110310, 111980]);
});
test("the stamp speaks about the live trades once the watch line is passed", () => {
  const next = parseTrades(NEXT), s = killSheet(parseTrades(EX)), l = liveOf(s, next); assert.ok(l.warned && !l.crossed); assert.match(stampWords(s, l), /^Live: 68 trades, −\$16,418\. \d+% of the kill line is used up\.$/);
  const svg = cardSvg(s, { live: l }); assert.ok(svg.includes(`>${usedUp(l)}% USED<`), "the picture"); assert.ok(svg.includes("of the kill line is used up")); assert.ok(liveWords(s, l).includes(`used up ${usedUp(l)}% of the kill line`));
});
test("a file with several markets says so, and the live one waits for an answer", () => {
  const text = ["Symbol,Close time,PnL", ...Array.from({ length: 60 }, (_, i) => `${i % 3 ? ["ESH1", "CME:ESM1", "ES 09-21"][i % 3] : "YM1!"},${stamp(i)},${i % 2 ? 30 : -20}`)].join("\n"), set = parseTrades(text), s = killSheet(parseTrades(Array.from({ length: 60 }, (_, i) => (i % 5 ? 30 : -60)).join("\n")));
  assert.deepEqual(set.symbols, [["ES", 40], ["YM", 20]]); assert.match(killSheet(set).warnings.join(" "), /holds 40 ES and 20 YM trades\. All were taken as one strategy/); assert.equal(only(set, "YM").trades.length, 20);
  const l = liveOf(s, set), es = liveOf(s, set, s.line, { symbol: "ES", size: 1 }), all = liveOf(s, set, s.line, { symbol: "*", size: 1 }); assert.deepEqual([l.ask, l.room, es.trades, es.ask, all.trades], ["symbol", null, 40, null, 60]); assert.match(liveWords(s, l), /holds 40 ES and 20 YM trades\. Say which market is this strategy's/);
  assert.equal(liveOf(killSheet(set), set).ask, null, "the strategy trades both"); assert.equal(parseTrades("Symbol,PnL\nSPY 240119C00470000,5\nSPY 240216P00480000,-3\nSPY,4").symbols, null);
});
test("the odds of a bad live stretch take off the luck of a narrow pass, and fade out with the search", () => {
  const s = killSheet(parseTrades(EX), { tries: 1 }), pass = s.line.raw.lucky, none = judged(s, { tries: 3, ideas: 3 }).line.raw.lucky, wide = killSheet(parseTrades(Array.from({ length: 200 }, (_, i) => (i % 3 ? 50 : -60)).join("\n"))).line.raw.lucky;
  assert.ok(pass > 0.8 && pass < 1.5, String(pass)); assert.equal(none, 0); assert.ok(wide < pass / 3, String(wide)); assert.equal(killSheet(parseTrades(Array.from({ length: 60 }, (_, i) => (i % 2 ? 50 : -40)).join("\n"))).line.raw.lucky, 0, "it didn't pass");
});
test("the picture's stamp is the page's: lagging, crossed, or waiting for an answer", () => {
  const s = killSheet(parseTrades(Array.from({ length: 200 }, (_, i) => (i % 3 ? 50 : -60)).join("\n"))), live = (n, v) => liveOf(s, parseTrades(Array.from({ length: n }, (_, i) => v + (i % 2 ? 40 : -40)).join("\n")), s.line, { size: 1 }), svg = (l) => cardSvg(s, { live: l }), bad = live(12, -28);
  assert.ok(bad.like < LIMITS.pace && !bad.crossed, JSON.stringify([bad.like, bad.crossed])); assert.match(svg(bad), />LAGGING</); assert.match(svg(bad), /Live trades this bad come about 1 time in/); assert.match(svg(live(60, -60)), />CROSSED</); assert.match(svg({ ...live(12, 20), ask: "size" }), />LIVE\?<.*aren't judged yet\. Give the live size/); assert.match(svg(live(12, 20)), />ALIVE</);
});

test("the line stands by how many tries it was picked from", () => {
  assert.deepEqual(standsAt(1), { line: 0.99, watch: 0.915 }); for (const k of [3, 10, 1000]) { near(standsAt(k).line, 0.97, 1e-12); near(standsAt(k).watch, 0.87, 1e-12); } near(standsAt(Math.sqrt(3)).line, 0.98, 1e-12);
});

test("wins often and loses big: the loss that isn't in the file is named", () => {
  const rare = killSheet(parseTrades(Array.from({ length: 200 }, (_, i) => (i % 20 === 19 ? -600 - i : 100 + (i % 7))).join("\n"))); assert.ok(rare.alive && rare.rare); assert.equal(rare.rare.takes, rare.net); assert.equal(rare.rare.biggest, 799);
  assert.match(rareWords(rare), /^It wins often and loses big: one loss of .* would take the whole profit\. The biggest so far is 799\.$/); assert.match(whyWords(rare, vitals(rare, {}), {}), /if its big loss is already in the file\.$/); assert.match(killLines(rare).at(-1), /^One loss of .* isn't in the file/);
  const fair = killSheet(parseTrades(Array.from({ length: 200 }, (_, i) => (i % 2 ? 130 + i / 10 : -100)).join("\n"))); assert.equal(fair.rare, null); assert.equal(rareWords(fair), null);
});

test("trades that the file marks as out of sample can be judged alone", () => {
  const rows = ["Ticket,Symbol,Open time,Close time,Sample type,Profit/Loss", ...Array.from({ length: 60 }, (_, i) => { const d = new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10); return `${i},EURUSD,${d} 10:00,${d} 15:00,${i < 40 ? "InSample" : "OutOfSample"},${i}`; })], set = parseTrades(rows.join("\n"));
  assert.deepEqual([set.trades.length, set.unseen], [60, 20]); assert.deepEqual(sample(set).trades.map((t) => t.pnl), Array.from({ length: 20 }, (_, i) => 40 + i)); assert.equal(sample(set, true).trades.length, 40); assert.equal(parseTrades(EX).unseen, 0);
  assert.equal(parseTrades(rows.join("\n").replaceAll("InSample", "OutOfSample")).unseen, 0);
});

/* ---------- the words, the page, the pictures ---------- */

test("money and odds in words", () => {
  assert.deepEqual([moneyWords(41804.4, "USD", true), moneyWords(-2.149, "EUR"), moneyWords(1500, "THB"), moneyWords(0.00123, "USD")], ["+$41,804", "−€2.15", "1,500 THB", "$0.0012"]);
  assert.deepEqual([0.0199, 0.33, 0.87, 0.999, 0.00001].map(chanceWords), ["1 time in 50", "33 times in 100", "87 times in 100", "almost every time", "1 time in 100,000"]);
  // what the example says about itself, in the lines that the command line prints
  const line = EXAMPLE_SHEET.line, words = [chanceWords(EXAMPLE_SHEET.luck.p), whyWords(EXAMPLE_SHEET, vitals(EXAMPLE_SHEET, { tries: 100 }), { tries: 100 }), expectWords(EXAMPLE_SHEET, line), ...killLines(EXAMPLE_SHEET), lineWords(EXAMPLE_SHEET), catchWords(EXAMPLE_SHEET, line)].join("\n"); for (const w of ["1 time in 50", "100 versions", "1 time in 5", "Expect about $71", "1,186 settings", "35 unrelated", "$249", "21 best trades", "would catch it", moneyWords(EXAMPLE_SHEET.line.line, "USD")]) assert.ok(words.includes(w), w);
  // a file whose versions nobody counted gets no green stamp, and live trades that crossed the line say so
  const s = killSheet(parseTrades(EX)), live = liveOf(s, { trades: Array.from({ length: 40 }, () => ({ pnl: -4000, exit: null })) }, s.line, { size: 1 });
  assert.match(shareText(s, { counted: false }), /Versions not counted\. If this was the only one: luck does this well 1 time in 50/); assert.match(shareText(s, { live }), /\nLive: 40 trades, −\$160,000\. It crossed the kill line at trade \d+\./);
  assert.match(cardSvg(s, { counted: false }), />ALIVE\?</); assert.match(cardSvg(s, { counted: false }), /Versions not counted\. As the only one/); assert.match(cardSvg(s, { live }), />CROSSED</); assert.match(cardSvg(s), />ALIVE</);
});

test("the copied text fits a post: the state, the odds, what to expect, and what was revealed", () => {
  const s = EXAMPLE_SHEET, one = killSheet(parseTrades(EX)), late = { ...liveOf(s, parseTrades(NEXT)), lead: "The next 68, never seen before" }, home = "github.com/srarr/proea-indicators", say = (q, o) => shareText(q, { name: "AUD/USD, Bollinger reversion, 1990 to 1999", home, ...o });
  assert.equal(say(s, { reveal: late }), `Kill Sheet: AUD/USD, Bollinger reversion, 1990 to 1999\nIN DOUBT. With 100 versions, luck does this well 1 time in 5.\nExpect about $71 a trade, not $249. Give or take $111.\n168 trades: +$41,804. The next 68, never seen before: −$16,418.\n\n${home}`);
  assert.match(say(s, { reveal: { ...late, net: 9120 } }), /never seen before: \+\$9,120\./, "a gain as plainly as a loss"); assert.match(say(one), /\nALIVE: this file didn't kill it\. Luck alone does this well 1 time in 50, if its big loss is already in the file\.\n168 trades, \+\$41,804\./); assert.match(say(one, { counted: false }), /\nALIVE\? Versions not counted\./);
  const bad = liveOf(s, { trades: Array.from({ length: 40 }, () => ({ pnl: -4000, exit: null })) }, s.line, { size: 1 }), rare = killSheet(parseTrades(Array.from({ length: 200 }, (_, i) => (i % 20 === 19 ? -600 - i : 100 + (i % 7))).join("\n")), { tries: 3 }), few = killSheet(parseTrades("5\n-2\n4\n8")), grow = killSheet(parseTrades(growing(240, (i) => 0.005 + [0.03, -0.02, 0.02, -0.03, -0.01, 0.01, 0.025, -0.025][(i * 5 + (i >> 3)) % 8])), { tries: 100 }), lag = liveOf(grow, { trades: Array.from({ length: 40 }, (_, i) => ({ pnl: i % 2 ? 20 : -180, exit: null })) }, grow.line, { size: 1, account: 1e4 });
  assert.equal(grow.compounding, true); assert.ok(!lag.crossed && lag.like < LIMITS.pace); assert.match(expectWords(grow, grow.line), /^Expect about [\d.]+% of the account a trade, not [\d.]+%\. Give or take [\d.]+%\.$/, "one unit is enough");
  for (const q of [s, one, rare, few, judged(s, { tries: 9999, ideas: 877 }), grow]) for (const o of [{}, { counted: false }, { reveal: late }, { live: bad }, { live: bad, reveal: late }, { live: lag }, { live: lag, reveal: { ...lag, lead: "The last 1,666, hidden until now" } }, { market: 5000 }, { cost: 3 }]) for (const name of ["", "x".repeat(300), "กลยุทธ์ทองคำ ".repeat(30), "黄金策略".repeat(60), "🚀".repeat(90), `x${"🚀".repeat(90)}`]) { const words = say(q, { ...o, name }), body = words.slice(0, -home.length - 2); assert.ok(postLength(body) + 2 + 23 <= 280, `a link counts as 23, and with it this is too long, ${postLength(body)}: ${body}`); assert.doesNotMatch(body, /^Kill Sheet:? ?…?\n.*\n?$|: …/); assert.ok(words.endsWith(`\n\n${home}`) && words.startsWith("Kill Sheet")); assert.doesNotMatch(body, /undefined|null|NaN|\p{Cs}/u); }
});

test("the picture carries the reveal: a line, the hidden part in its own colour, and one sentence that is fair both ways", () => {
  const s = EXAMPLE_SHEET, q = liveOf(s, parseTrades(NEXT)), card = (o) => cardSvg(s, { name: "x", ...o }), draw = (d) => (card(d).match(/<path /g) ?? []).length, colour = "#db61a2";
  const reveal = { ...q, lead: "The next 68, never seen before", how: "never seen before" }, svg = card({ reveal }), up = card({ reveal: { ...reveal, x: q.x.map((v) => -v), net: -q.net } });
  assert.doesNotMatch(card(), new RegExp(`${colour}|never seen before`)); assert.match(svg, new RegExp(`<path [^>]*stroke="${colour}"`)); assert.equal(draw({ reveal }), draw({}) + 2);
  assert.match(svg, />168 trades: \+\$41,804\.</); assert.match(svg, />The next 68, never seen before: −\$16,418\.</); assert.match(svg, />since then</); assert.match(svg, />−\$16\.4K</); assert.match(svg, />IN DOUBT</); assert.match(svg, />Expect about \$71 a trade, not \$249/);
  assert.match(up, />The next 68, never seen before: \+\$16,418\.</); assert.match(up, />\+\$16\.4K</); assert.match(svg, /viewBox="0 0 1200 630"/);
  for (const name of ["🚀".repeat(90), `x${"🚀".repeat(90)}`, "a\u0001b\ud83d"]) assert.doesNotMatch(card({ name, reveal }), /\p{Cs}|[\u0000-\u0008]/u, "half an emoji can't be drawn");
  // live trades are drawn behind the line too; at another size the end says what it is
  assert.match(card({ live: q }), />The 68 trades since it went live: −\$16,418\.</); assert.match(card({ live: liveOf(s, parseTrades(NEXT), s.line, { size: 0.1 }) }), />at full size<.*>−\$164K</);
});

test("the cost that kills it is one number, with the search counted, on the sliders, under the chart and on the picture", () => {
  const s = EXAMPLE_SHEET, one = killSheet(parseTrades(EX)), flat = killSheet(parseTrades(Array.from({ length: 20 }, (_, i) => (i % 2 ? 30 : -20)).join("\n")));
  assert.deepEqual([moneyWords(costPoint(s).at, "USD"), costPoint(s).luck], ["$71", true]); assert.equal(costPoint(s).at, turns(s, "cost", { tries: 100 }).dead); assert.equal(costPoint(one).at, turns(one, "cost", {}).dead);
  assert.match(cardSvg(s), />\$71<.*>more cost a trade</); assert.doesNotMatch(cardSvg(s), />\$249</); assert.equal(costPoint(flat).luck, false, "nothing to test: the profit itself"); assert.equal(costPoint(judged(s, { tries: 5000 })).at, s.cost.profit);
  const close = killSheet(parseTrades(Array.from({ length: 240 }, (_, i) => (i % 3 ? 12 : -12)).join("\n"))), q = costPoint(close); assert.deepEqual([moneyWords(close.cost.dead), moneyWords(close.cost.profit)], ["3.99", "4.00"]); assert.deepEqual([q.at, q.luck], [close.cost.dead, false], "with one version there is one point, not two that are cents apart");
});

test("the kill line drawn in steps is the kill line, and a sheet can wait for it", () => {
  const set = parseTrades(EX);
  for (const how of [{ tries: 100 }, { tries: 7, ideas: 2, cost: 12 }]) { const job = lining(EXAMPLE_SHEET, how); let steps = 0, q; while (!(q = job.next()).done) steps++; assert.equal(steps, LIMITS.paths - 1); assert.deepEqual(q.value, lineOf(EXAMPLE_SHEET, how)); }
  const bare = killSheet(set, { tries: 100, line: null }); assert.equal(bare.line, null); assert.deepEqual(judged(bare, { tries: 100, line: lineOf(bare, { tries: 100 }) }), EXAMPLE_SHEET);
});

test("the sentence under the state names what did it", () => {
  const s = EXAMPLE_SHEET, why = (k) => whyWords(s, vitals(s, k), k);
  assert.match(why({ tries: 100 }), /^With 100 versions, luck does this well 1 time in 5\.$/); assert.match(why({ tries: 5000 }), /usually does this well/);
  assert.match(why({ cost: 260 }), /^At \+\$260 a trade, nothing is left/); assert.match(why({ best: 21 }), /^Without its 21 best trades, nothing is left/); assert.match(why({ cost: 230, best: 10 }), /cost and without/);
  assert.equal(expectWords(s, lineOf(s, { tries: 1 })), null); assert.equal(expectWords(s, s.line), "Expect about $71 a trade, not $249. Give or take $111.");
  assert.deepEqual([versionsWords(1), versionsWords(100), versionsWords(256, 3), versionsWords(5, 50)], ["1 version", "100 versions", "256 versions of 3 ideas", "5 versions of 5 ideas"]);
});

test("one next step after each verdict: it never says to trade, and never to try one more version", async (t) => {
  const s = EXAMPLE_SHEET, next = (k) => nowWords(vitals(s, k)), all = [{ tries: 1 }, { tries: 100 }, { tries: 5000 }, { cost: 260 }].map(next);
  assert.match(all[0], /^If you trade it, write the kill line down first/); assert.match(all[1], /^Write the rule down and stop changing it\. Then test it once/); assert.match(all[2], /^Don't trade it because of this file\. Write the rule down/); assert.match(all[3], /^Leave it\./);
  const few = nowWords({ why: "untested", state: "doubt" }), rose = nowWords({ why: "market", by: "market", state: "doubt" }), crowd = nowWords({ why: "together", by: "together", state: "doubt" });
  assert.match(few, /^Collect more trades first/); assert.match(rose, /^Compare it with holding the same market/); assert.match(crowd, /^It needs more time, not more markets/);
  for (const w of [...all, few, rose, crowd]) assert.doesNotMatch(w, /\b(?:go live|start trading|buy|sell|safe|works)\b/i);
  const p = browser(t); await p.settled(); assert.equal(p.words(".ks-todo"), `What now? ${all[1]}`);
  const n = p.root.querySelector("#ks-tries-n"); n.value = "5000"; n.fire("input"); await p.until(() => p.words(".ks-todo") === `What now? ${all[2]}`, "the step for a dead one");
  await p.open(list(60, (i) => (i % 3 ? 50 : -20)), "mine.csv"); await p.settled(); assert.match(p.words(".ks-todo"), /^What now\? First count your versions/);
  await p.open(list(20, (i) => (i % 3 ? 50 : -60)), "few.csv"); await p.settled(); assert.equal(p.words(".ks-todo"), `What now? ${few}`);
});

test("the kill line of an account that compounds, followed trade by trade from the sentence, crosses at the trade at which the sheet's own line does", () => {
  const seen = { crossed: 0, kept: 0, stopped: 0, percents: 0, lines: 0 };
  // trades that make 0.4% to 3% each and swing five times as much, and one that moves so little that a percent needs a third decimal
  for (const [n, mean, sd] of [[150, 0.004, 0.02], [200, 0.007, 0.04], [100, 0.015, 0.06], [80, 0.03, 0.13], [300, 0.0004, 0.002]]) for (let k = 1; k <= 24; k++) {
    const R = random(k * 7919 + n), N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), list = (from, lost) => { let e = from; return Array.from({ length: n }, () => { const r = Math.max(-0.9, mean - lost + sd * N()), pnl = e * r, qty = e / 100; e += pnl; return { pnl, qty, in: 100, out: 100 * (1 + r), dir: 1, entry: null, exit: null }; }); };
    const s = killSheet({ source: "x", currency: "USD", warnings: [], capital: 10000, start: 10000, trades: list(10000, 0) }, { size: "account", paths: 300 }); if (!s.compounding || !s.line) continue; seen.lines++;
    const said = lineWords(s), [, up, under] = /raise the mark by ([\d.]+)%, .* more than ([\d.]+)% under the mark/.exec(said).map(Number);
    for (const lost of [0, 1.5 * mean]) { // the edge it was tested with, and one that is gone and worse
      const later = list(5000, lost); let mark = 5000, account = 5000, hand = null;
      later.forEach((t, i) => { account += t.pnl; mark = Math.max(mark * (1 + up / 100), account); if (hand === null && account < mark * (1 - under / 100)) hand = i + 1; });
      assert.equal(hand, liveOf(s, { trades: later }, s.line, { size: 1, account: 5000 }).crossed, `${n} ${k}: ${said}`); if (hand === null) seen.kept++; else { seen.crossed++; if (!lost) seen.stopped++; }
      // the same numbers as a fall from the last high, "less 1% for each trade it lasts": another line, and it stops more of the healthy ones
      let high = 5000, lasts = 0, now = 5000; if (!lost && later.some((t) => { now += t.pnl; lasts++; if (now >= high) { high = now; lasts = 0; } return 1 - now / high > (under - lasts * up) / 100; })) seen.percents++;
    }
    // what it says about trades that add nothing holds as well
    const [, still] = /So (\d+) trades that add nothing/.exec(said) ?? []; if (still) { let mark = 1000, at = 0; while (1000 >= mark * (1 - under / 100)) { mark *= 1 + up / 100; at++; } assert.equal(at, Number(still), said); }
  }
  assert.ok(seen.lines > 60 && seen.crossed > 30 && seen.kept > 60 && seen.stopped < 0.15 * seen.lines && seen.percents > 2 * seen.stopped, JSON.stringify(seen));
  // a list in money keeps its sentence: a fall, and what comes off it for each trade
  assert.match(lineWords(EXAMPLE_SHEET), /^Kill line: switch it off after a fall of \$49,620, less \$35\.51 for each trade it lasts\. /);
});

test("beside live trades the backtest alone is alive only with its condition, as long as the versions aren't counted", async (t) => {
  const p = browser(t), day = (i) => new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10), rows = (from, n, f, money = "USD") => `Date,Symbol,Side,Quantity,P&L (${money})\n${Array.from({ length: n }, (_, i) => `${day(from + i)},ABC,Buy,10,${f(i)}`).join("\n")}`, good = (i) => (i % 3 ? 60 + (i % 5) : -40 - (i % 7));
  const live = async (text, state) => { const i = p.root.querySelectorAll("input[type=file]")[1]; i.files = [{ name: "live.csv", size: 10, arrayBuffer: async () => new TextEncoder().encode(text).buffer }]; i.fire("change"); await p.until(() => /▲ LIVE\?/.test(p.words(".ks-state")), "the live file"); if (state !== "LIVE?") p.button(/^I trade the backtest's size$/).click(); await p.until(() => p.words(".ks-state").includes(` ${state}`), state); return p.words(".ks-state"); };
  for (const [state, text] of [["LIVE?", rows(400, 20, good, "EUR")], ["LAGGING", rows(400, 12, (i) => (i % 3 ? 12 : -38))], ["CROSSED", rows(400, 60, () => -45)]]) {
    await p.open(rows(0, 150, good), `before ${state}.csv`); await p.settled(); assert.match(p.words(".ks-state"), /ALIVE\?/); assert.match(await live(text, state), /The backtest alone: alive, if this was your only version\./, state);
    p.button(/It was my only version/)?.click(); if (state !== "CROSSED") { await p.until(() => !/only version/.test(p.words(".ks-state")), "the count"); assert.match(p.words(".ks-state"), /The backtest alone: alive\./, state); }
  }
});

test("the key has room for a third name on a narrow phone while the sheet is being killed", async (t) => {
  const p = browser(t), key = p.root.querySelector(".ks-key"), grows = () => key.className.split(" ").includes("ks-grows"); await p.settled(); assert.ok(!grows());
  const cost = p.root.querySelector("#ks-cost"); cost.value = "40"; cost.fire("input"); await p.settled(); assert.match(key.textContent, /As tested/); assert.ok(grows()); assert.match(readFileSync(new URL("./app.mjs", import.meta.url), "utf8"), /\.ks-key\.ks-grows\{height:auto/);
});

test("money under a dollar keeps its two places", () => {
  assert.deepEqual([0.4, 0.45, 0.1, 0.095, 0.05, 0.0042, 1.5, 60].map((v) => moneyWords(v, "USD")), ["$0.40", "$0.45", "$0.10", "$0.10", "$0.05", "$0.0042", "$1.50", "$60"]);
});

test("the page leaves a host page as it found it", async (t) => {
  const p = browser(t, { theme: "dark" }), listens = () => ["dragover", "dragleave", "drop"].map((k) => p.root.on[k]?.length ?? 0); await p.settled(); assert.deepEqual(listens(), [1, 1, 1]); assert.equal(p.root.dataset.theme, "dark");
  p.root.fire("dragover"); assert.ok(p.root.className.split(" ").includes("ks-drop")); p.app.destroy(); assert.deepEqual(listens(), [0, 0, 0], "a page that is gone reads no file"); assert.equal(p.root.className.trim(), ""); assert.equal(p.root.dataset.theme, undefined); assert.equal(p.root.childNodes.length, 0); assert.equal(p.root.style["--pin"], undefined);
});

test("a page without an example starts with nothing to press but Open", async (t) => {
  const bare = browser(t, { example: null }), shown = () => bare.root.querySelectorAll("button").filter((b) => { let n = b; while (n && !n.hidden) n = n.parentNode; return !n; }).map((b) => b.textContent), what = bare.words(".ks-what");
  assert.deepEqual(shown(), ["Open your trades"]); assert.match(what, /^Is your backtest skill or luck\? A backtest is a trading rule tried on past prices\. Open your own list of trades\.$/); assert.deepEqual(bare.app.get(), { state: null }); bare.app.set("tries", 5); bare.app.play();
  // a file that can't be read leaves it so, and one that can shows the whole sheet
  await bare.open("a,b\n1,2\n", "bad.csv"); assert.deepEqual(shown(), ["Open your trades"]); await bare.open(EX, "own.csv"); await bare.settled(); assert.ok(shown().length > 4); assert.ok(!bare.root.querySelector(".ks-grid").hidden); assert.equal(typeof bare.app.get().state, "string");
});

test("the page is what the sources give, holds the example, and can't reach the network", () => {
  const page = read("kill-sheet.html");
  assert.equal(page, html({ example: { ...EXAMPLE, csv: EX, after: NEXT } }), "run node kill-sheet/build.mjs");
  assert.match(page, /default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'/);
  assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|<script src|<link|import\(/);
  assert.equal(page.match(/<\/script>/g).length, 1);
  // build.mjs takes one name from each `export const`, so a second one on the same line would be missing in the page and nowhere else
  const has = new Set(); for (const [, takes, gives] of page.matchAll(/^const \{([^}]+)\}=M;$|^Object\.assign\(M,\{(.*)\}\);\}$/gm)) { for (const name of takes?.split(",") ?? []) assert.ok(has.has(name.trim()), `the page has no ${name.trim()}`); for (const name of gives?.split(",") ?? []) has.add(name.trim()); }
});

/* ---------- the page at work, in a stand-in for a browser ---------- */

const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("\n");

test("a file of returns has its own part of the page: months, a box for its market's prices, and the way back to trades", async (t) => {
  const p = browser(t); await p.settled(); const R = random(25), at = (i) => new Date(Date.UTC(2010, 0, 1 + i)).toISOString().slice(0, 10), grid = p.root.querySelector(".ks-grid"), row = p.root.querySelector(".ks-share"), shown = () => p.root.querySelectorAll(".ks-grid").filter((n) => { for (let q = n; q; q = q.parentNode) if (q.hidden) return false; return true; }), sheet = () => shown()[0].querySelector(".ks-state").textContent;
  assert.equal(shown().length, 1); assert.equal(shown()[0], grid); // no box for prices while the sheet shows trades
  let r = 0, m = 0; const rows = Array.from({ length: 2000 }, (_, i) => { const move = 0.0002 + 0.024 * (R() + R() - 1), long = Math.floor(i / 9) % 2; r = long ? move + 0.0007 : 0; m += Math.log1p(move + (long ? 0.0007 : 0)); return [r, m]; });
  await p.open(`date,return\n${rows.map(([v], i) => `${at(i)},${v}`).join("\n")}`, "mine.csv");
  assert.match(p.words(".ks-name"), /^Kill Sheet · mine · 66 months, 31 Dec 2009 to 23 Jun 2015$/); assert.match(p.words(".ks-big"), /^66 months\. \d+% ended up\. \+\d+%\.$/); assert.equal(shown().length, 1); assert.notEqual(shown()[0], grid); assert.ok(shown()[0].contains(row), "the buttons for the picture and the copy came along");
  assert.match(sheet(), /^▲ IN DOUBTLuck alone does this well 1 time in \d+, but a market that rose looks just like this\. Add the prices of the market it traded/); assert.ok(p.root.querySelector(".ks-todo").hidden); assert.equal(p.button(/^▶ Kill it for me/).hidden, true);
  const box = p.root.querySelectorAll("input[type=file]").at(-1), give = async (text, name, done) => { box.files = [{ name, size: text.length, arrayBuffer: async () => new TextEncoder().encode(text).buffer }]; box.fire("change"); await p.until(done, name); };
  await give("nothing", "bad.csv", () => /The price file can't be read/.test(shown()[0].textContent));
  await give(`Date,Close\n2009-12-31,100\n${rows.map(([, v], i) => `${at(i)},${100 * Math.exp(v)}`).join("\n")}`, "spy.csv", () => /ALIVE\?/.test(sheet())); assert.match(sheet(), /^▲ ALIVE\?How many versions did you try\?If this was the only one: luck alone does this well 1 time in \d+, with the market's own move taken out\.$/); assert.match(shown()[0].textContent, /spy\.csv, column Close\. The market rose \d+% in that time\./);
  p.button(/^It was my only version$/).click(); assert.match(sheet(), /^● ALIVE/); const tries = p.root.querySelector("#ks-months-tries"); tries.value = "9000"; tries.fire("input"); const ideas = p.root.querySelector("#ks-months-ideas"); ideas.value = "9000"; ideas.fire("input"); assert.match(sheet(), /^✕ DEADWith 9,000 versions of 9,000 ideas, luck usually does this well/);
  tries.value = "1"; tries.fire("input"); await p.until(() => /When to switch it off: after a fall of [\d.]+%/.test(p.root.textContent), "the kill line in percent");
  p.button(/^Copy/).click(); await p.until(() => p.seen.copied.length, "a copy"); assert.match(p.seen.copied[0], /^Kill Sheet: mine\nALIVE: this file didn't kill it\. .*\n66 months, \+\d+%\.\n\nhome\.example$/s); p.button(/^Save/).click(); await p.until(() => p.seen.pictures.length, "the picture"); assert.match(p.seen.pictures[0], />66 months, \+\d+%</); assert.doesNotMatch(p.seen.pictures[0], /trade/);
  // several strategies: a button for each. Then a list of trades takes the page back
  await p.open(`date,fast,slow\n${rows.map(([v], i) => `${at(i)},${v},${v / 2}`).join("\n")}`, "two.csv"); assert.match(p.words(".ks-err"), /holds 2 strategies: fast, slow\. Pick one.*still mine\./); p.button(/^slow$/).click(); await p.until(() => /two/.test(p.words(".ks-name")), "the one that was picked"); assert.match(sheet(), /^▲ IN DOUBT/);
  await p.open(list(60, (i) => (i % 3 ? 50 : -40)), "trades.csv"); await p.settled(); assert.deepEqual(shown(), [grid]); assert.ok(grid.contains(row)); assert.match(p.words(".ks-big"), /^60 trades\./);
});

test("a stranger reads what the page is, sees the next five years and takes them along", async (t) => {
  const p = browser(t), stage = p.root.querySelector(".ks-stage"), row = p.root.querySelector(".ks-share"); await p.settled();
  assert.match(p.words(".ks-what"), /^Is your backtest skill or luck\? A backtest is a trading rule tried on past prices\. This one is an example\. Open your own list of trades, or press Kill it for me\.$/); assert.ok(p.button(/Kill it for me/)); assert.equal(row.parentNode === stage, false); assert.doesNotMatch(stage.textContent, /since then/);
  p.button(/^Copy/).click(); await p.until(() => p.seen.copied.length, "a copy"); assert.doesNotMatch(p.seen.copied[0], /never seen/, "nothing is given away before it was shown");
  p.button(/^Show the next five years$/).click(); assert.equal(row.parentNode, stage, "the buttons stand under the revealed chart, in the box that stays in sight");
  const ends = stage.querySelectorAll("svg text").map((n) => n.textContent.replaceAll("\u2060", "")); assert.ok(ends.includes("since then") && ends.includes("−$16.4K") && ends.includes("never seen before"), ends.join()); assert.ok(stage.querySelectorAll("path").some((n) => n.getAttribute("stroke") === "var(--next)"));
  const copy = p.button(/^Copy the result|^Copied/); copy.click(); await p.until(() => copy.textContent === "Copied" && p.seen.copied.length === 2, "Copied"); assert.match(p.seen.copied[1], /168 trades: \+\$41,804\. The next 68, never seen before: −\$16,418\.\n\nhome\.example$/); assert.equal(p.words("[aria-live=polite].ks-sr"), "Copied.");
  await p.until(() => p.seen.pictures.length === 1, "the picture, drawn ahead of the tap: a phone shares only what is ready");
  const save = p.button(/^Save/); save.click(); await p.until(() => save.textContent === "Saved", "Saved"); assert.equal(p.seen.downloads, 1); assert.match(p.seen.pictures.at(-1), />The next 68, never seen before: −\$16,418\.</);
  const share = p.button(/^Share$/); share.click(); await p.until(() => p.seen.shared.length, "a share"); assert.equal(p.seen.shared[0].files[0].type, "image/png"); assert.match(p.seen.shared[0].text, /never seen before/); assert.equal(p.seen.pictures.length, 1, "one picture is drawn once");
  await p.until(() => copy.textContent === "Copy the result" && save.textContent === "Save the picture" && share.textContent === "Share", "the buttons go back");
});

test("what came next is shown beside the verdict it belongs to, also when somebody asks while the sheet still moves", async (t) => {
  const p = browser(t); await p.settled(); p.button(/Kill it for me/).click(); await p.until(() => !/With 100 versions/.test(p.words(".ks-state")), "the sheet to move");
  p.button(/^Show the next five years$/).click(); assert.match(p.words(".ks-state"), /With 100 versions, luck does this well 1 time in 5/); assert.match(p.words(".ks-after"), /for 100 versions the sheet said to expect about \$71/);
});

test("a person's own file: the last third is hidden, shown and shared, whichever way it went", async (t) => {
  for (const [name, late, said] of [["good.csv", 60, /The last 40, hidden until now: \+2,400\./], ["bad.csv", -20, /The last 40, hidden until now: −800\./], ["lost.csv", 90, /80 trades: −\d+\. The last 40, hidden until now: \+3,600\./]]) {
    const p = browser(t); await p.open(list(120, (i) => (i < 80 ? (name === "lost.csv" ? (i % 2 ? 30 : -50) : i % 3 ? 50 : -60) : late)), name); await p.settled();
    assert.equal(p.root.querySelector(".ks-what").hidden, true, "the line about the example is gone"); p.button(/^Hide my last third$/).click(); if (name !== "lost.csv") assert.doesNotMatch(p.root.textContent, new RegExp(moneyWords(40 * late, null, true).replace("+", "\\+")));
    if (name === "lost.csv") { await p.settled(); assert.equal(p.words(".ks-after"), "Without the 40 trades we hid, this file made no profit. They made all of it.Back to all the trades"); assert.equal(p.button(/^Show the last/), undefined); } else p.button(/^Show the last 40 trades$/).click();
    await p.settled(); assert.equal(p.root.querySelector(".ks-share").parentNode, p.root.querySelector(".ks-stage")); assert.doesNotMatch(p.words(".ks-stage"), /never seen/, "only the example can say that"); assert.doesNotMatch(p.words(".ks-state"), /Live/);
    p.button(/^Copy/).click(); await p.until(() => p.seen.copied.length, "a copy"); assert.match(p.seen.copied[0], said); p.button(/^Save/).click(); await p.until(() => p.seen.pictures.length, "a picture"); assert.match(p.seen.pictures[0], said.source.startsWith("80") ? />The last 40, hidden/ : new RegExp(`>${said.source}<`));
    p.button(/^Back to all the trades$/).click(); await p.settled(); assert.match(p.words(".ks-big"), /^120 trades/); assert.notEqual(p.root.querySelector(".ks-share").parentNode, p.root.querySelector(".ks-stage"));
  }
});

test("the end of the revealed curve says what those trades made, also when the size follows the account and a cost is dragged", async (t) => {
  const p = browser(t), ends = () => p.root.querySelectorAll(".ks-stage svg text").map((n) => n.textContent.replaceAll("\u2060", "")); await p.open(growing(150, (i) => (i < 100 ? 0.006 : -0.004) + (i % 2 ? 0.02 : -0.02)), "grow.csv"); await p.settled(); p.button(/^Hide my last third$/).click(); p.button(/^Show the last 50 trades$/).click(); await p.settled();
  const made = ends().find((w) => /^−\$[\d,.]+K?$/.test(w)); assert.ok(made && ends().includes("since then"), ends().join()); assert.ok(p.words(".ks-after").includes(made), made);
  const cost = p.root.querySelector("#ks-cost"); cost.value = "400"; cost.fire("input"); await p.settled(); assert.match(p.words(".ks-key"), /As tested/); assert.ok(ends().includes("since then") && ends().includes(made), ends().join());
});

test("pressing Show while the versions still climb ends the climb: the picture's state is the one on the page", async (t) => {
  const p = browser(t); await p.settled(); p.button(/Kill it for me/).click(); await p.until(() => !/^▲ IN DOUBTWith 100 versions/.test(p.words(".ks-state")), "the climb"); p.button(/^Show the next five years$/).click(); assert.match(p.words(".ks-state"), /^▲ IN DOUBTWith 100 versions, luck does this well 1 time in 5\./); await new Promise((r) => setTimeout(r, 60)); assert.match(p.words(".ks-state"), /With 100 versions/);
});

test("the page says what is true for a small file and for one it can't read", async (t) => {
  const p = browser(t); await p.settled();
  await p.open("a,b\n1,2\n", "bad.csv"); assert.match(p.words(".ks-err"), /No profit and loss column found\..* The sheet below is still our example\.$/); assert.equal(p.root.querySelector(".ks-what").hidden, false);
  await p.open(list(20, (i) => (i % 3 ? 50 : -60)), "few.csv"); assert.equal(p.root.querySelector(".ks-err").hidden, true); await p.settled(); assert.match(p.words(".ks-lede"), /^Too few trades to tell from luck: 20, and the test needs 30\. You can still drag/); assert.equal(p.root.querySelector("#ks-tries"), null); assert.doesNotMatch(p.root.textContent, /Say how many versions|how much of its kill line/);
  await p.open("a,b\n1,2\n", "bad.csv"); assert.match(p.words(".ks-err"), /The sheet below is still few\.$/);
  // a slow file that fails after a good one was opened has nothing to say any more
  const i = p.root.querySelector("input[type=file]"), slow = { name: "slow.csv", size: 9, arrayBuffer: () => new Promise((then) => setTimeout(() => then(new TextEncoder().encode("a,b\n1,2\n").buffer), 40)) }; i.files = [slow]; i.fire("change");
  await p.open(list(40, (i) => (i % 3 ? 50 : -60)), "more.csv"); assert.match(p.words(".ks-lede"), /^Say how many versions you tried/); assert.ok(p.root.querySelector("#ks-tries")); await new Promise((r) => setTimeout(r, 80)); assert.equal(p.root.querySelector(".ks-err").hidden, true); assert.match(p.words(".ks-name"), /more/);
});

test("a long file: the page says that it reads, draws the chart, and then finds the same kill line in pieces", async (t) => {
  const p = browser(t), text = list(5000, (i) => ((i * 7919) % 97) - 45 - (i % 5)), s = killSheet(parseTrades(text)); await p.settled(); await p.open(text, "long.csv");
  assert.equal(p.seen.busy.at(-1), "Reading 5,000 trades..."); assert.match(p.words(".ks-big"), /^5,000 trades\./); assert.ok(p.root.querySelectorAll(".ks-stage path").length >= 2, "the chart is there first"); assert.match(p.words(".ks-panels"), /Drawing your trades again 2,000 times/); assert.doesNotMatch(p.root.textContent, /No kill line/); assert.equal(p.root.querySelector(".ks-kills").style.visibility, "hidden", "the example's numbers don't stand under another file");
  await p.settled(); assert.ok(s.line); assert.match(p.words(".ks-panels"), new RegExp(`after a fall of ${moneyWords(s.line.line).replace(".", "\\.")}`)); assert.ok(p.words(".ks-kills").includes(moneyWords(s.line.line)));
});

test("one cost under the slider and under the chart, and the kill line's price in sight with the rest folded", async (t) => {
  const p = browser(t); await p.settled(); assert.match(p.root.querySelectorAll(".ks-kill")[1].textContent, /^\$71more cost a trade, and luck does as well\. At \$249 the profit is gone\.$/); assert.ok(p.root.querySelectorAll(".ks-tick").some((n) => n.textContent === "dead $71"));
  const more = p.root.querySelector(".ks-panels details"), all = more.parentNode.textContent, folded = more.textContent, open = all.replace(folded, ""); assert.equal(more.open, false);
  assert.match(open, /it stops a strategy that still works about 1 time in 20\. If the edge were gone today, it would catch it 2 times in 100 and miss it the other 98\./);
  assert.match(folded, /^More about this line/); for (const w of ["The limit is more than the whole backtest made.", "Don't count on it here", "The line stopped 2 to 9 in 100 healthy ones", "Too slow counts too.", slowWords(EXAMPLE_SHEET, EXAMPLE_SHEET.line), "If the edge turned against you by as much, it would catch it 9 times in 100.", "far more when they double up after a loss", "falls past it at least 81 times in 100"]) assert.ok(folded.includes(w), w);
  more.open = true; const n = p.root.querySelector("#ks-tries-n"); n.value = "50"; n.fire("input"); await p.until(() => /50 versions/.test(p.words(".ks-panels")), "the new line"); assert.equal(p.root.querySelector(".ks-panels details").open, true, "it stays open while something is dragged");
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
  for (const [name, page, more] of [["README.md", README, ["1,186", "unrelated ideas", "18% of", moneyWords(s.line.line, "USD"), `less ${moneyWords(s.line.climb, "USD")} for each trade`]], ["../README.md", root, [`Without its ${s.best.count} best trades of ${s.trades}`]]])
    for (const w of [heroWords(), moneyWords(s.net, "USD"), "$16,418", moneyWords(s.line.pace, "USD"), moneyWords(s.cost.profit, "USD"), chanceWords(s.asked.chance), ...more]) assert.ok(page.includes(w), `${name} should say ${w}`);
  assert.deepEqual([s.tries.settings.dead, s.tries.ideas.dead, s.tries.settings.doubt, s.tries.ideas.doubt], [1186, 35, 7, 3]);
  assert.ok(README.includes(`Counted as 256 versions of 3 ideas, luck does this well ${chanceWords(many.asked.chance)}`)); assert.equal(Math.floor(100 * sizeFor(s, s.line, 10000)), 18);
  const all = killSheet(parseTrades(EX), { tries: 11008, ideas: 3 }); assert.equal(vitals(all, { tries: 11008, ideas: 3 }).state, "dead"); assert.ok(README.replace(/\n/g, " ").includes(`it is DEAD: ${chanceWords(all.asked.chance)}`));
  const live = liveOf(s, parseTrades(NEXT)); for (const w of [`used up ${Math.ceil(100 * (1 - live.room))}% of the line`, `does that badly about ${chanceWords(live.like)}`, `catch it ${Math.round(100 * s.line.catches.gone)} times in 100`, limitWords(s, s.line), `Measured on this very rule it is ${Math.round(100 * JSON.parse(read("settings.json")).example)} times in 100`]) assert.ok(README.replace(/\n/g, " ").includes(w), w);
  assert.ok(README.replace(/\n/g, " ").includes(`${limitWords(s, s.line)}. So ${slowWords(s, s.line)}`));
  assert.ok(EXAMPLE.reveal.includes("$249") && EXAMPLE.reveal.includes("$71") && EXAMPLE.reveal.includes("115 picks") && EXAMPLE.reveal.includes("56 made money"));
});

test("README.md's tables are the studies' own numbers", () => {
  const study = JSON.parse(read("study.json")).summary, real = JSON.parse(read("real-prices.json")), grid = JSON.parse(read("settings.json")), pct = (v, d = 1) => `${Number((100 * v).toFixed(d))}%`.replace("-", "−");
  const row = (name) => README.split("\n").find((l) => l.startsWith(`| ${name} |`))?.replace(/\*\*/g, "") ?? assert.fail(`no row for ${name}`), ends = (name, ...cells) => assert.ok(row(name).endsWith(`| ${cells.join(" | ")} |`), `${name}: ${cells.join(" | ")}`), says = (w) => assert.ok(README.replace(/\n/g, " ").includes(w), w);
  for (const [name, m] of [["**Kill Sheet**", "sheet"], ["Plain t-test", "t"], ["Redrawing the trades with replacement", "redraw"], ["Shuffling the trades, comparing the Sharpe", "shuffle"]]) { const q = study.luck[m]; ends(name, pct(q.alarm), pct(q.worstAlarm), pct(q.found)); }
  for (const t of [1, 10, 100]) ends(String(t), pct(study.tries[t].alive), pct(study.tries[t].dead));
  for (const [name, m] of [["The backtest's worst fall", "backtest"], ["2 times that", "double"], ["The 95% line of shuffled trades", "shuffle"], ["A flat line that is as patient", "flat"], ["One look at the average, at the end", "pace"], ["A look at the average after every trade", "looks"], ["**The kill line**", "sheet"]]) { const q = study.line[m]; ends(name, pct(q.healthy), pct(q.faded), pct(q.turned), pct(q.slow)); }
  for (const [name, i] of [["All the picks", 0], ["ALIVE", 1], ["IN DOUBT", 2], ["DEAD", 3]]) { const g = real.groups[i]; assert.equal(g.name, name); ends(name, g.count, pct(g.picked, 2), pct(g.said, 2), pct(g.after, 2), `${g.made} of ${g.count}`); }
  for (const r of grid.table) if ([20, 68, 88, 100].includes(r.settings)) ends(`${r.settings} settings, ${r.label.toLowerCase().replace("bollinger", "Bollinger")}`, r.root, r.worth["0.05"], r.worth["0.2"], r.worth["0.5"], pct(r.alive));
  ends(`All ${grid.together.settings} settings of the 3 rules, as 3 ideas`, grid.together.root, ...["0.05", "0.2", "0.5"].map((q) => grid.together.worth[q]), pct(grid.together.alive));
  for (const what of ["pairs", "filters"]) for (const k of ["alive", "asSettings"]) { const v = grid.apart.filter((r) => r.what === what).map((r) => r[k]); says(`${pct(Math.min(...v))} to ${pct(Math.max(...v))}`); }
  says(`The best of ${grid.dense.settings.toLocaleString("en-US")} Bollinger settings on coin-flipped prices did as well ${Math.round(100 * grid.dense.asGood)} times in 100`);
  const { family, picked, hard, rough, line, short } = study, ten = picked[10], hundred = picked[100];
  // two tables have rows that start with 10 and 100: the second one is what a pick showed and what the sheet said
  for (const [t, q] of [[10, ten], [100, hundred]]) assert.ok(README.includes(`| ${t} | ${q.was.toFixed(1)} | ${q.said.toFixed(2)} | ${Math.round(100 * q.drawn)} in 100 |`), `picked ${t}`);
  says(`ALIVE ${pct(family[100].alive)} of the time (${pct(family[100].worst)} in the worst case`); says(`1 in 20 (${pct(line.sheet.worst)} for its worst kind)`); says(`It misses ${pct(1 - line.sheet.faded, 0)} of the edges that go away`);
  const one = picked[1].alive, tenth = ten.alive, all = hundred.alive; says(`it caught ${pct(one.faded)} of the edges that went away for one version, ${pct(tenth.faded)} for the best of 10 and ${pct(all.faded)} for the best of 100, and it stopped ${pct(one.counted)}, ${pct(tenth.counted)} and ${pct(all.counted)} of the healthy ones`); says(`${pct(all.ignored)} of the healthy ones cross the line`); assert.ok(Math.abs(one.faded - all.faded) < 0.04, "a search doesn't blind the line");
  says(`calls 1 in 10, 1 in 15 and 1 in 50 came ${pct(study.odds[10])}, ${pct(study.odds[15])} and ${pct(study.odds[50])} of the time`); for (const [n, by] of [[10, 0.02], [15, 0.02], [50, 0.012]]) near(study.odds[n], 1 / n, by);
  // the 43 belongs to a strategy that hides a loss of 100 wins; ordinary ones that win often stand beside it
  const often = JSON.parse(read("study.json")).line.filter((r) => ["scalp", "grid"].includes(r.kind)).map((r) => r.alive?.healthy?.sheet).filter((q) => q !== null && q !== undefined), rare = Math.round(100 * rough.rare.healthy), [few, most] = [Math.floor(100 * Math.min(...often) + 0.5), Math.floor(100 * Math.max(...often) + 0.5)];
  assert.ok(often.length >= 7); assert.ok(read("words.mjs").includes(`The line stopped ${few} to ${most} in 100 healthy ones like that in our tests, and ${rare} in 100 when a loss as large as 100 wins was still to come`)); says(`stopped ${few} to ${most} in 100 healthy ones`); says(`stops ${pct(rough.rare.healthy)} of the healthy ones when a loss as large as 100 wins is still to come`); assert.ok(read("app.mjs").includes(`the kill line stops ${rare} in 100 healthy ones when a loss as large as 100 wins is still to come`));
  says(`After twice that, ${pct(line.sheet.twice)} of the healthy ones`); says(`With 30 or 50 trades it stops ${pct(short.healthy)}`); says(`up to ${pct(hard.martingale)} of the time, and its kill line stops ${pct(rough.martingale.healthy)}`); says(`it is ${pct(hard.spells)} and ${pct(rough.spells.healthy)}`); says(`Then the kill line stops ${pct(rough.pyramid.healthy)}`); says(`ALIVE up to ${pct(hard.rare)} of the`); says(`hardly touches the luck test (${pct(hard.storms)}), but the kill line stops ${pct(rough.storms.healthy)}`); says(`the line stopped ${pct(study.weak.healthy)} of them while the edge was still there`); says(`the worst fall stops ${pct(study.every.backtest.healthy)} and the kill line ${pct(study.every.sheet.healthy)}`); says(`stops ${pct(line.looks.healthy)} of the healthy ones (${pct(line.looks.worst)} of the worst kind)`); says(`in its last third ${pct(study.third[10], 0)} of the time`); says(`the best of 10 showed ${study.faint.was.toFixed(1)} times what it had, and the sheet still said ${study.faint.said.toFixed(1)} times`);
  says(`promised ${Math.round(real.groups[0].picked / real.groups[0].after)} times what came. The sheet promised ${Math.round(real.groups[0].said / real.groups[0].after)} times`); says(`${real.inside.aliveBefore1985} of those ${real.groups[1].count} picks`); says(`(p = ${real.inside.p})`);
  says(`The kill line stopped ${real.line.stopped} of the losers there`); says(`the line would have stopped about ${Math.round(real.line.could)} of the ${real.line.lost}`); assert.equal(real.line.wrong, 0); says(`${real.line.held} picks had a line, and ${real.line.lost} of them lost money`); says(`${real.line.slow10} of the ${real.line.lost} losers`); assert.equal(real.line.slow10Wrong, 0);
  const root = readFileSync(at("../README.md"), "utf8"); for (const w of [pct(line.backtest.healthy), pct(line.sheet.healthy), pct(1 - line.sheet.faded, 0), ...["picked", "said", "after"].map((k) => pct(real.groups[0][k], 2))]) assert.ok(root.includes(w), w);
  assert.ok(Math.round(1 / line.looks.healthy) === 8 && Math.round(1 / line.looks.worst) === 4 && read("words.mjs").includes("about 1 healthy strategy in 8 sees this at some point, and up to 1 in 4"), "liveWords says 1 in 8, and up to 1 in 4"); assert.ok(line.watch.healthy > 0.17 && line.watch.healthy < 0.23 && ten.watch < 0.23 && hundred.watch < 0.23, "liveWords says 1 in 5"); assert.ok(read("app.mjs").includes(`luck passes for an edge ${Math.round(100 * hard.rare)} times in 100`)); for (const q of [ten, hundred]) assert.ok(q.counted > 0.03 && q.counted < 0.07);
});

test("the pictures are up to date, and the studies still give their rates", async () => {
  const said = await Promise.all([["hero.mjs", "--check"], ["study.mjs", "--check"]].map((a) => run(process.execPath, [at(a[0]), a[1]])));
  assert.match(said[0].stdout, /up to date/); assert.match(said[1].stdout, /match/);
});

test("the command line: the sheet, a report, a card, JSON, and clear errors", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir }), ex = at("example/aud-usd-best-of-100.csv");
  const a = cli(ex, "--tries", "100", "--html", "r.html", "--card", "c.svg");
  assert.equal(a.status, 0, a.stderr); assert.match(a.stdout, /IN DOUBT {2}With 100 versions, luck does this well 1 time in 5\.\nExpect about \$71 a trade, not \$249\. Give or take \$111\./); assert.doesNotMatch(a.stdout, /\x1b/);
  assert.match(readFileSync(join(dir, "r.html"), "utf8"), /id="kill-sheet"/); assert.match(readFileSync(join(dir, "c.svg"), "utf8"), /^<svg/);
  const j = JSON.parse(cli(ex, "--json", "--tries", "2").stdout); assert.equal(j.state, "alive"); assert.equal(j.tries.ideas.dead, 35); assert.equal(j.expect.unit, "money"); assert.match(cli(ex).stdout, /NOT COUNTED {2}How many versions did you try\?/); assert.doesNotMatch(cli(ex).stdout, /ALIVE/); assert.doesNotMatch(a.stdout, /only version|NOT COUNTED/); assert.deepEqual([j.counted, JSON.parse(cli(ex, "--json").stdout).counted], [true, false]); assert.match(cli(ex, "--tries", "1").stdout, /ALIVE {2}/);
  cli(ex, "--card", "n.svg"); assert.match(readFileSync(join(dir, "n.svg"), "utf8"), />ALIVE\?</); assert.match(cli(ex, "--unseen").stderr, /No trade in this file is marked/);
  const l = cli(ex, "--tries", "100", "--live", at("example/aud-usd-the-next-five-years.csv")); assert.match(l.stdout, /LIVE {2}68 trades since: −\$16,418.*about 1 time in 15\..*used up 40% of the kill line\./); assert.match(cli(ex, "--tries", "100", "--live", at("example/aud-usd-the-next-five-years.csv"), "--live-size", "25%").stdout, /at 25% of the backtest's size.*crossed the kill line at trade \d+/);
  const two = ["Symbol,Close time,PnL", ...Array.from({ length: 80 }, (_, i) => `${i % 2 ? "ES" : "YM"},${stamp(i)},${i % 5 ? 30 : -60}`)].join("\n"); writeFileSync(join(dir, "two.csv"), two);
  assert.match(cli("two.csv", "--tries", "1").stdout, /holds 40 YM and 40 ES trades.*--symbol YM/); assert.match(cli("two.csv", "--tries", "1", "--symbol", "es").stdout, /^40 trades/m); assert.match(cli(ex, "--live", "two.csv").stdout, /Say which market.*Here: --live-symbol/); assert.match(cli(ex, "--live", "two.csv", "--live-symbol", "NQ").stderr, /the file holds ES, YM|the file holds YM, ES/);
  const grown = (n, from) => { let e = from; return Array.from({ length: n }, (_, i) => { const size = e / 1e4, p = size * (i % 3 ? 90 : -120), row = `"${i + 1}";"EURUSD";"Buy";"${stamp(i, 10)}";"1.1";"${size.toFixed(4)}";"${stamp(i)}";"1.2";"${p.toFixed(4)}";"${i < 100 ? "InSample" : "OutOfSample"}"`; e += p; return row; }); };
  writeFileSync(join(dir, "sqx.csv"), ['"Ticket";"Symbol";"Type";"Open time";"Open price";"Size";"Close time";"Close price";"Profit/Loss";"Sample type"', ...grown(160, 10000)].join("\n")); assert.match(cli("sqx.csv", "--unseen", "--capital", "10000").stdout, /the account is more than \d+\.\d% under the mark, switch the strategy off/, "the account had grown before the first unseen trade");
  writeFileSync(join(dir, "bad.csv"), "a,b\n1,2\n");
  for (const [args, code, words] of [[["bad.csv"], 1, /No profit and loss column/], [["none.csv"], 1, /There is no file/], [[], 2, /Give one file/], [["bad.csv", "--tries", "0"], 2, /whole number/], [["bad.csv", "--nope"], 2, /Unknown option/], [["bad.csv", "--live-size", "0"], 2, /percentage above 0/], [["bad.csv", "--live-size", "0.1"], 2, /Did you mean 10%\? .*--live-size 10%/], [["bad.csv", "--live-size", "5000%"], 2, /more than ten times/], [["bad.csv", "--live-capital", "x"], 2, /amount above 0/], [["bad.csv", "--tries", "2", "--ideas", "3"], 2, /can't be more/]]) { const r = cli(...args); assert.equal(r.status, code, args.join(" ")); assert.match(r.stderr, words); assert.doesNotMatch(r.stderr, /\n\s+at /); }
});

test("the command line for a stranger: what to type next, our example, and one sentence for a file that can't be read", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, KILL_SHEET_AS: "kill-sheet" }, cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir, env }), ex = at("example/aud-usd-best-of-100.csv"), next = at("example/aud-usd-the-next-five-years.csv");
  const none = cli(); assert.equal(none.status, 2); assert.match(none.stderr, /^Give one file: your list of trades\.\n\n {2}kill-sheet trades\.csv --tries 100 [\s\S]*\n {2}kill-sheet example [\s\S]*List of trades tab, and press Download\./);
  for (const a of [["-h"], ["--help"], ["tried", "-h"], ["no.csv", "--tries", "2", "-h"]]) { const r = cli(...a); assert.equal(r.status, 0, a.join(" ")); assert.match(r.stdout, /^Usage: kill-sheet trades\.csv --tries 100/); }
  // the example is the sheet of its two files, and says whose it is
  const shown = cli("example"), plain = cli(ex, "--tries", "100", "--live", next).stdout.trim(); assert.equal(shown.status, 0, shown.stderr);
  assert.match(shown.stdout, /^\nOur example, not your file: /); assert.match(shown.stdout, /\nNow yours: kill-sheet trades\.csv --tries 100\n\n$/); assert.ok(shown.stdout.includes(plain));
  assert.deepEqual([JSON.parse(cli("example", "--json").stdout).example, JSON.parse(cli(ex, "--json").stdout).example], [true, undefined]); assert.match(cli("example", "--tries", "1").stdout, /^ALIVE {2}/m);
  cpSync(next, join(dir, "after.csv")); const other = cli("example", "--live", "after.csv"); assert.match(other.stdout, /^\nOur example, not your file: the best of 100 settings on ten years of AUD\/USD\.\n/); assert.match(other.stdout, /^LIVE {2}68 trades/m); // the live file is theirs
  cli("tried", "mine", "--idea", "mine", "--count", "7"); assert.match(cli("example").stdout, /With 100 versions/, "the count in this folder is another search's"); assert.match(cli(ex).stdout, /With 7 versions|7 versions of/);
  assert.match(cli(ex, "--tries", "1,000").stdout, /With 1,000 versions/); // and 5.000 is five thousand to some and five to others
  mkdirSync(join(dir, "counts")); writeFileSync(join(dir, "counts", "kill-sheet-tries.csv"), "time,idea,version,count\n"); mkdirSync(join(dir, "reports")); writeFileSync(join(dir, "reports", "list.csv"), "PnL\n1\n"); writeFileSync(join(dir, "my list.csv"), "PnL\n1\n"); mkdirSync(join(dir, "empty"));
  for (const [a, code, words] of [[["none.csv"], 1, /^There is no file none\.csv\. No list yet\? kill-sheet example shows the sheet on ours\. In TradingView, open the Strategy Report, the List of trades tab, and press Download\.\n$/], [["reports"], 1, /^reports is a folder\. Give one file, such as reports[\\/]list\.csv\.\n$/], [["empty"], 1, /^empty is a folder\. Give one file in it\.\n$/], [["counts"], 1, /^counts is a folder\. Give one file in it\.\n$/], [["", "--tries", "5"], 2, /^Give one file\./], [[ex, "--tries", "5.000"], 2, /^--tries needs a whole number from 1\./],
    [["my", "list.csv"], 2, /^A name with spaces needs quotes: "my list\.csv"/], [["list.csv/x"], 1, /^There is no file/], [[ex, "--live", "gone.csv"], 1, /^There is no file gone\.csv\.\n$/], [[ex, "--live", "reports"], 1, /^reports is a folder/], [[ex, "--tries-from", "gone.csv"], 1, /^There is no file gone\.csv\.\n$/],
    [["none.csv", "--card", "out.png"], 2, /^--card writes an SVG picture, so its name must end in \.svg\. For a PNG, .*"Save the picture"/], [[ex, "--card", "out"], 2, /must end in \.svg/], [[ex, "--html", "out.pdf"], 2, /^--html writes a web page, so its name must end in \.html/], [[ex, "--card", "nowhere/out.svg"], 1, /^There is no folder nowhere\.\n$/]]) {
    const r = cli(...a); assert.equal(r.status, code, a.join(" ")); assert.match(r.stderr, words); assert.doesNotMatch(r.stderr, /ENOENT|EISDIR|ENOTDIR|\n\s+at /);
  }
  assert.ok(!existsSync(join(dir, "out.png")) && !existsSync(join(dir, "out")));
  writeFileSync(join(dir, "locked.csv"), "PnL\n1\n"); chmodSync(join(dir, "locked.csv"), 0); let open = true; try { readFileSync(join(dir, "locked.csv")); } catch { open = false; }
  if (!open) assert.match(cli("locked.csv").stderr, /^locked\.csv can't be opened: you have no permission to read it\.\n$/); // root and Windows may read it all the same
});

test("a file from somebody else can't write to the terminal, or put a command into the line to type", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir }), put = (f, w) => writeFileSync(join(dir, f), w), rows = (name) => Array.from({ length: 80 }, (_, i) => `${name(i)},${stamp(i)},${i % 5 ? 30 : -60}`).join("\n"), all = (r) => r.stdout + r.stderr;
  put("head.csv", "Date,\x1b]52;c;Y3Vy\x07note,Amount\n2024-01-01,a,1\n"); put("sym.csv", `Symbol,Close time,PnL\n${rows((i) => (i % 2 ? "ES;$(TOUCH X)" : "\x1b[2JYM"))}`);
  put("two.csv", `Date,$(touch pwned),b\n${Array.from({ length: 80 }, (_, i) => `${stamp(i).slice(0, 10)},0.01,-0.01`).join("\n")}`); put("count.csv", "idea,version\n\x1b[31mred,1\nplain,2\n");
  for (const a of [["head.csv"], ["sym.csv", "--tries", "1"], ["two.csv"], ["tries", "--tries-from", "count.csv"]]) assert.doesNotMatch(all(cli(...a)), /[\x00-\x08\x0b-\x1f\x7f-\x9f]/, a.join(" "));
  assert.match(all(cli("two.csv")), /Here: --column and its name\n/); assert.match(cli("sym.csv", "--tries", "1").stdout, /To judge one of them: --symbol \S+/); assert.doesNotMatch(cli("sym.csv", "--tries", "1").stdout, /--symbol \S*\$/);
});

test("an option that a command doesn't use is an error, and a count is taken from plain text only", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir }), ex = at("example/aud-usd-best-of-100.csv");
  for (const [a, words] of [[["tried", "a grid", "--tries", "100"], /^--tries belongs to a list of trades\. Here it is --count/], [["tried", "x", "--html", "r.html"], /^--html doesn't belong to tried\./], [["tries", "--count", "3"], /^--count doesn't belong to tries\./], [[ex, "--live-size", "17%"], /^--live-size belongs to --live live\.csv/], [[ex, "--live-symbol", "ES"], /^--live-symbol belongs to --live/]]) { const r = cli(...a); assert.equal(r.status, 2, a.join(" ")); assert.match(r.stderr, words); }
  assert.ok(!existsSync(join(dir, "kill-sheet-tries.csv")), "nothing was written down");
  for (const [f, w] of [["runs.xlsx", "PK\x03\x04\nx\ny"], ["runs.html", "<table>\n<tr>\n"], ["runs.csv", Buffer.from("\uFEFFa,b\n1,2\n", "utf16le")]]) { writeFileSync(join(dir, f), w); const r = cli(ex, "--tries-from", f); assert.equal(r.status, 1); assert.match(r.stderr, /is no plain CSV, so its rows can't be counted/); }
  // a long count comes out whole through a pipe, and a version's own words can't become a spreadsheet's formula
  writeFileSync(join(dir, "many.csv"), `idea,version\n${Array.from({ length: 5000 }, (_, i) => `idea number ${i},1`).join("\n")}`); assert.equal(JSON.parse(cli("tries", "--tries-from", "many.csv", "--json").stdout).ideas, 5000);
  cli("tried", "RSI 14;=1+1", "--idea", "b"); assert.match(readFileSync(join(dir, "kill-sheet-tries.csv"), "utf8"), /,b,"RSI 14, =1\+1",1\n$/);
});

test("--max-loss gives the size that the page gives, in the page's own words", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "kill sheet ")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (...a) => spawnSync(process.execPath, [at("cli.mjs"), ...a], { encoding: "utf8", cwd: dir }), ex = at("example/aud-usd-best-of-100.csv"), said = cli(ex, "--tries", "100", "--max-loss", "10000").stdout.match(/^SIZE {2}(.+)$/m)[1];
  assert.match(README, /for about \$10,000, what fits is 18% of it/); assert.match(said, /^The most you can lose: \$10,000\. What fits is 18% of the size in this file\. Expect about \$13\.\d\d a trade\. That leaves room/);
  for (const words of ["The size in this file already fits.", "less than 1%", " of the size in this file. Expect about ", " a trade. That leaves room for the trade that crosses the line, as large as the biggest loss so far. A larger one costs more."]) for (const f of ["app.mjs", "cli.mjs"]) assert.ok(read(f).includes(words), `${f} should say: ${words}`);
  const f = sizeFor(EXAMPLE_SHEET, EXAMPLE_SHEET.line, 10000), j = JSON.parse(cli(ex, "--tries", "100", "--max-loss", "10000", "--json").stdout).maxLoss; near(j.size, f, 1e-12); near(j.trade, f * EXAMPLE_SHEET.line.pace, 1e-9); assert.deepEqual([j.most, j.unit], [10000, "money"]); assert.ok(said.endsWith(j.say));
  assert.match(cli(ex, "--max-loss", "9000000").stdout, /The size in this file already fits\./); assert.match(cli(ex, "--tries", "100", "--max-loss", "20%").stdout, /^SIZE .*give the most you can lose in money, such as --max-loss 5000\.$/m);
  const grows = cli(ex, "--tries", "100", "--capital", "100000", "--size", "account"); assert.doesNotMatch(grows.stdout, /^SIZE/m);
  assert.match(cli(ex, "--tries", "100", "--capital", "100000", "--size", "account", "--max-loss", "20%").stdout, /^SIZE {2}The most you can lose: 20% of the account\. What fits is \d+% of the size/m); assert.match(cli(ex, "--tries", "100", "--capital", "100000", "--size", "account", "--max-loss", "5000").stdout, /as a share of it, such as --max-loss 20%/);
  writeFileSync(join(dir, "lost.csv"), `PnL\n${Array.from({ length: 60 }, (_, i) => (i % 2 ? 10 : -30)).join("\n")}\n`); const lost = cli("lost.csv", "--max-loss", "500"); assert.match(lost.stdout, /No size keeps it there, because there is no kill line/); assert.equal(JSON.parse(cli("lost.csv", "--max-loss", "500", "--json").stdout).maxLoss.size, null);
  cli(ex, "--tries", "100", "--max-loss", "10000", "--html", "r.html"); assert.match(readFileSync(join(dir, "r.html"), "utf8"), /"most":10000/); // the page opens with the same sum
  // a size for a backtest whose versions nobody counted says what it takes for granted
  assert.match(cli(ex, "--max-loss", "10000").stdout, /^SIZE .* That holds if this was your only version\. If you tried more, count them first, and expect less\.$/m); assert.ok(!said.includes("only version"));
  for (const typed of ["10,000", "$10,000", "$10000"]) assert.ok(cli(ex, "--tries", "100", "--max-loss", typed).stdout.includes(said), typed);
  for (const wrong of ["0", "-5", "five", "100%", "", "Infinity", "1e400", "5k", "10,00"]) { const r = cli(ex, "--max-loss", wrong); assert.equal(r.status, 2, wrong); assert.match(r.stderr, /^--max-loss needs an amount above 0, such as 5000, or a share of the account below 100%, such as 20%\./); }
});

test("an installed skill has the example beside its scripts, byte for byte, and names itself in the lines to type", (t) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "a skill "))); t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(at("../skills/kill-sheet"), join(dir, "kill-sheet"), { recursive: true });
  for (const f of ["aud-usd-best-of-100.csv", "aud-usd-the-next-five-years.csv"]) assert.ok(read(`example/${f}`) === read(`../skills/kill-sheet/example/${f}`), `Copy kill-sheet/example/${f} to skills/kill-sheet/example/ again.`);
  const env = { ...process.env }; delete env.KILL_SHEET_AS;
  const own = (cwd, ...a) => spawnSync(process.execPath, [join(dir, "kill-sheet/scripts/cli.mjs"), ...a], { encoding: "utf8", cwd, env }), shown = own(tmpdir(), "example");
  assert.equal(shown.status, 0, shown.stderr); assert.ok(shown.stdout.includes(read("../skills/kill-sheet/SKILL.md").match(/```text\n([\s\S]*?)```/)[1])); assert.match(shown.stdout, /Now yours: node "[^"]*kill-sheet[\\/]scripts[\\/]cli\.mjs" trades\.csv --tries 100/);
  assert.match(own(join(dir, "kill-sheet"), "-h").stdout, /^Usage: node scripts[\\/]cli\.mjs trades\.csv/);
});
