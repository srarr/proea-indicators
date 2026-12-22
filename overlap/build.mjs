#!/usr/bin/env node
// Writes overlap/matrix.json and the four pictures in assets/. Two runs write the same bytes: the walks are seeded and
// the Federal Reserve rates are a file in this folder. No network call.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node overlap/build.mjs
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { IDS, SIGNALS, aboveEma27, answers, highest, lowest, rsi, sma, stdev } from "./signals.mjs";
import { WALKS, WARMUP, allAgree, allStacks, closestPair, dropFirst, measure, measuredWalks, random, rank, votes, walk } from "./overlap.mjs";
import { heroSvg, mapSvg } from "./render.mjs";


/** Ten popular direction signals: the ones in the picture. */
export const TEN = ["rsi", "stoch", "cci", "pctb", "macd0", "mom", "ao", "supertrend", "kijun", "di"];
/** The rows of the README table: id, label, signals. Our own Bot Stack is one of them. */
export const STACKS = [
  ["ten", "The ten in the picture", TEN],
  ["oscillators", "RSI + Stochastic + CCI + Bollinger %B", ["rsi", "stoch", "cci", "pctb"]],
  ["oscillators-ema20", "RSI + Stochastic + CCI + Bollinger %B + EMA 20", ["rsi", "stoch", "cci", "pctb", "ema20"]],
  ["rsi-macd-stoch", "RSI + MACD above 0 + Stochastic", ["rsi", "macd0", "stoch"]],
  ["averages", "EMA 20 + EMA 50 + SMA 200", ["ema20", "ema50", "sma200"]],
  ["trend-lines", "Supertrend + Kijun + Parabolic SAR", ["supertrend", "kijun", "psar"]],
  ["rsi-macdsig-cross", "RSI + MACD over signal + EMA 20 over 50", ["rsi", "macdsig", "ema20x50"]],
  ["bot-stack", "Bot Stack, our own: McGinley + ADX 25 + Supertrend + RSI + Bollinger width", ["mcginley", "adx25", "supertrend", "rsi", "bbw"]],
];
const HERO_BARS = 120;
const PAIRS = ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF"];

const round = (v, digits = 4) => Number(v.toFixed(digits));
// Six decimals, so that a reader who rounds again to one or two gets the same digits as one who computes from phi.
const count = (v) => round(v, 6);

// ── Federal Reserve H.10 noon rates: daily to weekly ─────────────────────────────────────────────────────────────

const monday = (date) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
};

/** Weekly bars of one pair from its daily noon rates. A week needs 3 rates or more. */
export function fedWeekly(pair, csv = readFileSync(new URL("./data/h10-daily.csv", import.meta.url), "utf8")) {
  const [head, ...lines] = csv.trim().split(/\r?\n/).map((line) => line.split(","));
  const column = head.indexOf(pair);
  const weeks = new Map();
  for (const cells of lines) {
    if (!cells[column]) continue;
    const key = monday(cells[0]);
    if (!weeks.has(key)) weeks.set(key, []);
    weeks.get(key).push(Number(cells[column]));
  }
  const bars = { time: [], open: [], high: [], low: [], close: [] };
  for (const [week, rates] of weeks) {
    if (rates.length < 3) continue;
    bars.time.push(week);
    bars.open.push(rates[0]);
    bars.high.push(Math.max(...rates));
    bars.low.push(Math.min(...rates));
    bars.close.push(rates.at(-1));
  }
  return bars;
}
export const fedCharts = () => PAIRS.map((pair) => ({ pair, ...fedWeekly(pair) }));

// ── The other ways to count, for the limits section ──────────────────────────────────────────────────────────────

// Eigenvalues of a symmetric matrix (Jacobi rotations).
function eigenvalues(matrix) {
  const m = matrix.map((row) => [...row]);
  const n = m.length;
  for (let sweep = 0; sweep < 60; sweep++) {
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(m[p][q]) < 1e-14) continue;
        const theta = (m[q][q] - m[p][p]) / (2 * m[p][q]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) [m[k][p], m[k][q]] = [c * m[k][p] - s * m[k][q], s * m[k][p] + c * m[k][q]];
        for (let k = 0; k < n; k++) [m[p][k], m[q][k]] = [c * m[p][k] - s * m[q][k], s * m[p][k] + c * m[q][k]];
      }
  }
  return m.map((row, i) => row[i]);
}
const entropy = (shares, log) => -shares.filter((v) => v > 1e-12).reduce((sum, v) => sum + v * log(v), 0);

function fourMeasures(ids, table) {
  const rows = ids.map((id) => IDS.indexOf(id));
  const phi = rows.map((i) => rows.map((j) => table.phi[i][j]));
  const n = ids.length;
  const joint = new Map();
  for (const [pattern, count] of table.patterns) {
    const key = rows.reduce((k, i, bit) => k | (((pattern >> i) & 1) << bit), 0);
    joint.set(key, (joint.get(key) ?? 0) + count);
  }
  return {
    variance_of_the_count: round((n * n) / phi.flat().reduce((a, b) => a + b, 0), 2),
    this_score: round(votes(ids, table), 2),
    entropy_of_the_eigenvalues: round(Math.exp(entropy(eigenvalues(phi).map((v) => v / n), Math.log)), 2),
    joint_entropy_in_bits: round(entropy([...joint.values()].map((c) => c / table.bars), Math.log2), 2),
  };
}

// The same formula on answers that are not among the 21 (triggers, coins): one array of 0 and 1 per answer.
function votesOf(columns) {
  const bars = columns[0].length;
  const mean = columns.map((c) => c.reduce((a, b) => a + b, 0) / bars);
  let sum = 0;
  columns.forEach((x, i) => columns.forEach((y, j) => {
    let both = 0;
    for (let k = 0; k < bars; k++) both += x[k] * y[k];
    const covariance = both / bars - mean[i] * mean[j];
    sum += (covariance * covariance) / (mean[i] * (1 - mean[i]) * mean[j] * (1 - mean[j]));
  }));
  return (columns.length * columns.length) / sum;
}

// Overbought instead of side-of-the-line: RSI(14) > 70, raw %K(14) > 80, CCI(20) > 100, %B(20, 2) > 1.
function overbought(bars) {
  const close = Float64Array.from(bars.close);
  const strength = rsi(close, 14);
  const top = highest(bars.high, 14);
  const bottom = lowest(bars.low, 14);
  const typical = close.map((c, i) => (bars.high[i] + bars.low[i] + c) / 3);
  const typicalMean = sma(typical, 20);
  const middle = sma(close, 20);
  const width = stdev(close, 20);
  const rows = [[], [], [], []];
  for (let i = WARMUP; i < close.length; i++) {
    let off = 0;
    for (let j = i - 19; j <= i; j++) off += Math.abs(typical[j] - typicalMean[i]);
    rows[0].push(strength[i] > 70 ? 1 : 0);
    rows[1].push((100 * (close[i] - bottom[i])) / (top[i] - bottom[i]) > 80 ? 1 : 0);
    rows[2].push((typical[i] - typicalMean[i]) / (0.015 * (off / 20)) > 100 ? 1 : 0);
    rows[3].push(close[i] > middle[i] + 2 * width[i] ? 1 : 0);
  }
  return rows;
}

// Every stack of 2 to 5 signals, and every signal it does not hold yet: how often does adding one lower the score?
function additions(table) {
  const n = IDS.length;
  const square = table.phi.map((row) => row.map((v) => v * v));
  let cases = 0;
  let lowered = 0;
  const visit = (from, rows, sum) => {
    if (rows.length >= 2) {
      const before = rows.length ** 2 / sum;
      for (let i = 0; i < n; i++) {
        if (rows.includes(i)) continue;
        const after = (rows.length + 1) ** 2 / rows.reduce((s, j) => s + 2 * square[i][j], sum + 1);
        cases++;
        if (after < before) lowered++;
      }
    }
    if (rows.length === 5) return;
    for (let i = from; i < n; i++) visit(i + 1, [...rows, i], rows.reduce((s, j) => s + 2 * square[i][j], sum + 1));
  };
  visit(0, [], 0);
  return { stacks_of: [2, 5], cases, lowered, share: round(lowered / cases) };
}

// Is the picture a lucky ten? Every set of ten from the 19 direction signals, and how often all ten agree.
function everyTen(table) {
  const from = SIGNALS.map((s, i) => (s.kind === "filter" ? -1 : i)).filter((i) => i >= 0);
  const all = (1 << from.length) - 1;
  const said = [new Uint32Array(all + 1), new Uint32Array(all + 1)]; // by set of signals: bars on which each said yes, no
  for (const [pattern, bars] of table.patterns) {
    const yes = from.reduce((set, i, bit) => set | (((pattern >> i) & 1) << bit), 0);
    said[0][yes] += bars;
    said[1][all ^ yes] += bars;
  }
  // From "exactly this set said yes" to "at least this set said yes".
  for (const bars of said) for (let bit = 1; bit <= all; bit <<= 1) for (let set = 0; set <= all; set++) if (!(set & bit)) bars[set] += bars[set | bit];
  const sizeOf = (set) => { let n = 0; for (let s = set; s; s &= s - 1) n++; return n; };
  const shares = [];
  for (let set = 0; set <= all; set++) if (sizeOf(set) === TEN.length) shares.push((said[0][set] + said[1][set]) / table.bars);
  const ours = allAgree(TEN, table);
  return {
    from_signals: from.length, sets: shares.length, p5: round(percentile(shares, 0.05)), median: round(percentile(shares, 0.5)),
    p95: round(percentile(shares, 0.95)), agree_more_often_than_ours: round(shares.filter((v) => v > ours + 1e-9).length / shares.length),
  };
}

// The coins in the picture change on every bar and the indicators change slowly. Is that why the left side agrees? Read
// each of the ten on a walk of its own, so that they are just as slow and have nothing in common.
function tenOnTenWalks() {
  const states = Array.from({ length: WALKS.charts }, (_, chart) => answers(walk(chart)));
  let same = 0;
  for (let chart = 0; chart < WALKS.charts; chart++) for (let i = WARMUP; i < WALKS.bars; i++) {
    const yes = TEN.reduce((sum, id, k) => sum + states[(chart + 18 * k) % WALKS.charts][id][i], 0);
    if (yes === 0 || yes === TEN.length) same++;
  }
  return { bars: WALKS.charts * (WALKS.bars - WARMUP), all_agree: round(same / (WALKS.charts * (WALKS.bars - WARMUP))) };
}

// How far the Fed bars move the score of the same five signals.
function gapToFed(walks, fed) {
  const n = IDS.length;
  let stacks = 0;
  let near = 0;
  let largest = 0;
  const visit = (from, rows) => {
    if (rows.length === 5) {
      const ids = rows.map((i) => IDS[i]);
      const gap = Math.abs(votes(ids, walks) - votes(ids, fed));
      stacks++;
      if (gap <= 0.2) near++;
      if (gap > largest) largest = gap;
      return;
    }
    for (let i = from; i < n; i++) visit(i + 1, [...rows, i]);
  };
  visit(0, []);
  return { size: 5, stacks, within_0_2: round(near / stacks), largest_gap: round(largest, 2) };
}

const percentile = (values, p) => {
  const list = [...values].sort((a, b) => a - b);
  const place = (list.length - 1) * p;
  const low = Math.floor(place);
  return list[low] + (list[Math.ceil(place)] - list[low]) * (place - low);
};

// ── The picture: ten indicators beside ten coins ─────────────────────────────────────────────────────────────────

const allSame = (rows) => rows[0].reduce((sum, v, i) => sum + (rows.every((row) => row[i] === v) ? 1 : 0), 0);

/**
 * The first seeded walk whose first 120 bars after the warm-up have a share of all-ten-agree bars within 3 points of
 * the average, beside ten seeded coins. Taken in order, not picked by eye.
 */
export function heroGrid(average) {
  for (let chart = 0; chart < WALKS.charts; chart++) {
    const states = answers(walk(chart));
    const indicators = TEN.map((id) => Array.from(states[id].slice(WARMUP, WARMUP + HERO_BARS)));
    const agree = allSame(indicators);
    if (Math.abs(agree / HERO_BARS - average) > 0.03) continue;
    const coins = TEN.map((_, row) => {
      const next = random(WALKS.seed, 1000 + row);
      return Array.from({ length: HERO_BARS }, () => (next() < 0.5 ? 1 : 0));
    });
    return { chart, first_bar: WARMUP, bars: HERO_BARS, agree_bars: agree, coin_agree_bars: allSame(coins), indicators, coins };
  }
  throw new Error("No walk is close enough to the average.");
}

// ── matrix.json ──────────────────────────────────────────────────────────────────────────────────────────────────

// Plain JSON with short lines: a list of numbers or words stays on one line.
function print(value, indent = "") {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    if (value.every((v) => v === null || typeof v !== "object")) return `[${value.map((v) => JSON.stringify(v)).join(", ")}]`;
    return `[\n${value.map((v) => inner + print(v, inner)).join(",\n")}\n${indent}]`;
  }
  const keys = Object.keys(value);
  if (keys.every((k) => value[k] === null || typeof value[k] !== "object") && keys.length <= 4)
    return `{ ${keys.map((k) => `${JSON.stringify(k)}: ${JSON.stringify(value[k])}`).join(", ")} }`;
  return `{\n${keys.map((k) => `${inner}${JSON.stringify(k)}: ${print(value[k], inner)}`).join(",\n")}\n${indent}}`;
}

/** Everything the build knows, before it becomes files. */
export function compute() {
  const rounded = (t) => ({ ...t, phi: t.phi.map((r) => r.map((v) => round(v))), agree: t.agree.map((r) => r.map((v) => round(v))) });
  const walks = rounded(measuredWalks());
  const charts = fedCharts();
  const fed = rounded(measure(charts));

  const perChart = { votes: [], all_agree: [] };
  const triggers = [[], [], [], []];
  const rsiAnswers = [];
  let early = 0;
  for (let i = 0; i < WALKS.charts; i++) {
    const bars = walk(i);
    const own = measure([bars]);
    perChart.votes.push(votes(TEN, own));
    perChart.all_agree.push(allAgree(TEN, own));
    overbought(bars).forEach((row, k) => { for (const v of row) triggers[k].push(v); });
    const states = answers(bars);
    const twin = aboveEma27(Float64Array.from(bars.close));
    for (let k = 26; k < WARMUP; k++) if (states.rsi[k] !== twin[k]) early++;
    for (let k = WARMUP; k < WALKS.bars; k++) rsiAnswers.push(states.rsi[k]);
  }
  const flip = random(WALKS.seed, 2000);
  const coin = rsiAnswers.map(() => (flip() < 0.5 ? 1 : 0));
  const stack = ([id, label, ids]) => {
    const pair = closestPair(ids, walks);
    const drop = dropFirst(ids, walks);
    const place = rank(ids, walks);
    return {
      id, label, ids,
      votes: count(votes(ids, walks)),
      all_agree: round(allAgree(ids, walks)),
      closest: pair,
      drop_first: { id: drop.id, votes: count(drop.votes) },
      fewer_votes_than: place && round(place.fewer_than),
      fed: { votes: count(votes(ids, fed)), all_agree: round(allAgree(ids, fed)) },
    };
  };
  const quantiles = (size) => {
    const all = allStacks(size, walks);
    const cut = (p) => round(percentile(all, p), 3);
    return { stacks: all.length, lowest: cut(0), p10: cut(0.1), p25: cut(0.25), median: cut(0.5), p75: cut(0.75), p90: cut(0.9), highest: cut(1) };
  };
  const average = allAgree(TEN, walks);
  const hero = heroGrid(average);

  const matrix = {
    version: "1.0.0",
    method: {
      score: "votes = n * n / the sum of squared phi over every ordered pair, each signal with itself included",
      phi: "correlation of two yes/no answers on the same closed bar, all bars counted together",
      agree: "share of bars on which two signals give the same answer",
      table: "phi, agree, ten, stacks and ranks come from the walks; the fed fields hold the same measure on the Fed bars",
      shares: "every share is a fraction from 0 to 1",
      rounding: "phi, agree and shares have 4 decimals; votes have 6 and are computed from the rounded phi",
      warmup_bars: WARMUP,
      reading: "Overlap, not edge. A coin flip adds votes too.",
      license: "MIT, ProEA. The Fed rates are public domain; source: Board of Governors of the Federal Reserve System (US), H.10.",
    },
    signals: SIGNALS,
    sets: {
      walks: {
        label: "Seeded random walks with zero drift, no market data",
        generator: "sfc32", seed: WALKS.seed, charts: WALKS.charts, bars_per_chart: WALKS.bars, steps_per_bar: WALKS.steps,
        bar_move: WALKS.bar_move, bars: walks.bars, yes: walks.yes.map((v) => round(v)),
      },
      fed: {
        label: "Federal Reserve H.10 noon rates, weekly bars built from daily rates",
        note: "A week needs 3 rates or more. Its high and low are its highest and lowest daily rate, not the traded high and low.",
        bars: fed.bars, yes: fed.yes.map((v) => round(v)),
        pairs: charts.map((c) => ({ pair: c.pair, weeks: c.close.length, first_week: c.time[0], last_week: c.time.at(-1) })),
        phi: fed.phi, agree: fed.agree,
      },
    },
    phi: walks.phi,
    agree: walks.agree,
    ten: {
      ids: TEN,
      votes: count(votes(TEN, walks)),
      all_agree: round(average),
      if_unrelated: round(2 / 2 ** TEN.length),
      one_chart_5_to_95: {
        votes: [round(percentile(perChart.votes, 0.05), 2), round(percentile(perChart.votes, 0.95), 2)],
        all_agree: [round(percentile(perChart.all_agree, 0.05)), round(percentile(perChart.all_agree, 0.95))],
      },
      fed: { votes: count(votes(TEN, fed)), all_agree: round(allAgree(TEN, fed)) },
      picture: {
        rule: "the first walk whose 120 bars after the warm-up are within 3 points of the average share",
        chart: hero.chart, first_bar: hero.first_bar, bars: hero.bars, agree_bars: hero.agree_bars,
        coin_agree_bars: hero.coin_agree_bars,
      },
    },
    stacks: STACKS.map(stack),
    ranks: Object.fromEntries([2, 3, 4, 5, 6].map((size) => [size, quantiles(size)])),
    identities: [
      {
        a: "RSI(14) above 50", b: "close above EMA(27)", proof: "Wilder's average of 14 is an EMA of 27, so close - EMA(27) = 13 * (average gain - average loss)",
        walks: walks.ema27, fed: fed.ema27, early_disagreements_per_chart: round(early / WALKS.charts, 2),
      },
      { a: "raw %K(14) above 50", b: "close above the middle of the 14-bar range", also: "Williams %R(14) above -50", proof: "the same formula rearranged" },
      { a: "Bollinger %B(20) above 0.5", b: "close above SMA(20)", proof: "the same formula rearranged" },
      { a: "MACD(12, 26) above 0", b: "EMA(12) above EMA(26)", proof: "the same formula rearranged" },
    ],
    other_measures: {
      ten: fourMeasures(TEN, walks),
      every_ten: everyTen(walks),
      ten_on_ten_walks: tenOnTenWalks(),
      overbought: { rules: ["RSI(14) above 70", "raw %K(14) above 80", "CCI(20) above 100", "%B(20, 2) above 1"], signals: 4, votes: round(votesOf(triggers), 2) },
      rsi_and_a_coin: { signals: 2, votes: round(votesOf([rsiAnswers, coin]), 2) },
      nine_copies_of_rsi_and_adx: { signals: 10, votes: round(100 / (81 + 1 + 18 * walks.phi[IDS.indexOf("rsi")][IDS.indexOf("adx25")] ** 2), 2) },
      adding_one_more: additions(walks),
      five_signals_on_fed_bars: gapToFed(walks, fed),
    },
  };
  return { matrix, hero };
}

/** File name (from the repository root) to file text. */
export function files() {
  const { matrix, hero } = compute();
  return {
    "overlap/matrix.json": `${print(matrix)}\n`,
    "assets/overlap-hero-light.svg": heroSvg(hero, "light"),
    "assets/overlap-hero-dark.svg": heroSvg(hero, "dark"),
    "assets/overlap-map-light.svg": mapSvg(matrix, "light"),
    "assets/overlap-map-dark.svg": mapSvg(matrix, "dark"),
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(files())) {
    writeFileSync(new URL(`../${name}`, import.meta.url), text);
    console.log(`${name}  ${Buffer.byteLength(text).toLocaleString("en-US")} bytes`);
  }
}
