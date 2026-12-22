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
// Node 20+, no dependencies. This file and everything it imports makes no network call.
import { readFileSync, realpathSync } from "node:fs";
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

// ── Reading a price file ─────────────────────────────────────────────────────────────────────────────────────────

/** Bars from CSV text with a header row: TradingView's Export chart data, an MT5 export, or time,open,high,low,close. */
export function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length < 2) throw new Error("The file is empty.");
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
    throw new Error(`The file has ${bars.close.length} bars. It needs at least ${WARMUP + 100}: the first ${WARMUP} are warm-up.`);
  return bars;
}

// ── The card ─────────────────────────────────────────────────────────────────────────────────────────────────────

const label = (id) => SIGNALS.find((s) => s.id === id).label;
const percent = (share) => `${Math.round(share * 100)}%`;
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

function card(d, source, constant = []) {
  const n = d.ids.length;
  const line = (name, value) => `${name.padEnd(17)}${value}`;
  const count = d.votes.toFixed(1);
  const out = [`${n} indicator${n === 1 ? "" : "s"}, about ${count} vote${count === "1.0" ? "" : "s"}`, d.ids.map(label).join(", "), ""];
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
  out.push("", "Overlap, not edge. A coin flip adds votes too.");
  return out.join("\n");
}

const HELP = `Usage: node overlap/overlap.mjs <signal> [<signal> ...] [--add <signal>] [--csv <file>] [--json]
       node overlap/overlap.mjs --list

Signals: ${IDS.join(" ")}`;

function main(args) {
  const option = (name) => {
    const i = args.indexOf(name);
    if (i < 0) return null;
    const [, value] = args.splice(i, 2);
    if (value === undefined || value.startsWith("--")) throw new Error(`${name} needs a value.`);
    return value;
  };
  const flag = (name) => args.includes(name) && Boolean(args.splice(args.indexOf(name), 1));
  if (flag("--list")) return SIGNALS.map((s) => `${s.id.padEnd(11)}${s.rule}`).join("\n");
  const csv = option("--csv");
  const add = option("--add")?.toLowerCase() ?? null;
  const json = flag("--json");
  const strange = args.find((a) => a.startsWith("-"));
  if (strange && !["-h", "--help"].includes(strange)) throw new Error(`Unknown option ${strange}.\n\n${HELP}`);
  const ids = [...new Set(args.filter((a) => !a.startsWith("-")).flatMap((a) => a.toLowerCase().split(",")).filter(Boolean))];
  if (strange || ids.length === 0) return HELP;
  for (const id of add ? [...ids, add] : ids) if (!IDS.includes(id)) throw new Error(`Unknown signal "${id}".\n\n${HELP}`);
  if (ids.includes(add)) throw new Error(`${add} is already in the stack.`);
  if (!csv) {
    const d = describe(ids, shipped(), measuredWalks(), add);
    return json ? JSON.stringify(d, null, 2) : card(d, `${d.bars.toLocaleString("en-US")} bars of seeded random walks, no market data. Use --csv for your own bars.`);
  }
  const bars = parseCsv(readFileSync(csv, "utf8"));
  const table = measure([bars]);
  const d = describe(ids, table, table, add);
  if (json) return JSON.stringify({ ...d, rsi50_against_ema27: table.ema27 }, null, 2);
  const span = bars.time[WARMUP] ? `, ${when(bars.time[WARMUP])} to ${when(bars.time.at(-1))}` : "";
  const twin = `\n\nRSI(14) above 50 against close above EMA(27): ${table.ema27.disagreements} disagreements in ${table.bars.toLocaleString("en-US")} bars.`;
  return card(d, `your file: ${d.bars.toLocaleString("en-US")} bars${span}`, table.constant) + (ids.includes("rsi") ? twin : "");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(main(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
