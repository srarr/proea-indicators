// Kill Sheet: the numbers that kill a backtest, from its list of trades.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// No dependencies, no network, no Node imports: the same code runs in the command line (cli.mjs), in the page
// (kill-sheet.html) and in the study (study.mjs). README.md says what each number means and where it stops.
//
//   import { parseTrades } from "./reader.mjs";
//   import { killSheet } from "./kill-sheet.mjs";
//   const sheet = killSheet(parseTrades(csvText), { tries: 100 });

// `line` is the point of the redraws that a healthy strategy passes about 1 time in 20 over as many trades again, and
// `watch` the softer one, passed about 1 time in 5. Both are set on the sheets that say ALIVE, because those are the ones
// people trade: a backtest that got through a test was a little lucky, so the plain 95% and 80% points stop too many of
// them. After a search the sheet takes that luck off itself, so its line can stand nearer (`searched`, from three tries
// on) and still stop 1 in 20. study.mjs has the rates. `climb` is the share of the pace that the line asks for, `pace` the
// odds below which live trades are called rare, and `streak` caps the lag-1 correlation that luck() corrects for.
export const LIMITS = { minTrades: 30, minWins: 5, minLosses: 5, level: 0.05, line: 0.99, watch: 0.915, searched: { line: 0.97, watch: 0.87 }, climb: 0.5, pace: 0.02, streak: 0.95, paths: 2000 };

/**
 * How many separate tries a search was worth. A hundred settings of one rule on one market are not a hundred ideas: their
 * results move together. On six dollar pairs the best of N of them was about as lucky as the best of √N unrelated ones
 * (settings.mjs has the measurement, and where it is off). Another market, filter or entry is another idea: up to one try
 * each.
 */
export const separate = (tries = 1, ideas = 1) => { const n = Math.max(1, tries), k = Math.min(n, Math.max(1, ideas)); return Math.sqrt(n * k); };
/** The number of versions, from this many ideas, that is worth `count` separate tries. */
export const versionsFor = (count, ideas = 1) => { const k = Math.max(1, ideas); return count <= k ? count : (count * count) / k; };

/* ---------- the arithmetic ---------- */

/** The same start gives the same numbers, on every machine (mulberry32). */
export function random(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Upper tail of the standard normal, accurate far out (W. J. Cody's erfc shape, relative error under 1.2e-7). */
export function tail(z) {
  if (z < 0) return 1 - tail(-z);
  const x = z / Math.SQRT2, t = 1 / (1 + 0.5 * x);
  const y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return y / 2;
}

const sum = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return s; };
export const quantile = (sorted, q) => { const i = q * (sorted.length - 1), k = Math.floor(i); return sorted[k] + (i - k) * ((sorted[k + 1] ?? sorted[k]) - sorted[k]); };

/**
 * How often a strategy with no edge would look at least this good: one-sided, on the average trade.
 * It is the t-test with two repairs that trade lists need. Skew: a few large winners or a few large losers bend the
 * t-test, so the statistic is Hall's (1992) cubic transform. Streaks: when a trade leans the way the last one went, there
 * is less evidence than trades, so the statistic shrinks by the lag-1 correlation when that is more than one standard
 * error above zero. study.mjs measures how often it cries wolf.
 */
export function luck(x) {
  const n = x.length, mean = sum(x) / n;
  let s2 = 0, s3 = 0, g = 0, wins = 0, losses = 0;
  for (let i = 0; i < n; i++) {
    const d = x[i] - mean;
    s2 += d * d; s3 += d * d * d;
    if (i) g += d * (x[i - 1] - mean);
    if (x[i] > 0) wins++; else if (x[i] < 0) losses++;
  }
  const sd = Math.sqrt(s2 / (n - 1));
  const why = n < LIMITS.minTrades ? "trades" : wins < LIMITS.minWins ? "wins" : losses < LIMITS.minLosses ? "losses" : !(sd > 0) ? "flat" : null;
  if (why) return { p: null, why, n, mean, sd, wins, losses, sharpe: sd > 0 ? mean / sd : null, stat: null, rho: null, skew: null };
  const sharpe = mean / sd, skew = s3 / n / Math.pow(s2 / n, 1.5), lag = g / s2;
  const rho = lag > 1 / Math.sqrt(n) ? Math.min(LIMITS.streak, lag + 1 / n) : 0;
  const test = { p: null, why: null, n, mean, sd, wins, losses, sharpe, stat: null, rho, skew };
  test.stat = score(test, mean);
  if (!Number.isFinite(test.stat)) return { ...test, stat: null, why: "size" }; // amounts so large or so small that their cube is no number
  test.p = chanceOf(test, mean);
  return test;
}
/** The normal score of an average trade of `mean`, for trades with this spread, skew and streakiness. */
function score({ n, sd, skew, rho }, mean) {
  const s = mean / sd, a = skew / 3, df = n - 1;
  const t = (Math.sqrt(n) * (s + a * s ** 2 + (a * a * s ** 3) / 3 + skew / (6 * n))) / Math.sqrt((1 + rho) / (1 - rho));
  // Student's t to a normal score, good to three decimals from 30 trades up
  return (t * (1 - 1 / (4 * df))) / Math.sqrt(1 + (t * t) / (2 * df));
}
/** How often the same trades without an edge would average at least `mean`. */
export const chanceOf = (test, mean) => Math.min(1, Math.max(1e-300, tail(score(test, mean))));
/** The average trade that the best of `tries` strategies without an edge reaches half the time. */
export function luckyMean(test, tries) {
  const p = -Math.expm1(Math.log(0.5) / tries);
  return solve((m) => chanceOf(test, m) - p, -10 * test.sd, 10 * test.sd);
}

/** The chance that the best of `tries` strategies with no edge looks at least as good as one with this p. */
export const bestOf = (p, tries) => -Math.expm1(tries * Math.log1p(-p));
/** How many tries it takes for that chance to reach `level`. */
export const triesTo = (p, level) => Math.log1p(-level) / Math.log1p(-p);

/** The deepest fall from a high of the running total, and where it is. */
export function drawdown(x) {
  let total = 0, high = 0, highAt = -1, worst = 0, from = -1, to = -1, flat = 0, flatFrom = -1, flatTo = -1;
  for (let i = 0; i < x.length; i++) {
    total += x[i];
    if (total > high) { high = total; highAt = i; }
    if (high - total > worst) { worst = high - total; from = highAt; to = i; }
    if (i - highAt > flat) { flat = i - highAt; flatFrom = highAt; flatTo = i; }
  }
  return { worst, from, to, flat, flatFrom, flatTo };
}

/** The longest run of trades up to today that made nothing in total: how many of the last trades. */
export function quiet(x) {
  let total = 0, longest = 0;
  for (let k = 1; k <= x.length; k++) { total += x[x.length - k]; if (total <= 0) longest = k; }
  return longest;
}

/**
 * How far a running total is behind its own pace: 0 at a high, and `pace` more with every trade that adds nothing. With a
 * pace of 0 it is the fall from the high. This is Page's CUSUM (1954), the classic way to notice that a process has
 * changed. In a trader's words it is a fall from any earlier point, plus the pace for each trade the fall has lasted, so a
 * long fall counts for more than a quick one. The kill line uses half of the pace, the textbook choice between a strategy
 * that still works and one that makes nothing: at the full pace it catches a few more weak edges and sits far too deep
 * under a strong one.
 */
export function behind(x, pace) {
  const at = new Float64Array(x.length);
  let f = 0, worst = 0;
  for (let i = 0; i < x.length; i++) { f = Math.max(0, f + pace - x[i]); at[i] = f; if (f > worst) worst = f; }
  return { worst, now: x.length ? at[x.length - 1] : 0, at };
}

/**
 * The same number of trades again, drawn with replacement in short blocks so that streaks survive. Each path first
 * redraws the backtest itself, because the backtest's own average is a guess too. `shift` comes off every trade first:
 * the part of the average that the search for the best version added. `gone` and `turned` are the same trades with that
 * redraw's own average taken out, and then with `expect` taken out once more: an edge that ended on the first live trade,
 * and one that turned against you by as much. Returns sorted samples.
 */
export const replays = (x, how) => finish(replaying(x, how));
/** Runs a job that can stop between two steps to its end. The page runs the same jobs a few milliseconds at a time. */
export function finish(job) { let s; do s = job.next(); while (!s.done); return s.value; }
function* replaying(x, { paths = LIMITS.paths, seed = 20261222, length = x.length, shift = 0, pace = 0, expect = 0 } = {}) {
  const n = x.length, R = random(seed), block = Math.max(1, Math.round(Math.cbrt(n))), go = 1 / block;
  const deep = new Float64Array(paths), slow = new Float64Array(paths), end = new Float64Array(paths), still = new Float64Array(paths), gone = new Float64Array(paths), turned = new Float64Array(paths);
  const own = new Float64Array(n), path = new Float64Array(length);
  const fill = (from, to, off) => { let i = 0; for (let k = 0; k < to.length; k++) { if (k === 0 || R() < go) i = Math.floor(R() * n); else if (++i === n) i = 0; to[k] = from[i] - off; } };
  for (let b = 0; b < paths; b++) {
    if (b) yield;
    fill(x, own, shift); fill(own, path, 0);
    const own1 = sum(own) / n;
    let total = 0, fall = 0, worst = 0, late = 0, latest = 0, g = 0, gs = 0, t = 0, ts = 0;
    for (let k = 0; k < length; k++) {
      const v = path[k];
      total += v;
      fall = Math.max(0, fall - v); if (fall > worst) worst = fall;
      late = Math.max(0, late + pace - v); if (late > latest) latest = late;
      g = Math.max(0, g + pace - v + own1); if (g > gs) gs = g;
      t = Math.max(0, t + pace - v + own1 + expect); if (t > ts) ts = t;
    }
    deep[b] = worst; slow[b] = latest; end[b] = total; still[b] = quiet(path); gone[b] = gs; turned[b] = ts;
  }
  deep.sort(); slow.sort(); end.sort(); still.sort();
  return { deep, slow, end, still, gone, turned, block, paths };
}

/** Where the line and the watch line stand among the redraws, after `count` separate tries. */
export const standsAt = (count = 1) => { const f = Math.min(1, Math.log(Math.max(1, count)) / Math.log(3)); return { line: LIMITS.line + f * (LIMITS.searched.line - LIMITS.line), watch: LIMITS.watch + f * (LIMITS.searched.watch - LIMITS.watch) }; };

/**
 * How lucky a backtest that got through the test was, in standard errors of its own average: the usual overshoot of a
 * score that had to clear the bar, twice over, because the true score lies under the one on the sheet. A narrow pass was
 * mostly luck, a wide one hardly. It fades out by the third try, because from there the sheet takes the search's luck off
 * the average itself. The factor is a fit: with it, live results called 1 in 10, 1 in 15 and 1 in 50 come about that
 * often after sheets that said ALIVE (study.mjs, `odds`).
 */
function overshoot(test, count) {
  if (test.p === null || bestOf(test.p, count) >= LIMITS.level) return 0;
  const over = score(test, test.mean) - 1.645;
  return 2 * (1 - Math.min(1, Math.log(Math.max(1, count)) / Math.log(3))) * (Math.exp((-over * over) / 2) / Math.sqrt(2 * Math.PI) / (1 - tail(over)));
}
/** How often a strategy that still works does this badly: an average of `mean` over `k` live trades, after `n` in the backtest. */
export const oddsOf = (raw, mean, k, n) => tail((raw.pace - (raw.lucky * raw.spread) / Math.sqrt(n) - mean) / (raw.spread * Math.sqrt(1 / k + 1 / n)));

/**
 * The kill line for a strategy that won against `count` separate tries. The search flatters the winner, so the average
 * that luck alone would have given the best of them comes off first; what is left is the pace to expect. Null when
 * nothing is left (the sheet says DEAD) or when the trades can't be tested: then there is no healthy strategy to hold it to.
 */
export const killLine = (x, test, how) => finish(drawing(x, test, how));
function* drawing(x, test, { count = 1, paths = LIMITS.paths, seed = 20261222, length = x.length } = {}) {
  if (test.p === null || !(test.mean > 0)) return null;
  const pace = test.mean - (count > 1 ? luckyMean(test, count) : 0);
  if (!(pace > 0)) return null;
  const climb = LIMITS.climb * pace, r = yield* replaying(x, { paths, seed, length, shift: test.mean - pace, pace: climb, expect: pace }), share = (a, keep) => a.filter(keep).length / a.length, was = drawdown(x).worst, at = standsAt(count), line = quantile(r.slow, at.line);
  return { pace, climb, line, lucky: overshoot(test, count), spread: test.sd * Math.sqrt((1 + test.rho) / (1 - test.rho)), catches: { gone: share(r.gone, (v) => v > line), turned: share(r.turned, (v) => v > line) }, watch: quantile(r.slow, at.watch), usual: quantile(r.deep, 0.5), past: share(r.deep, (v) => v > was), loses: share(r.end, (v) => v <= 0), still: r.still };
}

/** The running total of a strategy without an edge: this one's own trades, less their average, redrawn in blocks. */
export function noEdge(x, seed) {
  const n = x.length, R = random(seed), mean = sum(x) / n, go = 1 / Math.max(1, Math.round(Math.cbrt(n))), out = new Float64Array(n);
  let i = 0, total = 0;
  for (let k = 0; k < n; k++) { i = k === 0 || R() < go ? Math.floor(R() * n) : (i + 1) % n; total += x[i] - mean; out[k] = total; }
  return out;
}

/** Shuffling the order of the same trades: what many tools call Monte Carlo. The end never moves; see README.md. */
export function shuffles(x, { paths = LIMITS.paths, seed = 20261222 } = {}) {
  const a = Float64Array.from(x), R = random(seed), deep = new Float64Array(paths);
  for (let b = 0; b < paths; b++) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    deep[b] = drawdown(a).worst;
  }
  return deep.sort();
}

/* ---------- the sheet ---------- */

/**
 * Pieces of one position are one trade: ten entries that close at the same moment hold one opinion, not ten, and a
 * broker's two fills of one order are one exit. Read apart, they make a test see more evidence than there is and make the
 * size look smaller than it was. In TradingView's list the close is the same bar. In any other file it is the same symbol
 * and side within five seconds, both open at once.
 *
 * `entries` also joins the rows that opened together, at the same time and price, whenever they closed: an order that was
 * filled in pieces, or a position that was sold in parts. Pieces bought within five seconds at nearly one price are such an
 * order too. In a file with days and no hours, rows that closed on one day at one price are one position, and rows that
 * closed on one day at two prices are two trades. TradingView's own list keeps parts as trades of their own, and so does
 * Kill Line, so there it is off (see killSheet and liveOf).
 */
export function together(set, { entries = set.source !== "tradingview" } = {}) {
  const tv = set.source === "tradingview", out = [], last = new Map(), opened = new Map();
  for (const t of set.trades) {
    const key = `${t.sym ?? ""}|${t.dir ?? ""}`, from = t.entry != null && t.in > 0 ? `${key}|${t.entry}|${t.in}` : null, bare = t.exit != null && t.exit % 864e5 === 0;
    const near = tv ? out.at(-1) : last.get(key), same = from && opened.get(from), filled = near && from && near.in > 0 && near.entry != null && t.entry % 864e5 && Math.abs(near.entry - t.entry) <= 5000 && Math.abs(near.in / t.in - 1) < 1e-3 && t.entry < near.exit && near.entry < t.exit;
    const twin = same ? (bare && !tv && same.exit === t.exit && same.out !== t.out ? null : same) : !tv && !bare && filled ? near : null;
    const shut = near && t.exit != null && near.exit != null && (tv ? near.exit === t.exit && near.dir === t.dir : bare ? near.exit === t.exit && t.out > 0 && near.out === t.out && near.in !== t.in : Math.abs(t.exit - near.exit) <= 5000 && (t.entry == null || t.entry < near.exit));
    // opened together: always one with `entries`; without it only when they also closed within five minutes, as fills do
    const q = twin && t.exit != null && twin.exit != null && (entries || (!tv && Math.abs(t.exit - twin.exit) <= 3e5)) ? twin : shut ? near : null;
    if (!q) { const c = { ...t, parts: 1 }; out.push(c); last.set(key, c); if (from) opened.set(from, c); continue; }
    const size = q.qty > 0 && t.qty > 0 ? q.qty + t.qty : null, w = size ? t.qty / size : 1 / (q.parts + 1);
    for (const k of ["in", "out"]) if (q[k] >= 0 && t[k] >= 0 && q[k] !== null && t[k] !== null && q[k] !== t[k]) q[k] += (t[k] - q[k]) * w;
    q.pnl += t.pnl; q.qty = size; q.parts++; q.entry = q.entry == null || t.entry == null ? null : Math.min(q.entry, t.entry); if (q === twin) q.exit = Math.max(q.exit, t.exit);
    if (from) opened.set(from, q);
  }
  if (out.length === set.trades.length) return set;
  if (out.every((t) => t.exit != null)) out.sort((a, b) => a.exit - b.exit);
  return { ...set, trades: out.map(({ parts, ...t }) => t), rows: set.trades.length };
}
/** Whether a list keeps the parts of a position that was sold bit by bit as trades of their own. */
function inParts(trades) {
  const n = new Map();
  for (const t of trades) if (t.entry != null && t.in > 0) { const k = `${t.sym ?? ""}|${t.dir ?? ""}|${t.entry}|${t.in}`; n.set(k, (n.get(k) ?? 0) + 1); }
  return [...n.values()].reduce((a, k) => a + (k > 1 ? k : 0), 0) > 0.05 * trades.length;
}
/** What `together` did, in a sentence, or nothing. */
const joinedWords = (set) => (set.rows ? [`Rows that belong to one position were joined into one trade: ${set.rows.toLocaleString("en-US")} in the file, ${set.trades.length.toLocaleString("en-US")} here.`] : []);
/** Whether the size goes up after a loss, as a martingale's does: the typical size after a loss over the one after a win. */
function chases(base) {
  const size = base.value ?? base.pnl.map(Math.abs), after = (keep) => { const v = size.filter((_, i) => i && keep(base.pnl[i - 1])).sort((a, b) => a - b); return v.length >= 10 ? sum(v) / v.length : null; }, lost = after((p) => p < 0), won = after((p) => p > 0);
  return base.value && base.size !== "steady" && lost && won ? lost / won > 1.5 : false;
}

/** "60 ES and 80 YM trades": what a list with more than one symbol holds, the largest first. */
export function symbolWords(symbols) {
  const n = symbols.map(([name, k]) => `${k.toLocaleString("en-US")} ${name}`), rest = symbols.slice(4).reduce((t, [, k]) => t + k, 0);
  return symbols.length > 5 ? `${n.slice(0, 4).join(", ")} trades and ${rest.toLocaleString("en-US")} of ${symbols.length - 4} other symbols` : `${n.slice(0, -1).join(", ")} and ${n.at(-1)} trades`;
}

/** The money a trade made or lost for each point the price went: its size, whatever the file calls it. Null without prices.
 *  An option can end at 0, so an exit at 0 is a price. */
const perPoint = (t) => (t.in > 0 && t.out !== null && t.out >= 0 && t.out !== t.in && t.pnl ? Math.abs(t.pnl / (t.out - t.in)) : null);
const known = (list) => list.filter((q) => q > 0 && Number.isFinite(q)).sort((a, b) => a - b);
/** The middle of a list of sizes; null when too few of them can be read. */
const middle = (list) => { const v = known(list); return v.length >= Math.max(3, 0.6 * list.length) ? quantile(v, 0.5) : null; };
/** How far the price went the trade's way: below 0 for a trade that went against it. */
const went = (t) => (t.dir ? t.dir * (t.out - t.in) : Math.sign(t.pnl) * Math.abs(t.out - t.in));
/**
 * The usual size of trades whose money is `paid` and whose price went `gone`: how much more the middle winner was paid than
 * the middle loser, for how much further the price went. A cost is in both, so it drops out: reading each trade by itself
 * makes losers look larger than they were and winners smaller. Null when there are too few of one kind.
 */
const slope = (paid, gone) => {
  const side = (up) => gone.flatMap((g, i) => (g > 0 === up && g && Number.isFinite(paid[i]) ? [[paid[i], g]] : [])), mid = (v) => quantile(v.sort((a, b) => a - b), 0.5), [a, b] = [side(true), side(false)];
  if (a.length < 5 || b.length < 5) return null;
  const v = (mid(a.map((q) => q[0])) - mid(b.map((q) => q[0]))) / (mid(a.map((q) => q[1])) - mid(b.map((q) => q[1]))); return v > 0 ? v : null;
};
/**
 * The sizes of `list` beside the backtest's usual one, winners held to its winners and losers to its losers: a cost makes
 * a loser look larger than it was and a winner smaller, and a losing streak is all losers.
 */
const beside = (v, list, bv, back) => {
  const up = (t) => went(t) > 0, all = middle(bv), side = [true, false].map((s) => middle(bv.filter((_, i) => up(back[i]) === s)) ?? all);
  return v.map((q, i) => q && q / side[up(list[i]) ? 0 : 1]);
};
/** How far apart the middle half of the sizes is: 0 when they are all one. */
const apart = (list) => { const v = known(list); return Math.log(quantile(v, 0.75) / quantile(v, 0.25)); };
const near = (r, by = 0.1) => Math.abs(Math.log(r)) <= by;
/** The middle of the `k` sizes around place `i`, so that one odd reading doesn't count; null when hardly any can be read. */
const around = (list, i, k = 5) => { const from = Math.max(0, Math.min(list.length - k, i - (k >> 1))), v = known(list.slice(from, from + k)); return v.length >= Math.min(3, list.length) ? quantile(v, 0.5) : null; };
/** How many of the live sizes `v` are more than three times larger or smaller than the usual one, among the trades that moved enough to tell. */
const strays = (v, trades, bv, back) => {
  const r = beside(v, trades, bv, back), mid = middle(r), far = trades.map((t) => Math.abs(t.out / t.in - 1)), usual = quantile([...far].sort((a, b) => a - b), 0.5);
  return apart(bv) > 0.41 ? 0 : r.filter((q, i) => q && far[i] >= usual && !near(q / mid, Math.log(3))).length;
};

/**
 * How large each live trade was beside the backtest's usual one, read from the two files. `base` is the backtest's
 * scale(), `held` the account before each live trade when the strategy is judged by share of it.
 *
 * A strategy can keep its units steady (always two contracts) or its money (always $10,000 of stock). Whichever the
 * backtest kept steadier is compared, so a market that doubled doesn't look like a position that doubled. When both files
 * have quantities they are used as they stand, times what a contract is worth in one file beside the other (a micro is a
 * tenth). Otherwise, or when the live file holds two kinds of contract, the size is read from the money: one level for all
 * of them when that explains it, or smoothed over five trades, because costs blur a single one.
 *
 * `each` is the share of every trade, `read` the middle one, `low` and `high` the ends. `each` is null when the files
 * can't show the size, and `why` says what is in the way: "prices" (a file has none; `counts` are the usual quantities,
 * live and backtest), "few" (one or two trades), "markets" (the backtest trades several), "mixed" (a few live trades are
 * of another kind of contract), "varies" (the backtest sized by its stop, or doubled up: calmer months look like a larger
 * share) or "either" (it kept units and money both steady, and they now say two things, `low` and `high`).
 */
function sharesOf(base, trades, held) {
  const back = base.list, bm = back.map(perPoint), lm = trades.map(perPoint), counted = back.every((t) => t.qty > 0) && trades.every((t) => t.qty > 0);
  const no = (why, { read = null, low = read, high = read, counts = null } = {}) => ({ each: null, read, low, high, counts, why });
  if (new Set(back.map((t) => t.sym)).size > 1) return no("markets");
  if (middle(bm) === null || middle(lm) === null) return no(middle(bm) !== null && trades.length < 3 ? "few" : "prices", { counts: counted ? [trades, back].map((q) => quantile(q.map((t) => t.qty).sort((a, b) => a - b), 0.5)) : null });
  const gone = [back, trades].map((l) => l.map(went)), part = [back, trades].map((l) => l.map((t) => went(t) / t.in)), times = (k, list) => k.map((v, i) => v && v * list[i].in);
  // the usual live size as a share of the backtest's: by the slope of both, or trade by trade when one of them is too short for it
  const level = (paid, far, sizes) => { const [a, b] = paid.map((v, i) => slope(v, far[i])); return a && b ? b / a : middle(sizes); };
  const kb = bm.map((v, i) => v && v / back[i].qty), kl = lm.map((v, i) => v && v / trades[i].qty);
  // two kinds of contract in one file, the micro first and then the mini: no one worth fits them all
  const exact = counted && !strays(kl, trades, kb, back), odd = exact ? 0 : strays(lm, trades, bm, back);
  if (odd && odd < 5) return no("mixed");
  let own = bm, now = lm;
  if (exact) {
    const paid = [back, trades].map((l) => l.map((t) => t.pnl / t.qty)), units = level(paid, gone, beside(kl, trades, kb, back)), money = level(paid, part, beside(times(kl, trades), trades, times(kb, back), back)); // the second when the profit is paid in another currency than the price
    const loose = Math.min(...[back, trades].flatMap((l) => [l.filter((t) => went(t) > 0).length, l.filter((t) => went(t) < 0).length])) < 5 ? 0.41 : 0.1; // without a slope it is a rough reading, and no other contract is worth nearly the same
    const worth = near(units, loose) || near(money, loose) ? 1 : apart(kb) <= apart(times(kb, back)) ? units : money;
    own = back.map((t) => t.qty); now = trades.map((t) => t.qty * worth);
  }
  const per = (list, account) => (base.compounding ? list.map((v, i) => v && v / account[i]) : list);
  const paid = [[back, base.account], [trades, held]].map(([l, account]) => per(l.map((t) => t.pnl), account));
  const [units, money] = [[own, now, gone], [times(own, back), times(now, trades), part]].map(([b, l, far]) => {
    const was = per(b, base.account), is = per(l, held), mid = middle(was), alike = exact ? [was, is].map((v) => v.map((q) => q && q / mid)) : [beside(was, back, was, back), beside(is, trades, was, back)];
    return { was: alike[0], is: alike[1], read: exact ? middle(is) / mid : level(paid, far, alike[1]), apart: apart(alike[0]) };
  });
  const [best, other] = units.apart <= money.apart ? [units, money] : [money, units], read = best.read;
  const all = known(best.was), alike = quantile(all, 0.95) < 1.3 * quantile(all, 0.05), ends = (list) => { const v = list.filter((q) => q !== null); return v.length ? [Math.min(...v), Math.max(...v)] : [1, 1]; };
  if (!(exact ? alike : best.apart < Math.log(1.25))) return no("varies", { read });
  if (best.apart >= 0.8 * other.apart && !near(read / other.read)) return no("either", { read, low: Math.min(read, other.read), high: Math.max(read, other.read) });
  const still = exact && all.at(-1) < 1.02 * all[0], [low, high] = ends(best.was.map((_, i) => around(best.was, i))), smooth = best.is.map((_, i) => around(best.is, i) ?? read), far = quantile(trades.map((t) => Math.abs(t.out / t.in - 1)).sort((a, b) => a - b), 0.5);
  // one share for all of them, unless they moved more than the backtest's own sizes (or the costs) explain; then each by itself
  const room = exact ? 1.1 : 1.5, one = !(exact && alike) && smooth.every((q) => q / read >= low / room && q / read <= high * room);
  const each = Float64Array.from(best.is, (v, i) => { const clear = v && alike && (exact || (!near(v / smooth[i], 0.41) && Math.abs(trades[i].out / trades[i].in - 1) >= far)), q = one ? read : clear ? v : smooth[i]; return near(q, still ? 0.02 : 0.1) ? 1 : q; });
  return { each, read: quantile(Float64Array.from(each).sort(), 0.5), low: Math.min(...each), high: Math.max(...each), counts: null, why: null };
}

/**
 * Wins often and loses big: the shape of a system whose worst loss may not have happened yet. A test can't see a loss that
 * isn't in the file, so the sheet says how large one would take the whole profit, beside the largest there is.
 */
function hides(pnl, net) {
  const won = pnl.filter((p) => p > 0), lost = pnl.filter((p) => p < 0);
  if (!(net > 0) || !lost.length || won.length < 0.7 * pnl.length || -sum(lost) / lost.length < 1.5 * (sum(won) / won.length)) return null;
  return { takes: net, biggest: -Math.min(...lost) };
}

/** How the trade sizes follow the account: the slope of log(size) on log(account), 1 when it risks a fixed share of it. */
function follows(value, account) {
  const a = account.map(Math.log), v = value.map(Math.log), n = a.length, ma = sum(a) / n, mv = sum(v) / n;
  let sa = 0, sav = 0;
  for (let i = 0; i < n; i++) { sa += (a[i] - ma) ** 2; sav += (a[i] - ma) * (v[i] - mv); }
  return sa > 0 ? sav / sa : 0;
}

/**
 * How the trades are put on one scale. A strategy that trades a steady size is judged in money. One that sizes from the
 * account makes its late trades larger, so each is judged as its share of the account before it (as a log, so they still
 * add up). `size` settles it by hand: "money" or "account".
 */
function scale(set, size = "auto") {
  const { trades, capital } = set, pnl = trades.map((t) => t.pnl), sized = trades.every((t) => t.qty > 0), priced = trades.every((t) => t.in > 0);
  const value = sized ? trades.map((t) => t.qty * (priced ? t.in : 1)) : null;
  let account = null;
  if (capital) {
    account = []; let e = set.start > 0 ? set.start : capital;
    for (const p of pnl) { account.push(e); e += p; }
    if (e <= 0 || account.some((v, i) => v <= 0 || pnl[i] / v <= -0.99)) account = null;
  }
  const least = value && Math.min(...trades.map((t) => t.qty)), steady = value && Math.max(...trades.map((t) => t.qty)) <= least * 1.01; // always one contract, or always 100 shares
  const how = steady ? "steady" : !value ? "unknown" : !account ? "changes" : follows(value, account) > 0.5 ? "account" : "changes";
  const compounding = !!account && (size === "account" || (size !== "money" && how === "account"));
  return { pnl, value, account, size: how, compounding, list: trades };
}

/** The x the tests use, after an extra cost of `cost` money for the average trade (bigger trades pay more), and after
 *  taking `gifts[i]` money off trade i (the market's own move, see market()). */
export function series(base, cost = 0, gifts = null) {
  const { pnl, value, account, compounding } = base;
  const mean = value ? sum(value) / value.length : 1;
  const x = new Float64Array(pnl.length);
  for (let i = 0; i < x.length; i++) { const net = pnl[i] - cost * (value ? value[i] / mean : 1) - (gifts ? gifts[i] : 0); x[i] = compounding ? Math.log(Math.max(1e-9, 1 + net / account[i])) : net; }
  return x;
}

function solve(f, lo, hi) { // f(lo) > 0 >= f(hi)
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** Order of trades from best to worst, and how many of the best to take away before nothing is left. */
export function bestTrades(x) {
  const order = Array.from(x, (_, i) => i).sort((a, b) => x[b] - x[a]);
  let left = sum(x), k = 0;
  while (left > 0 && k < order.length) left -= x[order[k++]];
  return { order, count: k };
}

const DAY = 864e5;
/**
 * How much of the result is only the market going its way. Each trade is compared with holding the same position for the
 * same time at its market's average pace between the first entry and the last exit in the file. That is an average of
 * returns, so half of the market's variance is added to its log pace. `test` asks how often luck makes what is left. A
 * strategy that holds half of the time keeps only half of the market's swings in what is left, so there is less noise to
 * beat than its trades show: `room` is that share. The trades that outside() names are left as they are, and so is their
 * noise; `seen` is how many the comparison holds, and stays() says it when it holds too few.
 */
function market({ trades }, base) {
  const n = trades.length, { many, why } = outside(trades);
  const lists = new Map(), gifts = new Float64Array(n), moves = [];
  trades.forEach((t, i) => { if (why[i]) return; const k = t.sym ?? ""; if (!lists.has(k)) lists.set(k, []); lists.get(k).push(i); });
  let left = 0, held = 0, worth = 0, busy = 0, whole = 0, seen = 0, loud = 0;
  for (const ids of lists.values()) {
    const list = ids.map((i) => trades[i]);
    let first = list[0], last = first, made = 0, moved = 0;
    for (const t of list) { if (t.entry < first.entry) first = t; if (t.exit > last.exit) last = t; if (t.out !== t.in) { made += Math.abs(t.pnl); moved += Math.abs(t.out - t.in) * t.qty; } }
    const span = last.exit - first.entry;
    if (!(span > 0 && moved > 0)) continue;
    const point = made / moved; // the money one unit makes per point: 1 for shares and spot, 50 for ES
    const slow = Math.log(last.out / first.in) / span;
    let swing = 0, time = 0;
    for (const t of list) { swing += (Math.log(t.out / t.in) - slow * (t.exit - t.entry)) ** 2; time += t.exit - t.entry; }
    const pace = slow + (time > 0 ? swing / time / 2 : 0), size = (i) => trades[i].dir * trades[i].qty * trades[i].in * point / (base.compounding ? base.account[i] : 1), steps = [];
    let total = 0, on = 0, at = first.entry;
    for (const i of ids) { const t = trades[i]; gifts[i] = t.dir * t.qty * t.in * point * Math.expm1(pace * (t.exit - t.entry)); worth += t.qty * t.in * point; seen++; loud += t.pnl ** 2; total += size(i) * (t.exit - t.entry); steps.push([t.entry, size(i)], [t.exit, -size(i)]); }
    // the position through time, and the steady one that would have held as much
    for (const [when, by] of steps.sort((a, b) => a[0] - b[0])) { left += (on - total / span) ** 2 * (when - at); held += on * on * (when - at); on += by; at = when; }
    moves.push(last.out / first.in - 1); busy += time; whole += span;
  }
  if (!moves.length) return null;
  const gift = sum(gifts), own = held > 0 ? Math.min(1, Math.max(0.05, left / held)) : 1, room = seen === n ? own : 1 - (1 - own) * loud / sum(base.pnl.map((p) => p * p)), test = luck(series(base, 0, gifts));
  return { gift, gifts, rest: sum(base.pnl) - gift, move: many ? null : moves[0], held: busy / whole, room, seen, value: worth / seen, test: { ...test, p: roomier(test, room) } };
}
/**
 * What keeps each trade out of that comparison, or null: "blank" (no entry, exit, price, side or size), "turned" (it closes
 * before it opens), "option" (each strike has a price of its own, so two contracts are no price series) or "few" (a market
 * traded fewer than five times, in a file of several, can't show its pace).
 */
function outside(trades) {
  const why = trades.map((t) => (t.option ? "option" : LACKS.some(([, lacks]) => lacks(t)) ? "blank" : t.exit < t.entry ? "turned" : null)), n = new Map(), many = new Set(trades.map((t) => t.sym ?? "")).size > 1;
  trades.forEach((t, i) => { if (!why[i]) n.set(t.sym ?? "", (n.get(t.sym ?? "") ?? 0) + 1); });
  return { many, why: many ? why.map((w, i) => w ?? (n.get(trades[i].sym ?? "") < 5 ? "few" : null)) : why };
}
const LACKS = [["the entry and exit prices", (t) => !(t.in > 0 && t.out > 0)], ["the entry and exit times", (t) => t.entry == null || t.exit == null], ["the side", (t) => !t.dir], ["the size", (t) => !(t.qty > 0)]];
/**
 * Why the market's own move is still in the result, for all of the trades or for more than a tenth of them: the true
 * reason in a sentence, and null when it was taken out. A list that goes both ways about as often needs none: a rise
 * helps and hurts it.
 */
function stays({ trades }, m) {
  const n = trades.length, { why } = outside(trades), out = m ? trades.filter((_, i) => why[i]) : trades, sides = out.map((t) => t.dir), said = [];
  if (n - (m?.seen ?? 0) <= 0.1 * n || (out.length && sides.every(Boolean) && Math.abs(sum(sides)) <= 0.4 * out.length)) return null;
  const count = (w) => why.filter((q) => q === w).length, [blank, turned, option, few] = ["blank", "turned", "option", "few"].map(count), top = Math.max(blank, turned, option, few), tells = (k) => k > 0 && (k > 0.1 * n || k === top), n0 = (k) => k.toLocaleString("en-US");
  if (tells(blank)) {
    const each = LACKS.map(([, lacks]) => trades.filter((t, i) => why[i] === "blank" && lacks(t)).length), gone = LACKS.map(([words]) => words).filter((_, i) => each[i] > 0.1 * blank || (each[i] && each[i] === Math.max(...each))), list = /prices/.test(gone[0]) && /times/.test(gone[1] ?? "") ? ["the entry and exit prices and times", ...gone.slice(2)] : gone;
    const what = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0];
    said.push(blank === n ? `The sheet didn't find ${what} of every trade in the file, so it can't take the market's own move out.` : `The sheet didn't find ${what} of ${n0(blank)} trades in the file, so it can't take the market's own move out of them.`);
  }
  if (tells(turned)) said.push(`${n0(turned)} trades close before they open, by the times in the file, so the market's own move can't be taken out of them.`);
  if (tells(option)) said.push(option === n ? "Options have a price for each strike, so the market's own move can't be taken out." : `${n0(option)} trades are in options. Those have a price for each strike, so the market's own move can't be taken out of them.`);
  if (tells(few)) said.push(`${n0(few)} trades are in markets with fewer than five trades, so the market's own move can't be seen there.`);
  if (!said.length) said.push("The prices in the file don't move, so the market's own move can't be taken out.");
  return `${said.join(" ")} If you only bought and the market rose, the rise can be all there is.`;
}
/** The chance in a luck test when only this share of the noise in the trades is really there. */
const roomier = (test, room) => (test.p === null ? null : Math.min(1, Math.max(1e-300, tail(test.stat / Math.sqrt(room)))));

/**
 * Trades that run at the same time are not separate evidence: ten stocks bought on one good day are closer to one trade
 * than to ten. When trades overlap, or the file holds several markets, this says which trades to count as one: those that
 * closed in the same stretch of time, as long as the average trade. Null when they don't share time.
 */
function stretches(trades) {
  if (!trades.every((t) => t.entry != null && t.exit != null && t.exit >= t.entry)) return null;
  const many = new Set(trades.map((t) => t.sym ?? "")).size > 1, held = sum(trades.map((t) => t.exit - t.entry)), steps = trades.flatMap((t) => [[t.entry, 1], [t.exit, -1]]).sort((a, b) => a[0] - b[0]);
  let busy = 0, on = 0, at = steps[0][0], from = Infinity;
  for (const [when, by] of steps) { if (on > 0) busy += when - at; on += by; at = when; }
  for (const t of trades) from = Math.min(from, t.exit);
  const crowded = busy > 0 && held > 1.2 * busy, long = many ? Math.max(DAY, held / trades.length) : held / trades.length;
  if (!many && !crowded) return null;
  const at0 = new Map(), of = Int32Array.from(trades, (t) => { const k = Math.floor((t.exit - from) / long); if (!at0.has(k)) at0.set(k, at0.size); return at0.get(k); });
  return at0.size < LIMITS.minTrades && !crowded ? null : { of, count: at0.size, long };
}
const joinedUp = (x, { of, count }) => { const y = new Float64Array(count); x.forEach((v, i) => { y[of[i]] += v; }); return y; };

/**
 * What ALIVE must get through besides the luck test on the trades as they stand: the same test with the market's help taken
 * out, and with trades that ran at the same time counted as one. Returns the harder of the two, or null when the file
 * needs neither. The chance is null when the trades come from too few stretches of time to test.
 */
function stricter(sheet, cost, out) {
  if (sheet.strict) return sheet.strict; // a file of months brings its own (returns.mjs)
  const m = sheet.market, helped = m && (out || m.gift > 0), x = series(sheet.base, cost, helped ? m.gifts : null), room = helped ? m.room : 1;
  const all = helped && !out ? [{ by: "market", p: roomier(luck(x), room) ?? 1 }] : [];
  if (sheet.stretches) { const q = luck(joinedUp(x, sheet.stretches)); if (q.why === null || q.why === "trades") all.push({ by: "together", p: roomier(q, room) }); }
  return all.reduce((worst, q) => (!worst || q.p === null || (worst.p !== null && q.p > worst.p) ? q : worst), null);
}

/**
 * The state of the strategy under what you drag: how many versions were tried and from how many ideas, an extra cost for
 * the average trade, the best trades taken away, the market's own move taken out. Dead: nothing is left, or luck does as
 * well more often than not. In doubt: luck does as well more than 1 time in 20, or the file can't be tested. The luck
 * number leaves the best trades in, because taking winners out on purpose would bend it. A strategy that only looks good
 * because its market rose, or because its trades ran together, is in doubt too (see stricter()): that can take ALIVE
 * away, and never says DEAD. `by` says which of the two it was, and `worst` is the chance for one version that settled it.
 */
export function vitals(sheet, { tries = 1, ideas = 1, cost = 0, best = 0, market: out = false } = {}) {
  const x = series(sheet.base, cost, out && sheet.market ? sheet.market.gifts : null), count = separate(tries, ideas);
  let test = luck(x);
  if (out && sheet.market) test = { ...test, p: roomier(test, sheet.market.room) };
  const taken = best > 0 ? bestTrades(x).order.slice(0, best) : [], y = x.slice();
  for (const i of taken) y[i] = 0;
  const left = sum(y), plain = test.p === null ? null : bestOf(test.p, count);
  const net = sheet.base.compounding ? sheet.base.account[0] * Math.expm1(left) : left;
  const strict = plain === null ? null : stricter(sheet, cost, out), hard = strict && (strict.p === null ? null : bestOf(strict.p, count));
  const by = strict && plain < 0.5 && (hard === null || (hard > plain && hard >= LIMITS.level)) ? strict.by : null, chance = by ? hard : plain;
  const why = left <= 0 ? "profit" : plain === null ? "untested" : plain >= 0.5 ? "luck" : by ?? (chance >= LIMITS.level ? "doubt" : null);
  return { state: why === "profit" || why === "luck" ? "dead" : why ? "doubt" : "alive", why, by, chance, count, test, worst: strict && (strict.p === null || strict.p > test.p) ? strict.p : test.p, net, x: y, taken };
}

/** Where the state changes as one thing is dragged and the rest stays: { doubt, dead }, null where it never happens. */
export function turns(sheet, what, knobs = {}) {
  const here = { ...knobs, [what]: what === "tries" ? 1 : 0 }, v = vitals(sheet, here), ideas = knobs.ideas ?? 1;
  if (what === "tries") {
    if (v.test.p === null || v.why === "profit") return { doubt: null, dead: null };
    const at = (level) => versionsFor(triesTo(v.test.p, level), ideas);
    return { doubt: v.worst === null || v.worst >= LIMITS.level ? null : Math.floor(versionsFor(triesTo(v.worst, LIMITS.level), ideas)) + 1, dead: Math.max(1, Math.ceil(at(0.5))) };
  }
  if (what === "best") { const x = series(sheet.base, knobs.cost ?? 0, knobs.market && sheet.market ? sheet.market.gifts : null); return { doubt: null, dead: sum(x) > 0 ? bestTrades(x).count : 0 }; }
  const top = 20 * sum(sheet.base.pnl) / sheet.trades, luckAt = (c) => vitals(sheet, { ...here, best: 0, cost: c }), find = (keep) => (keep(luckAt(0)) ? solve((c) => (keep(luckAt(c)) ? 1 : -1), 0, top) : 0);
  return { doubt: v.test.p === null ? null : find((q) => q.state === "alive"), dead: find((q) => q.state !== "dead") };
}

/** Everything on the sheet, judged as the pick of `tries` versions from `ideas` different ideas. `line: null` leaves the kill line for later (lining). */
export function killSheet(set, { tries = 1, ideas = 1, paths = LIMITS.paths, seed = 20261222, capital = null, size = "auto", whole = false, line } = {}) {
  const joined = together(set, whole ? { entries: true } : {}), input = capital ? { ...joined, capital, start: capital } : joined, warnings = [...set.warnings];
  warnings.push(...joinedWords(joined));
  if (set.symbols?.length > 1) warnings.push(`The file holds ${symbolWords(set.symbols)}. All were taken as one strategy.`);
  const base = scale(input, size), x = series(base), n = x.length;
  if (size === "account" && !base.compounding) warnings.push(input.capital ? "The losses are larger than the account given, so it is judged in money." : "To judge it by share of the account, the sheet needs the account it started with.");
  else if (!base.compounding && n >= LIMITS.minTrades && base.size === "unknown") warnings.push("The file has no trade sizes, so it is judged in money. If the size grew with the account, the kill line is too tight.");
  else if (!base.compounding && !base.account && base.size === "changes") warnings.push("The trade sizes change. If they follow the account, give the account it started with.");
  if (chases(base)) warnings.push("The size goes up after a loss. The luck test is too kind to a strategy like that, and the kill line stops healthy ones far more often than 1 time in 20.");
  const net = sum(base.pnl), test = luck(x), kept = sum(x), alive = net > 0 && kept > 0, dd = drawdown(x);
  const show = (v) => (base.compounding ? -Math.expm1(-v) : v); // log fall to a share of the account
  const sheet = { source: set.source, currency: set.currency, warnings, capital: input.capital ?? null, start: base.account?.[0] ?? input.capital ?? null, compounding: base.compounding, size: base.size, trades: n, net, wins: test.wins, losses: test.losses, first: input.trades[0].entry ?? input.trades[0].exit ?? null, last: input.trades.at(-1).exit ?? null, alive, luck: test, x: Array.from(x), base, rare: hides(base.pnl, net), unseen: set.unseen ?? 0, symbols: set.symbols ?? null };
  sheet.market = market(input, base);
  sheet.stretches = stretches(input.trades);
  const still = alive && n >= LIMITS.minTrades ? stays(input, sheet.market) : null; if (still) warnings.push(still);
  const last = quiet(x), q = alive && test.p !== null, gone = alive ? (base.compounding ? solve((c) => sum(series(base, c)), 0, (net / n) * 20) : net / n) : null;
  Object.assign(sheet, {
    // the number of versions that puts it in doubt and kills it: settings of one idea, and ideas that have nothing in common
    tries: q ? { settings: turns(sheet, "tries", { ideas: 1 }), ideas: turns(sheet, "tries", { ideas: Infinity }) } : null,
    cost: { profit: gone, percent: alive && sheet.market ? gone / sheet.market.value : null },
    best: alive ? (({ count: k, order }) => ({ count: k, share: k / n, order }))(bestTrades(x)) : null,
    halves: [sum(base.pnl.slice(0, Math.floor(n / 2))), sum(base.pnl.slice(Math.floor(n / 2)))],
    need: test.sharpe > 0 ? Math.ceil(((1.645 + 0.8416) / test.sharpe) ** 2 * ((1 + (test.rho ?? 0)) / (1 - (test.rho ?? 0)))) : null,
    drawdown: { backtest: show(dd.worst), from: dd.from, to: dd.to, flat: dd.flat, flatFrom: dd.flatFrom, flatTo: dd.flatTo, share: base.compounding },
    quiet: { trades: last, share: last / n, since: last ? (input.trades[n - last].exit ?? null) : null },
  });
  return judged(sheet, { tries, ideas, paths, seed, line });
}

/** The same sheet, judged as the pick of another number of versions: what hangs on that number, and nothing else. `line` is the one for that number, when it is drawn already. */
export function judged(sheet, { tries = 1, ideas = 1, paths, seed, line = lineOf(sheet, { tries, ideas, paths, seed }) } = {}) {
  const count = separate(tries, ideas), at = sheet.alive ? turns(sheet, "cost", { tries, ideas }) : null, { trades: last } = sheet.quiet, { chance, by } = vitals(sheet, { tries, ideas });
  return {
    ...sheet, line, asked: { tries, ideas, count, chance, by },
    cost: { ...sheet.cost, doubt: at?.doubt ?? null, dead: at?.dead ?? null }, quiet: { ...sheet.quiet, usual: line ? line.still.filter((v) => v >= last).length / line.still.length : null },
  };
}

/** The decimals of a percent as people read it, for a share `v` of the account: `least` of them, and more where a small one would lose its second figure. */
export const decimals = (v, least) => Math.max(least, v ? -1 - Math.floor(Math.log10(Math.abs(v)) + 1e-9) : 0);
const asRead = (v, least) => Number((100 * v).toFixed(decimals(v, least))) / 100;

/** The kill line as people read it: money, or a share of the account when the strategy sizes from it. */
export const lineOf = (sheet, how) => finish(lining(sheet, how));
/** The same as a job in steps, one redraw each. */
export function* lining(sheet, { tries = 1, ideas = 1, cost = 0, market: out = false, paths = LIMITS.paths, seed = 20261222 } = {}) {
  const x = cost || out ? series(sheet.base, cost, out && sheet.market ? sheet.market.gifts : null) : sheet.x, test = cost || out ? luck(x) : sheet.luck;
  const k = yield* drawing(x, test, { count: separate(tries, ideas), paths, seed });
  if (!k) return null;
  const show = (v) => (sheet.compounding ? -Math.expm1(-v) : v);
  // Shares of the account add up as logs, and nobody does that by hand. So the two numbers of the line are rounded first, and the line is
  // drawn on what is printed: the rule that a person writes down (ruleWords) is then the one that judges the live trades, to the last digit.
  if (sheet.compounding) { k.line = -Math.log1p(-Math.min(0.999, asRead(show(k.line), 1))); k.climb = Math.log1p(asRead(Math.expm1(k.climb), 2)); }
  const give = k.spread / Math.sqrt(x.length);
  return { pace: sheet.compounding ? Math.expm1(k.pace) : k.pace, give: sheet.compounding ? Math.expm1(give) : give, climb: sheet.compounding ? Math.expm1(k.climb) : k.climb, was: sheet.compounding ? Math.expm1(test.mean) : test.mean, line: show(k.line), watch: show(k.watch), usual: show(k.usual), past: k.past, loses: k.loses, still: k.still, catches: k.catches, share: sheet.compounding, raw: { pace: k.pace, climb: k.climb, line: k.line, watch: k.watch, spread: k.spread, lucky: k.lucky } };
}

/**
 * The size at which the kill line, and the trade that crosses it, cost no more than about `most` (money, or a share of the
 * account when the size follows it): a share of the size in the file, and never more than all of it. The line is looked
 * at when a trade has closed, so the largest loss in the file is added to it.
 */
export function sizeFor(sheet, line, most) {
  if (!line || !(most > 0)) return null;
  const over = Math.max(0, -Math.min(...sheet.x)), room = sheet.compounding ? -Math.log1p(-Math.min(0.99, most)) : most;
  return Math.min(1, room / (line.raw.line + over));
}

/**
 * The live trades of a list that may also hold the backtest's own. A trade is the backtest's only when it closed at the
 * same time with the same result: somebody who is live and tests up to today has live trades inside the backtest's dates,
 * and they count (`over` says how many). The same list on another clock is found by its results, all of them the same
 * hours apart (`late`, in minutes). Without dates, a list that starts with the backtest's results in its order is the
 * whole list.
 */
function since(sheet, set) {
  if (set.follows) return { trades: set.trades, left: 0, over: 0 };
  if (sheet.last !== null && set.trades.some((t) => t.exit != null)) {
    const at = new Map(), minute = (ms) => Math.round(ms / 6e4), dated = set.trades.filter((t) => t.exit != null);
    for (const t of sheet.base.list) if (t.exit != null) at.set(minute(t.exit), [...(at.get(minute(t.exit)) ?? []), t.pnl]);
    const own = (list, late) => list.filter((t) => at.get(minute(t.exit) - late)?.some((p) => Math.abs(p - t.pnl) <= Math.max(0.011, 1e-4 * Math.abs(p))));
    const early = (late) => dated.filter((t) => t.exit - late * 6e4 <= sheet.last);
    let late = 0, mine = own(early(0), 0);
    // the backtest's own results, hours apart: the same list on another clock, an hour more or less in summer
    if (mine.length < 0.5 * Math.min(at.size, dated.length)) {
      let most = mine.length;
      for (let m = -1560; m <= 1560; m += 15) { const n = own(dated, m).length; if (n > most) { most = n; late = m; } }
      const both = late ? new Set([-60, 0, 60].flatMap((m) => own(dated, late + m))) : null;
      if (both && both.size >= 10 && both.size >= 0.8 * Math.min(at.size, dated.length)) mine = [...both]; else late = 0;
    }
    // a list where most of the early winners and most of the early losers are the backtest's is the backtest's list: a price that was
    // corrected since doesn't make one live. Winners alone don't say so: a limit order gives a live trade the backtest's own price
    const first = early(late), its = new Set(mine), most = (of) => { const all = first.filter(of); return 2 * all.filter((t) => its.has(t)).length >= all.length; };
    const out = new Set(mine.length && most((t) => t.pnl > 0) && most((t) => t.pnl <= 0) ? [...first, ...mine] : []), trades = set.trades.filter((t) => !out.has(t));
    return { trades, left: out.size, over: first.filter((t) => !out.has(t)).length, late };
  }
  const own = sheet.base.pnl, same = set.trades.length > own.length && own.every((p, i) => Math.abs(p - set.trades[i].pnl) <= 1e-6 * Math.max(1, Math.abs(p)));
  return { trades: same ? set.trades.slice(own.length) : set.trades, left: same ? own.length : 0, over: 0, undated: !same && set.trades.length > own.length };
}

/** A dollar and the coins that stand for one are one money: a backtest in USDT and a live account in USD can be compared. */
const oneMoney = (c) => (/^(?:USDT|USDC|FDUSD|BUSD|DAI)$/.test(c) ? "USD" : c);
/**
 * The trades since it went live, held to the sheet's kill line. A list that also holds the backtest's own trades, as
 * TradingView exports it, is cut where those end: `left` says how many went. `now` is how much of the line is used up,
 * `room` the share that is still there, `crossed` and `warned` the trade at which it passed the line and the watch line,
 * `creeps` that it crossed without falling much, and `like` how often a strategy that still works does this badly over as
 * many trades, seen once. `x` and `floor` are for the chart: the live result and the line under it, on the sheet's own
 * scale.
 *
 * Nobody has to trade the backtest's size. Each live trade is put back on the full size before it is judged, so a small
 * account crosses the line where a full one would, also when it started small and grew. There is no question when both
 * files show the backtest's own size. Any other size is read, shown and asked about first (sharesOf): a wrong one would
 * hide a crossed line or switch off a healthy strategy. `size` is the answer: one share for all of them, or "read" for what
 * the files show. `by` is the share in the middle, `low` and `high` its ends when it changed, `from` who said so ("you",
 * "file"), and `shows` what the files say when the person said something else.
 *
 * `ask` names what is missing for a verdict, and then nothing is held to the line: "symbol" (the file holds more than one
 * market, and `symbol` doesn't say which are this strategy's), "currency", "account" (the strategy is judged by share of
 * the account, and the list doesn't say how large it was), "whole" (the backtest keeps the parts of a position as trades of
 * their own and this list doesn't: draw the sheet again with `whole`) or "size" (`shows`, `low` and `high` are what the
 * files read as, `why` is what is in the way when that can't be taken as it stands, and `counts` the usual quantities).
 */
export function liveOf(sheet, list, line = sheet.line, { size = null, account = null, symbol = null } = {}) {
  const only = symbol && symbol !== "*" ? { ...list, trades: list.trades.filter((t) => t.sym === symbol) } : list, set = together(only, { entries: !inParts(sheet.base.list) }), { trades, left, over = 0, late = 0, undated = false } = since(sheet, set), pnl = trades.map((t) => t.pnl);
  const notes = [...(list.warnings ?? []).map((w) => w.replace("take that off with the cost slider", "give a file with the net result: the cost slider moves only the backtest")), ...joinedWords(set)];
  const none = { trades: pnl.length, left, over, late, undated, notes, net: sum(pnl), pace: null, full: null, by: 1, low: 1, high: 1, from: null, shows: null, why: null, counts: null, symbols: list.symbols ?? null, ask: null, line: line?.line ?? null, x: new Float64Array(0), crossed: null, warned: null, creeps: false, floor: null, now: null, room: null, like: null };
  const theirs = new Set((sheet.symbols ?? []).map(([name]) => name));
  if (list.symbols?.length > 1 && !symbol && !(theirs.size > 1 && list.symbols.every(([name]) => theirs.has(name)))) return { ...none, ask: "symbol" };
  if (!pnl.length) return none;
  if (sheet.currency && list.currency && oneMoney(sheet.currency) !== oneMoney(list.currency)) return { ...none, ask: "currency", currency: list.currency };
  const goes = left > 0 && !over;
  if (!goes && !set.follows && inParts(sheet.base.list) && !inParts(only.trades)) return { ...none, ask: "whole" };
  const start = account > 0 ? account : set.start > 0 && !left ? set.start : goes || set.follows ? (sheet.start ?? 0) + sheet.net : null;
  if (sheet.compounding && !(start > 0)) return { ...none, ask: "account" };
  let e = start ?? 0;
  const held = pnl.map((p) => { const was = e; e += p; return was; });
  // the strategy's own list goes on at its own size; anything else shows the backtest's size, or is asked about
  const seen = goes || set.follows ? null : sharesOf(sheet.base, trades, held), said = size > 0 ? size : null, shows = said && seen?.each && !near(seen.read / said, 0.41) ? seen.read : null, takes = !seen || (seen.each && (size === "read" || (seen.low === 1 && seen.high === 1)));
  const pace = sheet.compounding ? Math.expm1(sum(pnl.map((p, i) => Math.log(Math.max(1e-9, 1 + p / held[i])))) / pnl.length) : none.net / pnl.length;
  if (!said && !takes) return { ...none, pace, shows: seen.read, low: seen.low, high: seen.high, why: seen.why, counts: seen.counts, ask: "size" };
  const each = said || !seen?.each ? new Float64Array(pnl.length).fill(said ?? 1) : seen.each, by = said ?? (seen?.each ? seen.read : 1), changed = !said && seen?.each && seen.high > 1.1 * seen.low;
  const x = Float64Array.from(pnl, (p, i) => (sheet.compounding ? Math.log(Math.max(1e-9, 1 + p / each[i] / held[i])) : p / each[i])), mean = sum(x) / x.length, show = (v) => (sheet.compounding ? Math.expm1(v) : v);
  const out = { ...none, pace, full: show(mean), by, low: changed ? seen.low : by, high: changed ? seen.high : by, from: said ? "you" : by !== 1 || changed ? "file" : null, shows, x };
  if (!line) return out;
  const { at, now } = behind(x, line.raw.climb), first = (v) => { const i = at.findIndex((q) => q > v); return i < 0 ? null : i + 1; }, crossed = first(line.raw.line);
  let run = 0;
  return { ...out, crossed, creeps: crossed !== null && drawdown(x.slice(0, crossed)).worst < 0.5 * line.raw.line, warned: first(line.raw.watch), now: -show(-now), room: 1 - now / line.raw.line, like: x.length < 10 ? null : oddsOf(line.raw, mean, x.length, sheet.trades), floor: Float64Array.from(x, (v, i) => (run += v) + at[i] - line.raw.line) };
}
