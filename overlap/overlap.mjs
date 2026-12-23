#!/usr/bin/env node
// How many separate opinions does a stack of indicators hold? Overlap, not edge: a coin flip adds votes too.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node overlap/overlap.mjs rsi macd0 stoch
//   node overlap/overlap.mjs rsi macd0 stoch --add cci
//   node overlap/overlap.mjs rsi macd0 stoch --csv my.csv      your own bars; they never leave this computer
//   node overlap/overlap.mjs --list                            the 21 signal ids and their rules
//
// Plain names work too: stochastic, "ema 20", RSI(14), adx. A name that can mean two signals gets both to choose from.
//
// Node 20+, no dependencies. This file and everything it imports makes no network call.
import { readFileSync, realpathSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { IDS, SIGNALS, aboveEma27, answers } from "./signals.mjs";

/** Bars skipped at the start of every chart, so that no answer still depends on where the chart begins. */
export const WARMUP = 400;
/** The seeded walks: zero drift, one bar moves about 1%, 60 steps inside each bar. */
export const WALKS = Object.freeze({ seed: 20261222, charts: 200, bars: 2000, steps: 60, bar_move: 0.01 });

// ── Seeded random numbers and walks ──────────────────────────────────────────────────────────────────────────────

/** sfc32, a small public-domain generator: the same seeds give the same numbers on every machine. 0 <= x < 1. */
export function random(seed, stream) {
  let a = seed | 0;
  let b = stream | 0;
  let c = 0x9e3779b9 | 0;
  let d = 1;
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 20; i++) next();
  return next;
}

/** Walk number `chart` (from 0) as { open, high, low, close }. Only + - * / and a square root, so every machine agrees. */
export function walk(chart) {
  const next = random(WALKS.seed, chart);
  const size = WALKS.bar_move * Math.sqrt(3 / WALKS.steps);
  const bars = { open: [], high: [], low: [], close: [] };
  let price = 100;
  for (let i = 0; i < WALKS.bars; i++) {
    const open = price;
    let high = price;
    let low = price;
    for (let s = 0; s < WALKS.steps; s++) {
      price *= 1 + size * (2 * next() - 1);
      if (price > high) high = price;
      if (price < low) low = price;
    }
    bars.open.push(open);
    bars.high.push(high);
    bars.low.push(low);
    bars.close.push(price);
  }
  return bars;
}

// ── Measuring a set of charts ────────────────────────────────────────────────────────────────────────────────────

const patternsOf = (states, from, to) => {
  const patterns = new Uint32Array(to - from);
  IDS.forEach((id, bit) => {
    const state = states[id];
    for (let i = from; i < to; i++) {
      if (Number.isNaN(state[i])) throw new Error(`${id} has no value on bar ${i}`);
      if (state[i] === 1) patterns[i - from] |= 1 << bit;
    }
  });
  return patterns;
};

/**
 * Compare all 21 signals on one or more charts, bar by bar after the warm-up, all bars counted together.
 * Returns a table { ids, phi, agree, yes, bars, patterns, ema27 }. A signal that gave the same answer on every bar has
 * no correlation to measure: its phi with the others is 0 and its id is listed in `constant`.
 */
export function measure(charts) {
  const patterns = new Map();
  let bars = 0;
  let differs = 0;
  for (const chart of charts) {
    const states = answers(chart);
    const twin = aboveEma27(Float64Array.from(chart.close));
    const length = chart.close.length;
    for (const p of patternsOf(states, WARMUP, length)) patterns.set(p, (patterns.get(p) ?? 0) + 1);
    for (let i = WARMUP; i < length; i++) if (states.rsi[i] !== twin[i]) differs++;
    bars += Math.max(0, length - WARMUP);
  }
  const n = IDS.length;
  const both = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const [p, count] of patterns)
    for (let i = 0; i < n; i++) if ((p >> i) & 1) for (let j = 0; j < n; j++) if ((p >> j) & 1) both[i][j] += count;
  const yes = both.map((row, i) => row[i]);
  const cell = (fn) => IDS.map((_, i) => IDS.map((__, j) => (i === j ? 1 : fn(i, j))));
  return {
    ids: IDS,
    phi: cell((i, j) => {
      const spread = yes[i] * (bars - yes[i]) * yes[j] * (bars - yes[j]);
      return spread === 0 ? 0 : (both[i][j] * bars - yes[i] * yes[j]) / Math.sqrt(spread);
    }),
    agree: cell((i, j) => (bars - yes[i] - yes[j] + 2 * both[i][j]) / bars),
    yes: yes.map((v) => v / bars),
    constant: IDS.filter((_, i) => yes[i] === 0 || yes[i] === bars),
    bars,
    patterns,
    ema27: { bars, disagreements: differs },
  };
}

let shippedTable;
/** The table in matrix.json: 200 seeded walks. Every function below uses it unless you hand it another table. */
export function shipped() {
  if (!shippedTable) {
    const file = JSON.parse(readFileSync(new URL("./matrix.json", import.meta.url), "utf8"));
    shippedTable = { ids: file.signals.map((s) => s.id), phi: file.phi, agree: file.agree, bars: file.sets.walks.bars };
  }
  return shippedTable;
}

let walkTable;
/** The same walks measured again, about two seconds: allAgree needs every bar, and matrix.json holds pairs only. */
export const measuredWalks = () =>
  (walkTable ??= measure((function* () { for (let i = 0; i < WALKS.charts; i++) yield walk(i); })()));

// ── The score ────────────────────────────────────────────────────────────────────────────────────────────────────

const at = (ids, table) =>
  ids.map((id) => {
    const i = table.ids.indexOf(id);
    if (i < 0) throw new Error(`Unknown signal "${id}". Known: ${table.ids.join(", ")}`);
    return i;
  });
const score = (rows, phi) => {
  if (rows.length === 0) return 0;
  let sum = 0;
  for (const i of rows) for (const j of rows) sum += phi[i][j] * phi[i][j];
  return (rows.length * rows.length) / sum;
};
const EPS = 1e-9;

/** Correlation of two yes/no answers, -1 to 1. */
export const phi = (a, b, table = shipped()) => { const [i, j] = at([a, b], table); return table.phi[i][j]; };
/** Share of bars on which two signals give the same answer, 0 to 1. */
export const agree = (a, b, table = shipped()) => { const [i, j] = at([a, b], table); return table.agree[i][j]; };

/** n * n / the sum of squared phi over every ordered pair, each signal with itself included. 1 = one opinion, n = n. */
export const votes = (ids, table = shipped()) => score(at(ids, table), table.phi);

/** Share of bars on which all the signals give the same answer, 0 to 1. */
export function allAgree(ids, table = measuredWalks()) {
  const mask = at(ids, table).reduce((m, i) => m | (1 << i), 0);
  let same = 0;
  for (const [p, count] of table.patterns) if ((p & mask) === 0 || (p & mask) === mask) same += count;
  return same / table.bars;
}

/** The two signals that agree most often: { a, b, agree }. null for fewer than two. A tie goes to the first pair. */
export function closestPair(ids, table = shipped()) {
  const rows = at(ids, table);
  let best = null;
  rows.forEach((i, x) => rows.slice(x + 1).forEach((j, y) => {
    if (!best || table.agree[i][j] > best.agree + EPS) best = { a: ids[x], b: ids[x + 1 + y], agree: table.agree[i][j] };
  }));
  return best;
}

/** Two unrelated answers agree on about half of all bars. From this share up, a stack holds something to drop. */
export const REPEATS_FROM = 0.6;
/** Does any pair of the stack repeat itself? A signal that always says the opposite is a copy too, so 5% is as near as 95%. */
export function repeats(ids, table = shipped()) {
  const rows = at(ids, table);
  return rows.some((i, x) => rows.slice(x + 1).some((j) => Math.max(table.agree[i][j], 1 - table.agree[i][j]) >= REPEATS_FROM));
}

/** The signal whose removal keeps the most votes: { id, votes }. null for fewer than two. A tie goes to the last one. */
export function dropFirst(ids, table = shipped()) {
  if (ids.length < 2) return null;
  let best = null;
  for (const id of ids) {
    const left = votes(ids.filter((other) => other !== id), table);
    if (!best || left >= best.votes - EPS) best = { id, votes: left };
  }
  return best;
}

/**
 * What one more signal does: { before, after, change, lowered, repeats, agree }. `repeats` is the signal in the stack
 * it agrees with most. A copy can lower the score: every signal counts the same, so copies outvote the rest.
 */
export function addEffect(ids, id, table = shipped()) {
  const before = votes(ids, table);
  const after = votes([...ids, id], table);
  let repeats = null;
  for (const other of ids) if (!repeats || agree(other, id, table) > agree(repeats, id, table) + EPS) repeats = other;
  return {
    before, after, change: after - before, lowered: after < before - EPS,
    repeats, agree: repeats ? agree(repeats, id, table) : null,
  };
}

const sorted = new WeakMap();
/** The votes of every stack of `size` signals out of the 21, lowest first. Every one is counted, none sampled. */
export function allStacks(size, table = shipped()) {
  if (!Number.isInteger(size) || size < 2 || size > 6) return null;
  if (!sorted.has(table)) sorted.set(table, {});
  const cache = sorted.get(table);
  if (cache[size]) return cache[size];
  const n = table.ids.length;
  const out = [];
  const visit = (from, rows, sum) => {
    if (rows.length === size) { out.push((size * size) / sum); return; }
    for (let i = from; i <= n - (size - rows.length); i++) {
      let next = sum + 1;
      for (const j of rows) next += 2 * table.phi[i][j] * table.phi[i][j];
      visit(i + 1, [...rows, i], next);
    }
  };
  visit(0, [], 0);
  return (cache[size] = Float64Array.from(out).sort());
}

/**
 * Where a stack stands among all stacks of its size: { size, stacks, more, fewer_than }. `more` counts the stacks with
 * more votes; `fewer_than` is their share, 0 to 1. null outside sizes 2 to 6. More votes means less overlap, not a
 * better stack.
 */
export function rank(ids, table = shipped()) {
  const all = allStacks(ids.length, table);
  if (!all) return null;
  const mine = votes(ids, table);
  let low = 0;
  let high = all.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (all[middle] > mine + EPS) high = middle; else low = middle + 1;
  }
  const more = all.length - low;
  return { size: ids.length, stacks: all.length, more, fewer_than: more / all.length };
}

// ── Names as people write them ───────────────────────────────────────────────────────────────────────────────────

// What each signal is called elsewhere, as `bare` writes it. Only names for the same rule: a stand-in is a choice.
const CALLED = {
  rsi: "rsi rsi14 rsi50 relativestrengthindex", stoch: "stoch stochastic stochastics stoch14 stochastic14 stochasticoscillator stochk stochastick stochpercentk stochasticpercentk percentk percentk14 williams williamsr williamsr14 williamspercentr williamspercentr14 percentr percentr14 willr",
  cci: "cci cci20 commoditychannelindex", pctb: "pctb percentb bollingerb bollingerpercentb bollingerbandspercentb bbpercentb bbpercent sma20 20sma bollingermiddle",
  macd0: "macd0 macdzero macd12260 macd122690 ema1226 ema12x26 ema12xema26", macdsig: "macdsig macdsignal macdxsignal macd1226signal macd1226xsignal macd12269signal macd12269xsignal macdcross macdsignalcross macdhist macdhistogram", mom: "mom momentum mom10 momentum10 roc10", ao: "ao awesome awesomeoscillator awesomeosc",
  supertrend: "supertrend supertrend310 supertrend103", kijun: "kijun kijunsen kijun26 ichimokukijun", di: "di dmi di14 dmi14 didi dixdi plusdi directionalmovement", psar: "psar sar parabolic parabolicsar", ha: "ha heikinashi heikenashi",
  mcginley: "mcginley mcginleydynamic mcginley14 mcginleydynamic14", ema20: "ema20 20ema", ema50: "ema50 50ema", sma200: "sma200 200sma", ema9x21: "ema9x21 ema921 921ema ema9xema21 9emax21ema ema921cross 921emacross", ema20x50: "ema20x50 ema2050 2050ema ema20xema50 20emax50ema ema2050cross 2050emacross",
  adx25: "adx25 adx adx14 adx1425 adxx25 adx14x25", bbw: "bbw bbwidth bandwidth bollingerwidth bollingerbandwidth bollingerbandswidth",
};
/**
 * "RSI (14) above 50" as rsi14, "Close > EMA(20)" as ema20, "MACD above 0" as macd0, "EMA 20 > EMA 50" as ema20xema50. A level or a
 * comparison that no rule here has stays in the word, so it fits no signal: rsix30, macdbelow0.
 */
const bare = (words) => words.toLowerCase().replace(/\bcross(?:es|ed|ing|over)\b/g, "cross").replace(/\b(?:its|the|line|day|period)\b/g, "").replace(/\b(?:(exponential|simple) )?moving averages?\b/g, (_, kind = "") => `${kind[0] ?? ""}ma`)
  .replace(/^\s*(?:close|price)\s*(?:above\b|over\b|>)/, "").replace(/(?:\bcross\s*)?(?:\babove\b|\bover\b|>)\s*(0|zero|0?\.5|[-−]?50)\s*$/, (all, level) => (/50/.test(level) ? /rsi|stoch|williams|%[rk]/ : /5/.test(level) ? /%b|pctb/ : /macd|cci|ao|awesome|mom|roc/).test(words.toLowerCase()) ? (/macd/i.test(words) ? "0" : "") : all)
  .replace(/<|\b(?:below|under)\b/g, "below").replace(/\bcross\s*(?:above\b|over\b|>)|\bcross\b(?=\s*\S)|\babove\b|\bover\b|>/g, "x").replace(/%/g, "percent").replace(/[^a-z0-9]/g, "");
const NAMED = new Map([...Object.entries(CALLED).flatMap(([id, names]) => names.split(" ").map((name) => [name, id])), ...SIGNALS.flatMap(({ id, rule }) => [rule, rule.replace(/ \(the [^()]*(?:\([^()]*\)[^()]*)*\)$/, "")].map((words) => [bare(words), id]))]);
// A name that says no rule yet, and the signals it can be.
const CHOICES = new Map([["macd macd1226 macd12269", "macd0 macdsig"], ["bollinger bollingerband bollingerbands bb bbands bb20 bb202 bollinger20 bollingerbands20 bollingerbands202", "pctb bbw"],
  ["ema ma average", "ema20 ema50 sma200 ema9x21 ema20x50"], ["emacross macross", "ema9x21 ema20x50"], ["sma", "pctb sma200"], ["roc rateofchange", "mom"], ["ichimoku ichimokucloud", "kijun"]].flatMap(([names, ids]) => names.split(" ").map((name) => [name, ids.split(" ")])));
const meant = (name) => (NAMED.has(name) ? [NAMED.get(name)] : CHOICES.get(name));
/** How many letters to change, add or drop to turn one word into the other. */
function apart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) row = row.reduce((next, up, j) => (next.push(j ? Math.min(up + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i), next), []);
  return row[b.length];
}
/** The signals nearest to words that name none of them, at most three: an average by its length, then a name inside the words, then a name written almost like it. */
function near(phrase) {
  const letters = (name) => name.replace(/\d/g, ""), name = bare(phrase.slice(0, 80)), numbers = phrase.match(/\d+/g) ?? [], only = (ids) => [...new Set(ids)].slice(0, 3);
  if (/^(?:[es]?ma)?x?[es]?ma(?:cross)?$/.test(letters(name)) && numbers.length) {
    if (numbers.length > 1) return ["ema9x21", "ema20x50"];
    const length = Math.max(1, Number(numbers[0]));
    return [["ema20", 20], ["ema50", 50], ["sma200", 200]].sort((a, b) => Math.abs(Math.log(a[1] / length)) - Math.abs(Math.log(b[1] / length))).slice(0, 2).map(([id]) => id);
  }
  const words = phrase.split(/[\s/+&|;]+/).slice(0, 12), inside = [];
  for (let i = 0; i < words.length; ) {
    let size = 3, ids; // "volume above average" is not about an average of the price
    const at = () => { const n = bare(words.slice(i, i + size).join(" ")); return /^(?:[es]?ma|average)$/.test(letters(n)) ? meant(NAMED.has(n) ? n : "") : meant(n) ?? meant(letters(n)); };
    while (size && !(ids = at())) size--;
    inside.push(...(ids ?? []));
    i += size || 1;
  }
  if (inside.length) return only(inside);
  const like = letters(name), all = [...[...NAMED].map(([n, id]) => [n, [id]]), ...CHOICES].map(([n, ids]) => [letters(n), ids]).filter(([n]) => n);
  return only(like ? all.map(([n, ids]) => [apart(n, like) / Math.max(n.length, like.length), ids]).filter(([share]) => share <= 0.4).sort((a, b) => a[0] - b[0]).flatMap(([, ids]) => ids) : []);
}
const ruleOf = (id) => SIGNALS.find((s) => s.id === id).rule;
const listed = (ids) => ids.map((id) => `  ${id.padEnd(11)}${ruleOf(id)}`).join("\n");

const NUMBER = /^\(?[-−]?[\d\s.,]+\)?$/, OPEN = /^(?:[<>=]+|above|over|below|under|at|cross\w*|day|period)$/i; // a word that can't end a name
/**
 * The signals that names mean, one string or several: [{ typed, id }] in their order. A comma ends a name and a space may
 * not, so the longest run of words that is a name counts as one: ema 20, bollinger width, RSI (14). A name that fits no signal, or
 * more than one, is an error that lists the ones to choose from.
 */
export function named(names) {
  const found = [], phrases = [];
  const unknown = (name) => { const close = near(name); throw new Error(`Unknown signal "${name.slice(0, 40)}".${close.length ? ` Near it:\n${listed(close)}` : ""}`); };
  // words in quotes belong together, and words side by side may: ema 20
  for (const text of [names].flat()) { const quoted = /\s/.test(text.trim()), last = phrases.at(-1); if (!quoted && last && !last.quoted) last.text += ` ${text}`; else phrases.push({ text, quoted }); }
  for (const { text, quoted } of phrases) for (const group of text.replace(/\s(?:and|plus|with|vs|&|\+|\||\/(?!\s*\d))\s|;|(?<=[\w)])[+&](?=[a-z])/gi, ",").match(/(?:\([^)]*\)?|[^,(])+/g) ?? []) {
    const words = group.match(/(?:\([^)]*\)?|[^\s(])+/g) ?? [], run = (i, size) => words.slice(i, i + size).join(" ");
    // in quotes it is one indicator, and not one of these: the RSI put through a Stochastic
    if (quoted && /^stoch(?:astic)?rsi/.test(bare(group))) unknown(group.trim());
    for (let i = 0, last = 0; i < words.length; ) {
      let size = i === 0 && words.length > 6 && meant(bare(group)) ? words.length : Math.min(6, words.length - i);
      while (size && !meant(bare(run(i, size)))) size--;
      const next = words[i + size] ?? "";
      if (!size || NUMBER.test(next) || OPEN.test(next)) { // what is left over is a length, a level or a side that no signal here has: ema 21, rsi above 70, macd below 0
        let end = i + (size || 1);
        while (end < words.length && (NUMBER.test(words[end]) || OPEN.test(words[end]) || OPEN.test(words[end - 1]) || (end === i + 1 && NUMBER.test(words[i])))) end++;
        unknown(quoted && !i && words.length <= 6 ? run(0, words.length) : run(quoted && !size ? last : i, end - (quoted && !size ? last : i)));
      }
      const typed = run(i, size), ids = meant(bare(typed));
      if (!NAMED.has(bare(typed))) throw new Error(`"${typed}" can be ${ids.length > 1 ? "one of these. Give the one you use" : "more than one signal. This is the one measured here"}:\n${listed(ids)}`);
      found.push({ typed, id: ids[0] });
      last = i;
      i += size;
    }
  }
  return found;
}

// ── Reading a price file ─────────────────────────────────────────────────────────────────────────────────────────

/** Bars from CSV text with a header row: TradingView's Export chart data, an MT5 export, or time,open,high,low,close. */
export function parseCsv(text) {
  // without the codes that a terminal would act on: the file may come from somebody else
  const lines = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, "").replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length < 2) throw new Error("The file has no bars. It needs a line that names the columns, and one line for each bar.");
  const mark = ["\t", ";", ","].find((m) => lines[0].split(m).length >= 4);
  const split = (line) => line.split(mark).map((v) => v.trim().replace(/^"|"$/g, ""));
  const head = mark ? split(lines[0]).map((v) => v.toLowerCase().replace(/[<>]/g, "")) : [];
  const column = (...names) => head.findIndex((h) => names.includes(h));
  const where = { open: column("open", "o"), high: column("high", "h"), low: column("low", "l"), close: column("close", "c") };
  const missing = Object.keys(where).filter((k) => where[k] < 0);
  if (missing.length) throw new Error(`The first line must name the columns. Not found: ${missing.join(", ")}.`);
  const day = column("time", "date", "datetime", "timestamp", "gmt time", "local time");
  const clock = head[day] === "date" ? column("time") : -1;
  const bars = { time: [], open: [], high: [], low: [], close: [] };
  lines.slice(1).forEach((line, i) => {
    const cells = split(line);
    // A semicolon file from a European locale writes 1,2345 for 1.2345.
    const number = (k) => Number(mark === "," ? cells[where[k]] : cells[where[k]]?.replace(",", "."));
    const row = { open: number("open"), high: number("high"), low: number("low"), close: number("close") };
    if (!Object.values(row).every((v) => Number.isFinite(v) && v > 0)) throw new Error(`Line ${i + 2} has no usable prices.`);
    for (const k of Object.keys(row)) bars[k].push(row[k]);
    bars.time.push([day >= 0 ? cells[day] : "", clock >= 0 && clock !== day ? cells[clock] : ""].join(" ").trim());
  });
  // Newest-first files are turned round. Dates written year first and Unix times sort as they stand.
  const [first, last] = [bars.time[0], bars.time.at(-1)];
  const older = /^\d+$/.test(first) && /^\d+$/.test(last) ? Number(last) < Number(first) : /^\d{4}\D/.test(first) && last < first;
  if (older) for (const k of Object.keys(bars)) bars[k].reverse();
  if (bars.close.length < WARMUP + 100)
    throw new Error(`The file has ${count(bars.close.length, "bar")}. It needs at least ${WARMUP + 100}: the first ${WARMUP} are warm-up.`);
  return bars;
}

// ── The card ─────────────────────────────────────────────────────────────────────────────────────────────────────

const label = (id) => SIGNALS.find((s) => s.id === id).label;
const percent = (share) => `${Math.round(share * 100)}%`;
const count = (n, one) => `${n.toLocaleString("en-US")} ${one}${n === 1 ? "" : "s"}`;
/** A Unix time, in seconds or milliseconds, as a date a person can read. Any other text as it stands in the file. */
const when = (time) => (/^\d{10}(\d{3})?$/.test(time) ? `${new Date(Number(time.slice(0, 10)) * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC` : time);

/** Everything the card says about one stack, as data. */
export function describe(ids, table, joint = table, add = null) {
  return {
    ids, votes: votes(ids, table), closest: closestPair(ids, table), repeats: repeats(ids, table), drop: dropFirst(ids, table),
    all_agree: ids.length > 1 ? allAgree(ids, joint) : null, rank: rank(ids, table),
    add: add ? { id: add, ...addEffect(ids, add, table) } : null, bars: joint.bars,
  };
}

function card(d, source, constant = [], read = [], typed = []) {
  const n = d.ids.length;
  const line = (name, value) => `${name.padEnd(17)}${value}`;
  const held = d.votes.toFixed(1);
  const out = [`${count(n, "indicator")}, about ${held} vote${held === "1.0" ? "" : "s"}`, d.ids.map(label).join(", "), ""];
  if (n > 1) {
    out.push(line("Closest pair", `${label(d.closest.a)} and ${label(d.closest.b)}: the same answer on ${percent(d.closest.agree)} of bars`));
    if (n > 2) out.push(line("Drop first", d.repeats ? `${label(d.drop.id)} (the other ${n - 1} hold about ${d.drop.votes.toFixed(1)} votes)`
      : "nothing: no two of these agree much more often than a coin would"));
    out.push(line(n === 2 ? "Both agree" : `All ${n} agree`, `on ${percent(d.all_agree)} of bars`));
  }
  if (d.rank) out.push(line("Compared", `fewer votes than ${Math.floor(d.rank.fewer_than * 100)}% of the ${d.rank.stacks.toLocaleString("en-US")} stacks of ${n} these 21 signals can make`));
  if (d.add) {
    out.push(line("If you add", `${label(d.add.id)}: ${d.add.before.toFixed(2)} becomes ${d.add.after.toFixed(2)}`));
    if (d.add.lowered) out.push(line("", `It lowered the score: it repeats ${label(d.add.repeats)}, so your count leans harder on one opinion.`));
  }
  out.push(line("Measured on", source));
  for (const id of constant.filter((c) => d.ids.includes(c)))
    out.push(line("Note", `${label(id)} gave one answer on every bar here, so it counts as unrelated to the others.`));
  for (const id of d.ids) {
    const names = [...new Set(typed.filter((s) => s.id === id).map((s) => s.typed.toLowerCase()))];
    if (names.length > 1) out.push(line("Counted once", `${names.join(" and ")} are one signal here`));
  }
  for (const s of read) out.push(line("Read as", `${s.typed}: ${ruleOf(s.id)}`));
  out.push("", "Overlap, not edge. A coin flip adds votes too.");
  return out.join("\n");
}

/** A command as it can be typed again: "node overlap/overlap.mjs", or the path of the copy that a skill installed. */
const typedAs = (file, folder = process.cwd()) => { const short = file.startsWith(folder) && /^[\\/]/.test(file.slice(folder.length)) ? file.slice(folder.length + 1) : file; return `node ${/[^\w@%+=:,.~\\/-]/.test(short) ? `"${short}"` : short}`; };
const ME = () => process.env.KILL_SHEET_AS ?? typedAs(process.argv[1]);
const USAGE = () => `Usage: ${ME()} rsi macd0 stoch [--add cci] [--csv bars.csv] [--json]
       ${ME()} --list    the 21 signals and their rules`;
const HELP = () => `Which of your indicators say the same thing, and how many separate votes they hold.

${USAGE()}

  --add cci         what one more signal does
  --csv bars.csv    measure on your own bars: TradingView's Export chart data or an MT5 export, ${WARMUP + 100} bars or more
  --json            every number

Signals: ${IDS.join(" ")}
Plain names work too, such as stochastic, "ema 20" or adx.`;

/** The bars of a file, or a sentence that says why it can't be read. */
function barsOf(file) {
  if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`${file} is a folder. Give one CSV file in it.`);
  let text;
  try { text = readFileSync(file, "utf8"); } catch (e) {
    throw new Error(["ENOENT", "ENOTDIR"].includes(e.code) ? `There is no file ${file}. TradingView's Export chart data makes one: it needs time, open, high, low and close.`
      : ["EACCES", "EPERM"].includes(e.code) ? `${file} can't be opened: you have no permission to read it.` : `${file} can't be read (${e.code}).`);
  }
  if (text.slice(0, 2000).includes("\0")) throw new Error(`${file} is not a text file. Save the bars as CSV.`);
  return parseCsv(text);
}

function main(args) {
  if (args.includes("-h") || args.includes("--help")) return HELP();
  const wrong = (words) => { throw new Error(`${words}\n\n${USAGE()}`); };
  const option = (name) => {
    const i = args.indexOf(name);
    if (i < 0) return null;
    const [, value] = args.splice(i, 2);
    if (value === undefined || value.startsWith("--")) wrong(`${name} needs a value.`);
    return value;
  };
  const flag = (name) => args.includes(name) && Boolean(args.splice(args.indexOf(name), 1));
  if (flag("--list")) return SIGNALS.map((s) => `${s.id.padEnd(11)}${s.rule}`).join("\n");
  const csv = option("--csv");
  const more = option("--add");
  const json = flag("--json");
  const strange = args.find((a) => a.startsWith("-"));
  if (strange) wrong(`Unknown option ${strange}.`);
  let stack, extra;
  try { [stack, extra] = [named(args), more === null ? [] : named(more)]; } catch (e) { wrong(e.message); }
  if (stack.length === 0) return HELP();
  if (more !== null && extra.length !== 1) wrong("--add takes one signal.");
  const ids = [...new Set(stack.map((s) => s.id))];
  const add = extra[0]?.id ?? null;
  if (ids.includes(add)) throw new Error(`${add} is already in the stack.`);
  // a name that isn't the id itself says which rule was measured, because the person may read that indicator another way
  const read = [...stack, ...extra].filter((s) => s.typed.toLowerCase() !== s.id);
  const told = read.length ? { read_as: Object.fromEntries(read.map((s) => [s.typed, s.id])) } : {};
  if (!csv) {
    const d = describe(ids, shipped(), measuredWalks(), add);
    return json ? JSON.stringify({ ...d, ...told }, null, 2) : card(d, `${count(d.bars, "bar")} of seeded random walks, no market data. Use --csv for your own bars.`, [], read, stack);
  }
  const bars = barsOf(csv);
  const table = measure([bars]);
  const d = describe(ids, table, table, add);
  if (json) return JSON.stringify({ ...d, ...told, rsi50_against_ema27: table.ema27 }, null, 2);
  const span = bars.time[WARMUP] ? `, ${when(bars.time[WARMUP])} to ${when(bars.time.at(-1))}` : "";
  const twin = `\n\nRSI(14) above 50 against close above EMA(27): ${count(table.ema27.disagreements, "disagreement")} in ${count(table.bars, "bar")}.`;
  return card(d, `your file: ${count(d.bars, "bar")}${span}`, table.constant, read, stack) + (ids.includes("rsi") ? twin : "");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(main(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
