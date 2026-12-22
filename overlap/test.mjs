#!/usr/bin/env node
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node overlap/test.mjs
//
// Checks the maths, the shipped files and the numbers written in the READMEs. Node 20+, no dependencies, no network.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { IDS, SIGNALS, aboveEma27, answers, dmi, ema, highest, lowest, rma, rsi, sma, stdev } from "./signals.mjs";
import { WALKS, WARMUP, addEffect, agree, allAgree, allStacks, closestPair, dropFirst, measure, measuredWalks, named, parseCsv, phi, random, rank, repeats, votes, walk } from "./overlap.mjs";
import { STACKS, TEN, fedCharts, fedWeekly, files } from "./build.mjs";

const HERE = new URL("./", import.meta.url);
const read = (name) => readFileSync(new URL(name, HERE), "utf8").replace(/\r\n/g, "\n");
const matrix = JSON.parse(read("matrix.json"));
const fedTable = measure(fedCharts());
const near = (got, want, within, name) => assert.ok(Math.abs(got - want) <= within, `${name}: ${got}, expected ${want} within ${within}`);
const some = (count) => Array.from({ length: count }, (_, i) => walk(i * 7));

// ── The numbers ──────────────────────────────────────────────────────────────────────────────────────────────────

test("a second, independent program got the same scores (0.03 votes, 1 point of agreement)", () => {
  // Written in Python by another author, on other random walks and on the same Fed file, 22 December 2026.
  const other = [
    [["rsi", "macd0", "stoch"], 1.68, 1.68],
    [["rsi", "stoch", "cci", "pctb"], 1.32, 1.33],
    [TEN, 1.91, 1.91],
  ];
  for (const [ids, walks, fed] of other) {
    near(votes(ids), walks, 0.03, `${ids} on walks`);
    near(votes(ids, fedTable), fed, 0.03, `${ids} on Fed bars`);
  }
  near(100 * allAgree(TEN), 57, 1, "all ten agree on walks");
  near(100 * allAgree(TEN, fedTable), 57, 1, "all ten agree on Fed bars");
  const pairs = { pctb: [90.9, 90.9], kijun: [92.7, 92.4], di: [91.1, 90.4], stoch: [86.8, 86.1] };
  for (const [id, [walks, fed]] of Object.entries(pairs)) {
    near(100 * agree("rsi", id), walks, 1, `RSI and ${id} on walks`);
    near(100 * agree("rsi", id, fedTable), fed, 1, `RSI and ${id} on Fed bars`);
  }
});

test("RSI(14) above 50 and close above EMA(27): 0 disagreements after the warm-up", () => {
  assert.deepEqual(measuredWalks().ema27, { bars: 320000, disagreements: 0 });
  assert.equal(fedTable.ema27.disagreements, 0);
  assert.ok(fedTable.ema27.bars > 13000);
  assert.deepEqual(matrix.identities[0].walks, measuredWalks().ema27);
  assert.deepEqual(matrix.identities[0].fed, fedTable.ema27);
});

test("the proof: close - EMA(2n - 1) = (n - 1) * (average gain - average loss)", () => {
  for (const bars of some(3)) {
    const close = Float64Array.from(bars.close);
    const change = close.map((c, i) => (i ? c - close[i - 1] : NaN));
    for (const n of [7, 14, 21]) {
      const gain = rma(change.map((v) => Math.max(v, 0)), n);
      const loss = rma(change.map((v) => Math.max(-v, 0)), n);
      const line = ema(close, 2 * n - 1);
      const strength = rsi(close, n);
      for (let i = 1000; i < close.length; i++) {
        near(close[i] - line[i], (n - 1) * (gain[i] - loss[i]), 1e-9, `n ${n}, bar ${i}`);
        assert.equal(strength[i] > 50, close[i] > line[i], `n ${n}, bar ${i}`);
      }
    }
  }
});

test("the limit we state: the pair does part after hundreds of bars without a price change", (t) => {
  const start = walk(2).close; // a walk that ends with RSI above 50; one that ends below 50 never parts
  const close = Float64Array.from([...start, ...new Array(900).fill(start.at(-1))]);
  const [a, b] = [rsi(close, 14).map((v) => (v > 50 ? 1 : 0)), aboveEma27(close)];
  const first = a.findIndex((v, i) => i >= WALKS.bars && v !== b[i]);
  assert.ok(first - WALKS.bars > 300, `parted after ${first - WALKS.bars} flat bars`);
  t.diagnostic(`parted after ${first - WALKS.bars} bars without a price change`);
});

test("the other formula rewrites hold on every bar", () => {
  for (const bars of some(3)) {
    const state = answers(bars);
    const close = Float64Array.from(bars.close);
    const [top, bottom, middle, width] = [highest(bars.high, 14), lowest(bars.low, 14), sma(close, 20), stdev(close, 20)];
    const [fast, slow] = [ema(close, 12), ema(close, 26)];
    for (let i = WARMUP; i < close.length; i++) {
      assert.equal(state.stoch[i] === 1, (100 * (close[i] - bottom[i])) / (top[i] - bottom[i]) > 50, `%K, bar ${i}`);
      assert.equal(state.stoch[i] === 1, (-100 * (top[i] - close[i])) / (top[i] - bottom[i]) > -50, `%R, bar ${i}`);
      assert.equal(state.pctb[i] === 1, (close[i] - (middle[i] - 2 * width[i])) / (4 * width[i]) > 0.5, `%B, bar ${i}`);
      assert.equal(state.macd0[i] === 1, fast[i] > slow[i], `MACD, bar ${i}`);
    }
  }
});

test("indicator maths on a price path worked out by hand", () => {
  const close = Float64Array.from([1, 2, 3, 2, 4]);
  assert.deepEqual([...sma(close, 3)].slice(2), [2, 7 / 3, 3]);
  assert.deepEqual([...ema(close, 3)].slice(2), [2, 2, 3]); // starts at the simple average, then half-way steps
  near(rsi(close, 2)[2], 100, 0, "RSI(2) after two gains");
  near(rsi(close, 2)[3], 50, 1e-12, "RSI(2) after one loss of 1"); // gain (1 + 0) / 2, loss (0 + 1) / 2
  near(rsi(close, 2)[4], 100 - 100 / (1 + 1.25 / 0.25), 1e-12, "RSI(2) after a gain of 2");
  // A chart that only rises: every direction signal says yes once it has a value, and +DI takes the whole range.
  const up = { open: [], high: [], low: [], close: [] };
  for (let i = 0; i < 600; i++) { up.open.push(100 + i); up.low.push(100 + i); up.high.push(101 + i); up.close.push(101 + i); }
  const last = answers(up);
  for (const s of SIGNALS.filter((x) => x.kind !== "filter" && x.id !== "macdsig")) assert.equal(last[s.id][599], 1, s.id);
  near(dmi(up, 14).adx[599], 100, 1e-6, "ADX of a straight line");
});

// ── The score ────────────────────────────────────────────────────────────────────────────────────────────────────

test("votes run from 1 to n; copies are one vote; unrelated answers are one each", () => {
  assert.equal(votes([]), 0);
  assert.equal(votes(["rsi"]), 1);
  assert.equal(votes(["rsi", "rsi"]), 1);
  for (const [, , ids] of STACKS) assert.ok(votes(ids) >= 1 && votes(ids) <= ids.length, ids.join(" "));
  const apart = { ids: ["a", "b", "c"], phi: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], agree: [[1, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]] };
  assert.equal(votes(["a", "b", "c"], apart), 3);
  assert.equal(phi("rsi", "stoch"), phi("stoch", "rsi"));
  assert.throws(() => votes(["rsi", "nope"]), /Unknown signal "nope"/);
});

test("the closest pair, what to drop, what to add", () => {
  assert.deepEqual(closestPair(["rsi", "stoch", "cci", "pctb"]), { a: "cci", b: "pctb", agree: matrix.agree[2][3] });
  assert.equal(closestPair(["rsi"]), null);
  assert.equal(dropFirst(["rsi"]), null);
  assert.deepEqual(dropFirst(["rsi", "adx25"]), { id: "adx25", votes: 1 });
  const drop = dropFirst(["rsi", "stoch", "cci", "pctb"]);
  for (const id of ["rsi", "stoch", "cci"]) assert.ok(votes(["rsi", "stoch", "cci", "pctb"].filter((x) => x !== id)) <= drop.votes);
  const copy = addEffect(["rsi", "macd0", "stoch"], "cci");
  assert.ok(copy.lowered && copy.after < copy.before && copy.repeats === "stoch", JSON.stringify(copy));
  assert.equal(addEffect(["rsi", "stoch"], "adx25").lowered, false);
});

test("nothing repeats: nothing to drop. One that always says the opposite is a copy", () => {
  assert.equal(repeats(["rsi", "adx25", "bbw"]), false);
  assert.equal(repeats(["rsi", "macdsig", "ema20x50"]), true);
  assert.equal(repeats(["rsi"]), false);
  const mirror = { ids: ["a", "b"], phi: [[1, -1], [-1, 1]], agree: [[1, 0], [0, 1]] };
  assert.equal(repeats(["a", "b"], mirror), true);
});

test("a coin flip always adds votes, and adds less than one when the stack holds copies", () => {
  // A coin has a correlation of 0 with everything: n * n / S becomes (n + 1) * (n + 1) / (S + 1).
  for (const [, , ids] of STACKS) {
    const [n, before] = [ids.length, votes(ids)];
    const after = (n + 1) ** 2 / (n ** 2 / before + 1);
    assert.ok(after > before && after < before + 1, `${ids.join(" ")}: ${before} becomes ${after}`);
  }
});

test("ranks count every stack of the size and none outside sizes 2 to 6", () => {
  const choose = (n, k) => (k === 0 ? 1 : (n * choose(n - 1, k - 1)) / k);
  for (const size of [2, 3, 4, 5, 6]) assert.equal(allStacks(size).length, choose(21, size));
  assert.equal(rank(["rsi"]), null);
  assert.equal(rank(TEN), null);
  const mine = rank(["rsi", "stoch", "cci", "pctb", "ema20"]);
  let more = 0;
  const own = votes(["rsi", "stoch", "cci", "pctb", "ema20"]);
  const visit = (from, ids) => {
    if (ids.length === 5) { if (votes(ids) > own + 1e-9) more++; return; }
    for (let i = from; i < IDS.length; i++) visit(i + 1, [...ids, IDS[i]]);
  };
  visit(0, []);
  assert.deepEqual([mine.stacks, mine.more], [20349, more]);
});

test("a signal that never changes its answer counts as unrelated, and is listed", () => {
  const bars = { open: [], high: [], low: [], close: [] };
  const next = random(1, 1);
  let price = 100;
  for (let i = 0; i < 900; i++) {
    const open = price;
    price = price * 1.01 + (next() - 0.5) * 2;
    bars.open.push(open); bars.close.push(price); bars.high.push(Math.max(open, price) + 0.1); bars.low.push(Math.min(open, price) - 0.1);
  }
  const table = measure([bars]);
  assert.ok(table.constant.includes("sma200"));
  assert.equal(phi("sma200", "rsi", table), 0);
  assert.ok(Number.isFinite(votes(IDS, table)));
});

// ── Price files and the command line ─────────────────────────────────────────────────────────────────────────────

const rowsOf = (bars, start = Date.UTC(2020, 0, 1)) =>
  bars.close.map((_, i) => [new Date(start + i * 864e5).toISOString().slice(0, 10), ...["open", "high", "low", "close"].map((k) => bars[k][i])]);

test("price files: TradingView, MT5, semicolons, newest first", () => {
  const rows = rowsOf(walk(3));
  const plain = parseCsv(`time,open,high,low,close,Volume\n${rows.map((r) => [...r, 5].join(",")).join("\n")}\n`);
  assert.equal(plain.close.length, WALKS.bars);
  const same = (bars) => assert.deepEqual(bars.close, plain.close);
  same(parseCsv(`<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\n${rows.map(([d, ...p]) => [d.replaceAll("-", "."), "00:00:00", ...p].join("\t")).join("\r\n")}`));
  same(parseCsv(`\uFEFFDate;Open;High;Low;Close\n${rows.map((r) => r.join(";").replaceAll(".", ",")).join("\n")}`));
  same(parseCsv(`time,open,high,low,close\n${[...rows].reverse().map((r) => r.join(",")).join("\n")}`));
  assert.deepEqual(answers(plain).rsi.slice(WARMUP), answers(walk(3)).rsi.slice(WARMUP));
  assert.throws(() => parseCsv("time,open,high\n1,2,3"), /Not found/);
  assert.throws(() => parseCsv(`time,open,high,low,close\n${rows.slice(0, 300).map((r) => r.join(",")).join("\n")}`), /300 bars.*at least 500/);
  assert.throws(() => parseCsv("time,open,high,low,close\n2020-01-01,1,2,x,1"), /Line 2 has no usable prices/);
});

test("the command line prints a card, and says no with exit code 1", () => {
  const cli = fileURLToPath(new URL("overlap.mjs", HERE));
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { encoding: "utf8" });
  const card = run("rsi", "macd0", "stoch");
  assert.match(card, /^3 indicators, about 1\.7 votes\nRSI, MACD above 0, Stochastic\n/);
  assert.match(card, /RSI and Stochastic: the same answer on 87% of bars/);
  assert.match(card, /All 3 agree +on 71% of bars/);
  assert.match(card, /Overlap, not edge\. A coin flip adds votes too\.\n$/);
  assert.match(run("rsi", "macd0", "stoch", "--add", "cci"), /It lowered the score: it repeats Stochastic/);
  assert.match(run("rsi"), /^1 indicator, about 1\.0 vote\n/);
  assert.match(run("rsi", "adx25", "bbw"), /^Drop first +nothing: no two of these agree much more often than a coin would$/m);
  assert.equal(run("--list").trim().split("\n").length, 21);
  const folder = mkdtempSync(join(tmpdir(), "overlap-"));
  try {
    const file = join(folder, "my.csv");
    writeFileSync(file, `time,open,high,low,close\n${rowsOf(walk(5)).map((r) => r.join(",")).join("\n")}\n`);
    const mine = run("rsi", "stoch", "--csv", file);
    assert.match(mine, /your file: 1,600 bars, 2021-02-04 to 2025-06-22/);
    assert.match(mine, /0 disagreements in 1,600 bars/);
    for (const unit of [1, 1000]) { // Unix times, in seconds and in milliseconds
      writeFileSync(file, `time,open,high,low,close\n${rowsOf(walk(5)).map(([d, ...p]) => [Date.parse(d) / 1000 * unit, ...p].join(",")).join("\n")}\n`);
      assert.match(run("rsi", "stoch", "--csv", file), /your file: 1,600 bars, 2021-02-04 00:00 UTC to 2025-06-22 00:00 UTC/);
    }
    const data = JSON.parse(run("rsi", "stoch", "--csv", file, "--json"));
    assert.equal(data.votes, votes(["rsi", "stoch"], measure([walk(5)])));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  const wrong = spawnSync(process.execPath, [cli, "rsi", "magic"], { encoding: "utf8" });
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /Unknown signal "magic"/);
});

test("plain names find their signal, and a name with two rules asks which one", () => {
  const ids = (...names) => named(names).map((s) => s.id).join(" ");
  for (const s of SIGNALS) assert.equal(ids(s.id), s.id);
  for (const s of SIGNALS) assert.equal(ids(s.label), s.id, s.label); // what the card calls it can be typed back
  for (const [names, want] of [[["adx"], "adx25"], [["ema", "20"], "ema20"], [["ema 20"], "ema20"], [["EMA20"], "ema20"], [["20 EMA"], "ema20"], [["stochastic"], "stoch"], [["RSI (14)", "MACD histogram"], "rsi macdsig"],
    [["%B"], "pctb"], [["Bollinger", "width"], "bbw"], [["rsi,", "ema", "50,", "adx"], "rsi ema50 adx25"], [["MACD(12, 26) above 0"], "macd0"], [["Close > SMA(200)"], "sma200"], [["RSI > 50 and MACD > 0"], "rsi macd0"], [["Williams %R above -50", "+DI/-DI"], "stoch di"], [["EMA 20 > 50"], "ema20x50"],
    [["EMA(20) above EMA(50)"], "ema20x50"], [["ema", "20", ">", "ema", "50"], "ema20x50"], [["9/21 EMA cross"], "ema9x21"], [["200 day SMA"], "sma200"], [["RSI+EMA20 vs macd0; cci"], "rsi ema20 macd0 cci"]]) assert.equal(ids(...names), want, names.join(" "));
  for (const s of SIGNALS) for (const words of [s.rule, s.rule.replace(/ \(the .*\)$/, "")]) assert.equal(ids(words), s.id, words); // and so can the rule that --list prints
  for (const [name, ...choices] of [["macd", "macd0", "macdsig"], ["bollinger", "pctb", "bbw"], ["ema", "ema20", "ema50"], ["ichimoku", "kijun"]]) assert.throws(() => named(name), (e) => new RegExp(`^"${name}" can be [\\s\\S]*${choices.map((c) => `^  ${c} `).join("[\\s\\S]*")}`, "m").test(e.message), name);
  // a length, a level or a side that no signal here has is never taken for the one that is here
  for (const [name, close] of [["ema 21", "ema20"], ["rsi 7", "rsi"], ["rsi above 70", "rsi"], ["rsi > 14", "rsi"], ["rsi > 0", "rsi"], ["rsi < 50", "rsi"], ["RSI crosses above 30", "rsi"], ["macd < 0", "macd0"], ["EMA20 < EMA50", "ema50"], ["ema 9 > ema 50", "ema9x21"], ["close below ema 20", "ema20"], ["200 ma", "sma200"], ["adx rising", "adx25"], ["bolinger", "bbw"], ["stoch rsi", "stoch"], ["supertend", "supertrend"], ["mcgingley", "mcginley"]]) assert.throws(() => named([name]), (e) => e.message.startsWith(`Unknown signal "${name}"`) && e.message.includes(`\n  ${close} `), name);
  for (const name of ["vwap", "atr 14", "volume above average", "constructor", "__proto__", "toString", "!!!"]) assert.throws(() => named(name), /^Error: Unknown signal "[^"]+"\.$/, name);
});

test("what a person types wrong comes back as one clear sentence and the command as it was called", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "overlap words ")), cli = fileURLToPath(new URL("overlap.mjs", import.meta.url)), root = fileURLToPath(HERE.href.replace(/overlap\/$/, ""));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const env = { ...process.env }; delete env.KILL_SHEET_AS;
  const say = (args, more = {}) => spawnSync(process.execPath, [more.cli ?? cli, ...args], { encoding: "utf8", cwd: more.cwd ?? root, env: { ...env, ...more.env } });
  writeFileSync(join(folder, "one.csv"), "time,open,high,low,close\n2020-01-01,1,2,1,2\n");
  writeFileSync(join(folder, "head.csv"), "time,open,high,low,close\n");
  writeFileSync(join(folder, "book.csv"), "PK\u0003\u0004\0\0");
  for (const [args, words] of [[["rsi", "macd"], /^"macd" can be one of these\./], [["rsi", "--csv", "none.csv"], /^There is no file none\.csv\. TradingView's Export chart data makes one/], [["rsi", "--csv", folder], /is a folder\. Give one CSV file/],
    [["rsi", "--csv", join(folder, "one.csv")], /^The file has 1 bar\. It needs/], [["rsi", "--csv", join(folder, "book.csv")], /is not a text file/], [["rsi", "--csv", join(folder, "head.csv")], /^The file has no bars\. It needs a line that names the columns/], [["rsi", "--add", "macd0, cci"], /^--add takes one signal/]]) {
    const r = say(args);
    assert.equal(r.status, 1, args.join(" "));
    assert.match(r.stderr, words);
    assert.doesNotMatch(r.stderr, /ENOENT|EISDIR|\n\s+at /);
  }
  const plainly = say(["ema 20", "stochastic", "STOCH"]).stdout;
  assert.match(plainly, /^2 indicators,[\s\S]*^Counted once {5}stochastic and stoch are one signal here\nRead as {10}ema 20: Close above EMA\(20\)$/m);
  assert.doesNotMatch(say(["ema20", "stoch"]).stdout, /Read as/);
  assert.deepEqual(JSON.parse(say(["ema 20", "stoch", "--json"]).stdout).read_as, { "ema 20": "ema20" });
  // the command to type again: from the repository, through the kill sheet's command, and from an installed skill
  assert.match(say(["-h"]).stdout, /^Usage: node overlap[\\/]overlap\.mjs rsi/m);
  assert.match(say(["magic"], { env: { KILL_SHEET_AS: "npx here overlap" } }).stderr, /^Usage: npx here overlap rsi macd0/m);
  const skill = join(folder, "finder/scripts"); for (const f of ["overlap.mjs", "signals.mjs", "matrix.json"]) cpSync(new URL(f, import.meta.url), join(skill, f));
  assert.match(say([], { cli: join(skill, "overlap.mjs"), cwd: tmpdir() }).stdout, /finder[\\/]scripts[\\/]overlap\.mjs" rsi macd0 stoch/);
});

// ── The shipped files ────────────────────────────────────────────────────────────────────────────────────────────

test("two builds write the same bytes, and they are the bytes in the repository", () => {
  const [first, second] = [files(), files()];
  assert.deepEqual(first, second);
  for (const [name, content] of Object.entries(first)) assert.ok(read(`../${name}`) === content, `${name} is old. Run: node overlap/build.mjs`);
});

test("matrix.json is whole: 21 signals, square tables, every stack adds up", () => {
  assert.deepEqual(matrix.signals, SIGNALS.map((s) => ({ ...s })));
  for (const table of [matrix.phi, matrix.agree, matrix.sets.fed.phi, matrix.sets.fed.agree]) {
    assert.equal(table.length, 21);
    table.forEach((row, i) => { assert.equal(row.length, 21); assert.equal(row[i], 1); row.forEach((v, j) => assert.equal(v, table[j][i])); });
  }
  assert.equal(matrix.stacks.length, 8);
  for (const s of matrix.stacks) near(votes(s.ids), s.votes, 1e-6, s.id);
  near(matrix.ten.picture.agree_bars / matrix.ten.picture.bars, matrix.ten.all_agree, 0.03, "the picture against the average");
  const weeks = fedWeekly("EURUSD");
  assert.ok(weeks.close.every((c, i) => c <= weeks.high[i] && c >= weeks.low[i]));
});

test("no network and no dependency: only Node's file and URL modules are imported", () => {
  for (const name of ["signals.mjs", "overlap.mjs", "build.mjs", "render.mjs"]) {
    const code = read(name);
    for (const [, from] of code.matchAll(/^import .* from "([^"]+)";$/gm)) assert.match(from, /^(node:fs|node:url|\.\/\w+\.mjs)$/, `${name} imports ${from}`);
    assert.doesNotMatch(code, /\bfetch\(|\bimport\(|\brequire\(|WebSocket|XMLHttpRequest|child_process/, name);
  }
});

test("the pictures are plain SVG with a title, a description and nothing loaded from outside", () => {
  for (const pic of ["hero", "map"]) for (const mode of ["light", "dark"]) {
    const svg = read(`../assets/overlap-${pic}-${mode}.svg`);
    assert.match(svg, /<title id="t">.+<\/title>\n<desc id="d">.+<\/desc>/);
    assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|url\(|NaN|undefined/);
    assert.equal(svg.match(/https?:\/\/[^"]+/g).join(), "http://www.w3.org/2000/svg");
  }
});

// ── The words and numbers in the READMEs ─────────────────────────────────────────────────────────────────────────

const plain = (line) => line.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|`/g, "").trim();
const shown = (value, digits) => value.toFixed(digits);
const NICKNAMES = { "%B": "pctb", MACD: "macd0", ADX: "adx25", Kijun: "kijun", Stoch: "stoch", "+DI/-DI": "di", DMI: "di" };
const idOf = (words) => {
  const names = [...SIGNALS.map((s) => [s.label, s.id]), ...Object.entries(NICKNAMES)].sort((a, b) => b[0].length - a[0].length);
  return names.find(([name]) => words.trim().endsWith(name) || words.trim().startsWith(name))?.[1];
};

/**
 * Compare the overlap numbers in a Markdown text with matrix.json. It reads
 *   - every table whose header has a column that contains "votes": the row must name a stack by its label in matrix.json;
 *     numbers with two decimals must be that stack's votes, percentages its all_agree share;
 *   - "N indicators, about X votes";
 *   - "A and B give (or gave) the same answer on N% of bars";
 *   - "N of 120 bars" and "about half of all bars".
 */
export function overlapNumbers(markdown) {
  const wrong = [];
  let checked = 0;
  const check = (ok, what) => { checked++; if (!ok) wrong.push(what); };
  let header = null;
  for (const line of markdown.split("\n")) {
    if (!line.startsWith("|")) { header = null; continue; }
    const cells = plain(line).split("|").slice(1, -1).map((c) => c.trim());
    if (!header) { header = cells; continue; }
    if (!header.some((h) => /votes/i.test(h)) || cells.every((c) => /^:?-+:?$/.test(c))) continue;
    const stack = matrix.stacks.filter((s) => cells[0].includes(s.label)).sort((a, b) => b.label.length - a.label.length)[0];
    if (!stack) { check(false, `no stack in matrix.json has this label: ${cells[0]}`); continue; }
    for (const cell of cells.slice(1)) {
      for (const [number] of cell.matchAll(/\d+\.\d+/g)) {
        const digits = number.split(".")[1].length;
        check([stack.votes, stack.fed.votes].some((v) => shown(v, digits) === number), `${cells[0]}: ${number} votes`);
      }
      for (const [, number] of cell.matchAll(/(\d+)%/g))
        check([stack.all_agree, stack.fed.all_agree].some((v) => shown(100 * v, 0) === number), `${cells[0]}: ${number}%`);
      if (/^\d+$/.test(cell)) check(Number(cell) === stack.ids.length, `${cells[0]}: ${cell} signals`);
    }
  }
  const text = markdown.split("\n").map(plain).join(" ").replace(/\s+/g, " ");
  for (const [whole, n, score] of text.matchAll(/(\d+) indicators?, about (\d+(?:\.\d+)?) votes?/g)) {
    const digits = score.split(".")[1]?.length ?? 0;
    check(matrix.stacks.some((s) => s.ids.length === Number(n) && shown(s.votes, digits) === score), whole);
  }
  for (const [whole, first, second, share] of text.matchAll(/([\w%+/\- ]{2,24}) and (?:its )?([\w%+/\- ]{2,24}?) g[ai]ve the same answer on (\d+)% of/g)) {
    const [a, b] = [idOf(first), idOf(second)];
    if (a && b) check([agree(a, b), agree(a, b, fedTable)].some((v) => shown(100 * v, 0) === share), whole);
  }
  for (const [whole, n] of text.matchAll(/(\d+) of 120 bars/g))
    check([matrix.ten.picture.agree_bars, matrix.ten.picture.coin_agree_bars].includes(Number(n)), whole);
  if (/about half of all bars/.test(text)) check(matrix.ten.all_agree > 0.45 && matrix.ten.all_agree < 0.6, "about half of all bars");
  return { checked, wrong };
}

test("every overlap number in the READMEs equals matrix.json", (t) => {
  for (const name of ["README.md", "../README.md", "../indicators/duplicate-indicator-finder/README.md"]) {
    if (!existsSync(new URL(name, HERE))) continue;
    const { checked, wrong } = overlapNumbers(read(name));
    t.diagnostic(`${name}: ${checked} numbers checked`);
    assert.deepEqual(wrong, [], name);
  }
  // The check itself must catch a wrong number.
  assert.equal(overlapNumbers("5 indicators, about 1.7 votes").wrong.length, 1);
  assert.equal(overlapNumbers("RSI and %B gave the same answer on 95% of bars.").wrong.length, 1);
  assert.equal(overlapNumbers("| Stack | Votes |\n|---|---|\n| RSI + MACD above 0 + Stochastic | 1.91 |").wrong.length, 1);
});

test("overlap/README.md prints the signal table word for word, and the numbers of its limits", () => {
  const readme = read("README.md");
  for (const s of matrix.signals) {
    const share = s.id === "rsi" ? "" : `${shown(100 * agree("rsi", s.id), 0)}%`;
    assert.ok(readme.includes(`| \`${s.id}\` | ${s.label} | ${s.rule} | ${share} |`), `row for ${s.id}`);
  }
  const { other_measures: o, ten, identities } = matrix;
  const flat = readme.replace(/\s+/g, " ");
  const measures = o.ten;
  for (const words of [
    `${shown(measures.variance_of_the_count, 1)} by the variance of the count, ${shown(measures.this_score, 1)} here, and ${shown(measures.entropy_of_the_eigenvalues, 1)} and ${shown(measures.joint_entropy_in_bits, 1)} by two entropy measures`,
    `hold about ${shown(o.overbought.votes, 1)} votes of 4`,
    `lowered the score in ${shown(100 * o.adding_one_more.share, 0)}% of ${o.adding_one_more.cases.toLocaleString("en-US")} cases`,
    `Nine copies of RSI plus ADX 25 score ${shown(o.nine_copies_of_rsi_and_adx.votes, 2)}`,
    `RSI plus a coin scores ${shown(o.rsi_and_a_coin.votes, 1)}`,
    `${shown(100 * o.five_signals_on_fed_bars.within_0_2, 0)}% of all ${o.five_signals_on_fed_bars.stacks.toLocaleString("en-US")} stacks of five score within 0.2 votes`,
    `The largest gap, ${shown(o.five_signals_on_fed_bars.largest_gap, 2)}, is`,
    `from ${shown(ten.one_chart_5_to_95.votes[0], 1)} to ${shown(ten.one_chart_5_to_95.votes[1], 1)} votes and agree on ${shown(100 * ten.one_chart_5_to_95.all_agree[0], 0)}% to ${shown(100 * ten.one_chart_5_to_95.all_agree[1], 0)}% of bars`,
    `about ${shown(identities[0].early_disagreements_per_chart, 1)} times a chart`,
    `${identities[0].walks.bars.toLocaleString("en-US")} bars of random walks and ${identities[0].fed.bars.toLocaleString("en-US")} weekly bars`,
    `${shown(100 * ten.all_agree, 0)}% of bars on the walks and ${shown(100 * ten.fed.all_agree, 0)}% on the Fed bars`,
    `The ${o.every_ten.from_signals} direction signals here make ${o.every_ten.sets.toLocaleString("en-US")} sets of ten: the middle set agrees on ${shown(100 * o.every_ten.median, 0)}% of bars, nine in ten sets agree on ${shown(100 * o.every_ten.p5, 0)}% to ${shown(100 * o.every_ten.p95, 0)}%, and about ${shown(100 * o.every_ten.agree_more_often_than_ours, 0)}% agree more often than ours. Ten unrelated answers agree on ${shown(100 * ten.if_unrelated, 1)}%.`,
    `all ten agree on ${shown(100 * o.ten_on_ten_walks.all_agree, 1)}% of bars, about 1 in ${100 * Math.round(0.01 / o.ten_on_ten_walks.all_agree)}, like the coins. On one shared walk they agree on ${shown(100 * ten.all_agree, 0)}%.`,
  ]) assert.ok(flat.includes(words), `overlap/README.md should say: ${words}`);
  const front = read("../README.md");
  const bars = identities[0].walks.bars + identities[0].fed.bars;
  for (const words of [
    `Other ways to count give the ten ${shown(measures.variance_of_the_count, 1)} to ${shown(measures.joint_entropy_in_bits, 1)}, so read ${shown(ten.votes, 2)} as "about ${shown(ten.votes, 0)}"`,
    `Our own code counted ${identities[0].walks.disagreements + identities[0].fed.disagreements} disagreements in ${bars.toLocaleString("en-US")} bars`,
  ]) assert.ok(front.includes(words), `README.md should say: ${words}`);
});
