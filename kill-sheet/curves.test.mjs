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
import { random, vitals } from "./kill-sheet.mjs";
import { KillSheetError, readBytes } from "./reader.mjs";
import { CURVE, asCurve, asPrices, curveCard, curveCatch, curveExpect, curveFall, curveJson, curveKills, curveLine, curveMarket, curveNow, curveRates, curveShare, curveSheet, curveWhy, monthsOf } from "./returns.mjs";
import { browser } from "./stand-in.mjs";
import { postLength } from "./words.mjs";

const { rates, runs } = JSON.parse(readFileSync(new URL("./curves.json", import.meta.url), "utf8")), README = readFileSync(new URL("./README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
const read = (text) => readBytes(new TextEncoder().encode(text), asCurve), iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
const says = (f, re) => assert.rejects(f, (e) => { assert.match(e.message, re); assert.ok(e instanceof KillSheetError); return true; });
/** Two thousand working days of a strategy that is out half of the time, in every shape below the same one. */
const R = random(77), T = [], X = [], M = []; for (let d = 16000, on = 0; T.length < 2000; d++) if (![0, 6].includes((d + 4) % 7)) { if (R() < 0.1) on = 1 - on; const m = 0.0004 + 0.01 * (R() + R() + R() - 1.5) * 1.6; T.push(d); M.push(m); X.push(on ? m : 0); }
const grow = (x, from = 1) => { let g = from; return x.map((v) => (g *= 1 + v)); }, table = (head, row) => `${head}\n${T.map((d, i) => row(iso(d), i)).join("\n")}\n`, end = grow(X).at(-1);
/** A made-up history of one kind, from the first seed whose months pass the luck test. */
const lucky = (name, more = {}) => { for (let k = 1; ; k++) { const [c, prices] = files(days({ ...CASES[name], ...more }, random(k))), s = curveSheet(c, { prices, paths: 200 }); if (s.luck.p !== null && s.luck.p < 0.02 && s.alive) return { c, prices, s }; } };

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

test("a list of trades in a language nobody here knows stays a list of trades, and money is never read as returns", async () => {
  const list = readFileSync(new URL("./example/aud-usd-best-of-100.csv", import.meta.url), "utf8"), ours = await read(list), foreign = list.replace(/^.*\n/, "Bem #,Wot,Dul fen hin,Sib,Pral USD,Gron,Vek USD,Vek %,Sumvek USD,Sumvek %\n").replace(/Exit (?=long|short)/g, "ut-").replace(/Entry (?=long|short)/g, "in-");
  const theirs = await read(foreign); assert.equal(theirs.curve, undefined); assert.equal(theirs.trades.length, ours.trades.length); assert.deepEqual(theirs.trades.map((t) => t.pnl), ours.trades.map((t) => t.pnl));
  // what the reader of trades refused before, it still refuses in its own words
  await says(read(table("Datum,Vek", (d, i) => `${d},${X[i] * 1e5}`)), /^No profit and loss column found/); await says(read(table("Dul,Wot,Vek", (d, i) => `${d},ut,${X[i]}`)), /^No profit and loss column found/);
  await says(read(table("date,return", (d, i) => `${d},${X[i] * 1e5}`)), /it looks like money\. Give the equity: a date and the account in each row\.$/);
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
  // prices that are only close take a little more out, and never give anything back
  const { c, prices } = lucky("close"), s = curveSheet(c, { prices, line: null }); assert.ok(s.prices.fit > 0.5 && s.prices.fit < 0.8); assert.ok(s.prices.beta > 0.9 && s.prices.beta < 1.1, `${s.prices.beta}`);
});

test("prices have to cover the time of the strategy", () => {
  const [c, p] = files(days(CASES.index, random(1))); assert.throws(() => curveSheet(c, { prices: { ...p, t: p.t.slice(500), g: p.g.slice(500) } }), /The prices run from .* and the strategy from .* Give prices for all of that time\.$/);
  assert.throws(() => curveSheet(c, { prices: { ...p, t: p.t.filter((_, i) => i < 500 || i > 700), g: p.g.filter((_, i) => i < 500 || i > 700) } }), /have a hole from/);
  assert.throws(() => asPrices("a,b\n1,2\n"), /The price file can't be read/); assert.throws(() => asPrices(table("Date,SPY_close,QQQ_close", (d, i) => `${d},${100 + (i % 7)},${200 + (i % 5)}`)), /holds several markets/);
  const yf = `Price,Adj Close,Close,High,Low,Open,Volume\nTicker,SPY,SPY,SPY,SPY,SPY,SPY\nDate,,,,,,\n${T.map((d, i) => `${iso(d)},${100 * grow(M)[i % 9]},100,101,99,100,7`).slice(0, 60).join("\n")}`; assert.match(asPrices(yf).column, /^Adj Close/);
});

test("a month is never called a trade: not in a sentence, on the picture, in the numbers or in the command", () => {
  const ours = (w) => String(w).replace(/not a list of trades|[Gg]ive the list of trades|The list of trades has it|If it trades within the day|Give the list of trades|A day is not a trade|when a trade closes|before the first live trade|Don't trade it|How much more a trade can cost, and what the best trades carried/g, "");
  const clean = (w, what) => assert.doesNotMatch(ours(w), /\btrades?\b/i, what);
  const fits = (post) => assert.ok(postLength(post.slice(0, post.lastIndexOf("\n\n"))) + 2 + 23 <= 280, post); // one post with its link, which counts as 23
  for (const [name, more] of [["half12", {}], ["often", {}], ["other", {}], ["holds", {}], ["flat", { mu: -0.001 }], ["index", { years: 2 }], ["seldom", { gap: 900 }]]) for (const asked of [{ tries: 1 }, { tries: 100, ideas: 5 }, { tries: 9000, ideas: 9000 }]) for (const bare of [false, true]) {
    const [c, prices] = files(days({ ...CASES[name], ...more }, random(12))), s = curveSheet(c, { ...(bare ? {} : { prices }), ...asked, paths: 200 }), v = vitals(s, asked), what = `${name} ${JSON.stringify(asked)}`;
    for (const w of [curveWhy(s, v, asked), curveNow(v), curveMarket(s) ?? "", curveExpect(s) ?? "", curveLine(s), curveFall(s), s.line ? curveCatch(s, s.line) + curveRates(s, s.line) : "", ...s.warnings, ...(s.alive ? curveKills(s).flat() : [])]) { clean(w, what); assert.doesNotMatch(w, /undefined|NaN|null|Infinity/, what); }
    for (const counted of [true, false]) { const card = cardSvg(s, { name: "x", counted, curve: curveCard(s, { counted }) }); clean(card, what); assert.doesNotMatch(card, /undefined|NaN/, what); const post = curveShare(s, { name: "x", home: "h", counted }); clean(post, what); fits(post); clean(JSON.stringify(curveJson(s, { counted })), what); }
    for (const w of [curveWhy(s, v, asked), post(s)]) assert.doesNotMatch(w, /ALIVE(?!:|\?)/);
  }
  function post(s) { return curveShare(s, {}); }
});

test("the kill line is a fall in percent over as many months, and it doubles as nothing else", () => {
  const { s, c, prices } = lucky("half12"), q = curveSheet(c, { prices }); assert.ok(q.line.line > 0 && q.line.line < 1); assert.equal(q.line.share, true);
  assert.match(curveLine(q), new RegExp(`^Kill line: switch it off after a fall of [\\d.]+%, less [\\d.]+% of the account for each month it lasts\\. So .* Look when a month has ended\\. It holds for the next ${q.trades} months\\.$`));
  assert.ok(s.drawdown.share); assert.ok(q.daily >= q.drawdown.backtest - 1e-9); assert.match(curveFall(q), /from month end to month end, and [\d.]+% from day to day\.$/); assert.equal(q.cost, null); assert.equal(q.best, null);
});

test("what a person unfolded stays open while the numbers change", async (t) => {
  const { c, prices } = lucky("sides12"), p = browser(t), box = () => p.root.querySelectorAll("details").filter((d) => { let n = d; while (n && !n.hidden) n = n.parentNode; return !n; }), wait = () => new Promise((r) => setTimeout(r, 200)), type = (n) => { const i = p.root.querySelector("#ks-months-tries"); i.value = n; i.fire("input"); };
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
    assert.match(bad("two.csv"), /holds 2 strategies: a1, b1\. Pick one.*Here: --column "a1"/); assert.match(run("two.csv", "--column", "a1"), /months, \+/);
    assert.match(bad("r.csv", "--live", "r.csv"), /^--live needs a list of trades, and this file holds returns\. Hold the live account to the kill line/); assert.match(bad("r.csv", "--max-loss", "5000"), /share of the account here/); assert.match(bad("p.csv"), /^These are a market's prices/);
    writeFileSync(join(at, "t.csv"), `profit\n${Array.from({ length: 40 }, (_, i) => (i % 3 ? 5 : -7)).join("\n")}\n`); assert.match(bad("t.csv", "--prices", "p.csv"), /^--prices belongs to a file of returns/);
  } finally { rmSync(at, { recursive: true, force: true }); }
});

test("no kind without an edge is called ALIVE more than 8 times in 100, and README.md says what was measured", () => {
  assert.ok(runs >= 1000); assert.deepEqual(Object.keys(rates), Object.keys(CASES));
  const pct = (v) => `${Number((100 * v).toFixed(1))}%`;
  for (const [k, q] of Object.entries(rates)) { if (!q.real) assert.ok(q.stamp <= 0.08, `${k}: ${q.stamp}`); }
  for (const k of ["flat", "index", "often", "coin", "sides", "sized", "wild", "wildCoin", "spells", "holds", "part", "near", "other"]) assert.ok(README.includes(`| ${pct(rates[k].days)} | ${pct(rates[k].stamp)} |`), `${k}: | ${pct(rates[k].days)} | ${pct(rates[k].stamp)} |`);
  // the words under the kill line: "2 to 7 in 100 strategies that still worked"
  const [low, high] = [Math.min, Math.max].map((f) => f(...Object.values(rates).filter((q) => q.real).map((q) => 100 * q.stopped))); assert.ok(Math.round(low) === 2 && Math.round(high) === 7, `${low} to ${high}`);
  for (const k of ["half", "seldom", "sides", "sized", "part"]) assert.ok(README.includes(`| ${[5, 8, 12].map((e) => pct(rates[`${k}${e}`].stamp)).join(" | ")} |`), `${k}: ${[5, 8, 12].map((e) => pct(rates[`${k}${e}`].stamp)).join(" | ")}`);
  const real = Object.values(rates).filter((q) => q.real), span = (f) => [Math.min, Math.max].map((g) => Math.round(100 * g(...real.map(f)))).join(" to ");
  for (const words of [`The highest of them was ${pct(Math.max(...Object.values(rates).filter((q) => !q.real).map((q) => q.stamp)))}.`, `from about ${Math.round(100 * rates.near.byMonth)}% down to ${pct(rates.near.stamp)}`, `Days would find more: ${span((q) => q.byDay - q.byMonth)} more in 100`, `it stopped ${span((q) => q.stopped)} in 100 strategies that still worked`, `it caught ${span((q) => q.caught)} in 100`, `hid some of it: ${span((q) => q.whileItRises)} in 100`]) assert.ok(README.includes(words), words);
  for (const k of ["index", "late", "smooth", "booked"]) assert.ok(README.includes(`| ${["byDay", "byWeek", "byMonth"].map((u) => pct(rates[k][u])).join(" | ")} |`), `${k}: ${["byDay", "byWeek", "byMonth"].map((u) => pct(rates[k][u])).join(" | ")}`);
});
