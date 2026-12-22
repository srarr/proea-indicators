#!/usr/bin/env node
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node overlap/test-finder.mjs
//
// Checks the two TradingView scripts that carry the overlap engine: duplicate-indicator-finder.pine and
// rsi-50-is-ema-27.pine. toJs() below turns the Pine file into JavaScript line by line, so this runs the counting, the
// score and the table text as they stand in the file, on the same bars as overlap.mjs. It is a small translator for these
// two files, not a Pine compiler: it knows nothing of how TradingView draws a table. The answers of the 21 signals come
// from signals.mjs; the Pine expressions that make them are pinned word for word in EXPRESSIONS.
// Node 20+, no dependencies, no network.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { IDS, SIGNALS, answers, ema, rsi } from "./signals.mjs";
import { REPEATS_FROM, WARMUP, addEffect, allAgree, closestPair, dropFirst, measure, random, repeats, votes, walk } from "./overlap.mjs";
import { fedCharts } from "./build.mjs";

const read = (name) => readFileSync(new URL(`../indicators/${name}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const FINDER = read("duplicate-indicator-finder/duplicate-indicator-finder.pine");
const PROOF = read("rsi-50-is-ema-27/rsi-50-is-ema-27.pine");
const README = read("duplicate-indicator-finder/README.md");
const label = (id) => SIGNALS.find((s) => s.id === id).label;

// ── Pine to JavaScript, line by line ─────────────────────────────────────────────────────────────────────────────

/** Runs fn on the parts of a line that are not inside double quotes. */
const outsideText = (line, fn) => line.split(/("(?:[^"\\]|\\.)*")/).map((part, i) => (i % 2 ? part : fn(part))).join("");
const expression = (line) => outsideText(line, (part) => part
  .replace(/\bnot /g, "!").replace(/\band\b/g, "&&").replace(/\bor\b/g, "||").replace(/\bna\b(?!\()/g, "NaN")
  .replace(/==/g, "===").replace(/!=/g, "!==").replace(/array\.new<\w+>\(/g, "array.make(").replace(/\bfloat\(/g, "Number("));
const TYPE = "(?:int|float|bool|string|table|array<\\w+>)";

/** The body of a function that runs one bar. Variables declared with `var` go to `kept`, which outlives the bar. */
export function toJs(pine) {
  const out = [];
  const kept = [];
  const open = []; // indentation of every block still open; a function's last line is its result
  const close = (depth) => { while (open.length && open.at(-1).depth >= depth) { if (open.pop().result) out[out.length - 1] = `return ${out.at(-1)}`; out.push("}"); } };
  for (const raw of pine.split("\n")) {
    const line = outsideText(raw, (part) => part.replace(/\/\/.*/, "")).trimEnd();
    if (!line.trim() || raw.trim().startsWith("//")) continue;
    const depth = line.length - line.trimStart().length;
    close(depth);
    const code = expression(line.trim());
    let m;
    if ((m = code.match(/^(\w+)\((.*)\) =>$/))) {
      out.push(`const ${m[1]} = (${m[2].replace(new RegExp(`${TYPE} `, "g"), "")}) => {`);
      open.push({ depth, result: true });
    } else if ((m = code.match(/^(else if|if) (.+)$/))) { out.push(`${m[1]} (${m[2]}) {`); open.push({ depth }); }
    else if (code === "else") { out.push("else {"); open.push({ depth }); }
    else if ((m = code.match(/^for (\w+) = (.+) to (.+)$/))) { out.push(`for (const ${m[1]} of span(${m[2]}, ${m[3]})) {`); open.push({ depth }); }
    else if ((m = code.match(new RegExp(`^var ${TYPE}\\s+(\\w+)\\s*= (.+)$`)))) { kept.push(m[1]); out.push(`if (barstate.isfirst) ${m[1]} = ${named(m[2])};`); }
    else if ((m = code.match(new RegExp(`^${TYPE}\\s+(\\w+)\\s*= (.+)$`)))) out.push(`let ${m[1]} = ${named(m[2])};`);
    else out.push(named(code).replace(/^(\w+)\s*:= /, "$1 = "));
  }
  close(0);
  return { body: out.join("\n"), kept };
}
// f(a, text_color = b) becomes f(a, { text_color: b }): a named argument is display only here.
const named = (code) => {
  const at = code.search(/, \w+ = /);
  return at < 0 || !/^(?:table|plot|bgcolor|indicator)/.test(code) ? code
    : `${code.slice(0, at)}, "named arguments left out")`;
};

/** A Pine array: reading or writing outside it is an error, as on TradingView. */
class PineArray {
  constructor(items) { this.items = items; }
  at(i) { if (!(i >= 0 && i < this.items.length)) throw new Error(`Index ${i} is out of bounds, array size is ${this.items.length}`); return i; }
  get(i) { return this.items[this.at(i)]; }
  set(i, value) { this.items[this.at(i)] = value; }
  push(value) { this.items.push(value); }
  size() { return this.items.length; }
  includes(value) { return this.items.includes(value); }
  indexof(value) { return this.items.indexOf(value); }
}
const library = {
  array: { make: (n = 0, value = NaN) => new PineArray(new Array(n).fill(value)), from: (...items) => new PineArray(items) },
  // `for i = a to b` counts down when a is above b, as Pine does.
  span: function* (a, b) { for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) yield i; },
  na: (v) => Number.isNaN(v),
  int: Math.trunc,
  math: { ...Object.fromEntries(["min", "max", "pow", "sqrt"].map((k) => [k, Math[k]])), round: (v, digits = 0) => Math.round(v * 10 ** digits) / 10 ** digits },
  str: {
    length: (s) => s.length, substring: (s, a, b) => s.slice(a, b),
    tostring: (v, format = "#") => (format === "#,###" ? v.toLocaleString("en-US") : v.toFixed(format.split(".")[1]?.length ?? 0)),
    format_time: (t) => new Date(t).toISOString().slice(0, 10),
  },
  position: {}, indicator: () => {}, plot: () => {}, bgcolor: () => {}, color: { new: () => {} }, chart: {},
};

/**
 * Runs a translated script over a chart. `lookup(i)` gives the names that hold a value of bar i. The last bar is drawn
 * the way TradingView does it with the market open: once while it forms, then once more when it closes.
 */
function play(pine, bars, lookup, probe = "null") {
  const { body, kept } = toJs(pine);
  const rows = [];
  const scope = {
    ...library, syminfo: { mintick: 0.01, timezone: "UTC" },
    table: { new: () => ({}), clear: () => { rows.length = 0; }, cell: (_, column, row, text) => { rows[row] = text; } },
  };
  const names = [...Object.keys(scope), ...Object.keys(lookup(0))];
  const script = new Function(...names.filter((k) => !kept.includes(k)), "clock", `let ${kept.join(", ")};
    return (bar) => { let { ${[...Object.keys(lookup(0)), "barstate", "bar_index", "time"].join(", ")} } = clock(bar);\n${body}\nreturn ${probe}; };`);
  const last = bars.close.length - 1;
  let state = {};
  const bar = script(...names.filter((k) => !kept.includes(k)).map((k) => scope[k]), () => state);
  let result;
  for (let i = 0; i <= last; i++) for (const closed of i === last ? [false, true] : [true]) {
    state = { ...lookup(i), bar_index: i, time: Date.UTC(1990, 0, 1) + i * 864e5, barstate: { isfirst: i === 0, isconfirmed: closed, islast: i === last } };
    result = bar(i);
    if (i === last && closed) return { rows: rows.slice(), result };
  }
}

// ── The finder ───────────────────────────────────────────────────────────────────────────────────────────────────

const NAMES = FINDER.match(/array<string> names = array\.from\((.+), f_short\(name1\)/)[1].match(/"[^"]+"/g).map((s) => s.slice(1, -1));
const SWITCHES = [...FINDER.matchAll(/^bool (on\w+)\s+= input\.bool\((true|false), "([^"]+)", tooltip = "([^"]+)", group = \w+\)$/gm)]
  .map(([, name, on, title, rule]) => ({ name, on: on === "true", title, rule }));
const EXPRESSIONS = {
  rsi: "f_above(rsi14, 50)", stoch: "f_above(close, mid14)", cci: "f_above(hlc3, typical)", pctb: "f_above(close, sma20)",
  macd0: "f_above(macdLine, 0)", macdsig: "f_above(macdLine, macdSignal)", mom: "f_above(close, close[10])", ao: "f_above(ao5, ao34)",
  supertrend: "f_above(0, stDir)", kijun: "f_above(close, mid26)", di: "f_above(diPlus, diMinus)", psar: "f_above(close, psar)",
  ha: "f_above(ohlc4, haOpen)", mcginley: "f_above(close, mg)", ema20: "f_above(close, ema20)", ema50: "f_above(close, ema50)",
  sma200: "f_above(close, sma200)", ema9x21: "f_above(ema9, ema21)", ema20x50: "f_above(ema20, ema50)", adx25: "adxYes", bbw: "f_above(bbWidth, bbMean)",
};
// From "Yes (1), no (0)" to the end of the file, without the one line that asks TradingView for the 21 answers.
const PART = FINDER.slice(FINDER.indexOf("// ── Yes (1), no (0)")).replace(/^int adxYes.+\narray<int> answers = array\.from\(.+?, f_own\(/m, "array<int> answers = array.from(...signals, f_own(");
const CONSTANTS = FINDER.match(/^(?:int|float) [A-Z]+\s+= [\d.]+/gm).join("\n");
const cache = new WeakMap();
const signalsOf = (bars) => { if (!cache.has(bars)) cache.set(bars, answers(bars)); return cache.get(bars); };

/** The finder's table on one chart. own: up to four { rule, line, level, name } for the slots. */
function finder(bars, ids, { add = null, own = [] } = {}) {
  const states = signalsOf(bars);
  const fixed = { addIn: add ? label(add) : "Nothing", posIn: "Top right", sizeIn: "Normal" };
  for (const s of SWITCHES) fixed[s.name] = ids.includes(IDS[SWITCHES.indexOf(s)]);
  for (let k = 1; k <= 4; k++) { fixed[`rule${k}`] = own[k - 1]?.rule ?? "Off"; fixed[`name${k}`] = own[k - 1]?.name ?? `My indicator ${k}`; fixed[`lvl${k}`] = own[k - 1]?.level ?? 50; }
  const at = (i) => ({ ...fixed, close: bars.close[i], signals: IDS.map((id) => states[id][i]),
    ...Object.fromEntries([1, 2, 3, 4].map((k) => [`src${k}`, own[k - 1] ? own[k - 1].line[i] : bars.close[i]])) });
  const probe = "n >= 1 && n <= MOST && bars > 0 ? { votes: f_votes(n, -1), after: picked.size() > n ? f_votes(n + 1, -1) : null, bars } : null";
  const { rows, result } = play(`${CONSTANTS}\n${PART}`, bars, at, probe);
  return { rows, text: rows.join("\n"), ...result };
}

test("the 21 switches carry the engine's labels and rules, in its order; RSI, MACD above 0 and Stochastic are on", () => {
  assert.deepEqual(SWITCHES.map(({ title, rule }) => ({ title, rule })), SIGNALS.map((s) => ({ title: s.label, rule: s.rule })));
  assert.deepEqual(NAMES, SIGNALS.map((s) => s.label));
  assert.deepEqual(SWITCHES.filter((s) => s.on).map((s) => s.title), ["RSI", "Stochastic", "MACD above 0"]);
  const options = FINDER.match(/"If I add", options = \[(.+?)\]/)[1].match(/"[^"]+"/g).map((s) => s.slice(1, -1));
  assert.deepEqual(options, ["Nothing", ...NAMES]);
  const order = FINDER.match(/array<bool> switches = array\.from\((.+), rule1/)[1].split(", ");
  assert.deepEqual(order, SWITCHES.map((s) => s.name));
  assert.deepEqual(Object.keys(EXPRESSIONS), IDS);
  assert.ok(FINDER.includes(`array.from(${Object.values(EXPRESSIONS).join(", ")}, f_own(rule1, src1, lvl1)`), "the 21 answers, in the engine's order");
  assert.ok(FINDER.includes(`int WARMUP = ${WARMUP} `));
  assert.ok(FINDER.includes(`float REPEATS = ${REPEATS_FROM} `));
});

test("the same bars give the same votes, pair, drop, share and warning as overlap.mjs", (t) => {
  const next = random(20261222, 3);
  let worst = 0;
  let cases = 0;
  for (const bars of [walk(5), walk(61), ...fedCharts().slice(0, 2)]) {
    const table = measure([bars]);
    for (let k = 0; k < 15; k++) {
      const size = 1 + Math.floor(next() * 12);
      const order = IDS.map((id) => [next(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
      const ids = IDS.filter((id) => order.slice(0, size).includes(id));
      const add = order[size];
      const got = finder(bars, ids, { add });
      const name = `${ids.join(" ")} + ${add}`;
      worst = Math.max(worst, Math.abs(got.votes - votes(ids, table)), Math.abs(got.after - votes([...ids, add], table)));
      assert.ok(worst < 0.01, `${name}: ${got.votes}`);
      assert.equal(got.bars, table.bars);
      const count = votes(ids, table).toFixed(1);
      assert.equal(got.rows[0], `${size} indicator${size === 1 ? "" : "s"}, about ${count} vote${count === "1.0" ? "" : "s"}`);
      if (size > 2) {
        const pair = closestPair(ids, table);
        assert.ok(got.text.includes(`Closest pair: the same on ${Math.round(100 * pair.agree)}% of bars\n${label(pair.a)} and ${label(pair.b)}\n`), name);
        const drop = dropFirst(ids, table);
        assert.ok(got.text.includes(repeats(ids, table) ? `Drop first: ${label(drop.id)}\nThe other ${size - 1} hold about ${drop.votes.toFixed(1)} vote` : NOTHING), name);
      }
      if (size > 1) assert.ok(got.text.includes(`${size === 2 ? "Both" : `All ${size}`} agree on ${Math.round(100 * allAgree(ids, table))}% of bars\n`), name);
      const effect = addEffect(ids, add, table);
      const [before, after] = [effect.before.toFixed(2), effect.after.toFixed(2)];
      assert.ok(got.text.includes(`If you add ${label(add)}: ${before} becomes ${after}\n`), name);
      const flat = got.text.replace(/\n/g, " ");
      if (Number(after) < Number(before)) assert.ok(flat.includes(`Adding ${label(add)} lowered it: it repeats ${label(effect.repeats)}, so your count leans harder on one opinion.`), name);
      else assert.ok(!flat.includes("lowered it") && flat.includes(label(effect.repeats)), name);
      assert.equal(got.rows.at(-1), "Overlap, not edge. A coin flip adds votes too.");
      cases++;
    }
  }
  t.diagnostic(`${cases} stacks, largest difference ${worst.toExponential(1)} votes`);
});

const NOTHING = "Nothing to drop: no two of these agree\nmuch more often than a coin would";
test("a stack in which nothing repeats has nothing to drop; one that always says the opposite is a copy", () => {
  const bars = walk(5);
  const three = finder(bars, ["rsi", "adx25", "bbw"]);
  assert.ok(three.text.includes(NOTHING) && !three.text.includes("Drop first"), three.text);
  const middle = bars.close.map((_, i) => (i < 19 ? NaN : bars.close.slice(i - 19, i + 1).reduce((a, b) => a + b) / 20));
  const mirror = finder(bars, ["pctb", "adx25"], { own: [{ rule: "It is above level X", line: middle.map((v, i) => v - bars.close[i]), level: 0 }] });
  assert.ok(mirror.text.includes("Drop first: My indicator 1") && !mirror.text.includes(NOTHING), mirror.text);
});

test("copies read 1.0, one reads 1.0, none and too many show what to do", () => {
  const bars = walk(5);
  const middle = bars.close.map((_, i) => (i < 19 ? NaN : bars.close.slice(i - 19, i + 1).reduce((a, b) => a + b) / 20));
  const copy = finder(bars, ["pctb"], { own: [{ rule: "Price above it", line: middle, name: "My average line, long name" }] });
  assert.ok(Math.abs(copy.votes - 1) < 1e-9);
  assert.equal(copy.rows[0], "2 indicators, about 1.0 vote");
  assert.equal(copy.rows[1], "Bollinger %B, My average line, lon");
  assert.ok(copy.text.includes("Both agree on 100% of bars"));
  // Ties: the first pair is the closest, the last copy goes first.
  const line = { rule: "Price above it", line: middle };
  const three = finder(bars, ["pctb"], { own: [line, line] });
  assert.equal(three.rows[0], "3 indicators, about 1.0 vote");
  assert.ok(three.text.includes("Closest pair: the same on 100% of bars\nBollinger %B and My indicator 1\nDrop first: My indicator 2\nThe other 2 hold about 1.0 vote\n"), three.text);
  // An indicator that always says the opposite is a copy too.
  const mirror = finder(bars, ["pctb"], { own: [{ rule: "It is above level X", line: middle.map((v, i) => v - bars.close[i]), level: 0 }] });
  assert.ok(Math.abs(mirror.votes - 1) < 1e-9);
  assert.ok(mirror.text.includes("Both agree on 0% of bars"));
  const one = finder(bars, ["rsi"]);
  assert.deepEqual(one.rows.slice(0, 3), ["1 indicator, about 1.0 vote", "RSI", "Tick a second indicator to compare it with."]);
  const none = finder(bars, []);
  assert.deepEqual(none.rows, ["No indicator is switched on", "Open this script's settings and tick\nthe indicators you use.", "Overlap, not edge. A coin flip adds votes too."]);
  assert.deepEqual(finder(bars, [], { add: "cci" }).rows, none.rows);
  const many = finder(bars, IDS.slice(0, 14));
  assert.deepEqual(many.rows.slice(0, 2), ["14 indicators are switched on", "The finder compares up to 12.\nSwitch off 2 in the settings."]);
  assert.match(finder(bars, IDS.slice(0, 12), { add: "bbw" }).rows[0], /^12 indicators, about/);
  assert.ok(finder(bars, ["rsi", "cci"], { add: "cci" }).text.includes("If you add CCI: it is already switched on."));
});

test("short charts, empty lines and stuck answers are said, not scored", () => {
  const bars = walk(5);
  const cut = (n) => Object.fromEntries(Object.entries(bars).map(([k, v]) => [k, v.slice(0, n)]));
  assert.ok(finder(cut(499), ["rsi", "cci"]).text.includes("This chart has 499 bars. The finder needs 500:\nthe first 400 are warm-up."));
  assert.match(finder(cut(500), ["rsi", "cci"]).text, /^2 indicators, about [\d.]+ votes?\n[^]*\n100 bars counted since 1991-02-05\n/);
  const empty = finder(bars, ["rsi"], { own: [{ rule: "Price above it", line: bars.close.map(() => NaN) }] });
  assert.ok(empty.text.includes("Only 0 closed bars have an answer from every\nindicator you switched on."));
  // The slot's line still says "close": the price is never above itself.
  const stuck = finder(bars, ["rsi", "macd0"], { own: [{ rule: "Price above it", line: bars.close }] });
  assert.ok(stuck.text.includes("One answer on every bar, so counted as\nunrelated to the rest (check its settings):\nMy indicator 3".replace("3", "1")));
  // A line with gaps: only the bars on which it has a value count, for every indicator.
  const gaps = finder(bars, ["rsi", "macd0"], { own: [{ rule: "It is above level X", line: bars.close.map((c, i) => (i % 4 ? c : NaN)), level: 100 }] });
  assert.equal(gaps.bars, 1200);
});

test("no line of the table is longer than 49 characters", () => {
  const long = { rule: "Price above it", line: walk(5).open, name: "MMMMMMMMMMMMMMMMMMMMMMMM" };
  const wide = finder(walk(5), ["ema9x21", "ema20x50", "macdsig", "bbw", "psar", "kijun", "di", "ha"], { add: "ao", own: [long, long, long, long] });
  for (const line of wide.text.split("\n")) assert.ok(line.length <= 49, `${line.length}: ${line}`);
});

// ── The proof script ─────────────────────────────────────────────────────────────────────────────────────────────

const proof = (bars, mintick = 0.01, compare = (x) => x) => {
  const close = Float64Array.from(bars.close);
  const [strength, line] = [rsi(close, 14), ema(close, 27)];
  const text = compare === round9 ? PROOF.replace("rsi > 50", "round9(rsi) > 50").replace(/= \(close - ema\) \/ syminfo\.mintick > 0/, "= round9((close - ema) / tick) > 0") : PROOF;
  assert.ok(compare !== round9 || text.split("round9(").length === 3, "both comparisons are rounded");
  return play(text, bars, (i) => ({ round9: compare, tick: mintick, close: close[i], ta: { rsi: () => strength[i], ema: () => line[i] } })).rows.join("\n");
};
const round9 = (x) => Math.round(x * 1e9) / 1e9;

test("the proof script counts every bar after 400 and finds 0 disagreements", () => {
  for (const chart of [0, 7, 14]) assert.equal(proof(walk(chart)), "Bars checked 1600, disagreements 0");
  for (const bars of fedCharts().slice(0, 2)) assert.equal(proof(bars, 0.0001), `Bars checked ${bars.close.length - 400}, disagreements 0`);
  const few = Object.fromEntries(Object.entries(walk(0)).map(([k, v]) => [k, v.slice(0, 312)]));
  assert.equal(proof(few), "This chart has 312 bars. The first 400 are warm-up: try a lower timeframe.");
  const code = PROOF.split("\n").filter((line) => line.startsWith("//@") || (line.trim() && !line.startsWith("//")));
  assert.ok(code.length <= 20, `${code.length} code lines`);
  for (const name of ["rsi-50-is-ema-27", "duplicate-indicator-finder"]) assert.ok(read(`${name}/README.md`).includes(`${code.length} lines of code`), name);
});

test("a coin priced at 0.00001: Pine's comparisons keep nine decimals, so the script compares in ticks", (t) => {
  let plain = 0;
  for (let chart = 0; chart < 20; chart++) {
    const bars = Object.fromEntries(Object.entries(walk(chart)).map(([k, v]) => [k, v.map((p) => p * 1e-7)]));
    assert.equal(proof(bars, 1e-10, round9), "Bars checked 1600, disagreements 0");
    const close = Float64Array.from(bars.close);
    const [strength, line] = [rsi(close, 14), ema(close, 27)];
    for (let i = 400; i < close.length; i++) if (round9(strength[i]) > 50 !== round9(close[i]) > round9(line[i])) plain++;
  }
  assert.ok(plain > 0);
  t.diagnostic(`close > ema without ticks: ${plain} false disagreements in 32,000 bars`);
});

// ── House rules and the README ───────────────────────────────────────────────────────────────────────────────────

test("house rules: v6, MPL-2.0, ta.* at the top level, no other symbol, no alert, no link outside // Docs lines", () => {
  for (const [name, pine] of Object.entries({ FINDER, PROOF })) {
    assert.ok(pine.startsWith("//@version=6\n// This Pine Script™ code is subject to the terms of the Mozilla Public License 2.0 at https://mozilla.org/MPL/2.0/\n// © ProEA\n"), name);
    const code = pine.split("\n").filter((line) => !line.startsWith("//"));
    for (const line of code) assert.ok(!/^\s.*\bta\./.test(line), `${name}: a ta.* call inside a block: ${line}`);
    assert.doesNotMatch(code.join("\n"), /request\.|alert|strategy|\bbuy\b|\bsell\b|win rate|proea\.app|https?:/i, name);
    const published = pine.split("\n").filter((line) => !/^\/\/ (Docs|Full desk|Full toolkit): /.test(line) && !line.includes("mozilla.org/MPL/2.0"));
    assert.equal(published.filter((line) => /https?:\/\//.test(line)).length, 0, name);
  }
});

test("the README says what is unproven, and its example is the engine's", () => {
  assert.ok(README.includes("not yet seen on a live chart by us"));
  for (const s of SIGNALS) assert.ok(README.includes(`| ${s.label} | ${s.rule} |`), s.id);
  const { stacks } = JSON.parse(readFileSync(new URL("matrix.json", import.meta.url), "utf8"));
  const five = stacks.find((s) => s.ids.join() === "rsi,stoch,cci,pctb,ema20");
  const [a, b] = [five.closest.a, five.closest.b].map(label);
  const lines = [
    `5 indicators, about ${five.votes.toFixed(1)} votes`,
    `Closest pair: the same on ${Math.round(100 * five.closest.agree)}% of bars`, `${a} and ${b}`,
    `Drop first: ${label(five.drop_first.id)}`, `The other 4 hold about ${five.drop_first.votes.toFixed(1)} votes`,
    `All 5 agree on ${Math.round(100 * five.all_agree)}% of bars`, "Overlap, not edge. A coin flip adds votes too.",
  ];
  const block = README.match(/```text\n([^]*?)```/)[1];
  assert.deepEqual(lines.filter((line) => !block.split("\n").includes(line)), []);
});
