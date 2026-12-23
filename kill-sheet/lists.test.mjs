// Checks that a list of trades is read as its platform means it: made-up rows in the layouts that people really export,
// each one once read wrong. And that the sheet names the true reason when it can't take the market's own move out.
// Run: node --test kill-sheet/lists.test.mjs. Node 20+, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import test from "node:test";
import { killSheet, luck, random, vitals } from "./kill-sheet.mjs";
import { trades as history } from "./markets.mjs";
import { KillSheetError, parseTrades, readBytes } from "./reader.mjs";
import { countTries } from "./tries.mjs";
import { killLines, whyWords } from "./words.mjs";

const HOUR = 36e5, T0 = Date.UTC(2024, 0, 2, 10), iso = (ms) => new Date(ms).toISOString(), at = (h) => iso(T0 + h * HOUR).slice(0, 19).replace("T", " "), near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
/** A list of n rows below its header, and what trade i makes when nothing else is said: two of three win. */
const list = (head, n, row) => [head, ...Array.from({ length: n }, (_, i) => row(i))].join("\n"), made = (i) => (i % 3 ? 20 + (i % 7) : -25 - (i % 5)), all = (n, f = made) => Array.from({ length: n }, (_, i) => f(i)).reduce((a, b) => a + b, 0);
const read = (text) => { const s = parseTrades(text); return { ...s, n: s.trades.length, net: s.trades.reduce((a, t) => a + t.pnl, 0), said: s.warnings.join(" ") }; };
const judge = (text) => killSheet(parseTrades(text), { line: null, size: "money" }), told = (s) => s.warnings.filter((w) => /If you only bought and the market rose/.test(w));
/** A buyer who wins more often than not: entry, exit, prices, side and size are all there, and `name(i)` is the market. */
const bought = (n, name, side = () => "Buy") => list("Symbol,Side,Entry time,Exit time,Entry price,Exit price,Quantity,P&L", n, (i) => `${name(i)},${side(i)},${at(48 * i)},${at(48 * i + 24)},100,${100 + (side(i) === "Buy" ? 1 : -1) * made(i) / 10},10,${made(i)}`);

/* ---------- which column, which row ---------- */

test("Myfxbook: what was missed is no profit, and a day's or a planned one comes after the trade's", () => {
  const s = read(list("Open Date,Close Date,Symbol,Action,Units/Lots,SL,TP,Open Price,Close Price,Commission,Swap,Pips,Profit,Gain,ProfitMissed(pips),ProfitMissed(EUR)", 40, (i) => `${at(48 * i)},${at(48 * i + 5)},EURUSD,${i % 2 ? "Buy" : "Sell"},0.10,0,0,1.10000,1.10100,0.0000,0.0000,10.0,${made(i)}.00,0.1,-5.0,-90.00`));
  assert.deepEqual([s.n, s.net], [40, all(40)]); assert.ok(s.trades.every((t) => t.qty === 0.1 && t.dir && t.in && t.out));
  for (const other of ["Planned P&L ($)", "Best Exit P&L ($)", "Daily P&L ($)", "Account P&L ($)", "Previous P&L ($)", "Day P&L"]) assert.equal(read(list(`Date,${other},P&L`, 40, (i) => `${at(24 * i)},999,${made(i)}`)).net, all(40), other);
  // the only one there is is read, and a name with its currency still comes before the same name without one
  for (const only of ["Daily P&L", "Best P&L"]) assert.equal(read(list(`Date,${only}`, 40, (i) => `${at(24 * i)},${made(i)}`)).net, all(40), only);
  assert.equal(read(list("Date,Profit,Profit (EUR)", 40, (i) => `${at(24 * i)},7,${made(i)}`)).net, all(40));
});

test("the realized profit after costs is read before the one without them", () => {
  const s = read(list('Date,Symbol,Realized P&L,"Charges, Taxes, Others",Net Realized P&L', 40, (i) => `${at(24 * i)},ABC,${made(i) + 3},3,${made(i)}`));
  assert.equal(s.net, all(40));
});

test("a tax lot has its prices per share, and a report of matched trades its averages", () => {
  const lots = read(list("Symbol,Name,Closed Date,Opened Date,Quantity,Proceeds Per Share,Cost Per Share,Proceeds,Cost Basis,Gain/Loss ($),Gain/Loss (%),Term", 40, (i) => `ABC,ABC INC,${at(48 * i + 24).slice(0, 10)},${at(48 * i).slice(0, 10)},10,$52.00,$50.00,$520.00,$500.00,$${made(i)}.00,4%,Short`));
  assert.deepEqual([lots.n, lots.trades[0].in, lots.trades[0].out, lots.trades[0].qty, lots.trades[0].dir], [40, 50, 52, 10, null]); // "Short" is the term of the tax, not the side
  const both = read(list("Stock,Trade Date,Buy Quantity,Sell Quantity,Average Buy Price,Average Sell Price,Realized P&L", 40, (i) => `ABC,${at(24 * i).slice(0, 10)},10,10,50,52,${made(i)}`)); assert.deepEqual([both.trades[0].in, both.trades[0].out, both.trades[0].qty], [50, 52, 10]);
});

test("AmiBroker: \"Ex. date\" is the exit, and \"Trade\" is the side", () => {
  const s = read(list("Symbol,Trade,Date,Price,Ex. date,Ex. Price,% chg,Profit,% Profit,Shares,Position value,Cum. Profit,# bars", 40, (i) => `ABC,${i % 4 ? "Long" : "Short"},${at(48 * i).slice(0, 10)},50.0,${at(48 * i + 24).slice(0, 10)},51.0,1.00%,${made(i)}.00,1.00%,10,500.00,0.00,2`)), t = s.trades[0];
  assert.deepEqual([s.n, t.dir, t.in, t.out, iso(t.entry).slice(0, 10), iso(t.exit).slice(0, 10)], [40, -1, 50, 51, "2024-01-02", "2024-01-03"]);
});

const DEALS = (n) => list("Deals\nDeal ID,Order ID,Symbol,Opening Direction,Closing Direction,Opening time (UTC+8),Closing Time (UTC+8),Entry price,Closing price,Closing Quantity,Commissions,Pips,Net USD,Channel,Balance USD", n, (i) => `DID${i},${i},EURUSD,${i % 2 ? "Buy,Sell" : "Sell,Buy"},${at(48 * i)}.100,${at(48 * i + 5)}.200,1.10000,1.10100,0.7 Lots,-0.11,10.0,${made(i)}.00,x,${1000 + i}`);

test("cTrader: a margin level in percent doesn't make it a list of percents", () => {
  const s = read(`${DEALS(40)}\n,,,,,,,,,,-4.40,,${all(40)}.00,,\n\nPositions\nCreated (UTC+8),Symbol,Quantity,Direction,Entry,TP,SL,Net USD\n${at(3000)},GBPUSD,0.4 Lots,Sell,1.25,1.20,1.27,—\n\nSummary\nDeposit,Withdrawal,Total net,Equity,Unr. P&L,Realised P&L,Margin,Free margin,Margin level\n900.00,0.00,900.00,911.10,1.10,10.00,11.00,900.10,8 282.70%\n\nBalance\n910.00\n`);
  assert.deepEqual([s.n, s.net], [40, all(40)]);
  assert.throws(() => parseTrades("1.5%\n-2%\n3%\n"), /percent/); // a list of percents still says so
});

test("cTrader and IG: the closing price, the levels, and a size in lots", () => {
  for (const t of read(DEALS(40)).trades) assert.deepEqual([t.in, t.out, t.qty, Math.abs(t.dir)], [1.1, 1.101, 0.7, 1]);
  const ig = read(list("TextDate,Summary,MarketName,Period,ProfitAndLoss,Transaction type,Reference,Open level,Close level,Size,Currency,PL Amount,Cash transaction,DateUtc,OpenDateUtc,CurrencyIsoCode", 40, (i) => `02/01/24,Closed position,Spot Gold ($1) converted at 0.8${i},-,EUR ${made(i)}.00,ORDER,X${i},2000,2001,+1,EUR,${made(i)}.00,false,${at(48 * i + 5).replace(" ", "T")},${at(48 * i).replace(" ", "T")},EUR`));
  assert.deepEqual([ig.n, ig.net, ig.currency], [40, all(40), "EUR"]); for (const t of ig.trades) assert.deepEqual([t.in, t.out, t.qty, t.sym], [2000, 2001, 1, "SPOT GOLD"]);
});

test("Tradervue writes the side in one letter, StrategyQuant in the program's language", () => {
  const with1 = (say) => read(list("Open Datetime,Close Datetime,Symbol,Side,Volume,Entry Price,Exit Price,Gross P&L", 40, (i) => `${at(48 * i)},${at(48 * i + 5)},ABC,${say[i % 2]},100,10,10.2,${made(i)}`)).trades.map((t) => t.dir);
  const want = Array.from({ length: 40 }, (_, i) => (i % 2 ? -1 : 1));
  for (const say of [["L", "S"], ["B", "S"], ["Comprar", "Vender"], ["Compra", "Venta"], ["Long", "Short"]]) assert.deepEqual(with1(say), want, say.join());
});

/* ---------- rows that are no closed trade ---------- */

test("IG's codes for cash in and cash out", () => {
  const ig = read(`${list("Date,MarketName,Transaction type,ProfitAndLoss", 40, (i) => `${at(24 * i)},Spot Gold,ORDER,${made(i)}`)}\n${at(2000)},Cash In,DEPO,5000\n${at(2001)},Cash Out,WITH,-3000`);
  assert.deepEqual([ig.n, ig.net], [40, all(40)]); assert.match(ig.said, /2 rows left out: deposits, withdrawals/);
});

test("an option trade that is called Credit Spread is no booking of cash", () => {
  const s = read(list("Date,Symbol,Type,Contracts,P/L", 40, (i) => `${at(24 * i)},SPY,${["Credit Spread", "Iron Condor", "Debit Spread", "Credit Put Spread"][i % 4]},1,${made(i)}`));
  assert.deepEqual([s.n, s.net], [40, all(40)]); assert.match(read(`Date,Type,P/L\n${at(0)},Credit,500\n${at(1)},Trade,5\n${at(2)},Trade,-5`).said, /1 row left out/);
});

test("FX Blue: open positions and pending orders stand in the table of the closed ones", () => {
  const head = "Type,Ticket,Symbol,Lots,Buy/sell,Open price,Close price,Open time,Close time,Profit,Swap,Commission,Net profit", closed = (i) => `Closed position,${i},EURUSD,0.1,Buy,1.1,1.2,${at(48 * i)},${at(48 * i + 5)},${made(i)},0,0,${made(i)}`;
  const s = read(`${list(head, 40, closed)}\nOpen position,90,GBPUSD,1,Buy,1.2,1.3,${at(9)},1970/01/01 00:00:00,10000,0,0,10000\nPending order,91,GBPUSD,1,Buy,1.2,0,${at(9)},1970/01/01 00:00:00,0,0,0,0\nDeposit,92,,,,,,${at(0)},${at(0)},1000,0,0,1000`);
  assert.deepEqual([s.n, s.net, iso(s.trades[0].exit).slice(0, 4)], [40, all(40), "2024"]); assert.match(s.said, /2 open trades left out\./); assert.match(s.said, /1 row left out: deposits/);
});

test("a fill that opens with its own fee as the result is no losing trade", () => {
  const head = "Account,Date/Time,Symbol,Side,Quantity,Price,Gross P/L,Fee,Net P/L", pair = (i) => `Sim,${at(48 * i)},MES,Buy,3,5000,0,1.50,-1.50\nSim,${at(48 * i + 5)},MES,Sell,3,${5000 + made(i) / 15},${made(i)},1.50,${made(i) - 1.5}`;
  const s = read(list(head, 40, pair));
  assert.equal(s.n, 40); near(s.net, all(40) - 120); assert.deepEqual([s.trades[1].entry, s.trades[1].in], [T0 + 48 * HOUR, 5000]); near(s.trades[1].pnl, made(1) - 3);
  // without a gross column too, and a close at the price of the entry costs its two fees, once
  const f = (h, side, price, gross) => `${at(h)},MES,${side},3,${price},1.50,${(gross - 1.5).toFixed(2)}`, few = read(["Date/Time,Symbol,Side,Quantity,Price,Fee,Net P/L", f(0, "Buy", 5000, 0), f(1, "Sell", 5010, 100), f(2, "Buy", 5000, 0), f(3, "Sell", 5000, 0), f(4, "Sell", 5000, 0), f(5, "Buy", 4990, 100)].join("\n"));
  assert.deepEqual(few.trades.map((t) => [Number(t.pnl.toFixed(2)), t.dir, t.in]), [[97, 1, 5000], [-3, 1, 5000], [97, -1, 5000]]);
  const won = judge(list(head, 40, (i) => pair(3 * i + 1))); // only winners: too few losses to test, and not forty of them
  assert.deepEqual([won.losses, vitals(won).why], [0, "untested"]);
});

test("a fill larger than the position closes it and opens the other way with the rest", () => {
  const f = (h, side, price, qty, pnl) => `${at(h)},X,${side},${price},${qty},${pnl}`, head = "Date(UTC),Symbol,Side,Price,Quantity,Realized Profit";
  const s = read([head, f(0, "BUY", 100, 1, 0), f(1, "SELL", 110, 3, 10), f(2, "SELL", 120, 1, 0), f(3, "BUY", 100, 3, 40)].join("\n"));
  assert.deepEqual(s.trades.map((t) => [t.pnl, t.dir, t.qty, t.in, t.out, t.entry]), [[10, 1, 1, 100, 110, T0], [40, -1, 3, (2 * 110 + 120) / 3, 100, T0 + HOUR]]);
  const flip = read([head, f(0, "BUY", 100, 1, 0), f(1, "SELL", 110, 2, 10), f(2, "BUY", 100, 2, 10), f(3, "SELL", 105, 2, 5), f(4, "BUY", 100, 1, 5), f(5, "BUY", 100, 1, 0), f(6, "SELL", 100, 1, 0)].join("\n"));
  assert.doesNotMatch(flip.said, /before the file starts/); assert.ok(flip.trades.every((t) => t.entry !== null && t.qty === 1));
});

/* ---------- several lists, several currencies ---------- */

test("profits in several currencies are never added up", () => {
  const two = list("Date,Symbol,Currency,Realized P/L", 80, (i) => (i < 45 ? `${at(24 * i)},ABC,USD,${-made(i)}` : `${at(24 * i)},7203,JPY,${100 * Math.abs(made(i))}`)), s = read(two);
  assert.deepEqual([s.n, s.net, s.currency], [45, -all(45), "USD"]); assert.match(s.said, /The file holds profits in USD \(45\), JPY \(35\)\. They can't be added up, so only the USD trades were read\./);
  assert.equal(vitals(judge(two)).state, "dead"); // dollars and yen as one number made it ALIVE
  const one = read(list("Date,Symbol,Currency,Realized P/L", 40, (i) => `${at(24 * i)},ABC,EUR,${made(i)}`)); assert.deepEqual([one.n, one.currency], [40, "EUR"]); assert.doesNotMatch(one.said, /added up/);
  // a dollar and its stablecoins are one, and coins under Currency are markets when the file has no other column for them
  assert.equal(read(list("Date,Symbol,Currency,Realized P/L", 40, (i) => `${at(24 * i)},BTC,${i % 2 ? "USDT" : "USDC"},${made(i)}`)).n, 40);
  assert.equal(read(list("Date,Currency,Realized P/L", 40, (i) => `${at(24 * i)},${i % 2 ? "BTC" : "ETH"},${made(i)}`)).n, 40);
});

test("a second list with other columns is named, not lost in silence", () => {
  const old = list("Trade #,Type,Signal,Date/Time,Price USD,Contracts,Profit USD,Cum. Profit USD", 40, (i) => `${i + 1},Entry Long,L,${at(48 * i)},100,1,,\n${i + 1},Exit Long,X,${at(48 * i + 5)},101,1,${made(i)},${all(i + 1)}`), now = list("Date,Symbol,P&L,Note", 30, (i) => `${at(24 * i)},ABC,${made(i)},x`);
  for (const [text, n, rest] of [[`${old}\n${now}`, 40, 30], [`${now}\n${old}`, 30, 80]]) { const s = read(text); assert.equal(s.n, n); assert.match(s.said, new RegExp(`The file holds several lists with different columns\\. Only the first was read, and ${rest} rows of the others left out\\.`)); }
  assert.doesNotMatch(read(now).said, /several lists/);
});

test("the same export twice in one file is read once, and two equal rows of one list are both read", () => {
  const head = "Close time,Symbol,Profit", one = list(head, 40, (i) => `${at(24 * i)},ABC,${made(i)}`), s = read(`${one}\n${one}`);
  assert.deepEqual([s.n, s.net], [40, all(40)]); assert.match(s.said, /40 rows left out, because they stand in the file twice\./);
  const more = read(`${one}\n${list(head, 40, (i) => `${at(24 * (i + 30))},ABC,${made(i + 30)}`)}`); assert.deepEqual([more.n, more.net], [70, all(70)]); assert.match(more.said, /10 rows left out/); // dates that overlap
  assert.equal(read(`${one}\n${at(24 * 39)},ABC,${made(39)}`).n, 41); // no second header: two orders can be alike
});

test("a file of many small lists is read in a time that grows with its length", () => {
  const small = (n) => Array.from({ length: n }, (_, i) => `Orders\nTime,Symbol,Type,Profit${i % 2}\n2024-01-01,X,buy,5`).join("\n"), took = (n) => { const text = small(n), t = performance.now(); parseTrades(text); return performance.now() - t; };
  took(500); const few = Math.min(took(2000), took(2000)), many = Math.min(took(16000), took(16000));
  assert.ok(many < 20 * few, `${many.toFixed(0)} ms for eight times what took ${few.toFixed(0)} ms`); // with the square of its length it is up to 64 times
});

/* ---------- numbers, signs and dates ---------- */

test("an amount with an exponent, and dollars with a country in front", () => {
  const tiny = read(list("Date,Symbol,PnL", 40, (i) => `${at(24 * i)},SHIB,${i % 3 ? "1.2e-05" : "-1.1999999999999998e-05"}`)); assert.equal(tiny.n, 40); near(tiny.net, 26 * 1.2e-5 - 14 * 1.2e-5, 1e-12);
  for (const [mark, code] of [["A$", "AUD"], ["US$", "USD"], ["C$", "CAD"], ["NZ$", "NZD"], ["HK$", "HKD"], ["S$", "SGD"], ["R$", "BRL"], ["$", "USD"]]) { const s = read(list("Date,PnL", 40, (i) => `${at(24 * i)},${made(i) < 0 ? "-" : ""}${mark}${Math.abs(made(i))}.50`)); assert.deepEqual([s.n, s.currency, s.trades[0].pnl], [40, code, -25.5], mark); }
});

test("a loss without a minus sign is a loss when the file calls it one", () => {
  const s = read(list("Close Time,Symbol,Result,P&L", 40, (i) => `${at(24 * i)},ABC,${made(i) > 0 ? "Win" : "Loss"},${Math.abs(made(i))}`));
  assert.deepEqual([s.n, s.net], [40, all(40)]); assert.match(s.said, /The amounts have no minus sign, so 14 rows that the column Result calls a loss got one\./);
  assert.doesNotMatch(read(list("Close Time,Symbol,Result,P&L", 40, (i) => `${at(24 * i)},ABC,${made(i) > 0 ? "Win" : "Loss"},${made(i)}`)).said, /minus sign/);
});

test("a year in two digits is one that has been", () => {
  const s = read("Date,P&L\n9/22/86,5\n5/29/24,-3\n12/31/99,2\n1/5/00,4");
  assert.deepEqual(s.trades.map((t) => [new Date(t.exit).getUTCFullYear(), t.pnl]), [[1986, 5], [1999, 2], [2000, 4], [2024, -3]]);
});

test("a workbook that counts its days from 1904 has the dates of the others", async () => {
  const day = (Date.UTC(2023, 0, 2) - Date.UTC(1899, 11, 30)) / 864e5, book = (old) => zip({ "xl/workbook.xml": `<workbook><workbookPr${old ? ' date1904="1"' : ""}/><sheets><sheet name="Trades" sheetId="1" r:id="r1"/></sheets></workbook>`, "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData><row r="1">${["Close time", "Size", "Profit"].map((w, i) => `<c r="${"ABC"[i]}1" t="inlineStr"><is><t>${w}</t></is></c>`).join("")}</row>${Array.from({ length: 9 }, (_, i) => `<row r="${i + 2}"><c r="A${i + 2}"><v>${day + i - (old ? 1462 : 0)}</v></c><c r="B${i + 2}"><v>20000</v></c><c r="C${i + 2}"><v>${made(i)}</v></c></row>`).join("")}</sheetData></worksheet>` });
  for (const old of [false, true]) { const s = await readBytes(book(old)); assert.deepEqual([iso(s.trades[0].exit).slice(0, 10), s.trades[0].qty, s.trades.length], ["2023-01-02", 20000, 9]); }
});
/** Files in a zip that isn't packed, which is enough for a workbook. */
function zip(files) {
  const parts = [], index = []; let from = 0;
  for (const [name, text] of Object.entries(files)) { const n = Buffer.from(name), data = Buffer.from(text), h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(from, 42); parts.push(h, n, data); index.push(c, n); from += 30 + n.length + data.length; }
  const end = Buffer.alloc(22), size = index.reduce((t, b) => t + b.length, 0); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(from, 16);
  return new Uint8Array(Buffer.concat([...parts, ...index, end]));
}

/* ---------- which market ---------- */

test("only what names a contract comes off a symbol: US 500 and US 30 are two markets", () => {
  const sym = (x) => parseTrades(`Symbol,P&L\n"${x}",5\n"${x}",-5`).trades[0].sym;
  for (const [x, want] of [["US 500", "US 500"], ["US 30", "US 30"], ["Spot Gold", "SPOT GOLD"], ["Spot Silver", "SPOT SILVER"], ["Germany 40 Cash (€1)", "GERMANY 40 CASH"], ["Fund One", "FUND ONE"], ["ES 03-26", "ES"], ["NQ SEP26", "NQ"], ["ESH6", "ES"], ["CME_MINI:ES1!", "ES"], ["MNQH26 (20260320)", "MNQ"], ["SPY 240119C00500000", "SPY"], ["ABC 01/17/2025 50.00 C", "ABC"], ["ABC US Equity", "ABC"], ["BTC/USDT", "BTC/USDT"]]) assert.equal(sym(x), want, x);
  assert.match(judge(bought(40, (i) => (i % 2 ? "US 500" : "US 30"))).warnings.join(" "), /The file holds 20 US 30 and 20 US 500 trades|The file holds 20 US 500 and 20 US 30 trades/);
});

test("eToro writes the market into its Action, and stocks that close together are not one trade", () => {
  const names = ["Acme", "Boreal Motors, Inc.", "Coin", "Fund One", "Fund Two"], s = read(list("Position ID,Action,Amount,Units,Open Date,Close Date,Leverage,Profit,Open Rate,Close Rate", 60, (i) => `${i},"Buy ${names[i % 5]}",100,2,${at(100 * Math.floor(i / 5))},${at(100 * Math.floor(i / 5) + 30)},1,${made(i)},50,51`));
  assert.deepEqual([...new Set(s.trades.map((t) => t.sym))].sort(), names.map((w) => w.toUpperCase()).sort()); assert.ok(s.trades.every((t) => t.dir === 1));
  assert.equal(killSheet(s, { line: null, size: "money" }).trades, 60);
});

/* ---------- the market's own move, and why it is still in the result ---------- */

test("when the market's own move can't be taken out, the sheet names the true reason", () => {
  const why = (text) => { const s = judge(text), w = told(s); assert.ok(w.length < 2); return [!!s.market, w[0]?.replace(/ If you only bought.*$/, "") ?? null]; };
  assert.deepEqual(why(bought(60, () => "ABC")), [true, null]);
  // every price and time is there, but each stock was traded once: nothing shows its pace
  assert.deepEqual(why(bought(60, (i) => `S${i}`)), [false, "60 trades are in markets with fewer than five trades, so the market's own move can't be seen there."]);
  // one stock has enough trades, and the comparison holds only those
  assert.deepEqual(why(bought(60, (i) => (i < 12 ? "ABC" : `S${i}`))), [true, "48 trades are in markets with fewer than five trades, so the market's own move can't be seen there."]);
  assert.deepEqual(why(bought(60, (i) => (i < 56 ? "ABC" : `S${i}`))), [true, null]);
  // both sides about as often: a rise helps and hurts it
  assert.deepEqual(why(bought(60, (i) => `S${i}`, (i) => (i % 2 ? "Buy" : "Sell"))), [false, null]);
  const without = (cut) => why(bought(60, () => "ABC").split("\n").map((l) => l.split(",").filter((_, i) => !cut.includes(i)).join(",")).join("\n"))[1];
  assert.equal(without([1]), "The sheet didn't find the side of every trade in the file, so it can't take the market's own move out.");
  assert.equal(without([6]), "The sheet didn't find the size of every trade in the file, so it can't take the market's own move out.");
  assert.equal(without([1, 6]), "The sheet didn't find the side and the size of every trade in the file, so it can't take the market's own move out.");
  assert.equal(without([4, 5]), "The sheet didn't find the entry and exit prices of every trade in the file, so it can't take the market's own move out.");
  assert.equal(without([2]), "The sheet didn't find the entry and exit times of every trade in the file, so it can't take the market's own move out.");
  assert.equal(without([2, 4, 5]), "The sheet didn't find the entry and exit prices and times of every trade in the file, so it can't take the market's own move out.");
  // no side anywhere, and one price is missing too: that one is not the reason
  assert.equal(why(bought(60, () => "ABC").split("\n").map((l, i) => l.split(",").map((x, k) => (i === 9 && k === 4 ? "" : x)).filter((_, k) => k !== 1).join(",")).join("\n"))[1], "The sheet didn't find the side of every trade in the file, so it can't take the market's own move out.");
  // a part of them
  assert.deepEqual(why(bought(60, () => "ABC").split("\n").map((l, i) => (i > 40 ? l.replace(/,100,[\d.]+,10,/, ",,,10,") : l)).join("\n")), [true, "The sheet didn't find the entry and exit prices of 20 trades in the file, so it can't take the market's own move out of them."]);
  assert.match(why(bought(60, () => "ABC").replace(/^(ABC,Buy),([^,]+),([^,]+),/gm, "$1,$3,$2,"))[1], /^60 trades close before they open, by the times in the file/);
  assert.equal(why(bought(60, () => "ABC").replace(/,100,[\d.]+,10,/g, ",100,100,10,"))[1], "The prices in the file don't move, so the market's own move can't be taken out.");
});

test("the premiums of many option contracts are no price of one market", () => {
  const strike = (i) => `SPY 24${String(1 + (i % 9)).padStart(2, "0")}19C00${400 + i}000`, premium = (n, name) => list("Symbol,Side,Entry time,Exit time,Entry price,Exit price,Quantity,P&L", n, (i) => { const a = 1 + ((i * 7) % 8); return `${name(i)},Buy,${at(48 * i)},${at(48 * i + 24)},${a},${(a + made(i) / 100).toFixed(2)},1,${made(i)}`; });
  const s = judge(premium(80, strike)), v = vitals(s);
  assert.deepEqual([s.market, v.state, s.symbols], [null, "alive", null]); assert.match(told(s)[0], /^Options have a price for each strike, so the market's own move can't be taken out\. If/);
  for (const name of [(i) => `ABC 1/19/24 ${500 + i} C`, (i) => `BTC-27DEC24-${50000 + 1000 * i}-C`, (i) => `NIFTY24JAN${21500 + 50 * i}CE`]) assert.match(told(judge(premium(80, name)))[0] ?? "", /^Options have a price/, name(1));
  const mixed = judge(premium(80, (i) => (i < 50 ? "SPY" : strike(i)))); assert.equal(mixed.market.seen, 50); assert.match(told(mixed)[0], /^30 trades are in options\. Those have a price for each strike/);
});

test("the average money in a trade is that of the trades it was added up from", () => {
  const s = judge(bought(100, (i) => (i < 25 ? "ABC" : `S${i}`))); // each trade is 10 shares at 100
  near(s.market.value, 1000); near(s.cost.percent, s.cost.profit / 1000, 1e-12);
});

test("a buyer is never told that a fall helped", () => {
  const wild = { mu: -0.35 / 252, sd: 1.1 / Math.sqrt(252), years: 4, hold: 4, gap: 4 }; let k = 0, s, v;
  do { s = killSheet(history(wild, random(++k)), { line: null, size: "money" }); v = vitals(s); } while (k < 4000 && !(v.by === "market" && s.market.move < 0));
  assert.ok(s.market.move < 0 && s.market.gift > 0, `found in ${k}`);
  assert.match(whyWords(s, v), /^On average its market moved its way\. Take that out, and luck does this well /); assert.match(killLines(s, v)[0] ?? "", /^On average its market moved its way/);
});

/* ---------- the count, and what can't be tested ---------- */

test("each row of somebody else's table is one version, also with a column named count or version", () => {
  const grid = (head, row) => countTries(list(head, 25, row));
  assert.deepEqual([grid("fast,slow,mean,std,count", (i) => `${i},50,1.2,0.4,92`).tries, grid("version,fast,slow,sharpe", (i) => `v2,${i},50,1.1`).tries], [25, 25]);
  const own = countTries("time,idea,version,count\n,a,one,3\n,a,one,3\n,b,two,\n"); assert.deepEqual([own.tries, own.ideas, own.again], [4, 2, 1]);
});

test("amounts that no account has can't be tested, and never say NaN", () => {
  for (const by of [1e90, 1e110, 1e-110]) { const x = Float64Array.from({ length: 60 }, (_, i) => made(i) * by), q = luck(x); assert.ok(q.p === null || (q.p > 0 && q.p < 1), String(by)); }
  assert.equal(luck(Float64Array.from({ length: 60 }, (_, i) => made(i) * 1e110)).why, "size");
  const huge = killSheet({ source: "other", currency: null, warnings: [], capital: null, trades: Array.from({ length: 60 }, (_, i) => ({ pnl: made(i) * 1e110, exit: null, entry: null, qty: null, in: null, out: null, dir: null })) }, { line: null, size: "money" }), v = vitals(huge);
  assert.equal(v.state, "doubt"); assert.equal(whyWords(huge, v), "The amounts are too large or too small to test.");
  assert.throws(() => parseTrades(list("PnL", 40, (i) => `${i % 3 ? "" : "-"}1${"0".repeat(110)}`)), KillSheetError);
});

test("too few winners after a cost: the sentence has the number that is left", () => {
  const s = judge(["P&L", ...Array(40).fill("1.00"), ...Array(4).fill("500.00"), ...Array(10).fill("-20.00")].join("\n")), v = vitals(s, { cost: 2 });
  assert.equal(whyWords(s, v, { cost: 2 }), "Too few winning trades to tell from luck: 4 with that cost, and the test needs 5.");
  assert.equal(whyWords(s, { ...v }, { cost: 2, market: true }), "Too few winning trades to tell from luck: 4 with that cost and without the market's own move, and the test needs 5.");
});
