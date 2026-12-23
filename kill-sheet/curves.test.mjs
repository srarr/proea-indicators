// Checks what the sheet says about daily returns and equity curves: what it reads, that months stay months, and README.md's rates.
// Run: node --test kill-sheet/curves.test.mjs. Node 20+, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { cardSvg } from "./card.mjs";
import { CASES, days, files } from "./curves.mjs";
import { killSheet, liveOf, random, vitals } from "./kill-sheet.mjs";
import { KillSheetError, readBytes } from "./reader.mjs";
import { CURVE, asCurve, asPrices, curveCard, curveCatch, curveExpect, curveFall, curveJson, curveKills, curveLine, curveMarket, curveNow, curveRates, curveRule, curveShare, curveSheet, curveWhy, monthsOf } from "./returns.mjs";
import { browser } from "./stand-in.mjs";
import { postLength } from "./words.mjs";

const { rates, runs } = JSON.parse(readFileSync(new URL("./curves.json", import.meta.url), "utf8")), README = readFileSync(new URL("./README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
const PAGE = readFileSync(new URL("./returns-page.mjs", import.meta.url), "utf8");
const read = (text) => readBytes(new TextEncoder().encode(text), asCurve), iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
const says = (f, re) => assert.rejects(f, (e) => { assert.match(e.message, re); assert.ok(e instanceof KillSheetError); return true; });
/** Two thousand working days of a strategy that is out half of the time, in every shape below the same one. */
const R = random(77), T = [], X = [], M = []; for (let d = 16000, on = 0; T.length < 2000; d++) if (![0, 6].includes((d + 4) % 7)) { if (R() < 0.1) on = 1 - on; const m = 0.0004 + 0.01 * (R() + R() + R() - 1.5) * 1.6; T.push(d); M.push(m); X.push(on ? m : 0); }
const grow = (x, from = 1) => { let g = from; return x.map((v) => (g *= 1 + v)); }, table = (head, row) => `${head}\n${T.map((d, i) => row(iso(d), i)).join("\n")}\n`, end = grow(X).at(-1);
/** A made-up history of one kind, from the first seed whose months pass the luck test. */
const lucky = (name, more = {}) => { for (let k = 1; ; k++) { const how = { ...CASES[name], ...more }, [c, prices] = files(days(how, random(k)), how.every), s = curveSheet(c, { prices, paths: 200 }); if (s.luck.p !== null && s.luck.p < 0.02 && s.alive) return { c, prices, s }; } };

test("the shapes that Python backtests save are read, and each one makes what it made", async () => {
  const E = grow(X), top = E.map((v, i) => v / Math.max(...E.slice(Math.max(0, i - 2000), i + 1)) - 1), B = grow(M);
  const shapes = {
    "a Series with its first column unnamed": table(",0", (d, i) => `${d},${X[i]}`), "returns as 0.01": table("date,return", (d, i) => `${d},${X[i]}`), "percent signs": table("Date,Return", (d, i) => `${d},${(100 * X[i]).toFixed(6)}%`),
    "1.0 for one percent": table("date,returns", (d, i) => `${d},${100 * X[i]}`), "an equity from 1": table("date,equity", (d, i) => `${d},${E[i]}`), "from 100": table("Date,Equity", (d, i) => `${d},${100 * E[i]}`),
    "from 100000 with a drawdown": table("Date,Equity,Drawdown", (d, i) => `${d},${(1e5 * E[i]).toFixed(4)},${top[i]}`), "a benchmark beside it": table("Date,Strategy,Benchmark", (d, i) => `${d},${X[i]},${M[i]}`),
    "time zones, as pyfolio has them": table(",returns", (d, i) => `${d} 00:00:00+00:00,${X[i]}`), "a running return": table("date,cum_returns", (d, i) => `${d},${E[i] - 1}`), "no header": table("", (d, i) => `${d},${X[i]}`).slice(1), "newest first": `date,return\n${T.map((d, i) => `${iso(d)},${X[i]}`).reverse().join("\n")}`,
    "days before months, and a comma": table("Datum;Equity", (d, i) => `${d.split("-").reverse().join(".")};${(1e5 * E[i]).toFixed(2).replace(".", ",")}`), "equity.pct_change(), still called Equity": table(",Equity", (d, i) => `${d},${i ? X[i] : ""}`), "very small numbers with a comma": table(";Close", (d, i) => `${d};${X[i].toExponential(12).replace(".", ",")}`),
    "row numbers": table(",date,return", (d, i) => `${i},${d},${X[i]}`), "a table with value and pnl": table("date,returns,portfolio_value,pnl", (d, i) => `${d},${X[i]},${1e6 * E[i]},${1e6 * (E[i] - (E[i - 1] ?? 1))}`),
  };
  for (const [name, text] of Object.entries(shapes)) {
    const c = await read(text), s = curveSheet(c, { line: null }); assert.ok(c.curve, name); assert.equal(c.every, "day", name);
    const from = c.kind === "equity" ? E[0] : 1; assert.ok(Math.abs(Math.exp(c.g.at(-1)) - end / from) < 1e-3, `${name}: ${Math.exp(c.g.at(-1))}`); assert.equal(s.unit, "month"); assert.ok(s.trades >= 90 && s.trades <= 93, `${name}: ${s.trades}`);
    assert.equal(!!c.bench, name.startsWith("a benchmark"), name); if (!c.bench) assert.notEqual(vitals(s).state, "alive");
  }
  assert.match((await read(shapes["1.0 for one percent"])).warnings.join(" "), /^Returns like -?[\d.]+ were read as -?[\d.]+%\.$/);
  const both = curveSheet(await read(shapes["a benchmark beside it"]), { line: null }); assert.ok(Math.abs(both.prices.move - (B.at(-1) - 1)) < 1e-3); assert.ok(both.prices.fit > 0.95);
});

test("hours, weeks and months are read too, and years are not", async () => {
  const E = grow(X, 1000), hours = await read(`time,equity\n${T.slice(0, 900).flatMap((d, i) => [9, 12, 16].map((h) => `${iso(d)} ${String(h).padStart(2, "0")}:00:00,${h === 16 ? E[i] : E[i] * 1.001}`)).join("\n")}`);
  assert.equal(hours.t.length, 900); assert.ok(Math.abs(Math.exp(hours.g.at(-1)) - E[899] / E[0]) < 1e-3); // each day's last row
  const weeks = await read(`date,equity\n${T.filter((_, i) => i % 5 === 0).map((d, i) => `${iso(d)},${E[5 * i]}`).join("\n")}`); assert.equal(weeks.every, "week");
  const months = await read(`date,return\n${Array.from({ length: 60 }, (_, i) => `${2015 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01,${i % 3 ? 0.02 : -0.01}`).join("\n")}`), s = curveSheet(months, { line: null }); assert.equal(months.every, "month"); assert.equal(s.trades, 60);
  await says(read(`date,equity\n${Array.from({ length: 12 }, (_, i) => `${2005 + i}-12-31,${100 + 7 * i}`).join("\n")}`), /only one row every 36\d days/);
});

test("what is no curve is said in a sentence that helps, and a list of trades stays one", async () => {
  const E = grow(X, 1e4);
  await says(read(table("Date,Open,High,Low,Close,Volume", (d, i) => `${d},${E[i]},${E[i]},${E[i]},${E[i]},5`)), /^These are a market's prices, not a strategy's results/);
  await says(read(`equity\n${E.join("\n")}`), /^This is an equity curve, not a list of trades\. Without dates/);
  await says(read(`${X.join("\n")}`), /exactly 0\. That looks like a result for each day, not for each trade/);
  await says(read(table("date,pnl", (d, i) => `${d},${X[i] * 1e4}`)), /^This is a profit for each day, not for each trade: [\d,]+ of 2,000 days made exactly 0/);
  await says(read(table("date,equity", (d, i) => `${iso(T[i >> 1])},${E[i]}`)), /Several rows have the same date/);
  await says(read(table("date,equity", (d, i) => `${d},${E[i] - 1e4}`)), /starts at 0, so it is a running profit/);
  await says(read(table("date,equity", (d, i) => `${d},${i === 900 ? -5 : E[i]}`)), /falls to 0 or below/);
  await assert.rejects(read(table("date,momentum,carry", (d, i) => `${d},${X[i]},${-X[i]}`)), (e) => { assert.deepEqual(e.columns, ["momentum", "carry"]); assert.match(e.message, /count all 2 as versions/); return true; });
  const one = asCurve(table("date,momentum,carry", (d, i) => `${d},${X[i]},${-X[i]}`), { column: "carry" }); assert.equal(one.column, "carry"); assert.match(one.warnings.join(" "), /count all 2 as versions/);
  assert.throws(() => asCurve(table("date,momentum,carry", (d, i) => `${d},${X[i]},${-X[i]}`), { column: "nope" }), /There is no column nope\. The file has: momentum, carry/);
  for (const text of [readFileSync(new URL("./example/aud-usd-best-of-100.csv", import.meta.url), "utf8"), `exit time,profit\n${T.slice(0, 90).map((d, i) => `${iso(d)},${i % 3 ? 5 : -7}`).join("\n")}`, `date,side,return,pnl\n${T.slice(0, 90).map((d, i) => `${iso(d)},long,0.0${1 + (i % 7)},${i % 3 ? 5 : -7}`).join("\n")}`]) assert.ok((await read(text)).trades.length > 80);
});

test("columns with one name, or with none, are told apart by their place in the file", async () => {
  const bare = T.map((d, i) => `${iso(d)},${X[i]},${-X[i]}`).join("\n"), twins = table("date,ret,ret,other", (d, i) => `${d},${X[i]},${-X[i]},${X[i] / 2}`);
  await assert.rejects(read(bare), (e) => { assert.deepEqual(e.columns, ["#2", "#3"]); return true; });
  const up = asCurve(bare, { column: "#2" }), down = asCurve(bare, { column: "#3" }); assert.equal(down.column, "#3"); assert.ok(up.g.at(-1) > 0.05 && down.g.at(-1) < -0.05, `${up.g.at(-1)} ${down.g.at(-1)}`);
  assert.throws(() => asCurve(twins, { column: "ret" }), /There is no column ret\. The file has: ret #2, ret #3, other/); assert.equal(asCurve(twins, { column: "ret #3" }).g.at(-1), down.g.at(-1));
  // one column without a name is the file's only one, and is called that
  assert.match(asCurve(T.map((d, i) => `${iso(d)},${X[i]}`).join("\n")).warnings.join(" "), /read from the column without a name/);
});

test("a list of trades in a language nobody here knows stays a list of trades, and money is never read as returns", async () => {
  const list = readFileSync(new URL("./example/aud-usd-best-of-100.csv", import.meta.url), "utf8"), ours = await read(list), foreign = list.replace(/^.*\n/, "Bem #,Wot,Dul fen hin,Sib,Pral USD,Gron,Vek USD,Vek %,Sumvek USD,Sumvek %\n").replace(/Exit (?=long|short)/g, "ut-").replace(/Entry (?=long|short)/g, "in-");
  const theirs = await read(foreign); assert.equal(theirs.curve, undefined); assert.equal(theirs.trades.length, ours.trades.length); assert.deepEqual(theirs.trades.map((t) => t.pnl), ours.trades.map((t) => t.pnl));
  // what the reader of trades refused before, it still refuses in its own words
  await says(read(table("Datum,Vek", (d, i) => `${d},${X[i] * 1e5}`)), /^No profit and loss column found/); await says(read(table("Dul,Wot,Vek", (d, i) => `${d},ut,${X[i]}`)), /^No profit and loss column found/);
  await says(read(table("date,return", (d, i) => `${d},${X[i] * 1e5}`)), /it looks like money\. Give the equity: a date and the account in each row\.$/);
});

test("a file that is easy to misread is read right or refused, and never quietly wrong", async () => {
  const E = grow(X), B = grow(M), made = (c) => Math.exp(c.g.at(-1)), right = (c, from = 1) => Math.abs(made(c) - end / from) < 1e-3, warned = (c) => c.warnings.join(" ");
  // a market where a strategy should be, and a market beside one under its other names
  await says(read(table("date,benchmark", (d, i) => `${d},${M[i]}`)), /^This file holds a market, not a strategy's results: benchmark\. Give the strategy's returns or its equity first/);
  await says(read(table("DATE,SP500", (d, i) => `${d},${100 * B[i]}`)), /^This file holds a market/);
  for (const other of ["sp500_returns", "Benchmark Return", "market_return", "Buy and Hold"]) { const c = await read(table(`date,returns,${other}`, (d, i) => `${d},${X[i]},${M[i]}`)); assert.equal(c.column, "returns", other); assert.equal(c.bench.column, other); assert.ok(right(c)); }
  const algo = await read(table("Date,MyAlgo,SPY", (d, i) => `${d},${E[i]},${B[i]}`)); assert.equal(algo.column, "MyAlgo"); assert.equal(algo.bench.column, "SPY");
  assert.equal((await read(table("Date,Market Value", (d, i) => `${d},${1e5 * E[i]}`))).column, "Market Value"); // a broker's word for the account
  // logs and running returns, by their name or by their shape
  for (const name of ["logret", "log_return", "ln return"]) assert.ok(right(await read(table(`date,${name}`, (d, i) => `${d},${Math.log1p(X[i])}`))), name);
  const logs = await read(table("date,cum_log_returns", (d, i) => `${d},${Math.log(E[i])}`)); assert.ok(right(logs, E[0])); assert.match(warned(logs), /was read as a running log return: .* at the end is [\d.]+%\./);
  for (const [name, by] of [["Returns", 1], ["strategy", 100]]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${by * (E[i] - 1)}`)); assert.ok(right(c, E[0]), name); assert.match(warned(c), /was read as a running return/); }
  // money that came from outside
  const put = async (more) => { let v = 1e5; return warned(await read(table("date,equity", (d, i) => `${d},${(v = v * (1 + X[i]) + more(i, v))}`))); };
  assert.match(await put((i) => (i === 900 ? 1e5 : 0)), /^On \d+ \w+ \d+ the account rose \d+% in one day, far more than it moves otherwise\. If money was put in or taken out, every number here is wrong\./);
  assert.match(await put((i, v) => (i === 900 ? -v / 2 : 0)), /the account fell \d+% in one day/); assert.match(await put((i) => (i % 21 === 20 ? 1e4 : 0)), /^On \d+ days the account rose far more than it moves otherwise\./);
  assert.equal(await put(() => 0), "Money put into the account or taken out counts as a gain or a loss.");
  // an account that ends at nothing isn't one that starts at nothing
  await says(read(table("date,equity", (d, i) => `${d},${i === 1999 ? 0 : 100 * 1.003 ** i}`)), /falls to 0 or below/);
  // rows that are there twice, and rows without a number
  const twice = await read(`date,return\n${T.map((d, i) => Array(i % 200 === 7 ? 2 : 1).fill(`${iso(d)},${X[i]}`).join("\n")).join("\n")}\n`); assert.ok(right(twice)); assert.match(warned(twice), /10 rows are there twice, and count once\./);
  assert.match(warned(await read(table("date,return", (d, i) => `${d},${i % 50 === 3 ? "NaN" : X[i]}`))), /40 rows have no number, and count as 0\./);
  await says(read(`date,return\n${[...T, ...T].map((d, i) => `${iso(d)},${X[i % 2000]}`).join("\n")}\n`), /^Several rows have the same date, so this isn't one return for each day/);
  // without a word that says so, a day looks like a trade: it is told apart where the numbers show it, and said where they don't
  await says(read(E.map((v) => (1e4 * v).toFixed(2)).join("\n")), /move a little from row to row, as an account does\. This is an equity curve, not a list of trades/);
  for (const head of ["returns", "daily_ret", '"Strategy Return"']) await says(read(`${head}\n${M.map((v) => v.toFixed(6)).join("\n")}`), /^These are returns, not a list of trades\. Without dates/);
  assert.ok((await read(`return per trade\n${M.slice(0, 90).map((v) => v.toFixed(6)).join("\n")}`).catch((e) => ({ trades: [e] }))).trades.length); // what a trade made is no curve
  // a date that nobody can read is the thing to say, and not that a profit column is missing
  for (const text of [table("Date,Return", (d, i) => `${T[i] + 25569},${X[i]}`), `Month,Fund,Benchmark\n${Array.from({ length: 60 }, (_, i) => `${1 + (i % 12)}. ${2015 + Math.floor(i / 12)} m,${i % 3 ? 1.2 : -0.9}%,1%`).join("\n")}`, `year,return\n${Array.from({ length: 40 }, (_, i) => `${1980 + i},0.0${1 + (i % 7)}`).join("\n")}`]) await says(read(text), /no column has a date that can be read\. Write it in one column, like 2024-03-31/);
  const small = await read(M.map((v) => v.toFixed(6)).join("\n"));
  assert.match(warned(small), /as small as returns for each day\. If a row is a day and not a trade, this test is worth nothing/);
});

test("a profit for each day, week or month is never taken for a list of trades without a word", async () => {
  // this is how such a file came out ALIVE without any prices: 2,000 days in one position, read as 2,000 trades
  const pnl = (i) => (1e4 * (M[i] + 0.0004)).toFixed(2), sparse = (row, step = 1) => T.flatMap((d, i) => (i % step === 0 && i % 3 ? [row(iso(d), i)] : [])).join("\n");
  for (const head of ["date,pnl", "Date,Profit", "Date,Net P&L"]) await says(read(table(head, (d, i) => `${d},${pnl(i)}`)), /^This is a profit for each day, not for each trade: there is one row for each working day\. A day is not a trade\. Give the list of trades, or the equity: .* If it did make one trade every day, add a column with its side\.$/);
  for (const [head, unit, step] of [["Date,Daily P&L", "day", 2], ["Date,Weekly P&L", "week", 5], ["month,profit", "month", 21]]) await says(read(`${head}\n${T.flatMap((d, i) => (i % step ? [] : [`${iso(d)},${i % (3 * step) ? pnl(i) : 0}`])).join("\n")}`), new RegExp(`^This is a profit for each ${unit}, not for each trade: \\d+ of [\\d,]+ ${unit}s made exactly 0\\. A ${unit} is not a trade\\.`));
  await says(read(table("date,symbol,pnl", (d, i) => `${d},ES,${pnl(i)}`)), /^This is a profit for each day/);
  await says(read(`Date,Trades,P&L\n${sparse((d, i) => `${d},${1 + (i % 4)},${pnl(i)}`)}`), /not for each trade: the column Trades says how many trades each row holds\./);
  await says(read(`Date,Daily P&L\n${sparse((d, i) => `${d},${pnl(i)}`)}`), /^This is a profit for each day, not for each trade\. Give the list/); await says(read(`Date,Monthly profit\n${sparse((d, i) => `${d},${pnl(i)}`, 20)}`), /^This is a profit for each month, not for each trade\. Give the list/);
  const weeks = await read(`date,pnl\n${T.filter((_, i) => i % 5 === 0).map((d, i) => `${iso(d)},${pnl(5 * i)}`).join("\n")}`); assert.equal(weeks.trades.length, 400); assert.match(weeks.warnings.join(" "), /There is exactly one row for each week\. If a row is what a week made and not one trade, this test is worth nothing\./);
  // one that says its side is a trade a day, and one that skips days can be one too
  assert.equal((await read(table("date,side,pnl", (d, i) => `${d},long,${pnl(i)}`))).trades.length, 2000); const free = await read(`date,pnl\n${sparse((d, i) => `${d},${pnl(i)}`)}`); assert.ok(free.trades.length > 1300); assert.match(free.warnings.join(" "), /No two rows share a day\. If a row is what a day made and not one trade, this test is worth nothing/);
  await says(read(`month,profit\n${Array.from({ length: 48 }, (_, i) => `${2016 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")},${i % 3 ? 50 : -30}`).join("\n")}`), /^This is a profit for each month, not for each trade/);
  await says(read(X.map((v) => (1e4 * v).toFixed(2)).join("\n")), /exactly 0\. That looks like a result for each day/);
  const running = await read(`date,trades,pnl\n${sparse((d, i) => `${d},${i},${pnl(i)}`)}`); assert.ok(running.trades.length > 1300); // a running number isn't a count
});

test("price files as exchanges and brokers write them are read, and what is no price is refused", () => {
  const P = grow(M, 100), end = Math.log(P.at(-1) / P[0]), reads = (text, what) => assert.ok(Math.abs(asPrices(text).g.at(-1) - end) < 1e-3, what), ms = (d) => Date.parse(d);
  reads(table("Date,Close", (d, i) => `${d},${(P[i] / 1e7).toFixed(12)}`), "a coin at 0.00001"); reads(table("Date,DOGE", (d, i) => `${d},${P[i] / 1e5}`), "a coin under its own name");
  reads(table("Open time,Open,High,Low,Close,Volume,Close time,Number of trades", (d, i) => `${ms(d)},${P[i]},${P[i]},${P[i]},${P[i]},5,${ms(d) + 864e5 - 1},9`), "an exchange's bars");
  reads(T.map((d, i) => `${d * 864e5},1,${1.01 * P[i] + 1},${0.99 * Math.min(1, P[i])},${P[i]},5,${d * 864e5 + 864e5 - 1},9`).join("\n"), "the same without a header");
  reads(table("date,cumulative_return", (d, i) => `${d},${P[i] / P[0] - 1}`), "a running return");
  // a coin at 0.00002 by the month moves like returns do, and a column called close that never falls to 0 is a price all the same
  const coin = grow(Array.from({ length: 80 }, (_, i) => (i % 2 ? 0.7 : -0.35)), 2e-5), month = (i) => iso(Date.UTC(2015, i + 1, 0) / 864e5); for (const name of ["Close", "收盘", "終値"]) assert.ok(Math.abs(asPrices(`Date,${name}\n${coin.map((v, i) => `${month(i)},${v}`).join("\n")}`).g.at(-1) - Math.log(coin.at(-1) / coin[0])) < 1e-3, name);
  for (const heads of ["Datum,Zuletzt,Eröffn.,Hoch,Tief", "Data,Zamkniecie,Otwarcie_x,Hoch,Tief", "trade_date,close,pre_close,high,low"]) assert.equal(asPrices(table(heads, (d, i) => `${d},${P[i]},${P[Math.max(0, i - 1)]},${1.01 * P[i]},${0.99 * P[i]}`)).column, heads.split(",")[1], heads);
  assert.throws(() => asPrices(`exit time,profit\n${T.map((d, i) => `${iso(d)},${i % 3 ? 5 : -7}`).join("\n")}`), /The price file looks like a list of trades/);
  assert.throws(() => asPrices(T.map((d, i) => `${iso(d)},${P[i]},3,${P[i]},9`).join("\n")), /several columns without a name/);
  assert.match(asPrices(table("Date,Close", (d, i) => `${d},${P[i] / (i > 800 ? 4 : 1)}`)).warnings.join(" "), /the market fell 75% in one day\. If that was a split, give prices that are adjusted for it\.$/);
});

test("months end on their last row, a thin first or last one joins its neighbour, and an empty one is a month without a result", () => {
  const day = (s) => Date.parse(s) / 864e5, make = (list) => ({ kind: "returns", from: day(list[0][0]) - 1, t: list.map(([d]) => day(d)), g: list.map(([, g]) => g) }), month = (m, n, g) => Array.from({ length: n }, (_, i) => [`2020-${m}-${String(i + 1).padStart(2, "0")}`, g]);
  const { months, empty } = monthsOf(make([...month("01", 3, 0.01), ...month("02", 20, 0.02), ...month("04", 20, 0.05), ...month("05", 4, 0.06)])); assert.equal(empty, 1);
  assert.deepEqual(months.map((q) => iso(q.end)), ["2020-02-20", "2020-03-31", "2020-05-04"]); assert.deepEqual(months.map((q) => Number(q.r.toFixed(4))), [0.0202, 0, 0.0408]);
});

test("without its market's prices nothing is ALIVE, whatever it made, and one sentence asks for them", () => {
  for (const [name, more] of [["half12", {}], ["sides12", {}], ["half12", { edge: 3 }]]) for (let k = 1; k < 9; k++) {
    const [c] = files(days({ ...CASES[name], ...more }, random(k))), s = curveSheet(c, { line: null }), v = vitals(s); assert.notEqual(v.state, "alive"); if (v.state !== "doubt" || v.why === "doubt") continue;
    assert.equal(v.by, "prices"); assert.match(curveWhy(s, v), /Add the prices of the market it traded, a date and a close in each row/);
  }
  // it can still be dead: no profit, or no better than luck
  const [c] = files(days({ ...CASES.flat, mu: -0.001 }, random(3))); assert.equal(vitals(curveSheet(c, { line: null })).state, "dead");
});

test("with the prices a coin in a rising market is in doubt, holding it is the market itself, and an edge can pass", () => {
  const { s } = lucky("often"), v = vitals(s); assert.deepEqual([v.state, v.by], ["doubt", "market"]); assert.match(curveWhy(s, v), /^The market rose [\d,]+% in that time\. Take that out, and luck does this well /); assert.match(curveMarket(s), /^The market's own move made .* it moved like 0\.\d\d of the market$/);
  const h = lucky("holds").s, w = vitals(h); assert.ok(h.prices.same); assert.equal(w.state, "doubt"); assert.match(curveWhy(h, w), /this is the market itself\.$/); assert.ok(Math.abs(h.prices.beta - 1) < 0.02);
  const e = lucky("sides12").s; assert.equal(vitals(e).state, "alive"); assert.match(curveWhy(e, vitals(e)), /^Luck alone does this well 1 time in \d+, with the market's own move taken out\.$/); assert.notEqual(vitals(e, { tries: 5000, ideas: 5000 }).state, "alive");
});

test("another market's prices, or an account that only moves when a trade closes, prove nothing", () => {
  for (const name of ["other", "booked", "smooth"]) { const { s } = lucky(name), v = vitals(s); assert.equal(v.by, "another", name); assert.ok(s.prices.fit < CURVE.fit); assert.match(curveWhy(s, v), /^These prices explain \d+% of its days, and it takes 40%\./); assert.match(curveNow(v), /^Give the prices of the market it traded/); assert.equal(curveMarket(s), null); }
  // prices that are only close leave a rest, and that rest came in while they stood still
  const { c, prices } = lucky("close"), s = curveSheet(c, { prices, line: null }); assert.ok(s.prices.fit > 0.5 && s.prices.fit < 0.8); assert.ok(s.prices.beta > 0.7 && s.prices.beta < 0.9, `${s.prices.beta}`); assert.notEqual(vitals(s).state, "alive");
});

test("what looks like skill and is none: more held while it is calm, more after a loss, insurance sold, another market beside it", () => {
  // one slope through all days takes the calm holder for one that holds little. Stretch by stretch it holds more than the market
  const calm = lucky("calm").s; assert.equal(vitals(calm).by, "market"); assert.ok(calm.prices.beta > 1.2, `${calm.prices.beta}`);
  const twice = lucky("doubles").s, v = vitals(twice); assert.ok(twice.prices.adds > CURVE.adds); assert.deepEqual([v.state, v.by], ["doubt", "adds"]); assert.match(curveWhy(twice, v), /^It holds [\d.]+ times as much after it lost as after it gained\./); assert.match(curveNow(v), /^Run it again with a steady size/);
  // an option that was sold weighs more after a fall, so either check can stop it
  for (const name of ["puts", "bonds", "cash"]) { const { s } = lucky(name), w = vitals(s); assert.equal(w.state, "doubt"); assert.ok(s.prices.still > 0); if (name === "puts" && w.by === "adds") continue; assert.equal(w.by, "still", name); assert.match(curveWhy(s, w), /^In days in which its market stood still, it still made [\d.]+% of the account a month\. So something else paid it too\. Without that and the market's own move, luck does this well /, name); assert.match(curveNow(w), /^Another market that it held, interest, dividends or insurance/); }
  // what came in while the market stood still comes off, and one with an edge can be ALIVE after that: the page may not say that it never is
  assert.ok([1, 2, 3, 4, 5, 6].some((k) => { const [c, prices] = files(days(CASES.sides12, random(k))), s = curveSheet(c, { prices, line: null }); return vitals(s).state === "alive" && s.prices.taken > 0; }));
  const list = PAGE.split("What this sheet can't see")[1]; assert.match(list, /what came in while its market stood still comes off\. In our tests that stopped every strategy that doubled up or sold insurance\. Others can get through\./); assert.deepEqual([rates.doubles.stamp, rates.puts.stamp], [0, 0]);
  // a size that is steady, or that follows the calm, is not doubling up
  for (const name of ["half12", "calm", "often"]) assert.ok(lucky(name).s.prices.adds < CURVE.adds, name);
});

test("one row a month can't show skill, and it is said whether the file or the prices are too coarse", () => {
  const h = days({ ...CASES.sides12, edge: 3 }, random(4)), [c, p] = files(h), [monthly] = files(h, 21), coarse = { ...p, t: p.t.filter((_, i) => i % 21 === 0), g: p.g.filter((_, i) => i % 21 === 0) };
  assert.equal(vitals(curveSheet(c, { prices: p, line: null })).state, "alive");
  for (const [q, prices, words, next] of [[monthly, p, /^The file has one row a month\./, /^Give a row for each day/], [monthly, null, /^The file has one row a month\./, /^Give a row for each day/], [c, coarse, /^The prices have one row a month\./, /^Give prices for each day\.$/]]) {
    const s = curveSheet(q, { ...(prices ? { prices } : {}), line: null }), v = vitals(s); assert.deepEqual([v.state, v.by], ["doubt", "rows"]); assert.match(curveWhy(s, v), words); assert.match(curveNow(v, s.every), next);
  }
  const [weekly] = files(h, 5); assert.equal(vitals(curveSheet(weekly, { prices: p, line: null })).state, "alive"); // a week is fine
});

test("prices have to cover the time of the strategy", () => {
  const [c, p] = files(days(CASES.index, random(1))); assert.throws(() => curveSheet(c, { prices: { ...p, t: p.t.slice(500), g: p.g.slice(500) } }), /The prices run from .* and the strategy from .* Give prices for all of that time\.$/);
  assert.throws(() => curveSheet(c, { prices: { ...p, t: p.t.filter((_, i) => i < 500 || i > 700), g: p.g.filter((_, i) => i < 500 || i > 700) } }), /have a hole from/);
  assert.throws(() => asPrices("a,b\n1,2\n"), /The price file can't be read/); assert.throws(() => asPrices(table("Date,SPY_close,QQQ_close", (d, i) => `${d},${100 + (i % 7)},${200 + (i % 5)}`)), /holds several markets/);
  const yf = `Price,Adj Close,Close,High,Low,Open,Volume\nTicker,SPY,SPY,SPY,SPY,SPY,SPY\nDate,,,,,,\n${T.map((d, i) => `${iso(d)},${100 * grow(M)[i % 9]},100,101,99,100,7`).slice(0, 60).join("\n")}`; assert.match(asPrices(yf).column, /^Adj Close/);
});

test("a month is never called a trade: not in a sentence, on the picture, in the numbers or in the command", () => {
  const ours = (w) => String(w).replace(/not a list of trades|[Gg]ive the list of trades|The list of trades has it|If it trades within the day|Give the list of trades|A day is not a trade|when a trade closes|If you trade it, |Don't trade it|How much more a trade can cost, and what the best trades carried/g, "");
  const clean = (w, what) => assert.doesNotMatch(ours(w), /\btrades?\b/i, what);
  const fits = (post) => assert.ok(postLength(post.slice(0, post.lastIndexOf("\n\n"))) + 2 + 23 <= 280, post); // one post with its link, which counts as 23
  for (const [name, more] of [["half12", {}], ["often", {}], ["other", {}], ["holds", {}], ["flat", { mu: -0.001 }], ["index", { years: 2 }], ["seldom", { gap: 900 }], ["doubles", {}], ["puts", {}], ["bonds", {}], ["weeks", {}], ["index", { every: 21 }]]) for (const asked of [{ tries: 1 }, { tries: 100, ideas: 5 }, { tries: 9000, ideas: 9000 }]) for (const bare of [false, true]) {
    const [c, prices] = files(days({ ...CASES[name], ...more }, random(12)), { ...CASES[name], ...more }.every), s = curveSheet(c, { ...(bare ? {} : { prices }), ...asked, paths: 200 }), v = vitals(s, asked), what = `${name} ${JSON.stringify(asked)}`;
    for (const w of [curveWhy(s, v, asked), curveNow(v, s.every), curveMarket(s) ?? "", curveExpect(s) ?? "", curveLine(s), curveFall(s), s.line ? curveCatch(s, s.line) + curveRates(s, s.line) : "", ...s.warnings, ...(s.alive ? curveKills(s).flat() : [])]) { clean(w, what); assert.doesNotMatch(w, /undefined|NaN|null|Infinity/, what); }
    for (const counted of [true, false]) { const card = cardSvg(s, { name: "x", counted, curve: curveCard(s, { counted }) }); clean(card, what); assert.doesNotMatch(card, /undefined|NaN/, what); const post = curveShare(s, { name: "x", home: "h", counted }); clean(post, what); fits(post); clean(JSON.stringify(curveJson(s, { counted })), what); }
    for (const w of [curveWhy(s, v, asked), post(s)]) assert.doesNotMatch(w, /ALIVE(?!:|\?)/);
  }
  function post(s) { return curveShare(s, {}); }
});

test("the kill line is a fall in percent over as many months, and it doubles as nothing else", () => {
  const { s, c, prices } = lucky("half12"), q = curveSheet(c, { prices }); assert.ok(q.line.line > 0 && q.line.line < 1); assert.equal(q.line.share, true);
  assert.match(curveLine(q), new RegExp(`^Kill line: write down the account as a mark\\. After each month raise the mark by [\\d.]+%, or to the account when that is higher\\. Then, if the account is more than [\\d.]+% under the mark, switch the strategy off\\. So .* Look when a month has ended\\. It holds for the next ${q.trades} months\\.$`));
  assert.ok(s.drawdown.share); assert.ok(q.daily >= q.drawdown.backtest - 1e-9); assert.match(curveFall(q), /from month end to month end, and [\d.]+% from day to day\.$/); assert.equal(q.cost, null); assert.equal(q.best, null);
});

test("the kill line that a person follows month by month from the sentence crosses in the month in which the sheet's own line does", () => {
  const seen = { crossed: 0, kept: 0, stopped: 0, lines: 0 };
  for (const [name, more] of [["half12", { size: 2 }], ["half8", { size: 2 }], ["sides12", { size: 2 }], ["seldom8", { size: 0.2 }]]) for (let k = 1; k <= 30; k++) {
    const how = { ...CASES[name], ...more }, h = days({ ...how, years: 20 }, random(k)), half = h.own.length / 2, [c, prices] = files({ own: h.own.slice(0, half), given: h.given.slice(0, half) }), s = curveSheet(c, { prices, paths: 200 }); if (!s.line) continue;
    const [, up, under] = /raise the mark by ([\d.]+)%, .* more than ([\d.]+)% under the mark/.exec(curveRule(s, s.line)).map(Number); seen.lines++;
    // ten more years: with the edge it was tested with, and with its last third taken away month by month
    for (const lost of [0, 0.01]) {
      const later = monthsOf(files({ own: h.own.slice(half), given: h.given.slice(half) })[0]).months.slice(0, s.trades).map((q) => q.r - lost); let mark = 1000, account = 1000, hand = null, sheet = null;
      later.forEach((r, i) => { account *= 1 + r; mark = Math.max(mark * (1 + up / 100), account); if (hand === null && account < mark * (1 - under / 100)) hand = i + 1; });
      let f = 0; later.forEach((r, i) => { f = Math.max(0, f + s.line.raw.climb - Math.log1p(r)); if (sheet === null && f > s.line.raw.line) sheet = i + 1; });
      assert.equal(hand, sheet, `${name} ${k}: ${curveRule(s, s.line)}`); if (hand === null) seen.kept++; else { seen.crossed++; if (!lost) seen.stopped++; }
    }
  }
  assert.ok(seen.crossed > 20 && seen.kept > 20 && seen.stopped < 0.2 * seen.lines, JSON.stringify(seen));
});

test("days that are known to be wild and were sat out don't hide how much of the market it held", () => {
  // it holds the market on four days of five, or on seven of eight, and the wild days are the ones it is out
  for (const [name, true_] of [["weekday", 0.8], ["news", 7 / 8]]) { let held = 0, green = 0; for (let k = 1; k <= 20; k++) { const [c, prices] = files(days(CASES[name], random(k))), s = curveSheet(c, { prices, line: null }); held += s.prices.beta / 20; green += vitals(s).state === "alive"; } assert.ok(Math.abs(held - true_) < 0.1, `${name}: ${held}`); assert.ok(green <= 2, `${name}: ${green}`); }
  for (const k of ["weekday", "news", "split", "against"]) assert.ok(rates[k].stamp < 0.05, `${k}: ${rates[k].stamp}`);
});

test("a rule that goes short on days that are known to be wild doesn't get the market's rise for skill", () => {
  // long on four days of five and short on the fifth: 0.6 of the market on average. By the wild days alone it looks short, and with days five times as wild more short than it is long
  for (const more of [{}, { swings: 5, mu: Math.log1p(0.3) / 252 }]) {
    let held = 0, green = 0, passed = 0; for (let k = 1; k <= 60; k++) { const [c, prices] = files(days({ ...CASES.against, ...more }, random(k))), s = curveSheet(c, { prices, line: null }); held += s.prices.beta / 60; passed += s.luck.p < 0.05; green += vitals(s).state === "alive"; }
    assert.ok(held > 0.35 && held < 0.7, `${held}`); assert.ok(passed >= 4 && green <= 3, `${passed} passed as they stand, ${green} are ALIVE`);
  }
});

test("eight times the account, and out on days known to be wild: the rise of its market still comes off", () => {
  // a calm market, a weekday that swings twice as much, and a coin that is only out on it. At eight times the size each day's exposure was cut at 5
  let held = 0, green = 0; for (let k = 1; k <= 60; k++) { const h = days({ ...CASES.weekday, sd: 0.05 / Math.sqrt(252), mu: Math.log1p(0.05) / 252 }, random(k)), [c, prices] = files({ ...h, own: h.own.map((v) => 8 * v) }), s = curveSheet(c, { prices, line: null }); held += s.prices.beta / 60; green += vitals(s).state === "alive"; }
  assert.ok(held > 5.6 && held < 7.2, `${held}`); assert.ok(green <= 4, `${green}`); assert.ok(rates.leverage.stamp < 0.05, `${rates.leverage.stamp}`);
});

test("doubling up is seen at half a percent of the account as at all of it", () => {
  const { own, given } = days(CASES.doubles, random(2)), adds = (by) => { const [c, prices] = files({ own: own.map((v) => by * v), given }); return curveSheet(c, { prices, line: null }).prices.adds; };
  const whole = adds(1); assert.ok(whole > CURVE.adds); for (const by of [0.3, 0.05, 0.02]) assert.ok(Math.abs(adds(by) / whole - 1) < 0.25, `${by}: ${adds(by)} and not ${whole}`);
});

test("a split that was left in the prices is said, and it never makes a market that rose look flat", () => {
  let green = 0, said = 0;
  for (let k = 1; k <= 20; k++) {
    const [c, prices] = files(days(CASES.split, random(k))), s = curveSheet(c, { prices, line: null }), v = vitals(s), whole = days(CASES.split, random(k)).given; green += v.state === "alive"; if (v.by !== "split" || s.prices.splits.count < 2) continue; said++; // a split on a day that moved more than 5% by itself is not seen
    const market = whole.reduce((g, r, i) => g * (1 + (i && i % Math.floor(whole.length / 3) === 0 ? 4 * (1 + r) - 1 : r)), 1) - 1; assert.ok(Math.abs(Math.log1p(s.prices.move) - Math.log1p(market)) < 0.05, `${s.prices.move} ${market}`);
    assert.match(curveWhy(s, v), /^On \d+ \w+ \d+ the market fell \d+% in one day, as in a split\. 1 more day looks like that\. If those were splits, the market (?:rose|fell) [\d,]+% in that time\. Take that out, and luck does this well /); assert.match(curveNow(v), /^Give prices that are adjusted for splits\. If the market really moved like that/); assert.equal(curveCard(s).why, "The market's prices look like a split");
  }
  assert.ok(green <= 2 && said >= 10, `${green} ${said}`);
  // every one of them is in the note about the file, not only the first; and a wild month that wasn't one stays what it is
  const B = grow(M, 100), cut = (at) => { let by = 1; return B.map((v, i) => v / (by *= at.includes(i) ? 4 : 1)); }, note = (v) => asPrices(table("date,close", (d, i) => `${d},${v[i]}`)).warnings.join(" ");
  assert.match(note(cut([500])), /^On \d+ \w+ \d+ the market fell 7\d% in one day\. If that was a split, give prices that are adjusted for it\.$/); assert.match(note(cut([500, 900, 1500])), /^On \d+ \w+ \d+ the market fell 7\d% in one day\. 2 more days look like that\. If those were splits, give prices that are adjusted for them\.$/); assert.equal(note(B), "");
});

test("a rest without the market that hardly ever loses is in doubt because it can't be tested, and never because luck does it always", () => {
  // half of the market, and a little more on each day that it moves: without the market no month loses
  const { given } = days(CASES.index, random(5)), [c, prices] = files({ own: given.map((v) => v / 2 + 0.15 * Math.abs(v)), given }), s = curveSheet(c, { prices }), v = vitals(s); assert.deepEqual([v.state, v.by, v.chance], ["doubt", "clean", null]);
  assert.equal(curveWhy(s, v), `Without the market's own move, only 0 of its ${s.trades} months lost, and the test needs 5. So luck can't be ruled out here.`); assert.match(curveNow(v), /^So few are rare\. First look for a script that looks ahead/);
  for (const w of [curveWhy(s, v), curveShare(s, {}), JSON.stringify(curveJson(s))]) assert.doesNotMatch(w, /1 time in 1\b|10,000 in 10,000|every time|"p":1\b/);
});

test("a strategy by the week that was paid while its market stood still can also have got in and out within the week", () => {
  const week = (() => { for (let k = 1; ; k++) { const how = { ...CASES.bonds, every: 5 }, [q, p] = files(days(how, random(k)), 5), w = curveSheet(q, { prices: p, line: null }); if (vitals(w).by === "still") return w; } })(), day = lucky("bonds").s;
  assert.match(curveWhy(week, vitals(week)), /^In weeks in which its market stood still, .* So something else paid it too, or it got in and out within the week\. /); assert.match(curveWhy(day, vitals(day)), /So something else paid it too\. Without/);
});

test("a running profit in money is never read as percent", async () => {
  const E = grow(X), money = E.map((v) => 1e4 * (v - 1)), made = (c) => Math.exp(c.g.at(-1));
  for (const name of ["Cumulative PnL", "Cum P&L", "cum_profit", "Total Profit", "Cumulative Gain"]) {
    const text = table(`date,${name}`, (d, i) => `${d},${money[i].toFixed(2)}`); await assert.rejects(read(text), (e) => { assert.equal(e.needs, "capital", name); assert.match(e.message, /looks like a running profit in money, and not like an account\. If it is in percent, write a % sign behind each number\. If it is the account itself, call it Equity\. If not, add the account it started with to the number in every row, and call it Equity\.$/); return true; });
    const c = asCurve(text, { capital: 1e4 }); assert.equal(c.source, "equity"); assert.ok(Math.abs(made(c) - end / E[0]) < 1e-3, name);
  }
  // a name that says percent, wherever it stands, is believed, and a cost in the name is no unit
  for (const name of ["Cumulative Gain/Loss %", "Cumulative Gain/Loss (%)", "Cumulative % Gain", "Total Profit in %", "Pct Gain Cumulative", "% P&L cumulative", "Cumulative percent gain", "cum_pnl_perc"]) for (const more of [{}, { capital: 1e4 }]) assert.ok(Math.abs(made(asCurve(table(`date,${name}`, (d, i) => `${d},${100 * (E[i] - 1)}`), more)) - end / E[0]) < 1e-3, name);
  await says(read(table("date,Cumulative profit net of 0.1% costs", (d, i) => `${d},${money[i].toFixed(2)}`)), /looks like a running profit in money/);
});

test("a running return tells percent from fractions, however large it grew and however small it started", async () => {
  const made = (c) => Math.exp(c.g.at(-1)); // eight years of a strategy that made seven times the account: its last days move like percent
  const Y = grow(X.map((x) => 6 * x + 0.0006)); assert.ok(Y.at(-1) > 5);
  for (const [name, by] of [["cum_returns", 1], ["Cumulative Return %", 100], ["cum_returns", 100]]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${by * (Y[i] - 1)}`)); assert.ok(Math.abs(made(c) / (Y.at(-1) / Y[0]) - 1) < 1e-3, `${name} by ${by}: ${made(c)}`); assert.match(c.warnings.join(" "), new RegExp(`at the end is ${Number((100 * (Y.at(-1) - 1)).toPrecision(4))}%`)); }
  // money put to work step by step, a year at a twentieth of the size, hardly any swings, a day that more than doubled the account, and one that grew very fast; by the day, the week and the month
  const kinds = { "a tenth at first": (i, n) => (i < 120 ? 0.1 : 1) * (0.0005 + 0.01 * n), "a twentieth at first": (i, n) => (i < 250 ? 0.05 : 1) * (0.0005 + 0.012 * n), calm: (i, n) => 0.0003 + 0.0008 * n, jump: (i, n) => (i === 900 ? 1.5 : 0.0005 + 0.012 * n), fast: (i, n) => 0.003 + 0.03 * n, falls: (i, n) => -0.0002 + 0.01 * n };
  for (const [name, f] of Object.entries(kinds)) for (let k = 1; k <= 3; k++) { const R = random(k), E = grow(T.map((_, i) => f(i, 2 * (R() + R() + R() - 1.5)))); for (const every of [1, 5, 21]) for (const by of [1, 100]) { const at = T.flatMap((d, i) => (i % every ? [] : [i])), c = asCurve(`date,Cumulative Return\n${at.map((i) => `${iso(T[i])},${by * (E[i] - 1)}`).join("\n")}\n`); assert.ok(Math.abs(made(c) / (E[at.at(-1)] / E[0]) - 1) < 1e-3, `${name} by ${by}, one row in ${every}: ${made(c)} and not ${E[at.at(-1)] / E[0]}`); } }
  // a running log return doesn't grow with the account, so all of its moves tell
  for (const by of [1, 100]) { const c = asCurve(table("date,cum_log_return", (d, i) => `${d},${by * Math.log(grow(X.map((x) => (x + 0.0004)))[i]) * (i < 200 ? 0.1 : 1)}`)); assert.ok(made(c) < 20 && made(c) > 1.5, `${by}: ${made(c)}`); }
});

test("a running return that never came back to 0 is no account, and what was read is always said", async () => {
  // each of these starts above 0 and stays there: +0.3% in the first row, and about +110% at the end. As an account it would have made hundreds of times that
  const made = (c) => Math.exp(c.g.at(-1)), up = (first) => { for (let k = 1; ; k++) { const Q = random(k), E = grow(T.map((_, i) => (i ? 0.0005 + 0.008 * 2 * (Q() + Q() + Q() - 1.5) : first))); if (E.every((v) => v > 1.0001) && E.at(-1) > 1.5) return E; } }, E = up(0.003), pc = E.map((v) => (100 * (v - 1)).toFixed(2));
  for (const name of ["Cumulative Return", "Cumulative Return (%)", "Strategy", "累计收益率", "Kumulierte Rendite", "Performance", "Growth", "Total Return %"]) for (const sign of ["", "%"]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${pc[i]}${sign}`)); assert.ok(Math.abs(made(c) * (1 + pc[0] / 100) / E.at(-1) - 1) < 1e-3, `${name}${sign}: ${made(c)}`); assert.match(c.warnings.join(" "), /was read as a running return: [\d.]+%? at the end is /, name); }
  for (const name of ["Cumulative Return", "Strategy", "策略"]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${E[i] - 1}`)); assert.ok(Math.abs(made(c) * E[0] / E.at(-1) - 1) < 1e-3, `${name}, parts of 1: ${made(c)}`); }
  // the account itself begins at 1, at 100 or at its money, whatever it is called. One called a return says how it was read
  for (const [name, by] of [["cum_returns", 1], ["Cumulative Return", 100], ["Strategy", 1], ["Strategy", 1e4], ["单位净值", 1.53], ["Growth", 1000], ["Total Return Index", 5.4], ["Growth of 10", 10]]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${by * E[i]}`)); assert.ok(Math.abs(made(c) * E[0] / E.at(-1) - 1) < 1e-3, `${name} from ${by}`); if (/eturn/.test(name)) assert.match(c.warnings.join(" "), new RegExp(`^${name} was read as an account: ${String(by)[0]}[\\d.]+ at the start and [\\d.]+ at the end\\.`)); }
  // a first row near 1 can be both. The moves tell, and where they don't the sheet asks
  const F = up(0.011), near = await read(table("date,Cumulative Return", (d, i) => `${d},${(100 * (F[i] - 1)).toFixed(2)}`)); assert.ok(Math.abs(made(near) * 1.011 / F.at(-1) - 1) < 1e-3, `${made(near)}`);
  const Q = random(5), wild = grow(T.slice(0, 1500).map((_, i) => (i ? 0.004 + 0.12 * (1 - 0.9 * i / 1500) * (Q() + Q() + Q() - 1.5) : 0.01))); const w = await read(`date,Strategy\n${wild.map((v, i) => `${iso(T[i])},${v}`).join("\n")}`); assert.ok(Math.abs(made(w) * wild[0] / wild.at(-1) - 1) < 1e-3); assert.match(w.warnings.join(" "), /^Strategy was read as an account: 1\.01 at the start and /);
  // the account of (1 + r).cumprod() begins at 1, also when it moves 3% to 5% a day. A running return begins with one move, so a first row of many moves is no return
  for (const name of ["Strategy", "cum_strategy_returns", "Cumulative Return"]) for (const size of [0.03, 0.04, 0.05]) for (let k = 1; k <= 8; k++) { const R = random(k), E = grow(T.slice(0, 1000).map((_, i) => (i ? 0.002 + 2 * size * (R() + R() + R() - 1.5) : 0))), c = await read(`date,${name}\n${E.map((v, i) => `${iso(T[i])},${v.toFixed(6)}`).join("\n")}`); assert.ok(Math.abs(made(c) / E.at(-1) - 1) < 1e-3, `${name} ${size} ${k}: ${made(c)} and not ${E.at(-1)}`); }
  // a file that begins in the middle of a run has such a first row too, so away from 1 and from whole numbers the sheet asks, and for the market it says how it was read
  const mid = (start, name) => { const R = random(7); return grow(T.map((_, i) => (i ? 0.0002 + 0.006 * (R() + R() + R() - 1.5) : 0))).map((v) => (100 * ((1 + start / 100) * v - 1)).toFixed(4)); };
  await says(read(table("date,Cumulative Return", (d, i) => `${d},${mid(6.52)[i]}`)), /^The column Cumulative Return begins at 6\.52\. That can be an account or a running return\. If it is an account, or 6\.52 times the start, call it Equity\. If it is a return of 6\.52%, write % in its name or behind each number\. If it is a fraction, multiply it by 100 and write a % sign behind each number\.$/);
  { const m = mid(5.48), u = grow(X); await says(read(table("Date,Equity,Benchmark Cumulative Return", (d, i) => `${d},${1e4 * u[i]},${m[i]}`)), /begins at 5\.48\. That can be an account or a running return\. If it is an account, or 5\.48 times the start, call it Benchmark Equity\./); }
  { const R = random(3), u = grow(X), m = grow(T.map((_, i) => (i ? 0.001 + 0.06 * (R() + R() + R() - 1.5) : 0))), c = await read(table("Date,Equity,Benchmark Cumulative Return", (d, i) => `${d},${1e4 * u[i]},${m[i].toFixed(6)}`)); assert.ok(Math.abs(Math.exp(c.bench.g.at(-1)) / m.at(-1) - 1) < 1e-3); }
  // and months of 20% leave both open
  const S = random(23), months = grow(Array.from({ length: 60 }, (_, i) => (i ? 0.02 + 0.4 * (S() + S() + S() - 1.5) : 0.01))); await says(read(`date,Strategy\n${months.map((v, i) => `${iso(T[0] + 30 * i)},${v}`).join("\n")}`), /^The column Strategy begins at 1\.01\. That can be an account or a running return\. /);
});

test("a % in the name counts: an account that was calm at first, a calm fund, and a name and a size that say two things", async () => {
  const made = (c) => Math.exp(c.g.at(-1)), asked = [];
  for (const [name, size] of [["size grows from a tenth", (i) => 0.1 + 0.9 * i / 2000], ["bonds, then stocks", (i) => (i < 504 ? 0.2 : 1)]]) for (let k = 1; k <= 12; k++) for (const every of [1, 5, 21]) { const Q = random(k), E = grow(T.map((_, i) => size(i) * (0.0002 + 0.004 * 2 * (Q() + Q() + Q() - 1.5)))), at = T.flatMap((d, i) => (i % every ? [] : [i])), c = (() => { try { return asCurve(`date,Cumulative Return (%)\n${at.map((i) => `${iso(T[i])},${100 * (E[i] - 1)}`).join("\n")}\n`); } catch (e) { return e.message; } })(); if (typeof c === "string") { asked.push(`${name} ${k} ${every}`); assert.match(c, /By its name that is .*%, by its moves .*%\./); } else assert.ok(Math.abs(made(c) * E[0] / E[at.at(-1)] - 1) < 2e-3, `${name} ${k}, one row in ${every}: ${made(c)}`); }
  assert.ok(asked.length <= 6, `${asked}`); // of 72: moves that grew tenfold look like fractions now and then, and then it asks
  const calm = (by, name) => read(table(`date,${name}`, (d, i) => `${d},${by * (i % 2 ? 1.2 : -0.8)}`)), end = (by) => 2000 * Math.log1p(by * 0.01 * 0.2);
  for (const name of ["Return (%)", "Rendite in %", "收益率(%)", "Daily percent return"]) { const c = await calm(0.08, name); assert.ok(Math.abs(c.g.at(-1) - end(0.08)) < 0.01, `${name}: ${c.g.at(-1)}`); assert.match(c.warnings.join(" "), /^Returns like -?0\.0\d+ were read as -?0\.0\d+%\. If that is wrong, write them with a % sign\./); }
  for (const by of [0.02, 0.03, 0.04, 0.05]) await says(calm(by, "Return (%)"), /By its name that is .*%, by its size .*%\. If the name is right, write a % sign behind each number\./); // 4% a day of a coin, or a calm fund
  // by the month 0.3 is a bond fund's, because nothing moves by 30% in every one, and 0.15 can be a coin's
  const monthly = (by) => read(`Month,Return (%)\n${Array.from({ length: 60 }, (_, i) => `${iso(T[0] + 30.4 * i).slice(0, 7)},${(by * (i % 2 ? 1.4 : -0.6)).toFixed(4)}`).join("\n")}`); assert.ok((await monthly(0.3)).g.at(-1) < 0.1); await says(monthly(0.15), /By its name that is .*%, by its size .*%\./);
  // below that the size wins over the name, and the sheet doesn't sound sure
  assert.match((await calm(0.01, "Return (%)")).warnings.join(" "), /^Returns like -0\.008 were read as -0\.8%\. If that is wrong, write them with a % sign\./);
  // fractions of a running return under a name that says percent: a sum of 1.5 is 1.5% or 150%, so the sheet asks, and a % sign settles it
  const run = grow(T.map((_, i) => 0.0005 + 0.008 * Math.sin(i * 1.7))), under = (by, sign) => read(table("date,Cumulative Return (%)", (d, i) => `${d},${(by * (run[i] - 1)).toFixed(6)}${sign}`)); await says(under(1, ""), /^The column Cumulative Return \(%\) ends at 1\.\d+\. By its name that is 1\.\d+%, by its moves 1\d\d(?:\.\d)?%\. If the name is right, write a % sign behind each number\. If not, multiply the numbers by 100 and write a % sign behind each\.$/);
  for (const sign of ["", "%"]) assert.ok(Math.abs(made(await under(100, sign)) * run[0] / run.at(-1) - 1) < 2e-3);
  // also at 1% and 2% a day: the name alone doesn't make 1.5 out of 150%. Under pct the clear ones are fractions, as pandas writes them, and the others are asked about
  for (const size of [0.01, 0.02]) for (const name of ["Cumulative Return (%)", "Total Return %", "cum_return_pct"]) for (let k = 1; k <= 6; k++) { const Q = random(k), E = grow(T.map(() => 0.0004 + 2 * size * (Q() + Q() + Q() - 1.5))), file = (by) => read(table(`date,${name}`, (d, i) => `${d},${(by * (E[i] - 1)).toFixed(6)}`)); assert.ok(Math.abs(made(await file(100)) * E[0] / E.at(-1) - 1) < 2e-3, `${name} ${size} ${k}`); const c = await file(1).catch((e) => e.message); if (typeof c === "string") assert.match(c, /By its name that is .*%, by its moves .*%\./); else { assert.equal(name, "cum_return_pct"); assert.ok(Math.abs(made(c) * E[0] / E.at(-1) - 1) < 2e-3, `${name} ${size} ${k}: ${made(c)}`); } }
  // months of a fund that never loses are returns, and not the sum of them
  for (const [name, sign] of [["Return (%)", ""], ["Return (%)", "%"], ["Monthly Return", "%"], ["Monthly Return", ""], ["月收益率", "%"]]) { const Q = random(9), r = Array.from({ length: 60 }, () => Number((0.29 + 0.12 * Q()).toFixed(2))), c = await read(`Month,${name}\n${r.map((v, i) => `${iso(T[0] + 30.4 * i).slice(0, 7)},${v}${sign}`).join("\n")}`); assert.ok(Math.abs(made(c) / grow(r.map((v) => v / 100)).at(-1) - 1) < 1e-6, `${name} ${sign}: ${made(c)}`); }
  // a coin's months can make as much, but not without a loss
  { const Q = random(5), r = Array.from({ length: 120 }, () => 0.14 + 0.5 * (Q() + Q() + Q() - 1.5)); assert.ok(r.some((v) => v < 0)); assert.ok(Math.log(grow(r).at(-1)) > 9); const c = await read(`Month,Return\n${r.map((v, i) => `${iso(T[0] + 30.4 * i).slice(0, 7)},${v}`).join("\n")}`); assert.ok(Math.abs(made(c) / grow(r).at(-1) - 1) < 1e-6); }
  // pandas keeps fractions under pct_change, and a workbook shows 0.04 as 4%: they go by their size, and the sheet says so
  for (const c of [await calm(0.02, "pct_change"), asCurve({ rows: [["Date", "Return %"], ...T.map((d, i) => [d + 25569, 0.02 * (i % 2 ? 1.2 : -0.8)])] })]) assert.match(c.warnings.join(" "), /^Returns like -0\.016 were read as -1\.6%\./);
});

test("money in other languages, and by the sign of its currency, is no percent", async () => {
  const E = grow(X), text = (name) => table(`date,${name}`, (d, i) => `${d},${(1000 * (E[i] - 1)).toFixed(2)}`);
  for (const name of ["累计盈亏", "累计收益(元)", "累計損益", "누적손익", "Kumulierter Gewinn", "Ganancia acumulada", "Cumulative Return ($)"]) { await assert.rejects(read(text(name)), (e) => { assert.equal(e.needs, "capital", name); assert.match(e.message, /looks like a running profit in money/); return true; }); assert.ok(Math.abs(Math.exp(asCurve(text(name), { capital: 1000 }).g.at(-1)) - end / E[0]) < 1e-3, name); }
  // the account itself can have such a name too. It begins at its money, and a profit begins with one day's
  const F = grow(X.map((x) => x + 0.0009)); assert.ok(F.at(-1) > 5); for (const name of ["Portfolio Value ($)", "Account Value ($)", "Total ($)", "Depotwert (€)", "总资产（元）", "평가금액(원)"]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${(1e4 * F[i]).toFixed(2)}`)); assert.ok(Math.abs(Math.exp(c.g.at(-1)) * F[0] / F.at(-1) - 1) < 1e-3, name); assert.ok(c.warnings.join(" ").includes(`${name} was read as an account: `), name); }
  // by the month too, where a move is larger beside the first row
  { const R = random(4), H = grow(Array.from({ length: 120 }, (_, i) => (i ? 0.016 + 0.12 * (R() + R() + R() - 1.5) : 0))); assert.ok(H.at(-1) > 5); const c = await read(`date,Portfolio Value ($)\n${H.map((v, i) => `${iso(T[0] + 30 * i)},${(1e4 * v).toFixed(2)}`).join("\n")}`); assert.ok(Math.abs(Math.exp(c.g.at(-1)) / H.at(-1) - 1) < 1e-3); assert.match(c.warnings.join(" "), /was read as an account/); }
  // a file can begin years after the account: a name that adds up a result stays a profit, and an account that isn't needed is not passed over in silence
  const later = (name) => table(`date,${name}`, (d, i) => `${d},${(1e4 * (F[i] - 1) + 5e4).toFixed(2)}`); for (const name of ["Cumulative Return ($)", "Cum. Net ($)", "累计收益(元)", "累计损益", "累計収益(円)", "누적수익(원)"]) { await assert.rejects(read(later(name)), (e) => e.needs === "capital", name); assert.ok(!asCurve(later(name), { capital: 1e4 }).warnings.join(" ").includes("isn't used")); }
  assert.match(asCurve(later("Portfolio Value ($)"), { capital: 1e4 }).warnings.join(" "), /The account of 10,000 that you gave isn't used, because Portfolio Value \(\$\) is no profit in money\./);
  // also when it never fell back to 0, so that it looks like an account
  const G = grow(T.map((_, i) => 0.0004 + 0.0001 * Math.sin(i))); assert.ok(Math.abs(Math.exp(asCurve(table("date,Cumulative PnL", (d, i) => `${d},${(1e4 * (G[i] - 1)).toFixed(2)}`), { capital: 1e4 }).g.at(-1)) - G.at(-1) / G[0]) < 1e-3);
});

test("a file that begins in the middle of a run is asked about, and a % behind the numbers or a name for each month settles it", async () => {
  // the account begins with the file. The run stood at `start` percent then
  const E = (() => { const R = random(11); return grow(T.map((_, i) => (i ? 0.0004 + 0.006 * (R() + R() + R() - 1.5) : 0))); })(), made = (c) => Math.exp(c.g.at(-1)), right = (c, what) => assert.ok(Math.abs(made(c) * E[0] / E.at(-1) - 1) < 2e-3, `${what}: ${made(c)} and not ${E.at(-1) / E[0]}`);
  const run = (name, start, { by = 100, sign = "" } = {}) => read(table(`date,${name}`, (d, i) => `${d},${(by * ((1 + start / 100) * E[i] - 1)).toFixed(6)}${sign}`)), money = (name) => table(`date,${name}`, (d, i) => `${d},${(1e4 * (1.5 * E[i] - 1)).toFixed(2)}`);
  for (const name of ["Cumulative Return", "累计收益率", "Kumulierte Rendite", "Cumulative"]) for (const start of [26.09, 55.09, 155.3]) { await says(run(name, start), /That can be an account or a running return\./); right(await run(name, start, { sign: "%" }), `${name} ${start}%`); right(await run(`${name} (%)`, start), `${name} (%) ${start}`); }
  for (const start of [55.09, 155.3]) await says(run("Cumulative Return", start, { by: 1 }), /If it is a fraction, multiply it by 100 and write a % sign behind each number\.$/);
  // an index from 100, a whole number, money, and an index by its name are the account itself
  for (const [name, by] of [["Total Return", 100.4], ["Cumulative Return", 50], ["Cumulative Return", 10123.45], ["Total Return Index", 156.3], ["Cumulative Value", 156.3], ["Total Return (%)", 100]]) right(await read(table(`date,${name}`, (d, i) => `${d},${(by * E[i]).toFixed(4)}`)), `${name} from ${by}`);
  // twelve sideways months of an account from 1 jump like returns, and 1 is still where an account begins
  for (const name of ["Total Return", "Cumulative Return", "Rendite"]) { const c = await read(`date,${name}\n${[1, 0.981, 1.001, 1.015, 0.992, 0.987, 1.004, 0.996, 1.012, 0.99, 1.003, 0.985].map((v, i) => `${iso(Date.UTC(2014, i + 1, 0) / 864e5)},${v.toFixed(4)}`).join("\n")}`); assert.ok(Math.abs(made(c) - 0.985) < 1e-6, `${name}: ${made(c)}`); }
  // what adds up money stays a profit in the middle too, and an account that isn't used is always said
  for (const name of ["Kumuliertes Ergebnis (€)", "Resultado acumulado (€)", "累计盈利(元)", "累計収支(円)", "Cumulative ($)"]) { await assert.rejects(read(money(name)), (e) => e.needs === "capital", name); const c = asCurve(money(name), { capital: 1e4 }); right(c, name); assert.ok(!c.warnings.join(" ").includes("isn't used")); }
  assert.match(asCurve(table("date,Cumulative Net", (d, i) => `${d},${(1000 * (E[i] - 1) - 0.5).toFixed(2)}`), { capital: 1000 }).warnings.join(" "), /The account of 1,000 that you gave isn't used, because Cumulative Net is no profit in money\./);
  right(await run("累计损益率", 0), "累计损益率");
  // a fund that never loses and follows a rate: a name for each month settles it, and one that says neither is asked about
  const R = random(4), months = Array.from({ length: 60 }, ((x) => () => Number((x = Math.max(0.3, x + 0.04 * (R() + R() + R() - 1.5))).toFixed(2)))(0.55)), truth = months.reduce((a, x) => a * (1 + x / 100), 1), fund = (name, sign) => read(`Month,${name}\n${months.map((x, i) => `${iso(Date.UTC(2014, i + 1, 0) / 864e5)},${x.toFixed(2)}${sign}`).join("\n")}`);
  for (const [name, sign] of [["Monthly Return", ""], ["Monthly Return", "%"], ["Monthly Return (%)", ""], ["月收益率", "%"]]) assert.ok(Math.abs(made(await fund(name, sign)) / truth - 1) < 1e-3, `${name}${sign}`);
  for (const [name, sign] of [["Return (%)", ""], ["Return", "%"], ["收益率(%)", "%"]]) await says(fund(name, sign), /holds small numbers that hardly move, like 0\.\d+\. If each is the return of its own row, call it Monthly Return \(%\)\. If they run on from row to row, call it Cumulative Return \(%\)\. If 0\.\d+ means 0\.\d+%, write a % sign behind each number too\.$/);
  // a benchmark that begins with one move is a running return, a price of 12 is a price, and the sheet says which
  const u = grow(X), beside = async (f) => { const c = await read(table("Date,Equity,Benchmark", (d, i) => `${d},${(1e4 * u[i]).toFixed(2)},${f(i).toFixed(4)}`)); return [Math.exp(c.bench.g.at(-1)), c.warnings.join(" ")]; };
  const F = (() => { for (let k = 1; ; k++) { const Q = random(k), a = grow(T.map(() => 0.0005 + 0.016 * (Q() + Q() + Q() - 1.5))); if (a.every((v) => v > 1.001) && a.at(-1) > 1.5) return a; } })(), [ran, said] = await beside((i) => 100 * (F[i] - 1)), [price, called] = await beside((i) => 12.34 * F[i] / F[0]);
  assert.ok(Math.abs(ran * F[0] / F.at(-1) - 1) < 1e-3, `${ran}`); assert.match(said, /Benchmark was read as a running return:/); assert.ok(Math.abs(price * F[0] / F.at(-1) - 1) < 1e-3, `${price}`); assert.match(called, /Benchmark was read as an account: 12\.34 at the start/);
});

test("who does what a question says gets the right number, for the benchmark too", async () => {
  const ends = [21, 5, 1].map((every) => T.flatMap((d, i) => (i % every ? [] : [i]))), Q = random(8), E = grow(T.map(() => 0.0004 + 0.012 * (Q() + Q() + Q() - 1.5))), own = grow(X), said = async (f) => { try { await f(); return ""; } catch (e) { return e.message; } }, named = (s, re) => s.match(re)?.[1] ?? assert.fail(s);
  for (const at of ends) for (const beside of [false, true]) {
    const file = (name, v) => read(`Date,${beside ? "Equity," : ""}${name}\n${at.map((i, k) => `${iso(T[i])},${beside ? `${(1e4 * own[i]).toFixed(2)},` : ""}${v[k]}`).join("\n")}\n`), mark = beside ? "Benchmark " : "", right = async (name, v, truth, what) => { const c = await file(name, v), got = Math.exp((beside ? c.bench : c).g.at(-1)); assert.equal(c.column, beside ? "Equity" : name, what); assert.ok(Math.abs(got / truth - 1) < 4e-3, `${what}, ${at.length} rows, ${name}: ${got} and not ${truth}`); };
    for (const start of [0.62, 1.553, 26.09, 98.7, 156.31]) {
      // a running return in percent, the same as a fraction, and an account that begins at that number
      const run = at.map((i) => (1 + start / 100) * E[i] / E[0] - 1), frac = at.map((i) => (1 + start) * E[i] / E[0] - 1), truth = E[at.at(-1)] / E[0], level = at.map((i) => (start * E[i] / E[0]).toFixed(4)), name = `${mark}Total Return`;
      const percent = run.map((x) => (100 * x).toFixed(4)), first = await said(() => file(name, percent)); if (/begins at/.test(first)) { assert.match(first, start < 90 || start > 160 ? / in its name or behind each number/ : / a % sign behind each number/); if (start < 40) await right(`${name} (%)`, percent, truth, first); await right(name, percent.map((x) => `${x}%`), truth, first); }
      const parts = await said(() => file(name, frac.map((x) => x.toFixed(2)))); if (/begins at/.test(parts)) { assert.match(parts, /multiply it by 100 and write a % sign behind each number\.$/); const v = frac.map((x) => `${Math.round(100 * x)}%`), q = frac.map((x) => Math.round(100 * x)); if (q[0] !== 100) await right(name, v, (1 + q.at(-1) / 100) / (1 + q[0] / 100), parts); }
      const plain = await said(() => file(name, level)); if (/begins at/.test(plain)) await right(named(plain, /call it ([\w ]+)\./), level, truth, plain);
    }
    // the same in percent, from 26, and lower than 0 later
    if (!beside && at.length > 90) { const v = at.map((i, k) => (100 * (1.26 * Math.exp(-0.45 * k / at.length) * (1 + 0.02 * Math.sin(k)) - 1)).toFixed(2)), q = await said(() => file("Total Return", v)); assert.match(q, at.length > 500 ? /looks like money\..* If they are returns that run on from row to row, call it Cumulative Return\.$/ : /creep from row to row.* If it is one, call it Cumulative Return\. If each/); await right("Cumulative Return", v, (1 + v.at(-1) / 100) / (1 + v[0] / 100), q); }
    // a fund that follows a rate, high and low: each number is its row's own return
    for (const by of [0.008, 0.03, 0.07, 0.37]) { const R = random(9), v = at.map((_, i) => (by * (1 + 0.05 * Math.sin(i / 9) + 0.02 * R())).toFixed(5)), truth = v.reduce((a, x) => a * (1 + x / 100), 1); for (const name of ["Return (%)", "收益率(%)", "Monatsrendite (%)", "Monthly Return (%)"]) { const full = beside ? `Benchmark ${name}` : name, q = await said(() => file(full, v)); if (/hardly move/.test(q)) await right(named(q, /own row, call it ([\w ()%]+)\./), v.map((x) => `${x}%`), truth, q); else if (/By its name/.test(q)) await right(full, v.map((x) => `${x}%`), truth, q); else if (!q) await right(full, v, truth, name); } }
  }
  // a profit in money: the account added to each number, under the name that the question gives
  const money = T.map((_, i) => 1e4 * (1.5 * E[i] - 1)), asks = await said(() => read(table("date,Kumuliertes Ergebnis (€)", (d, i) => `${d},${money[i].toFixed(2)}`))); assert.match(asks, /add the account it started with to the number in every row, and call it Equity\.$/); assert.ok(Math.abs(Math.exp((await read(table("date,Equity", (d, i) => `${d},${(money[i] + 1e4).toFixed(2)}`))).g.at(-1)) * E[0] / E.at(-1) - 1) < 1e-4);
});

test("a running balance, a coin's prices and an index from 100 stay what they are", async () => {
  const a = grow(X).map((x) => (9956 * x).toFixed(2)), truth = a.at(-1) / a[0], near = (got, want) => assert.ok(Math.abs(got / want - 1) < 1e-3, `${got} and not ${want}`), end = (c) => Math.exp(c.g.at(-1));
  for (const name of ["Saldo acumulado (€)", "Kumuliertes Vermögen (€)", "累计余额(元)", "累積残高(円)", "누적 잔고(원)", "Cumulative Growth ($)", "Cumulative Portfolio ($)"]) for (const capital of [null, 1e4]) near(end(await readBytes(new TextEncoder().encode(table(`date,${name}`, (d, i) => `${d},${a[i]}`)), (s) => asCurve(s, { capital }))), truth);
  // a name that adds up money, and the account given with it: 9,956 beside 10,000 is the account, and the sheet asks
  const cash = (name, v, capital) => readBytes(new TextEncoder().encode(table(`date,${name}`, (d, i) => `${d},${v[i]}`)), (s) => asCurve(s, { capital })); await says(cash("Cumulative Total ($)", a, 1e4), /begins at [\d.]+, and you gave an account of 10,000\. If it is the account itself, call it Equity\. If it is a profit, add/);
  const won = a.map((x) => (x - 9956 + 3000).toFixed(2)); assert.ok((await cash("Cumulative Total ($)", won, 1e4)).warnings.some((w) => /was read as a running profit in money, on top of the account of 10,000 that you gave\./.test(w)));
  // a coin by the month, near what one did: its ticker is a price, alone and beside the strategy
  const coin = [4.1, 3.4, 3.5, 3.1, 11.8, 27.8, 29.5, 33.6, 17.4, 11.9, 13, 40, 66.6, 64, 122, 109, 71, 86, 97, 59, 25, 17, 23.7, 19.5, 17.2, 19, 13, 10.9, 20, 17.2, 17.7, 17.2, 14.2, 13, 12.6], ends = coin.map((_, i) => iso(Date.UTC(2020, 9 + i, 0) / 864e5));
  near(end(asPrices(`Date,AVAX-USD\n${ends.map((d, i) => `${d},${coin[i]}`).join("\n")}\n`)), 12.6 / 4.1);
  // (1 + r).cumprod() * 100 under a name with %: near 100 the account, a little further away a question, and both answers right
  const usual = 100 * Math.sqrt(X.slice(0, 60).reduce((s, x) => s + x * x, 0) / 60); for (const [first, asks] of [[100, false], [100 + usual, false], [100 + 3 * usual, true]]) { const u = grow(X.map((x) => x + 0.0004)), v = u.map((x) => (first * x / u[0]).toFixed(4)), q = () => read(table("date,Cumulative Return (%)", (d, i) => `${d},${v[i]}`)); if (!asks) { near(end(await q()), v.at(-1) / v[0]); continue; } await says(q(), /That can be an account that began at 100, or a running return\. If it is an account, call it Equity\. If it is a return of [\d.]+%, write a % sign behind each number\.$/); near(end(await read(table("date,Equity", (d, i) => `${d},${v[i]}`))), v.at(-1) / v[0]); near(end(await read(table("date,Cumulative Return (%)", (d, i) => `${d},${v[i]}%`))), (1 + v.at(-1) / 100) / (1 + v[0] / 100)); }
  // a fund that never loses, whose first month made exactly 1%
  const m = Array.from({ length: 36 }, (_, i) => (i ? 0.8 + 0.15 * Math.sin(i * 2.3) : 1).toFixed(2)); near(end(await read(`Date,Monthly Return\n${m.map((x, i) => `${iso(Date.UTC(2020, 1 + i, 0) / 864e5)},${x}`).join("\n")}\n`)), m.reduce((s, x) => s * (1 + x / 100), 1));
});

test("a bot without a losing week, an index with % signs, a fund's growth rate and a coin beside the strategy", async () => {
  const at = (n, step) => Array.from({ length: n }, (_, i) => iso(step === "m" ? Date.UTC(2020, 1 + i, 0) / 864e5 : 18264 + step * i)), file = (head, days, ...v) => read(`Date,${head}\n${days.map((d, i) => [d, ...v.map((c) => c[i])].join()).join("\n")}\n`), near = (got, want) => assert.ok(Math.abs(got / want - 1) < 2e-3, `${got} and not ${want}`), end = (c) => Math.exp(c.g.at(-1));
  // 52 weeks that all made something: 3.5% a week is a grid bot's and 0.035% a calm fund's. Without a % in the name the person says which, and both answers are right
  const Z = random(4), w = at(52, 7), v = w.map(() => (0.035 * (0.6 + 0.8 * Z())).toFixed(5)), made = (by) => v.reduce((s, x) => s * (1 + by * x), 1);
  await says(file("Weekly Return", w, v), /holds small numbers that hardly move, like 0\.\d+\. If (0\.\d+) means \1%, write a % sign behind each number\. If it means [\d.]+%, multiply the numbers by 100 and write a % sign behind each\.$/);
  near(end(await file("Weekly Return", w, v.map((x) => `${x}%`))), made(0.01)); near(end(await file("Weekly Return", w, v.map((x) => `${(100 * x).toFixed(3)}%`))), made(1));
  const calm = await file("Weekly Return (%)", w, v); near(end(calm), made(0.01)); assert.ok(calm.warnings.some((x) => /If they are fractions, multiply them by 100 and write a % sign behind each\./.test(x)));
  // an index from 100 that a workbook shows in percent, from its first move on. From 202% on it can be either, so the sheet asks, and both names that it gives work
  const u = grow(X.map((x) => x + 0.0004)), index = (from) => u.map((x) => `${(from * x / u[0]).toFixed(2)}%`), one = (name, from) => read(table(`date,${name}`, (d, i) => `${d},${index(from)[i]}`));
  for (const name of ["Strategy", "Cumulative Return", "策略"]) near(end(await one(name, 99.58)), u.at(-1) / u[0]);
  await says(one("Strategy", 202.4), /If it is an account, call it Equity\. If it is a return of 202\.4%, call it Cumulative Return\.$/); near(end(await one("Equity", 202.4)), u.at(-1) / u[0]); near(end(await one("Cumulative Return", 202.4)), (1 + 2.024 * u.at(-1) / u[0]) / 3.024);
  // the growth rate of a fund's value is no value, and what an account earned is no account
  const m = at(36, "m"), run = grow(m.map((_, i) => 0.012 + 0.035 * Math.sin(i * 1.9 + 4))); for (const name of ["累计单位净值增长率(%)", "累计单位净值收益率", "累计净值增长率(%)"]) near(end(await file(name, m, run.map((x) => (100 * (x - 1)).toFixed(2)))), run.at(-1) / run[0]);
  const won = u.map((x) => (1e5 * (1.34 * x / u[0] - 1)).toFixed(2)); for (const name of ["资金累计收益(元)", "누적 평가수익(원)", "Cumulative Portfolio Result ($)"]) near(Math.exp((await readBytes(new TextEncoder().encode(table(`date,${name}`, (d, i) => `${d},${won[i]}`)), (s) => asCurve(s, { capital: 1e5 }))).g.at(-1)), u.at(-1) / u[0]);
  // a coin by the month beside the strategy. The growth of 1 is an account. From another number on it can look like a running return: a question
  const coin = [1, 1.6373, 4.5588, 6.8, 6.3, 4.8, 5.2, 6.9, 6.6, 10.1, 55, 37, 40, 27, 22, 22, 31, 31, 29, 23, 19, 16.6, 18.5, 15.7, 10.7, 12.4, 12, 11.6, 11.3, 12.9, 13.9, 11.3, 11.6, 15.4, 18.5, 21.0784], own = coin.map((x, i) => (1e4 * (1 + 0.5 * (x - 1)) + i).toFixed(2));
  near(Math.exp((await file("Equity,Buy and Hold", m, own, coin)).bench.g.at(-1)), 21.0784);
});

test("returns that drift from week to week stay returns, and a running return by the month isn't taken for them", async () => {
  const at = (n, step) => Array.from({ length: n }, (_, i) => iso(step === "m" ? Date.UTC(2018, 1 + i, 0) / 864e5 : 18264 + step * i)), file = (name, days, v) => read(`Date,${name}\n${days.map((d, i) => `${d},${v[i]}`).join("\n")}\n`), near = (got, want, what) => assert.ok(Math.abs(got / want - 1) < 2e-3, `${what}: ${got} and not ${want}`), end = (c) => Math.exp(c.g.at(-1)), made = (v, by) => v.reduce((s, x) => s * (1 + by * x), 1);
  // a grid bot makes more in wild weeks, and wild weeks come together. 3.5% a week, in fractions: the sheet asks, and what it says leads to the number
  const drift = (n, usual, seed) => { const R = random(seed); let h = 0; return Array.from({ length: n }, () => { h = 0.8 * h + 0.45 * (R() + R() + R() - 1.5); return usual * Math.exp(h); }); };
  let asked = 0; for (const [name, step, n, usual] of [["Weekly Return", 7, 52, 0.035], ["Daily Return", 1, 200, 0.008], ["周收益率", 7, 104, 0.03]]) for (const seed of [2, 3, 5, 7]) {
    const days = at(n, step), v = drift(n, usual, seed).map((x) => x.toFixed(5)), plain = await file(name, days, v).catch((e) => e.message); if (typeof plain === "string") { asked++; assert.match(plain, /holds small numbers that hardly move, .*multiply the numbers by 100 and write a % sign behind each\.$/); } else near(end(plain), made(v, 1), `${name} ${seed}, fractions`);
    const c = await file(name, days, v.map((x) => `${(100 * x).toFixed(3)}%`)); near(end(c), made(v, 1), `${name} ${seed}`); for (const w of c.warnings.filter((x) => /was read as/.test(x))) assert.equal(w, `${name} was read as the return of each row. If the numbers run on from row to row, call it Cumulative Return.`);
  }
  assert.ok(asked > 5, `${asked} asked`);
  // a credit fund by the month, in percent: 1% to 2% and never a loss
  for (const name of ["Monthly Return", "Monthly Return (%)", "Monthly Growth", "Portfolio Monatsrendite", "月净值增长率(%)", "Monatsrendite"]) for (const seed of [2, 3, 5, 7]) { const v = drift(60, 1.2, seed).map((x) => x.toFixed(2)); near(end(await file(name, at(60, "m"), v.map((x) => `${x}%`))), made(v, 0.01), `${name} ${seed}`); }
  // a running return under such a name begins near 0 or walks away. And 每月定投 is a strategy that buys each month, not a return of each month
  const run = grow(X.slice(0, 500).map((x) => x + 0.0006)).map((x) => 1.04 * x - 1), days = at(500, 1), truth = (1 + run.at(-1)) / (1 + run[0]); near(end(await file("Daily Return", days, run.map((x) => `${(100 * x).toFixed(3)}%`))), truth, "running"); near(end(await file("每月定投收益率", days, run.map((x) => x.toFixed(5)))), truth, "每月定投");
  // 48 months of a total return, up to 112%. Row by row that would be a fortune, so the sheet asks, with % signs too
  const R = random(6), total = grow(Array.from({ length: 48 }, () => 0.016 + 0.05 * (R() + R() + R() - 1.5))).map((x) => 100 * (x - 1)), months = at(48, "m");
  for (const sign of ["", "%"]) { const v = total.map((x) => `${x.toFixed(2)}${sign}`); await says(file("Total Return", months, v), sign ? /creep from row to row, as a running return does\. If it is one, call it Cumulative Return\. If each is the return of its own row, call it Monthly Return\.$/ : /creep from row to row.*call it Cumulative Return\. If each is the return of its own row, write a % sign behind each number\.$/); near(end(await file("Cumulative Return", months, v)), (1 + total.at(-1) / 100) / (1 + total[0] / 100), `total ${sign}`); }
});

test("a fund's table by month is read, however it writes the month", async () => {
  const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], n = 60, r = (i) => (i % 3 ? 1.2 : -0.9), two = (m) => String(m).padStart(2, "0");
  const ways = { "Feb 2012": (y, m) => `${names[m - 1].slice(0, 3)} ${y}`, "Feb-12": (y, m) => `${names[m - 1].slice(0, 3)}-${y % 100}`, "February 2012": (y, m) => `${names[m - 1]} ${y}`, "02/2012": (y, m) => `${two(m)}/${y}`, "02.2012": (y, m) => `${two(m)}.${y}`, 201202: (y, m) => `${y}${two(m)}`, "2012年02月": (y, m) => `${y}年${two(m)}月`, "2012,2": (y, m) => `${y},${m}`, "2012,Feb": (y, m) => `${y},${names[m - 1].slice(0, 3)}` };
  for (const [name, way] of Object.entries(ways)) { const c = await read(`${name.includes(",") ? "Year,Month" : "Month"},Fund,Benchmark\n${Array.from({ length: n }, (_, i) => `${way(2012 + Math.floor(i / 12), (i % 12) + 1)},${r(i)}%,${r(i + 1)}%`).join("\n")}`); assert.deepEqual([c.every, c.column, c.bench?.column, iso(c.t[1]), c.t.length], ["month", "Fund", "Benchmark", "2012-02-29", n], name); assert.ok(Math.abs(c.g.at(-1) - Array.from({ length: n }, (_, i) => Math.log1p(r(i) / 100)).reduce((a, b) => a + b, 0)) < 1e-6, name); }
  assert.equal((await read(table("日期,收益率", (d, i) => `${d.replace("-", "年").replace("-", "月")}日,${X[i]}`))).t[5], T[5]);
  // 201,202 dollars and a factor of 1.2012 are no months: only a column that is called one holds them
  for (const by of [201201, 1.2012]) { const c = await read(table("date,equity", (d, i) => `${d},${by + (i % 12) * by / 1e6}`)); assert.equal(c.column, "equity"); assert.equal(c.t.length, 2000); }
});

test("Excel's own code pages in China, Taiwan, Japan and Korea are read as they are meant", async () => {
  // "Date,strategy return,benchmark return" and "Date,close" in the bytes that Excel writes there
  const bytes = (hex, rows) => new Uint8Array([...hex.match(/../g).map((x) => parseInt(x, 16)), ...new TextEncoder().encode(`\r\n${rows}`)]), P = grow(M, 100), two = T.map((d, i) => `${iso(d)},${X[i]},${M[i]}`).join("\r\n"), one = T.map((d, i) => `${iso(d)},${P[i]}`).join("\r\n");
  const c = await readBytes(bytes("c8d5c6da2cb2dfc2d4cad5d2e6c2ca2cbbf9d7bccad5d2e6c2ca", two), asCurve); assert.deepEqual([c.column, c.bench?.column], ["策略收益率", "基准收益率"]);
  for (const [hex, name] of [["c8d5c6da2ccad5c5ccbcdb", "收盘价"], ["93fa95742c8f49926c", "終値"], ["a4e9b4c12ca6acbd4cbbf9", "收盤價"], ["b3afc2a52cc1beb0a1", "종가"]]) assert.equal((await readBytes(bytes(hex, one), asPrices)).column, name);
  // a text from the West with its own letters stays one
  const west = await readBytes(new Uint8Array([...new TextEncoder().encode("Date,R"), 0xe9, ...new TextEncoder().encode(`sultat Net\n2024-01-02,5\n2024-01-03,-3\n`)])).catch((e) => e.message); assert.match(typeof west === "string" ? west : "Résultat", /Résultat/);
});

test("a strategy may be called Low Vol, Market Neutral or LogReg", async () => {
  const E = grow(X), made = (c) => Math.exp(c.g.at(-1));
  for (const name of ["Market Neutral", "Market Making", "LogReg", "Logistic Regression", "动态仓位", "低回撤"]) { const c = await read(table(`date,${name}`, (d, i) => `${d},${X[i]}`)); assert.equal(c.column, name); assert.ok(Math.abs(made(c) - end) < 1e-3, name); }
  // where the name is one of a side column too, the sheet asks when nothing else is there, and believes who picks it
  for (const name of ["High Dividend", "Volatility Targeting", "Cash and Carry"]) { await assert.rejects(read(table(`date,${name}`, (d, i) => `${d},${X[i]}`)), (e) => { assert.deepEqual(e.columns, [name]); assert.match(e.message, new RegExp(`^The file has only columns that usually stand beside a result: ${name}\\. If one of them is the strategy, pick it\\.$`)); return true; }); assert.ok(Math.abs(made(asCurve(table(`date,${name},Momentum`, (d, i) => `${d},${X[i]},${M[i]}`), { column: name })) - end) < 1e-3, name); }
  assert.match((await read(table("date,logret", (d, i) => `${d},${Math.log1p(X[i])}`))).warnings.join(" "), /^Log returns like /);
  assert.equal((await read(table("date,return,market_return", (d, i) => `${d},${X[i]},${M[i]}`))).bench.column, "market_return");
});

test("a workbook's own dates are read, whatever the account is", async () => {
  // Excel keeps a date as the days since 1900. An account of 25,000 or 50,000 has the size of one
  for (const from of [20000, 25000, 50000, 75000]) for (const order of [[0, 1], [1, 0]]) { const E = grow(X, from), put = (row) => order.map((k) => row[k]), c = asCurve({ rows: [put(["Date", "Equity"]), ...T.map((d, i) => put([d + 25569, Number(E[i].toFixed(2))]))] }); assert.equal(c?.column, "Equity", `${from}`); assert.equal(c.t[0], T[0]); assert.ok(Math.abs(Math.exp(c.g.at(-1)) - end / (1 + X[0])) < 1e-3); }
  // no name, or one that nobody knows, over the dates, and a day or a month in the account's own name
  for (const from of [25000, 50000]) for (const [names, order] of [[["", "Equity end of day"], [0, 1]], [["Session", "NAV end of month to date"], [0, 1]], [["Portfolio value at date", "Date"], [1, 0]], [["Balance (day)", "Trading date"], [1, 0]], [["Time", "Equity"], [0, 1]]]) for (const turned of [false, true]) { const E = grow(X, from), rows = T.map((d, i) => order.map((k) => [d + 25569, Number(E[i].toFixed(2))][k])), c = asCurve({ rows: [names, ...(turned ? rows.reverse() : rows)] }); assert.equal(c?.column, names[order.indexOf(1)], `${names}`); assert.ok(Math.abs(Math.exp(c.g.at(-1)) - end / (1 + X[0])) < 1e-3, `${names}`); }
  const P = grow(M, 100), rows = asPrices({ rows: [["Date", "Close"], ...T.map((d, i) => [d + 25569, Number(P[i].toFixed(4))])] }); assert.equal(rows.t.at(-1), T.at(-1));
  // a list of trades in a workbook stays one
  assert.equal(asCurve({ rows: [["Entry", "Exit", "Profit"], ...T.slice(0, 90).map((d, i) => [d + 25569, d + 25570, i % 3 ? 5 : -7])] }), null);
});

test("a close and a benchmark are known by their names in other languages", async () => {
  const P = grow(M, 100);
  for (const [date, head] of [["日期", "收盘价"], ["日期", "收盘"], ["日付", "終値"], ["날짜", "종가"], ["Datum", "Schlusskurs"], ["Fecha", "Cierre"], ["Data", "Fechamento"], ["Дата", "Закрытие"]]) { const text = table(`${date},${head}`, (d, i) => `${d},${P[i]}`); await says(read(text), /^These are a market's prices, not a strategy's results/); assert.equal(asPrices(text).column, head); }
  for (const heads of ["日期,开盘,最高,最低,收盘", "日期,开盘价,最高价,最低价,收盘价", "日付,始値,高値,安値,終値", "Datum,Eröffnung,Hoch,Tief,Schluss", "Fecha,Apertura,Máximo,Mínimo,Cierre"]) assert.equal(asPrices(table(heads, (d, i) => `${d},${P[i]},${1.01 * P[i]},${0.99 * P[i]},${P[i]}`)).column, heads.split(",")[4], heads);
  const both = await read(table("日期,策略净值,基准净值", (d, i) => `${d},${grow(X)[i % 9] * 1.0001 ** i},${P[i] / 100}`)); assert.deepEqual([both.column, both.bench?.column], ["策略净值", "基准净值"]);
  for (const head of ["基准收益率", "ベンチマーク", "沪深300", "Бенчмарк"]) { const c = await read(table(`date,returns,${head}`, (d, i) => `${d},${X[i]},${M[i]}`)); assert.deepEqual([c.column, c.bench?.column], ["returns", head]); }
});

test("a strategy whose name only starts like a column of prices or like a market stays a strategy", async () => {
  const E = grow(X), P = grow(M), made = (c) => Math.exp(c.g.at(-1));
  for (const name of ["Hochfrequenz", "Hochzins", "Tief-Käufer", "Hoch-Tief-Ausbruch", "Mínima varianza", "Volumen-Strategie", "Cierre alcista", "开盘突破策略", "最低波动", "换手率因子", "成交量突破", "振幅突破", "低回撤策略", "大盘择时", "沪深300指数增强", "收盘买入策略", "종가 베팅", "코스피200 변동성 돌파", "日経225オプション戦略"]) {
    for (const [v, was] of [[X, 1], [E, E[0]]]) { const c = await read(table(`Datum,${name}`, (d, i) => `${d},${v[i]}`)); assert.equal(c.column, name); assert.ok(Math.abs(made(c) - end / was) < 1e-3, name); }
    await assert.rejects(read(table(`Datum,${name},Trend`, (d, i) => `${d},${X[i]},${M[i]}`)), (e) => { assert.deepEqual(e.columns, [name, "Trend"], name); return true; });
  }
  assert.equal((await read(table("Date,Time weighted NAV,Weight", (d, i) => `${d},${E[i]},0.5`))).column, "Time weighted NAV");
  // the columns themselves are still put aside, with their unit too, and the market is still the market
  for (const name of ["开盘价", "最高价(元)", "最低价（元）", "前收盘", "涨跌幅(%)", "换手率", "成交量(股)", "成交额(万元)", "最大回撤", "持仓市值", "高値(円)", "売買代金", "거래량", "Hoch", "Tageshoch", "Tief (EUR)", "Tiefstkurs", "Volumen", "Máximo", "Minimo", "Plus bas"]) assert.equal((await read(table(`date,x,${name}`, (d, i) => `${d},${X[i]},${M[i]}`))).column, "x", name);
  for (const name of ["沪深300指数", "上证综指", "中证500", "大盘收益率", "日経平均", "코스피200"]) assert.equal((await read(table(`date,returns,${name}`, (d, i) => `${d},${X[i]},${M[i]}`))).bench?.column, name);
  for (const name of ["收盘价(元)", "收盘价(前复权)", "終値(円)", "종가(원)", "Cierre ajustado", "Schlusskurs (EUR)"]) assert.equal(asPrices(table(`date,${name},x`, (d, i) => `${d},${P[i]},${E[i]}`)).column, name);
});

test("a file of twenty strategies offers each of them, and the sentence stays short", async (t) => {
  const E = grow(X), names = Array.from({ length: 20 }, (_, k) => `Rule ${k + 1} with a name of its own`), text = `date,${names.join()}\n${T.map((d, i) => `${iso(d)},${names.map((_, k) => (E[i] ** (1 + k / 10)).toFixed(6)).join()}`).join("\n")}\n`;
  await assert.rejects(read(text), (e) => { assert.deepEqual(e.columns, names); assert.match(e.message, /^The file holds 20 strategies: Rule 1 with a name of its own, .* and \d+ more\. Pick one\./); const [, said, n] = /strategies: (.*) and (\d+) more\./.exec(e.message); for (const w of said.split(", ")) assert.ok(names.includes(w), w); assert.equal(said.split(", ").length + Number(n), 20); return true; });
  const p = browser(t), err = p.root.querySelector(".ks-err"); await p.settled(); await p.open(text, "twenty.csv"); const list = err.querySelector("select"); assert.deepEqual(list.children.map((n) => n.value), names); assert.equal(list.getAttribute("aria-label"), "The strategies in this file"); assert.equal(err.querySelectorAll("button").length, 1);
  list.value = names[19]; p.button(/^Open this one$/).click(); await p.until(() => p.seen.events.includes("file"), "the last one"); assert.ok(err.hidden);
  assert.match(p.words(".ks-name"), /twenty, Rule 20 with a name of its own · /); p.button(/^Copy the result$/).click(); await p.until(() => p.seen.copied.length, "the text"); assert.match(p.seen.copied.at(-1), /^Kill Sheet: twenty, Rule 20 with a name of its own\n/); // two strategies of one file can be told apart
  // a dozen are still buttons
  await p.open(`date,${names.slice(0, 12).join()}\n${T.map((d, i) => `${iso(d)},${names.slice(0, 12).map((_, k) => (E[i] ** (1 + k / 10)).toFixed(6)).join()}`).join("\n")}\n`, "twelve.csv"); assert.equal(err.querySelectorAll("button").length, 12); assert.equal(err.querySelector("select"), null);
});

/** The page with a curve and its prices: `give` hands it a price file, as the button does, and `type` a number of versions and of ideas. */
const priced = async (t) => {
  const { c, prices } = lucky("sides12"), p = browser(t), wait = () => p.until(() => !p.root.querySelector("[data-waits]"), "the numbers"), box = () => p.root.querySelector("[data-prices] button"), field = p.root.querySelector.bind(p.root);
  const give = async () => { const i = p.root.querySelectorAll("input[type=file]")[2], n = p.seen.events.length; i.files = [{ name: "p.csv", size: 10, arrayBuffer: async () => new TextEncoder().encode(`Date,Close\n${prices.t.map((d, i) => `${iso(d)},${100 * Math.exp(prices.g[i])}`).join("\n")}\n`).buffer }]; i.fire("change"); await p.until(() => p.seen.events.slice(n).includes("prices"), "prices"); };
  const type = async (tries, ideas = 1) => { for (const [id, v] of [["#ks-months-tries", tries], ["#ks-months-ideas", ideas]]) { const i = field(id); i.value = v; i.fire("input"); } await wait(); };
  await p.settled(); p.app.load(c, { name: "sides" }); await wait(); return { p, box, give, type, field };
};

test("prices that can be read take the error of the file before away", async (t) => {
  const { p, give } = await priced(t), err = p.root.querySelector(".ks-err"); await p.open("a,b\n1,2\n", "bad.csv"); assert.ok(!err.hidden); await give(); assert.ok(err.hidden);
});

test("the focus stays on the button for prices, and goes to the button for the file when a strategy was picked", async (t) => {
  const { p, box, give } = await priced(t); box().focus(); await give(); assert.ok(box().isConnected); assert.equal(document.activeElement, box());
  // a person who was somewhere else stays there
  const range = p.root.querySelector("#ks-months-range"), other = p.button(/^Open your trades$/); other.focus(); await give(); assert.equal(document.activeElement, other); assert.ok(range);
  const n = p.seen.events.length; await p.open(table("date,momentum,carry", (d, i) => `${d},${X[i]},${-X[i]}`), "two.csv"); document.activeElement = null; p.button(/^carry$/).click(); await p.until(() => p.seen.events.slice(n).includes("file"), "carry"); assert.equal(document.activeElement, p.button(/^Open your trades$/));
});

test("the key under the chart has a short name for its third line on a phone, and room to grow", async (t) => {
  const { p, give, type } = await priced(t), [, chart, key] = p.root.querySelectorAll(".ks-stage")[1].children; await give(); await type(100, 3); assert.match(key.textContent, /The usual best of 100 versions of 3 ideas with no edge$/);
  chart.clientWidth = 330; await type(100, 3); assert.match(key.textContent, /The best of 100 with no edge$/); assert.ok(key.className.split(" ").includes("ks-grows")); assert.match(readFileSync(new URL("./app.mjs", import.meta.url), "utf8"), /\.ks-key\.ks-grows\{height:auto/);
});

test("the slider for versions says a number, and not its place", async (t) => {
  const { type, field } = await priced(t), range = field("#ks-months-range"); assert.equal(range.getAttribute("aria-valuetext"), "1"); await type(5000); assert.equal(range.getAttribute("aria-valuetext"), "5,000"); range.value = 0; range.fire("input"); assert.equal(range.getAttribute("aria-valuetext"), "1");
});

test("what a person unfolded stays open while the numbers change", async (t) => {
  const { c, prices } = lucky("sides12"), p = browser(t), box = () => p.root.querySelectorAll("details").filter((d) => { let n = d; while (n && !n.hidden) n = n.parentNode; return !n; }), wait = () => p.until(() => !p.root.querySelector("[data-waits]"), "the numbers"), type = (n) => { const i = p.root.querySelector("#ks-months-tries"); i.value = n; i.fire("input"); };
  await p.settled(); await p.open(table("date,return", (d, i) => `${d},${X[i]}`), "days.csv"); await wait(); // a file before this one
  p.app.load(c, { name: "sides", prices }); await wait(); assert.deepEqual(box().map((d) => d.querySelector("summary").textContent), ["More about this line", "Every number", "What this sheet can't see"]); assert.deepEqual(box().map((d) => d.open), [false, false, false]);
  box()[0].open = box()[2].open = true; type(3); await wait(); assert.deepEqual(box().map((d) => d.open), [true, false, true]);
  type(1000000); await wait(); assert.deepEqual(box().map((d) => [d.querySelector("summary").textContent, d.open]).slice(-2), [["Every number", false], ["What this sheet can't see", true]]);
});

test("the command: prices, a column, the size, the page, the picture and the numbers", async (t) => {
  const at = mkdtempSync(join(tmpdir(), "curve-")), cli = fileURLToPath(new URL("./cli.mjs", import.meta.url)), run = (...a) => execFileSync(process.execPath, [cli, ...a], { cwd: at, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } }), bad = (...a) => { const r = spawnSync(process.execPath, [cli, ...a], { cwd: at, encoding: "utf8" }); assert.notEqual(r.status, 0); assert.doesNotMatch(r.stderr, /\n\s+at /); return r.stderr; };
  try {
    const { c, prices } = lucky("half12"), P = prices.g.map((g) => 100 * Math.exp(g));
    writeFileSync(join(at, "r.csv"), `date,return\n${c.t.map((d, i) => `${iso(d)},${Math.expm1(c.g[i] - (c.g[i - 1] ?? 0)).toFixed(10)}`).join("\n")}\n`); writeFileSync(join(at, "p.csv"), `Date,Close\n${prices.t.map((d, i) => `${iso(d)},${P[i].toFixed(6)}`).join("\n")}\n`); writeFileSync(join(at, "two.csv"), `date,a1,b1\n${c.t.map((d, i) => `${iso(d)},${Math.exp(c.g[i])},${Math.exp(-c.g[i])}`).join("\n")}\n`);
    assert.match(run("r.csv"), /\n\d+ months, \+[\d,]+%\. Returns, one row a day, counted in months\.\n[\s\S]*IN DOUBT {2}Luck alone does this well .*but a market that rose looks just like this[\s\S]*Here: --prices spy\.csv/);
    const j = JSON.parse(run("r.csv", "--prices", "p.csv", "--tries", "1", "--max-loss", "20%", "--json", "--html", "o.html", "--card", "o.svg")), direct = curveSheet(c, { prices }); assert.equal(j.unit, "month"); assert.equal(j.state, vitals(direct).state); assert.ok(Math.abs(j.market.p - direct.strict.p) < 1e-3); assert.ok(j.maxLoss.size > 0 && j.maxLoss.size < 1); assert.equal(j.line.months, j.units);
    assert.match(readFileSync(join(at, "o.svg"), "utf8"), /\d+ months, \+/); 
    // the page it writes says where the prices came from
    writeFileSync(join(at, "both.csv"), table("Date,Strategy,Benchmark", (d, i) => `${d},${X[i]},${M[i]}`)); run("both.csv", "--html", "both.html");
    for (const [page, from] of [["o.html", /p\.csv, column Close\. The market/], ["both.html", /In the same file, column Benchmark\. The market/]]) { const p = browser(t, JSON.parse(readFileSync(join(at, page), "utf8").match(/\{\.\.\.(\{"example".*\}),language:null/)[1])); assert.match(p.root.querySelector("[data-prices]").textContent, from); p.app.destroy(); }
    assert.match(bad("two.csv"), /holds 2 strategies: a1, b1\. Pick one.*Here: --column "a1"/); assert.match(run("two.csv", "--column", "a1", "--html", "two.html", "--card", "two.svg"), /two, a1\n\d+ months, \+/); assert.match(readFileSync(join(at, "two.html"), "utf8"), /<title>Kill Sheet: two, a1</); assert.match(readFileSync(join(at, "two.svg"), "utf8"), /two, a1/);
    writeFileSync(join(at, "bars.csv"), `time,open,high,low,close\n${Array.from({ length: 40 }, (_, i) => `bar ${i},${100 + i},${102 + i},${99 + i},${101 + i}`).join("\n")}\n`); assert.match(bad("bars.csv"), /^These look like a market's prices, but no column has a date that can be read\./);
    writeFileSync(join(at, "money.csv"), table("date,Cumulative PnL", (d, i) => `${d},${(1e4 * (grow(X)[i] - 1)).toFixed(2)}`)); assert.match(bad("money.csv"), /^The column Cumulative PnL looks like a running profit in money, .* If not, add the account it started with to the number in every row, and call it Equity\. Or give it here: --capital 10000$/m); assert.match(run("money.csv", "--capital", "10000"), /An equity curve, one row a day/);
    assert.match(bad("r.csv", "--live", "r.csv"), /^--live needs a list of trades, and this file holds returns\. Hold the live account to the kill line/); assert.match(bad("r.csv", "--max-loss", "5000"), /share of the account here/); assert.match(bad("p.csv"), /^These are a market's prices/);
    writeFileSync(join(at, "t.csv"), `profit\n${Array.from({ length: 40 }, (_, i) => (i % 3 ? 5 : -7)).join("\n")}\n`); assert.match(bad("t.csv", "--prices", "p.csv"), /^--prices belongs to a file of returns/);
  } finally { rmSync(at, { recursive: true, force: true }); }
});

test("no kind without an edge is called ALIVE more than 8 times in 100, and README.md says what was measured", () => {
  assert.ok(runs >= 1000); assert.deepEqual(Object.keys(rates), Object.keys(CASES));
  const pct = (v) => `${Number((100 * v).toFixed(1))}%`;
  for (const [k, q] of Object.entries(rates)) { if (!q.real) assert.ok(q.stamp <= 0.08, `${k}: ${q.stamp}`); }
  // every kind without an edge that the page names, and the ones that only the table of steps has
  const steps = ["index", "calm", "smooth", "doubles", "cash", "puts", "booked", "split"];
  for (const k of ["flat", "index", "often", "coin", "sides", "sized", "wild", "wildCoin", "spells", "part", "weeks", "holds", "other", "near", "calm", "trend", "dips", "doubles", "puts", "pays", "cash", "bonds", "weekday", "news", "split", "against", "leverage", "crumbs"]) assert.ok(README.includes(`| ${pct(rates[k].days)} | ${pct(rates[k].stamp)} |`), `${k}: | ${pct(rates[k].days)} | ${pct(rates[k].stamp)} |`);
  for (const k of steps) assert.ok(README.includes(`| ${["slope", "byMonth", "both", "stamp"].map((u) => pct(rates[k][u])).join(" | ")} |`), k);
  for (const k of ["half", "seldom", "sides", "sized", "part", "weeks"]) assert.ok(README.includes(`| ${[5, 8, 12].map((e) => pct(rates[`${k}${e}`].stamp)).join(" | ")} |`), `${k}: ${[5, 8, 12].map((e) => pct(rates[`${k}${e}`].stamp)).join(" | ")}`);
  // the kill line, on the kinds that were ALIVE a hundred times or more. The page and the command say the first of these too
  const none = Object.values(rates).filter((q) => !q.real), lined = Object.values(rates).filter((q) => q.stopped !== undefined), span = (f) => [Math.min, Math.max].map((g) => Math.round(100 * g(...lined.map(f)))).join(" to "), stops = `it stopped ${span((q) => q.stopped)} in 100 strategies that still worked`;
  assert.ok(lined.length >= 12 && lined.every((q) => q.real && q.stamp >= 0.1)); assert.ok(curveRates({ trades: 60 }, { catches: { gone: 0.5 } }).includes(stops), stops);
  for (const words of [`has ${none.length} such kinds. The highest of them was ${pct(Math.max(...none.map((q) => q.stamp)))}.`, stops, `it caught ${span((q) => q.caught)} in 100`, `hid some of it: ${span((q) => q.whileItRises)} in 100`]) assert.ok(README.includes(words), words);
  // the front page and the changelog say two of them again
  const top = pct(Math.max(...none.map((q) => q.stamp))), [front, log] = ["../README.md", "../CHANGELOG.md"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8"));
  for (const [text, words] of [[front, `at most ${top} of the strategies without an edge came out ALIVE, over ${none.length} kinds`], [front, `was ALIVE ${pct(rates.half8.stamp)} of the time after ten years`], [log, `Over ${none.length} made-up kinds without an edge, at most ${top} were ALIVE`]]) assert.ok(text.includes(words), words);
});
