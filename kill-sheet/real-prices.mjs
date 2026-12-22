// The best of many settings on ten years of real prices, put through the sheet, then traded on the five years after.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/real-prices.mjs      prints the result and writes real-prices.json (about ten seconds)
//
// The design was fixed before the first run: six dollar pairs from the Federal Reserve's H.10 daily rates
// (overlap/data/), three textbook rules, every setting in the grid below, ten years to pick from and the next five to
// check, a new start every five years from 1975. The pick is the setting with the largest t-statistic that has at least
// 30 trades. Each trade pays 0.03% of its size for the round trip. The rates are noon rates without interest, so this is
// a test of picking, not a record of a tradable system.
import { readFileSync, writeFileSync } from "node:fs";
import { behind, bestOf, killLine, LIMITS, luck, random, separate, tail } from "./kill-sheet.mjs";

/** JSON with one row a line, so that a change to it can be read. */
const perLine = (v) => JSON.stringify(v, null, 1).replace(/[{[][^{}[\]]*[}\]]/g, (m) => m.replace(/\n\s*/g, " "));
const COST = 0.0003, PICK = 10, AFTER = 5, STARTS = [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010];
const [head, ...lines] = readFileSync(new URL("../overlap/data/h10-daily.csv", import.meta.url), "utf8").trim().split("\n").map((l) => l.split(","));
const PAIRS = head.slice(1);

const highest = (p, i, n) => { let m = -Infinity; for (let k = i - n; k < i; k++) if (p[k] > m) m = p[k]; return m; };
const lowest = (p, i, n) => { let m = Infinity; for (let k = i - n; k < i; k++) if (p[k] < m) m = p[k]; return m; };
const average = (p, n) => { const out = new Float64Array(p.length).fill(NaN); let s = 0; for (let i = 0; i < p.length; i++) { s += p[i]; if (i >= n) s -= p[i - n]; if (i >= n - 1) out[i] = s / n; } return out; };

/** Each rule gives the position to hold after bar i: 1, -1 or 0. Long and short, decided on the bar's own close. */
export const RULES = {
  breakout: {
    label: "Channel breakout", name: ([a, b]) => `a new ${a}-day high or low, out at the ${b}-day one`,
    grid: [10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150].flatMap((a) => [5, 10, 15, 20, 30, 40, 50, 60, 75].filter((b) => b < a).map((b) => [a, b])),
    run(p, [a, b]) { let pos = 0; return p.map((c, i) => { if (i < a) return 0; if (c > highest(p, i, a)) pos = 1; else if (c < lowest(p, i, a)) pos = -1; else if ((pos > 0 && c < lowest(p, i, b)) || (pos < 0 && c > highest(p, i, b))) pos = 0; return pos; }); },
  },
  cross: {
    label: "Moving average cross", name: ([a, b]) => `the ${a}-day average over or under the ${b}-day one`,
    grid: [2, 5, 8, 10, 15, 20, 25, 30, 40, 50].flatMap((a) => [15, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200].filter((b) => b >= 1.5 * a).map((b) => [a, b])),
    run(p, [a, b]) { const f = average(p, a), s = average(p, b); return p.map((_, i) => (i < b ? 0 : f[i] > s[i] ? 1 : -1)); },
  },
  reversion: {
    label: "Bollinger reversion", name: ([n, k]) => `${k} deviations from the ${n}-day average, out at the average`,
    grid: [5, 8, 10, 12, 15, 20, 25, 30, 40, 50].flatMap((n) => [0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3].map((k) => [n, k])),
    run(p, [n, k]) { const m = average(p, n), sq = average(p.map((c) => c * c), n); let pos = 0; return p.map((c, i) => { if (i < n) return 0; const d = Math.sqrt(Math.max(0, sq[i] - m[i] * m[i])); if (c < m[i] - k * d) pos = 1; else if (c > m[i] + k * d) pos = -1; else if ((pos > 0 && c >= m[i]) || (pos < 0 && c <= m[i])) pos = 0; return pos; }); },
  },
};

/** The trades of a rule between two dates, as % of the position, filled at the next day's rate. */
export function trades(p, days, pos, from, to, cost = COST) {
  const out = [];
  let side = 0, at = 0, entry = 0;
  for (let i = 1; i < p.length; i++) {
    const inside = days[i] >= from && days[i] < to, want = inside ? pos[i - 1] : 0;
    if (want === side) continue;
    if (side) out.push({ pnl: side * (p[i] / at - 1) - cost, entry, exit: i, dir: side, in: at, out: p[i] });
    side = want; at = p[i]; entry = i;
  }
  return out;
}

const PRICES = Object.fromEntries(PAIRS.map((pair, k) => { const rows = lines.filter((l) => l[k + 1]); return [pair, { days: rows.map((l) => l[0]), p: rows.map((l) => Number(l[k + 1])) }]; }));
const total = (t) => t.reduce((s, x) => s + x.pnl, 0);
const tOf = (t) => { const n = t.length, m = total(t) / n; return (m / Math.sqrt(t.reduce((s, x) => s + (x.pnl - m) ** 2, 0) / (n - 1))) * Math.sqrt(n); };

/**
 * How often a line would have stopped a strategy whose edge was gone from its first live day, over the trades it really
 * made: the backtest's own trades with their average taken out, drawn again 1,000 times. What the line could do at most.
 */
function could(x, line, length, R, runs = 1000) {
  const own = x.reduce((a, b) => a + b, 0) / x.length; let hit = 0;
  for (let r = 0; r < runs; r++) { let f = 0; for (let i = 0; i < length; i++) { f = Math.max(0, f + line.climb - (x[Math.floor(R() * x.length)] - own)); if (f > line.line) { hit++; break; } } }
  return hit / runs;
}

export function study() {
  const R = random(12);
  const rows = [];
  for (const pair of PAIRS) {
    const { days, p } = PRICES[pair];
    for (const [rule, r] of Object.entries(RULES)) {
      const runs = r.grid.map((s) => ({ s, pos: r.run(p, s) }));
      for (const start of STARTS) {
        const a = `${start}-01-01`, b = `${start + PICK}-01-01`, c = `${start + PICK + AFTER}-01-01`;
        if (days[0] > a) continue;
        let best = null;
        for (const { s, pos } of runs) { const t = trades(p, days, pos, a, b); if (t.length < 30) continue; const score = tOf(t); if (!best || score > best.score) best = { s, pos, t, score }; }
        if (!best || total(best.t) <= 0) continue;
        const x = Float64Array.from(best.t, (t) => t.pnl), q = luck(x), next = trades(p, days, best.pos, b, c), count = separate(r.grid.length), line = killLine(x, q, { count });
        rows.push({ pair, rule, start, setting: best.s, tries: r.grid.length, trades: best.t.length, picked: total(best.t) / PICK, p: q.p, best: q.p === null ? null : bestOf(q.p, count), said: ((line?.pace ?? 0) * x.length) / PICK, crossed: line ? behind(next.map((t) => t.pnl), line.climb).worst > line.line : null, could: line ? could(x, line, next.length, R) : null, like: line && next.length >= 10 ? Number(tail((line.pace - total(next) / next.length) / (line.spread * Math.sqrt(1 / next.length + 1 / x.length))).toPrecision(3)) : null, after: total(next) / AFTER, afterTrades: next.length });
      }
    }
  }
  return rows;
}

if (process.argv[1]?.endsWith("real-prices.mjs")) {
  const rows = study(), mean = (v) => v.reduce((a, b) => a + b, 0) / v.length, r4 = (v) => Math.round(v * 1e4) / 1e4;
  const group = (name, keep) => { const g = rows.filter(keep); return g.length ? { name, count: g.length, picked: r4(mean(g.map((r) => r.picked))), said: r4(mean(g.map((r) => r.said))), after: r4(mean(g.map((r) => r.after))), made: g.filter((r) => r.after > 0).length } : { name, count: 0 }; };
  const groups = [group("All the picks", () => true), group("ALIVE", (r) => r.best !== null && r.best < 0.05), group("IN DOUBT", (r) => r.best === null || (r.best >= 0.05 && r.best < 0.5)), group("DEAD", (r) => r.best !== null && r.best >= 0.5), group("Looks real on its own (p under 5%)", (r) => r.p !== null && r.p < 0.05), group("All the picks from 1985 on", (r) => r.start >= 1985)];
  // Does ALIVE beat the rest inside one start year? Shuffle the labels inside each year and see how often they do as well.
  const alive = rows.map((r) => r.best !== null && r.best < 0.05), byYear = Map.groupBy ? Map.groupBy(rows.map((_, i) => i), (i) => rows[i].start) : rows.reduce((m, r, i) => m.set(r.start, [...(m.get(r.start) ?? []), i]), new Map());
  const less = rows.map((r) => r.after - mean(rows.filter((q) => q.start === r.start).map((q) => q.after))), gap = (l) => mean(less.filter((_, i) => l[i])) - mean(less.filter((_, i) => !l[i])), R = random(7), own = gap(alive);
  let as = 0; const RUNS = 5000;
  for (let b = 0; b < RUNS; b++) { const l = [...alive]; for (const ix of byYear.values()) for (let i = ix.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[ix[i]], l[ix[j]]] = [l[ix[j]], l[ix[i]]]; } if (gap(l) >= own) as++; }
  const inside = { gap: r4(own), p: Number((as / RUNS).toFixed(3)), aliveBefore1985: rows.filter((r, i) => alive[i] && r.start < 1985).length };
  const searches = PAIRS.reduce((k, q) => k + STARTS.filter((s) => PRICES[q].days[0] <= `${s}-01-01`).length, 0) * Object.keys(RULES).length;
  const held = rows.filter((r) => r.crossed !== null), lost = held.filter((r) => r.after < 0), line = { held: held.length, lost: lost.length, could: Number(lost.reduce((a, r) => a + r.could, 0).toFixed(1)), stopped: lost.filter((r) => r.crossed).length, wrong: held.filter((r) => r.crossed && r.after >= 0).length, slow: lost.filter((r) => r.like !== null && r.like < LIMITS.pace).length, slowWrong: held.filter((r) => r.after >= 0 && r.like !== null && r.like < LIMITS.pace).length, slow10: lost.filter((r) => r.like !== null && r.like < 0.1).length, slow10Wrong: held.filter((r) => r.after >= 0 && r.like !== null && r.like < 0.1).length, trades: r4(mean(held.map((r) => r.afterTrades / r.trades))) };
  console.table(groups); console.log({ line, searches, inside, crossed: rows.filter((r) => r.crossed).length, held: rows.filter((r) => r.crossed !== null).length });
  writeFileSync(new URL("./real-prices.json", import.meta.url), `${perLine({ made: "node kill-sheet/real-prices.mjs", cost: COST, years: { pick: PICK, after: AFTER }, grids: Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, r.grid.length])), searches, groups, inside, line, crossed: rows.filter((r) => r.crossed).length, held: rows.filter((r) => r.crossed !== null).length, rows: rows.map((r) => ({ ...r, picked: r4(r.picked), said: r4(r.said), after: r4(r.after), p: r.p && Number(r.p.toPrecision(3)), best: r.best && Number(r.best.toPrecision(3)) })) })}\n`);
}
