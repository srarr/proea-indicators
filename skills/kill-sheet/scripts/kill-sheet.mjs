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

const sum = (x) => { let s = 0; for (const v of x) s += v; return s; };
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
export function replays(x, { paths = LIMITS.paths, seed = 20261222, length = x.length, shift = 0, pace = 0, expect = 0 } = {}) {
  const n = x.length, R = random(seed), block = Math.max(1, Math.round(Math.cbrt(n))), go = 1 / block;
  const deep = new Float64Array(paths), slow = new Float64Array(paths), end = new Float64Array(paths), still = new Float64Array(paths), gone = new Float64Array(paths), turned = new Float64Array(paths);
  const own = new Float64Array(n), path = new Float64Array(length);
  const fill = (from, to, off) => { let i = 0; for (let k = 0; k < to.length; k++) { i = k === 0 || R() < go ? Math.floor(R() * n) : (i + 1) % n; to[k] = from[i] - off; } };
  for (let b = 0; b < paths; b++) {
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
 * The kill line for a strategy that won against `count` separate tries. The search flatters the winner, so the average
 * that luck alone would have given the best of them comes off first; what is left is the pace to expect. Null when
 * nothing is left (the sheet says DEAD) or when the trades can't be tested: then there is no healthy strategy to hold it to.
 */
export function killLine(x, test, { count = 1, paths = LIMITS.paths, seed = 20261222, length = x.length } = {}) {
  if (test.p === null || !(test.mean > 0)) return null;
  const pace = test.mean - (count > 1 ? luckyMean(test, count) : 0);
  if (!(pace > 0)) return null;
  const climb = LIMITS.climb * pace, r = replays(x, { paths, seed, length, shift: test.mean - pace, pace: climb, expect: pace }), share = (a, keep) => a.filter(keep).length / a.length, was = drawdown(x).worst, at = standsAt(count), line = quantile(r.slow, at.line);
  return { pace, climb, line, spread: test.sd * Math.sqrt((1 + test.rho) / (1 - test.rho)), catches: { gone: share(r.gone, (v) => v > line), turned: share(r.turned, (v) => v > line) }, watch: quantile(r.slow, at.watch), usual: quantile(r.deep, 0.5), past: share(r.deep, (v) => v > was), loses: share(r.end, (v) => v <= 0), still: r.still };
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
 * Entries that were added to one position and closed at the same moment are one trade: ten of them hold one opinion, not
 * ten. Read apart, they make a test see ten times the evidence. Only TradingView's list, which has the minute.
 */
export function together(set) {
  if (set.source !== "tradingview") return set;
  const out = [];
  for (const t of set.trades) {
    const q = out.at(-1);
    if (!q || t.exit === null || q.exit !== t.exit || q.dir !== t.dir) { out.push({ ...t }); continue; }
    const size = q.qty + t.qty;
    if (q.in > 0 && t.in > 0 && size > 0) q.in = (q.in * q.qty + t.in * t.qty) / size;
    q.pnl += t.pnl; q.qty = q.qty === null || t.qty === null ? null : size; q.entry = q.entry === null || t.entry === null ? null : Math.min(q.entry, t.entry);
  }
  return out.length === set.trades.length ? set : { ...set, trades: out, rows: set.trades.length };
}
/** Whether the size goes up after a loss, as a martingale's does: the typical size after a loss over the one after a win. */
function chases(base) {
  const size = base.value ?? base.pnl.map(Math.abs), after = (keep) => { const v = size.filter((_, i) => i && keep(base.pnl[i - 1])).sort((a, b) => a - b); return v.length >= 10 ? sum(v) / v.length : null; }, lost = after((p) => p < 0), won = after((p) => p > 0);
  return base.value && base.size !== "steady" && lost && won ? lost / won > 1.5 : false;
}

/**
 * What one trade was worth, read from the money: how much it made for each point the price went, times the price unless
 * the strategy always trades the same number of units. No size column is needed, and a broker's lots compare with
 * TradingView's contracts. Null when the prices are missing.
 */
const worth = (t, units) => (t.in > 0 && t.out > 0 && t.out !== t.in && t.pnl ? Math.abs(t.pnl / (t.out - t.in)) * (units ? 1 : t.in) : null);
/** The middle of a list of sizes, and whether they are much alike. Null when too few can be read. */
function typical(list) {
  const v = list.filter((q) => q !== null).sort((a, b) => a - b);
  return v.length >= Math.max(3, 0.6 * list.length) ? { mid: quantile(v, 0.5), alike: quantile(v, 0.75) < 1.6 * quantile(v, 0.25) } : null;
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
  const { trades, capital } = set, pnl = trades.map((t) => t.pnl), sized = trades.every((t) => t.qty > 0);
  const value = sized ? trades.map((t) => t.qty * (trades.every((q) => q.in > 0) ? t.in : 1)) : null;
  let account = null;
  if (capital) {
    account = []; let e = set.start > 0 ? set.start : capital;
    for (const p of pnl) { account.push(e); e += p; }
    if (e <= 0 || account.some((v, i) => v <= 0 || pnl[i] / v <= -0.99)) account = null;
  }
  const least = value && Math.min(...trades.map((t) => t.qty)), steady = value && Math.max(...trades.map((t) => t.qty)) <= least * 1.01; // always one contract, or always 100 shares
  const how = steady ? "steady" : !value ? "unknown" : !account ? "changes" : follows(value, account) > 0.5 ? "account" : "changes";
  const compounding = !!account && (size === "account" || (size !== "money" && how === "account")), units = how === "steady";
  return { pnl, value, account, size: how, compounding, units, typical: typical(trades.map((t, i) => { const w = worth(t, units); return w && compounding ? w / account[i] : w; })) };
}

/** The x the tests use, after an extra cost of `cost` money for the average trade (bigger trades pay more), and after
 *  taking `gifts[i]` money off trade i (the market's own move, see market()). */
export function series(base, cost = 0, gifts = null) {
  const { pnl, value, account, compounding } = base;
  const mean = value ? sum(value) / value.length : 1;
  return Float64Array.from(pnl, (p, i) => {
    const net = p - cost * (value ? value[i] / mean : 1) - (gifts ? gifts[i] : 0);
    return compounding ? Math.log(Math.max(1e-9, 1 + net / account[i])) : net;
  });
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

/**
 * How much of the result is only the market going its way. Each trade is compared with holding the same position for the
 * same time at the market's average pace between the first entry and the last exit in the file.
 */
function market(set, base) {
  const { trades } = set;
  if (!base.value || !trades.every((t) => t.entry != null && t.exit != null && t.exit >= t.entry && t.in > 0 && t.out > 0 && t.dir)) return null;
  let first = trades[0], last = trades[0];
  for (const t of trades) { if (t.entry < first.entry) first = t; if (t.exit > last.exit) last = t; }
  const span = last.exit - first.entry;
  if (!(span > 0)) return null;
  const pace = Math.log(last.out / first.in) / span;
  // the money one unit makes per point: 1 for shares and spot, 50 for ES
  let made = 0, moved = 0;
  for (const t of trades) if (t.out !== t.in) { made += Math.abs(t.pnl); moved += Math.abs(t.out - t.in) * t.qty; }
  if (!(moved > 0)) return null;
  const point = made / moved;
  const gift = trades.map((t) => t.dir * t.qty * t.in * point * Math.expm1(pace * (t.exit - t.entry)));
  const held = sum(trades.map((t) => t.exit - t.entry)) / span;
  return { gift: sum(gift), gifts: gift, rest: sum(base.pnl) - sum(gift), move: last.out / first.in - 1, held, test: luck(series(base, 0, gift)), point };
}

/**
 * The state of the strategy under what you drag: how many versions were tried and from how many ideas, an extra cost for
 * the average trade, the best trades taken away, the market's own move taken out. Dead: nothing is left, or luck does as
 * well more often than not. In doubt: luck does as well more than 1 time in 20, or the file can't be tested. The luck
 * number leaves the best trades in, because taking winners out on purpose would bend it.
 */
export function vitals(sheet, { tries = 1, ideas = 1, cost = 0, best = 0, market: out = false } = {}) {
  const x = series(sheet.base, cost, out && sheet.market ? sheet.market.gifts : null), test = luck(x), count = separate(tries, ideas);
  const taken = best > 0 ? bestTrades(x).order.slice(0, best) : [], y = Float64Array.from(x);
  for (const i of taken) y[i] = 0;
  const left = sum(y), chance = test.p === null ? null : bestOf(test.p, count);
  const net = sheet.base.compounding ? sheet.base.account[0] * Math.expm1(left) : left;
  const why = left <= 0 ? "profit" : chance === null ? "untested" : chance >= 0.5 ? "luck" : chance >= LIMITS.level ? "doubt" : null;
  return { state: why === "profit" || why === "luck" ? "dead" : why ? "doubt" : "alive", why, chance, count, test, net, x: y, taken };
}

/** Where the state changes as one thing is dragged and the rest stays: { doubt, dead }, null where it never happens. */
export function turns(sheet, what, knobs = {}) {
  const here = { ...knobs, [what]: what === "tries" ? 1 : 0 }, v = vitals(sheet, here), ideas = knobs.ideas ?? 1;
  if (what === "tries") {
    if (v.test.p === null || v.why === "profit") return { doubt: null, dead: null };
    const at = (level) => versionsFor(triesTo(v.test.p, level), ideas);
    return { doubt: v.test.p >= LIMITS.level ? null : Math.floor(at(LIMITS.level)) + 1, dead: Math.max(1, Math.ceil(at(0.5))) };
  }
  if (what === "best") { const x = series(sheet.base, knobs.cost ?? 0, knobs.market && sheet.market ? sheet.market.gifts : null); return { doubt: null, dead: sum(x) > 0 ? bestTrades(x).count : 0 }; }
  const top = 20 * sum(sheet.base.pnl) / sheet.trades, luckAt = (c) => vitals(sheet, { ...here, best: 0, cost: c }), find = (keep) => (keep(luckAt(0)) ? solve((c) => (keep(luckAt(c)) ? 1 : -1), 0, top) : 0);
  return { doubt: v.test.p === null ? null : find((q) => q.state === "alive"), dead: find((q) => q.state !== "dead") };
}

/** Everything on the sheet, judged as the pick of `tries` versions from `ideas` different ideas. */
export function killSheet(set, { tries = 1, ideas = 1, paths = LIMITS.paths, seed = 20261222, capital = null, size = "auto" } = {}) {
  const joined = together(set), input = capital ? { ...joined, capital, start: capital } : joined, warnings = [...set.warnings];
  if (joined !== set) warnings.push(`Entries that closed at the same moment were joined into one trade: ${joined.rows.toLocaleString("en-US")} in the file, ${joined.trades.length.toLocaleString("en-US")} here.`);
  const base = scale(input, size), x = series(base), n = x.length;
  if (size === "account" && !base.compounding) warnings.push(input.capital ? "The losses are larger than the account given, so it is judged in money." : "To judge it by share of the account, the sheet needs the account it started with.");
  else if (!base.compounding && n >= LIMITS.minTrades && base.size === "unknown") warnings.push("The file has no trade sizes, so it is judged in money. If the size grew with the account, the kill line is too tight.");
  else if (!base.compounding && !base.account && base.size === "changes") warnings.push("The trade sizes change. If they follow the account, give the account it started with.");
  if (chases(base)) warnings.push("The size goes up after a loss. The luck test is too kind to a strategy like that, and the kill line stops healthy ones far more often than 1 time in 20.");
  const net = sum(base.pnl), test = luck(x), kept = sum(x), alive = net > 0 && kept > 0, dd = drawdown(x);
  const show = (v) => (base.compounding ? -Math.expm1(-v) : v); // log fall to a share of the account
  const sheet = { source: set.source, currency: set.currency, warnings, capital: input.capital ?? null, start: base.account?.[0] ?? input.capital ?? null, compounding: base.compounding, size: base.size, trades: n, net, wins: test.wins, losses: test.losses, first: input.trades[0].entry ?? input.trades[0].exit ?? null, last: input.trades.at(-1).exit ?? null, alive, luck: test, x: Array.from(x), base, rare: hides(base.pnl, net), unseen: set.unseen ?? 0 };
  sheet.market = market(input, base);
  const last = quiet(x), q = alive && test.p !== null, gone = alive ? (base.compounding ? solve((c) => sum(series(base, c)), 0, (net / n) * 20) : net / n) : null;
  Object.assign(sheet, {
    // the number of versions that puts it in doubt and kills it: settings of one idea, and ideas that have nothing in common
    tries: q ? { settings: turns(sheet, "tries", { ideas: 1 }), ideas: turns(sheet, "tries", { ideas: Infinity }) } : null,
    cost: { profit: gone, percent: alive && sheet.market ? gone / (sheet.market.point * (sum(base.value) / n)) : null },
    best: alive ? (({ count: k, order }) => ({ count: k, share: k / n, order }))(bestTrades(x)) : null,
    halves: [sum(base.pnl.slice(0, Math.floor(n / 2))), sum(base.pnl.slice(Math.floor(n / 2)))],
    need: test.sharpe > 0 ? Math.ceil(((1.645 + 0.8416) / test.sharpe) ** 2 * ((1 + (test.rho ?? 0)) / (1 - (test.rho ?? 0)))) : null,
    drawdown: { backtest: show(dd.worst), from: dd.from, to: dd.to, flat: dd.flat, flatFrom: dd.flatFrom, flatTo: dd.flatTo, share: base.compounding },
    quiet: { trades: last, share: last / n, since: last ? (input.trades[n - last].exit ?? null) : null },
  });
  return judged(sheet, { tries, ideas, paths, seed });
}

/** The same sheet, judged as the pick of another number of versions: what hangs on that number, and nothing else. */
export function judged(sheet, { tries = 1, ideas = 1, paths, seed } = {}) {
  const count = separate(tries, ideas), line = lineOf(sheet, { tries, ideas, paths, seed }), at = sheet.alive ? turns(sheet, "cost", { tries, ideas }) : null, { trades: last } = sheet.quiet;
  return {
    ...sheet, line, asked: { tries, ideas, count, chance: sheet.luck.p === null ? null : bestOf(sheet.luck.p, count) },
    cost: { ...sheet.cost, doubt: at?.doubt ?? null, dead: at?.dead ?? null }, quiet: { ...sheet.quiet, usual: line ? line.still.filter((v) => v >= last).length / line.still.length : null },
  };
}

/** The kill line as people read it: money, or a share of the account when the strategy sizes from it. */
export function lineOf(sheet, { tries = 1, ideas = 1, cost = 0, market: out = false, paths = LIMITS.paths, seed = 20261222 } = {}) {
  const x = cost || out ? series(sheet.base, cost, out && sheet.market ? sheet.market.gifts : null) : sheet.x, test = cost || out ? luck(x) : sheet.luck;
  const k = killLine(x, test, { count: separate(tries, ideas), paths, seed });
  if (!k) return null;
  const show = (v) => (sheet.compounding ? -Math.expm1(-v) : v);
  const give = k.spread / Math.sqrt(x.length);
  return { pace: sheet.compounding ? Math.expm1(k.pace) : k.pace, give: sheet.compounding ? Math.expm1(give) : give, climb: sheet.compounding ? Math.expm1(k.climb) : k.climb, was: sheet.compounding ? Math.expm1(test.mean) : test.mean, line: show(k.line), watch: show(k.watch), usual: show(k.usual), past: k.past, loses: k.loses, still: k.still, catches: k.catches, share: sheet.compounding, raw: { pace: k.pace, climb: k.climb, line: k.line, watch: k.watch, spread: k.spread } };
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

/** The live trades of a list that may also hold the backtest's own: by date, or, without dates, by the same results in the same order. */
function since(sheet, set) {
  if (set.follows) return { trades: set.trades, left: 0 };
  if (sheet.last !== null && set.trades.some((t) => t.exit != null)) { const trades = set.trades.filter((t) => t.exit == null || t.exit > sheet.last); return { trades, left: set.trades.length - trades.length }; }
  const own = sheet.base.pnl, same = set.trades.length > own.length && own.every((p, i) => Math.abs(p - set.trades[i].pnl) <= 1e-6 * Math.max(1, Math.abs(p)));
  return { trades: same ? set.trades.slice(own.length) : set.trades, left: same ? own.length : 0, undated: !same && set.trades.length > own.length };
}

/**
 * The trades since it went live, held to the sheet's kill line. A list that also holds the backtest's own trades, as
 * TradingView exports it, is cut at the backtest's last exit: `left` says how many went. `now` is how much of the line is
 * used up, `room` the share that is still there, `crossed` and `warned` the trade at which it passed the line and the
 * watch line, `creeps` that it crossed without falling much, and `like` how often a strategy that still works does this
 * badly over as many trades, seen once. `x` and `floor` are for the chart: the live result and the line under it, on the
 * sheet's own scale.
 *
 * Nobody has to trade the backtest's size. `size` is the share of it that was traded live; left out, it is read from the
 * two files when their prices show it. The trades are put back on the full size before they are judged, so a small
 * account crosses the line where a full one would. `by` says which share was used, `from` who said so ("you", "file"),
 * and `seems` what the files show when the sizes change too much to use it.
 *
 * `ask` names what is missing for a verdict: "account" (the strategy is judged by share of the account, and the live
 * list doesn't say how large it was) or "currency" (the two files are in different ones). Then nothing is held to the line.
 */
export function liveOf(sheet, list, line = sheet.line, { size = null, account = null } = {}) {
  const set = together(list), { trades, left, undated = false } = since(sheet, set), pnl = trades.map((t) => t.pnl), notes = [...(list.warnings ?? [])];
  const none = { trades: pnl.length, left, undated, notes, net: sum(pnl), pace: null, full: null, by: 1, from: null, seems: null, ask: null, line: line?.line ?? null, x: new Float64Array(0), crossed: null, warned: null, creeps: false, floor: null, now: null, room: null, like: null };
  if (!pnl.length) return none;
  if (sheet.currency && list.currency && sheet.currency !== list.currency) return { ...none, ask: "currency", currency: list.currency };
  const start = account > 0 ? account : set.start > 0 && !left ? set.start : left || set.follows ? (sheet.start ?? 0) + sheet.net : null;
  if (sheet.compounding && !(start > 0)) return { ...none, ask: "account" };
  let e = start ?? 0;
  const held = pnl.map((p) => { const was = e; e += p; return was; }), own = typical(trades.map((t, i) => { const w = worth(t, sheet.base.units); return w && sheet.compounding ? w / held[i] : w; })), read = own && sheet.base.typical ? own.mid / sheet.base.typical.mid : null;
  const clear = read !== null && Math.abs(read - 1) > 0.1, sure = clear && own.alike && sheet.base.typical.alike, by = size > 0 ? size : sure ? read : 1;
  const x = Float64Array.from(pnl, (p, i) => (sheet.compounding ? Math.log(Math.max(1e-9, 1 + p / by / held[i])) : p / by)), mean = sum(x) / x.length, show = (v) => (sheet.compounding ? Math.expm1(v) : v);
  const out = { ...none, pace: sheet.compounding ? Math.expm1(sum(pnl.map((p, i) => Math.log(Math.max(1e-9, 1 + p / held[i])))) / x.length) : none.net / x.length, full: show(mean), by, from: size > 0 ? "you" : sure ? "file" : null, seems: !(size > 0) && clear && !sure && (read < 0.67 || read > 1.5) ? read : null, sized: read !== null, x };
  if (!line) return out;
  const { at, now } = behind(x, line.raw.climb), first = (v) => { const i = at.findIndex((q) => q > v); return i < 0 ? null : i + 1; }, crossed = first(line.raw.line);
  let run = 0;
  return { ...out, crossed, creeps: crossed !== null && drawdown(x.slice(0, crossed)).worst < 0.5 * line.raw.line, warned: first(line.raw.watch), now: -show(-now), room: 1 - now / line.raw.line, like: x.length < 10 ? null : tail((line.raw.pace - mean) / (line.raw.spread * Math.sqrt(1 / x.length + 1 / sheet.trades))), floor: Float64Array.from(x, (v, i) => (run += v) + at[i] - line.raw.line) };
}
