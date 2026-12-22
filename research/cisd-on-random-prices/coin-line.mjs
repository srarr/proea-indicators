// The coin line of indicators/fractal-model/fractal-model.pine, step by step the same, as plain JavaScript.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// Setup: C2 trades beyond exactly one side of C1 and closes back inside.
// Reference: the open of the first chart candle after C2 closes.
// Stop: C2's swept extreme. Target: C1's other side. A setup already at or beyond either is skipped.
// Result: which of the two is touched first. Both in one candle counts as the stop. Open setups are shown apart.
// Coin: the average of risk / (risk + reward).
// Smallest gap this many setups could show: 2 x sqrt(sum of p(1-p)) / n, where p is each setup's risk / (risk + reward).
// CISD: the first chart close, before C2 closes, back through the open of the run of candles that made the swept extreme.
// It tests the C2 closure only: no bias, no point of interest, no costs. A count, not a backtest.
//
// Node 20+, no dependencies, no network. One difference from the script: here a higher-timeframe candle is a fixed
// number of chart candles, counted from the first bar; on a chart TradingView's own clock decides.

export const MIN_SETUPS = 30;
export const TOO_FEW = "too few to tell from a coin flip";
export const FURTHER = "further from a coin flip than chance usually gives";

/**
 * Every C2 closure on one chart, in order. `bars` is [{ o, h, l, c }], `per` the chart candles in one higher-timeframe
 * candle. Each setup: dir (1: C2 swept C1's low, -1: its high), bar (C3's first chart candle), cisd, reference, stop,
 * target, coin (its p), result ("target", "stop", "open" or "skipped"), both (stop and target in one candle), closedAt.
 */
export function findSetups(bars, per) {
  const found = [];
  let running = [];
  const htf = []; // closed higher-timeframe candles
  let forming = null;
  let downRunOpen = null; // the open of the latest run of down-closing chart candles
  let upRunOpen = null;
  let swept = { low: null, high: null, bullLine: null, bearLine: null, bull: false, bear: false };

  bars.forEach((bar, i) => {
    const before = bars[i - 1];
    if (bar.c < bar.o && !(before && before.c < before.o)) downRunOpen = bar.o;
    if (bar.c > bar.o && !(before && before.c > before.o)) upRunOpen = bar.o;

    if (i % per === 0) {
      if (forming) htf.push(forming);
      const c2 = htf[htf.length - 1];
      const c1 = htf[htf.length - 2];
      if (c1) {
        const inside = c2.c > c1.l && c2.c < c1.h;
        const bull = inside && c2.l < c1.l && c2.h <= c1.h;
        const bear = inside && c2.h > c1.h && c2.l >= c1.l;
        if (bull || bear) {
          const dir = bull ? 1 : -1;
          const stop = bull ? c2.l : c2.h;
          const target = bull ? c1.h : c1.l;
          const risk = dir * (bar.o - stop);
          const reward = dir * (target - bar.o);
          const counted = risk > 0 && reward > 0;
          const setup = {
            dir, bar: i, cisd: bull ? swept.bull : swept.bear, reference: bar.o, stop, target,
            coin: counted ? risk / (risk + reward) : null, result: counted ? "open" : "skipped", both: false, closedAt: null,
          };
          found.push(setup);
          if (counted) running.push(setup);
        }
      }
      forming = { o: bar.o, h: bar.h, l: bar.l, c: bar.c };
      swept = { low: null, high: null, bullLine: null, bearLine: null, bull: false, bear: false };
    } else {
      forming.h = Math.max(forming.h, bar.h);
      forming.l = Math.min(forming.l, bar.l);
      forming.c = bar.c;
    }

    // The forming candle against the last closed one: the sweep, then the CISD.
    const c1 = htf[htf.length - 1];
    if (c1) {
      if (bar.l < c1.l && (swept.low === null || bar.l < swept.low)) {
        swept.low = bar.l;
        swept.bullLine = downRunOpen;
        swept.bull = false;
      }
      if (bar.h > c1.h && (swept.high === null || bar.h > swept.high)) {
        swept.high = bar.h;
        swept.bearLine = upRunOpen;
        swept.bear = false;
      }
      if (swept.bullLine !== null && bar.c > swept.bullLine) swept.bull = true;
      if (swept.bearLine !== null && bar.c < swept.bearLine) swept.bear = true;
    }

    // Which side does each running setup touch first? C3's first chart candle is the first one read.
    running = running.filter((s) => {
      const stopped = s.dir > 0 ? bar.l <= s.stop : bar.h >= s.stop;
      const touched = s.dir > 0 ? bar.h >= s.target : bar.l <= s.target;
      if (!stopped && !touched) return true;
      s.result = touched && !stopped ? "target" : "stop";
      s.both = stopped && touched;
      s.closedAt = i;
      return false;
    });
  });
  return found;
}

/** One row of the table from any list of setups: the closed ones only. Shares are fractions from 0 to 1. */
export function row(setups) {
  const closed = setups.filter((s) => s.result === "target" || s.result === "stop");
  const n = closed.length;
  const reached = closed.filter((s) => s.result === "target").length;
  const coin = closed.reduce((sum, s) => sum + s.coin, 0);
  const spread = closed.reduce((sum, s) => sum + s.coin * (1 - s.coin), 0);
  return {
    setups: n,
    reached: n ? reached / n : null,
    coin: n ? coin / n : null,
    gap: n ? (reached - coin) / n : null,
    smallest: n ? (2 * Math.sqrt(spread)) / n : null,
  };
}

/** The words under the table, or null under 30 setups, where the script prints the count only. */
export function verdict(r) {
  if (r.setups < MIN_SETUPS) return null;
  return Math.abs(r.gap) <= r.smallest ? TOO_FEW : FURTHER;
}

/** The three rows, always together, and what is shown apart from them. */
export function coinLine(setups) {
  return {
    all: row(setups),
    with_cisd: row(setups.filter((s) => s.cisd)),
    without_cisd: row(setups.filter((s) => !s.cisd)),
    still_open: setups.filter((s) => s.result === "open").length,
    skipped: setups.filter((s) => s.result === "skipped").length,
    both_in_one_candle: setups.filter((s) => s.both).length,
  };
}

/** What a setup made in multiples of its own risk, before costs: reward / risk at the target, -1 at the stop. */
export function resultInR(s) {
  return s.result === "target" ? (1 - s.coin) / s.coin : s.result === "stop" ? -1 : null;
}
