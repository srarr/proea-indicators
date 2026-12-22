// The 21 signals of the overlap engine. Each one answers yes or no on a closed bar.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// Node 20+, no dependencies, no network. The maths follows TradingView's Pine v6 built-ins: an EMA and a Wilder average
// start from the simple average of their first bars, a standard deviation divides by n, a comparison is strict unless
// the rule says "or more".
//
// A chart is { open, high, low, close }: four arrays of the same length, oldest bar first.

const nan = (n) => new Float64Array(n).fill(NaN);

/** Simple average of the last `len` values. */
export function sma(x, len) {
  const out = nan(x.length);
  for (let i = len - 1; i < x.length; i++) {
    let sum = 0;
    for (let j = i - len + 1; j <= i; j++) sum += x[j];
    out[i] = sum / len;
  }
  return out;
}

// Exponential smoothing that starts from the simple average of the first `len` values, as ta.ema and ta.rma do.
function smooth(x, len, alpha) {
  const out = nan(x.length);
  let first = 0;
  while (first < x.length && Number.isNaN(x[first])) first++;
  const start = first + len - 1;
  if (start >= x.length) return out;
  let value = 0;
  for (let i = first; i <= start; i++) value += x[i];
  value /= len;
  out[start] = value;
  for (let i = start + 1; i < x.length; i++) {
    value = alpha * x[i] + (1 - alpha) * value;
    out[i] = value;
  }
  return out;
}
export const ema = (x, len) => smooth(x, len, 2 / (len + 1));
/** Wilder's average: the smoothing inside RSI, ATR and ADX. */
export const rma = (x, len) => smooth(x, len, 1 / len);

export function highest(x, len) {
  const out = nan(x.length);
  for (let i = len - 1; i < x.length; i++) {
    let top = x[i];
    for (let j = i - len + 1; j < i; j++) if (x[j] > top) top = x[j];
    out[i] = top;
  }
  return out;
}
export function lowest(x, len) {
  const out = nan(x.length);
  for (let i = len - 1; i < x.length; i++) {
    let low = x[i];
    for (let j = i - len + 1; j < i; j++) if (x[j] < low) low = x[j];
    out[i] = low;
  }
  return out;
}

/** Population standard deviation, as ta.stdev and ta.bb use it. */
export function stdev(x, len) {
  const mean = sma(x, len);
  const out = nan(x.length);
  for (let i = len - 1; i < x.length; i++) {
    let sum = 0;
    for (let j = i - len + 1; j <= i; j++) sum += (x[j] - mean[i]) ** 2;
    out[i] = Math.sqrt(sum / len);
  }
  return out;
}

/** The full RSI formula, 0 to 100. */
export function rsi(close, len) {
  const up = nan(close.length);
  const down = nan(close.length);
  for (let i = 1; i < close.length; i++) {
    const change = close[i] - close[i - 1];
    up[i] = Math.max(change, 0);
    down[i] = Math.max(-change, 0);
  }
  const gain = rma(up, len);
  const loss = rma(down, len);
  return gain.map((g, i) =>
    Number.isNaN(g) ? NaN : loss[i] === 0 ? 100 : g === 0 ? 0 : 100 - 100 / (1 + g / loss[i]),
  );
}

// True range. ATR counts the first bar's high - low; ta.dmi leaves the first bar out.
function trueRange({ high, low, close }, countFirst) {
  const out = nan(close.length);
  if (countFirst) out[0] = high[0] - low[0];
  for (let i = 1; i < close.length; i++)
    out[i] = Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1]));
  return out;
}

/** +DI, -DI and ADX, as ta.dmi(len, len) returns them. */
export function dmi(bars, len) {
  const { high, low, close } = bars;
  const n = close.length;
  const plusMove = nan(n);
  const minusMove = nan(n);
  for (let i = 1; i < n; i++) {
    const up = high[i] - high[i - 1];
    const down = low[i - 1] - low[i];
    plusMove[i] = up > down && up > 0 ? up : 0;
    minusMove[i] = down > up && down > 0 ? down : 0;
  }
  const range = rma(trueRange(bars, false), len);
  const share = (moves) => {
    let last = NaN;
    return rma(moves, len).map((move, i) => {
      const value = (100 * move) / range[i];
      if (Number.isFinite(value)) last = value;
      return last;
    });
  };
  const plus = share(plusMove);
  const minus = share(minusMove);
  const spread = plus.map((p, i) => {
    const sum = p + minus[i];
    return Math.abs(p - minus[i]) / (sum === 0 ? 1 : sum);
  });
  return { plus, minus, adx: rma(spread, len).map((v) => 100 * v) };
}

/** 1 while the Supertrend points up, 0 while it points down. ta.supertrend(factor, len) writes these as -1 and +1. */
export function supertrendUp(bars, factor, len) {
  const { high, low, close } = bars;
  const atr = rma(trueRange(bars, true), len);
  const out = nan(close.length);
  let upper = 0;
  let lower = 0;
  let up = false;
  for (let i = 0; i < close.length; i++) {
    if (Number.isNaN(atr[i])) continue;
    const middle = (high[i] + low[i]) / 2;
    const rawUpper = middle + factor * atr[i];
    const rawLower = middle - factor * atr[i];
    if (i === 0 || Number.isNaN(atr[i - 1])) {
      upper = rawUpper;
      lower = rawLower;
      continue; // no direction yet: ta.supertrend prints a placeholder here
    }
    if (rawLower > lower || close[i - 1] < lower) lower = rawLower;
    if (rawUpper < upper || close[i - 1] > upper) upper = rawUpper;
    up = up ? !(close[i] < lower) : close[i] > upper;
    out[i] = up ? 1 : 0;
  }
  return out;
}

/** Parabolic SAR, the steps of the reference code in TradingView's Pine manual (ta.sar). */
export function sar({ high, low, close }, start, step, max) {
  const out = nan(close.length);
  let value = NaN;
  let extreme = NaN;
  let speed = start;
  let below = false;
  for (let i = 1; i < close.length; i++) {
    let fresh = false;
    if (i === 1) {
      below = close[1] > close[0];
      extreme = below ? high[1] : low[1];
      value = below ? low[0] : high[0];
      fresh = true;
    }
    value += speed * (extreme - value);
    if (below ? value > low[i] : value < high[i]) {
      fresh = true;
      value = below ? Math.max(high[i], extreme) : Math.min(low[i], extreme);
      below = !below;
      extreme = below ? high[i] : low[i];
      speed = start;
    }
    if (!fresh && (below ? high[i] > extreme : low[i] < extreme)) {
      extreme = below ? high[i] : low[i];
      speed = Math.min(speed + step, max);
    }
    for (let back = 1; back <= Math.min(2, i); back++)
      value = below ? Math.min(value, low[i - back]) : Math.max(value, high[i - back]);
    out[i] = value;
  }
  return out;
}

/** McGinley Dynamic started from the simple average of its first `len` closes, as Bot Stack uses it. */
export function mcginley(close, len, k) {
  const seed = sma(close, len);
  const out = nan(close.length);
  for (let i = len - 1; i < close.length; i++) {
    const last = i === len - 1 ? NaN : out[i - 1];
    if (Number.isNaN(last)) out[i] = seed[i];
    else {
      const ratio = close[i] / last;
      out[i] = last + (close[i] - last) / (k * len * ratio * ratio * ratio * ratio);
    }
  }
  return out;
}

function heikinAshiGreen({ open, high, low, close }) {
  const out = nan(close.length);
  let haOpen = (open[0] + close[0]) / 2;
  let haClose = NaN;
  for (let i = 0; i < close.length; i++) {
    if (i > 0) haOpen = (haOpen + haClose) / 2;
    haClose = (open[i] + high[i] + low[i] + close[i]) / 4;
    out[i] = haClose > haOpen ? 1 : 0;
  }
  return out;
}

// Yes (1), no (0) or not ready (NaN), bar by bar.
const above = (a, b) => a.map((v, i) => (Number.isNaN(v) || Number.isNaN(b[i]) ? NaN : v > b[i] ? 1 : 0));
const aboveLevel = (a, level) => a.map((v) => (Number.isNaN(v) ? NaN : v > level ? 1 : 0));
const middleOf = (bars, len) => {
  const low = lowest(bars.low, len);
  return highest(bars.high, len).map((v, i) => (v + low[i]) / 2);
};
const macdLine = (close) => {
  const slow = ema(close, 26);
  return ema(close, 12).map((v, i) => v - slow[i]);
};

// The order below is the order of every row and column in matrix.json. Other code reads it: add at the end, never insert.
const TABLE = [
  ["rsi", "RSI", "oscillator", "RSI(14) above 50", (b) => aboveLevel(rsi(b.close, 14), 50)],
  ["stoch", "Stochastic", "oscillator",
    "Close above the middle of the 14-bar high-low range (the same as raw %K above 50, or Williams %R above -50)",
    (b) => above(b.close, middleOf(b, 14))],
  ["cci", "CCI", "oscillator", "CCI(20) above 0", (b) => {
    const typical = b.close.map((c, i) => (b.high[i] + b.low[i] + c) / 3);
    return above(typical, sma(typical, 20));
  }],
  ["pctb", "Bollinger %B", "oscillator", "Close above SMA(20) (the same as Bollinger %B above 0.5)",
    (b) => above(b.close, sma(b.close, 20))],
  ["macd0", "MACD above 0", "oscillator", "MACD(12, 26) above 0", (b) => aboveLevel(macdLine(b.close), 0)],
  ["macdsig", "MACD over signal", "oscillator", "MACD(12, 26) above its 9-bar signal line", (b) => {
    const line = macdLine(b.close);
    return above(line, ema(line, 9));
  }],
  ["mom", "Momentum", "oscillator", "Close above the close 10 bars back",
    (b) => b.close.map((c, i) => (i < 10 ? NaN : c > b.close[i - 10] ? 1 : 0))],
  ["ao", "Awesome Oscillator", "oscillator", "Awesome Oscillator above 0", (b) => {
    const middle = b.high.map((h, i) => (h + b.low[i]) / 2);
    return above(sma(middle, 5), sma(middle, 34));
  }],
  ["supertrend", "Supertrend", "trend", "Supertrend(3, 10) points up", (b) => supertrendUp(b, 3, 10)],
  ["kijun", "Ichimoku Kijun", "trend", "Close above the middle of the 26-bar high-low range (the Kijun line)",
    (b) => above(b.close, middleOf(b, 26))],
  ["di", "+DI over -DI", "trend", "+DI(14) above -DI(14)", (b) => {
    const { plus, minus } = dmi(b, 14);
    return above(plus, minus);
  }],
  ["psar", "Parabolic SAR", "trend", "Close above Parabolic SAR(0.02, 0.02, 0.2)", (b) => above(b.close, sar(b, 0.02, 0.02, 0.2))],
  ["ha", "Heikin Ashi", "trend", "Heikin Ashi candle is green (its close above its open)", heikinAshiGreen],
  ["mcginley", "McGinley", "average", "Close above McGinley Dynamic(14)", (b) => above(b.close, mcginley(b.close, 14, 1))],
  ["ema20", "EMA 20", "average", "Close above EMA(20)", (b) => above(b.close, ema(b.close, 20))],
  ["ema50", "EMA 50", "average", "Close above EMA(50)", (b) => above(b.close, ema(b.close, 50))],
  ["sma200", "SMA 200", "average", "Close above SMA(200)", (b) => above(b.close, sma(b.close, 200))],
  ["ema9x21", "EMA 9 over 21", "average", "EMA(9) above EMA(21)", (b) => above(ema(b.close, 9), ema(b.close, 21))],
  ["ema20x50", "EMA 20 over 50", "average", "EMA(20) above EMA(50)", (b) => above(ema(b.close, 20), ema(b.close, 50))],
  ["adx25", "ADX 25", "filter", "ADX(14) at 25 or more",
    (b) => dmi(b, 14).adx.map((v) => (Number.isNaN(v) ? NaN : v >= 25 ? 1 : 0))],
  ["bbw", "Bollinger width", "filter", "Bollinger band width(20, 2) above its own 20-bar average", (b) => {
    const middle = sma(b.close, 20);
    const width = stdev(b.close, 20).map((s, i) => (4 * s) / middle[i]);
    const average = nan(width.length);
    average.set(sma(width.subarray(19), 20), 19);
    return above(width, average);
  }],
];

/** The public list: { id, label, rule, kind }. kind is oscillator, trend, average or filter. */
export const SIGNALS = TABLE.map(([id, label, kind, rule]) => Object.freeze({ id, label, rule, kind }));
export const IDS = SIGNALS.map((s) => s.id);

/** Every signal's answer on every bar of one chart: { id: Float64Array of 1, 0 or NaN while it has no value yet }. */
export function answers(chart) {
  const bars = Object.fromEntries(["open", "high", "low", "close"].map((k) => [k, Float64Array.from(chart[k])]));
  return Object.fromEntries(TABLE.map(([id, , , , test]) => [id, test(bars)]));
}

/** Close above EMA(27): the moving average that RSI(14) above 50 repeats. Not one of the 21. */
export const aboveEma27 = (close) => above(close, ema(close, 27));
