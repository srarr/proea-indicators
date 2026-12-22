#!/usr/bin/env node
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node run.mjs        writes results.json and chart.svg beside this file; the same bytes every time
//
// Makes random price charts, finds every C2 closure on them with coin-line.mjs and counts how often C1's other side is
// touched before C2's swept extreme. Node 20+, no dependencies, no network, no market data.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { coinLine, findSetups, resultInR, row, verdict, FURTHER, MIN_SETUPS } from "./coin-line.mjs";

export const PAIRINGS = [4, 12, 16, 24]; // chart candles in one higher-timeframe candle
export const VOLATILITY = ["constant", "changing"];
export const CHARTS = 400; // of each kind
export const HTF_CANDLES = 300; // on each chart
export const STEPS = 480; // price steps inside a chart candle; 480 to 7,680 where volatility changes
const COARSE = 120; // the same study once with fewer steps, to show how much that matters
const HEADLINE = 16; // 15 minutes in 4 hours

/** Seeded random numbers (mulberry32): the same seed gives the same chart on every machine. */
function random(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

// Eight one-tick steps at a time: for each byte, where price ends, its highest and its lowest point on the way.
const END = new Int8Array(256);
const TOP = new Int8Array(256);
const BOTTOM = new Int8Array(256);
for (let byte = 0; byte < 256; byte++) {
  let at = 0;
  for (let k = 0; k < 8; k++) {
    at += (byte >> k) & 1 ? 1 : -1;
    TOP[byte] = Math.max(TOP[byte], at);
    BOTTOM[byte] = Math.min(BOTTOM[byte], at);
  }
  END[byte] = at;
}

/**
 * One chart of a price that moves one tick at a time, up or down with equal chance. A stop and a target are whole ticks
 * from the reference, so price lands on them exactly and the chance of the target first is risk / (risk + reward).
 * With changing volatility the number of ticks per candle drifts, so quiet and busy hours come in clusters.
 */
export function chart(seed, bars, volatility, ticks = STEPS) {
  const next = random(seed);
  const share = () => next() / 4294967296;
  const out = [];
  let price = 0;
  let mood = 0;
  let bits = 0;
  let left = 0;
  for (let i = 0; i < bars; i++) {
    let steps = ticks;
    if (volatility === "changing") {
      mood = 0.97 * mood + 0.25 * (share() + share() + share() + share() - 2);
      steps = 8 * Math.round((ticks / 8) * 4 ** Math.min(2, Math.max(0, 1 + mood)));
    }
    let high = price;
    let low = price;
    const open = price;
    for (let k = 0; k < steps; k += 8) {
      if (left === 0) {
        bits = next();
        left = 4;
      }
      const byte = bits & 255;
      bits >>>= 8;
      left--;
      if (price + TOP[byte] > high) high = price + TOP[byte];
      if (price + BOTTOM[byte] < low) low = price + BOTTOM[byte];
      price += END[byte];
    }
    out.push({ o: open, h: high, l: low, c: price });
  }
  return out;
}

const points = (share) => (share === null ? null : Number((100 * share).toFixed(2)));
const twoPlaces = (x) => x.toFixed(2).replace("-0.00", "0.00");
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

function publish(setups) {
  const r = row(setups);
  const made = setups.map(resultInR).filter((x) => x !== null);
  const closed = setups.filter((s) => s.closedAt !== null);
  return {
    setups: r.setups,
    reached_pct: points(r.reached),
    coin_pct: points(r.coin),
    gap_points: points(r.gap),
    smallest_gap_points: points(r.smallest),
    average_r: Number((made.reduce((sum, x) => sum + x, 0) / made.length).toFixed(3)),
    median_reward_to_risk: Number(middle(closed.map((s) => (1 - s.coin) / s.coin)).toFixed(2)),
  };
}

/** One kind of chart: its three rows, and what a single chart of that kind would have printed. */
function kind(per, volatility, seedBase) {
  const everything = [];
  const perChart = [];
  for (let k = 0; k < CHARTS; k++) {
    const setups = findSetups(chart(seedBase + k, per * HTF_CANDLES, volatility), per);
    everything.push(...setups);
    perChart.push(coinLine(setups));
  }
  const printed = (name) => perChart.map((c) => c[name]).filter((r) => r.setups >= MIN_SETUPS);
  const outside = (name) => {
    const rows = printed(name);
    return { charts: rows.length, further_pct: rows.length ? points(rows.filter((r) => verdict(r) === FURTHER).length / rows.length) : null };
  };
  const any = perChart.filter((c) => [c.all, c.with_cisd, c.without_cisd].some((r) => verdict(r) === FURTHER)).length;
  return {
    everything,
    result: {
      chart_candles_per_higher_candle: per,
      volatility,
      all: publish(everything),
      with_cisd: publish(everything.filter((s) => s.cisd)),
      without_cisd: publish(everything.filter((s) => !s.cisd)),
      still_open: everything.filter((s) => s.result === "open").length,
      skipped: everything.filter((s) => s.result === "skipped").length,
      both_in_one_candle: everything.filter((s) => s.both).length,
      one_chart: {
        median_setups: middle(perChart.map((c) => c.all.setups)),
        median_smallest_gap_points: points(middle(printed("all").map((r) => r.smallest))),
        all: outside("all"),
        with_cisd: outside("with_cisd"),
        without_cisd: outside("without_cisd"),
        any_row_further_pct: points(any / CHARTS),
      },
    },
  };
}

/** How often "too few to tell" is printed when setups really do beat the coin by `lift`: drawn from real stop and target distances. */
function whenTheGapIsReal(coins) {
  const next = random(2026);
  const share = () => next() / 4294967296;
  const draws = 4000;
  const table = [];
  for (const setups of [30, 60, 100, 200, 400, 1000]) {
    const line = { setups };
    for (const lift of [0, 0.05, 0.1]) {
      let quiet = 0;
      for (let d = 0; d < draws; d++) {
        let reached = 0;
        let coin = 0;
        let spread = 0;
        for (let i = 0; i < setups; i++) {
          const p = coins[Math.floor(share() * coins.length)];
          coin += p;
          spread += p * (1 - p);
          if (share() < Math.min(1, p + lift)) reached++;
        }
        if (Math.abs(reached - coin) <= 2 * Math.sqrt(spread)) quiet++;
      }
      line[`true_gap_${lift * 100}_points`] = Math.round((100 * quiet) / draws);
    }
    table.push(line);
  }
  return table;
}

/** The whole study as one object. */
export function study() {
  const results = [];
  const pooled = [];
  let coins = [];
  VOLATILITY.forEach((volatility, v) =>
    PAIRINGS.forEach((per, p) => {
      const one = kind(per, volatility, 1_000_000 * (v * PAIRINGS.length + p + 1));
      results.push(one.result);
      pooled.push(...one.everything);
      if (per === HEADLINE && volatility === "constant") coins = one.everything.filter((s) => s.coin !== null).map((s) => s.coin);
    }),
  );
  const coarse = [];
  for (let k = 0; k < CHARTS; k++) coarse.push(...findSetups(chart(9_000_000 + k, HEADLINE * HTF_CANDLES, "constant", COARSE), HEADLINE));
  return {
    about: "Fractal Model C2 closures on random prices. No market data. Shares are per cent, gaps are points, before costs.",
    settings: { charts_of_each_kind: CHARTS, higher_candles_per_chart: HTF_CANDLES, price_steps_per_chart_candle: { constant: STEPS, changing: [STEPS, STEPS * 16] } },
    headline: { chart_candles_per_higher_candle: HEADLINE, volatility: "constant" },
    results,
    pooled: { all: publish(pooled), with_cisd: publish(pooled.filter((s) => s.cisd)), without_cisd: publish(pooled.filter((s) => !s.cisd)) },
    with_120_price_steps: { all: publish(coarse), with_cisd: publish(coarse.filter((s) => s.cisd)), without_cisd: publish(coarse.filter((s) => !s.cisd)) },
    too_few_printed_pct: whenTheGapIsReal(coins),
  };
}

export const headline = (results) =>
  results.results.find((r) => r.chart_candles_per_higher_candle === HEADLINE && r.volatility === "constant");

/** The picture: reached beside coin for the three rows of the headline pairing. */
export function chartSvg(results) {
  const h = headline(results);
  const [ink, soft, blue, grey] = ["#191919", "#57606a", "#257de0", "#8c959f"];
  const [left, scale] = [270, 10]; // where the bars start, and pixels per point
  const text = (x, y, size, fill, words, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${extra}>${words}</text>`;
  const bold = ' font-weight="700"';
  const bar = (y, share, fill) => `<path d="M${left} ${y}h${(share * scale - 4).toFixed(1)}a4 4 0 0 1 4 4v22a4 4 0 0 1 -4 4H${left}z" fill="${fill}"/>`;
  const rows = [["All setups", h.all], ["With CISD", h.with_cisd], ["Without CISD", h.without_cisd]];
  const body = [
    text(30, 58, 38, ink, "Random prices. Same rule. No money made.", bold),
    text(30, 100, 27, soft, "C2 closures that reached C1's other side before C2's extreme"),
    `<rect x="30" y="126" width="24" height="24" rx="3" fill="${blue}"/>`, text(64, 147, 27, soft, "reached"),
    `<rect x="190" y="126" width="24" height="24" rx="3" fill="${grey}"/>`, text(224, 147, 27, soft, "a coin flip with the same stops and targets"),
  ];
  rows.forEach(([name, r], i) => {
    const y = 184 + i * 104;
    body.push(text(left - 18, y + 27, 27, ink, name, `${bold} text-anchor="end"`), text(left - 18, y + 57, 23, soft, `${r.setups.toLocaleString("en-US")} setups`, ' text-anchor="end"'));
    body.push(bar(y, r.reached_pct, blue), text(left + r.reached_pct * scale + 12, y + 25, 27, ink, `${r.reached_pct.toFixed(1)}%`, bold));
    body.push(bar(y + 32, r.coin_pct, grey), text(left + r.coin_pct * scale + 12, y + 57, 27, ink, `${r.coin_pct.toFixed(1)}%`));
  });
  body.push(`<path d="M${left} 176v292" stroke="${soft}" stroke-width="2"/>`);
  const made = rows.map(([, r]) => twoPlaces(r.average_r)).join(", ");
  body.push(text(30, 516, 27, ink, `Average per setup, before costs: ${made} times the risk.`));
  body.push(text(30, 554, 27, ink, "A CISD puts you closer to the target and further from the stop."));
  const words = `${rows.map(([name, r]) => `${name}: ${r.reached_pct.toFixed(1)}% reached, coin ${r.coin_pct.toFixed(1)}%`).join(". ")}. ${results.settings.charts_of_each_kind} random charts, ${h.chart_candles_per_higher_candle} chart candles per higher-timeframe candle.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 584" width="980" height="584" role="img" aria-labelledby="t d" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
<title id="t">C2 closures on random prices, beside a coin flip</title>
<desc id="d">${words}</desc>
<rect width="980" height="584" rx="12" fill="#ffffff"/>
${body.join("\n")}
</svg>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = study();
  writeFileSync(new URL("results.json", import.meta.url), `${JSON.stringify(results, null, 2)}\n`);
  writeFileSync(new URL("chart.svg", import.meta.url), chartSvg(results));
  const line = (r) => `${String(r.setups).padStart(7)} setups   reached ${r.reached_pct.toFixed(1)}%   coin ${r.coin_pct.toFixed(1)}%   gap ${r.gap_points.toFixed(1)}   average ${twoPlaces(r.average_r)} R`;
  for (const r of results.results) {
    console.log(`\n${r.chart_candles_per_higher_candle} chart candles per higher-timeframe candle, ${r.volatility} volatility`);
    console.log(`  all setups    ${line(r.all)}\n  with CISD     ${line(r.with_cisd)}\n  without CISD  ${line(r.without_cisd)}`);
  }
}
