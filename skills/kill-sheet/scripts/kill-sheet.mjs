// Kill Sheet: the numbers that kill a backtest, from its list of trades.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One file, no dependencies, no network, no Node imports: the same code runs in the command line (cli.mjs), in the page
// (kill-sheet.html) and in the study (study.mjs). README.md says what each number means and where it stops.
//
//   import { parseTrades, killSheet } from "./kill-sheet.mjs";
//   const sheet = killSheet(parseTrades(csvText));

// `line` is the point of the replayed falls that a healthy strategy passes about 1 time in 20. The plain 95% point was
// passed 9 times in 100 when we measured it, because a backtest is itself a sample; study.mjs has the rates. `watch` is
// the softer level, passed about 1 time in 5.
export const LIMITS = { minTrades: 30, minWins: 5, minLosses: 5, level: 0.05, line: 0.975, watch: 0.85, paths: 2000, maxTrades: 20000 };

/* ---------- reading a file ---------- */

export class KillSheetError extends Error {}

function splitCsv(text) {
  const clean = text.replace(/^\uFEFF/, "");
  const head = clean.split(/\r?\n/, 1)[0] ?? "";
  const count = (c) => head.split(c).length - 1;
  const sep = count(";") > count(",") && count(";") >= count("\t") ? ";" : count("\t") > count(",") ? "\t" : ",";
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else if (c !== "\r") cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return { sep, rows: rows.filter((r) => r.some((x) => x.trim() !== "")) };
}

/** Whether a column writes 1.234,56 (true) or 1,234.56 (false). A semicolon file that doesn't say is read as the first. */
function commaDecimal(values, sep) {
  let comma = 0, dot = 0;
  for (const v of values) {
    const s = String(v ?? "").replace(/[^\d.,]/g, "");
    const c = s.lastIndexOf(","), d = s.lastIndexOf(".");
    if (c >= 0 && d >= 0) { if (c > d) comma++; else dot++; continue; }
    const at = Math.max(c, d);
    if (at < 0 || s.length - at - 1 === 3) continue;
    if (c >= 0) comma++; else dot++;
  }
  return comma > dot || (comma === dot && sep === ";");
}

/** "1,234.50", "-262.5", "−262.5", "$1,234.56", "(90.00)", "1 234,56 €": a number, or null. */
function amount(raw, comma) {
  let s = String(raw ?? "").replace(/[\s\u00a0\u202f]/g, "").replace(/[−\u2012\u2013]/g, "-").replace(/[A-Za-z$€£¥₹₿%]/g, "");
  if (!s) return null;
  let sign = 1;
  if (/^-?\(.*\)$/.test(s)) { sign = -1; s = s.replace(/[()-]/g, ""); }
  if (s.startsWith("-")) { sign = -sign; s = s.slice(1); } else if (s.startsWith("+")) s = s.slice(1);
  s = comma ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? sign * Number(s) : null;
}

/** A time on the file's own clock, as milliseconds, or null. No time zone is applied. */
function when(raw, dayFirst) {
  const s = String(raw ?? "").trim();
  let m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(.*)$/.exec(s), y, mo, d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else {
    m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4})(.*)$/.exec(s);
    if (!m) return null;
    [mo, d] = dayFirst ? [+m[2], +m[1]] : [+m[1], +m[2]];
    y = +m[3];
  }
  const t = /(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([ap]m)?/i.exec(m[4]);
  let h = t ? +t[1] : 0;
  if (t?.[4]) h = (h % 12) + (/p/i.test(t[4]) ? 12 : 0);
  const ms = Date.UTC(y, mo - 1, d, h, t ? +t[2] : 0, t?.[3] ? +t[3] : 0);
  return new Date(ms).getUTCMonth() === mo - 1 && y > 1900 && y < 2200 ? ms : null;
}

const name = (h) => h.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/\s+/g, " ");
const money = (words) => new RegExp(`^(?:${words})(?:\\s*\\(?[a-z]{3,5}\\)?)?$`);
const COL = {
  id: /^trade(?: ?#| number| no\.?)?$/, type: /^type$/, signal: /^signal$/,
  time: /^(?:date|time|date ?[/&] ?time|date and time)(?: \(.+\))?$/,
  pnl: money("net p&l|net pnl|net profit|profit|p&l|pnl|result"),
  price: money("price"), qty: /^(?:(?:position )?size(?: \(qty\))?|contracts|quantity|qty|volume)$/,
  cum: money("cumulative p&l|cumulative pnl|cumulative profit|cum\\.? profit|cum\\.? p&l"),
  cumPct: /^cum(?:ulative|\.)? ?(?:p&l|pnl|profit) ?%$/,
};

/**
 * Reads a TradingView "List of trades" CSV (old and new column names), any CSV with a P&L column, or one number a line.
 * Returns { source, trades, currency, capital, warnings }, trades in the order they closed.
 */
export function parseTrades(text) {
  const { sep, rows } = splitCsv(String(text));
  if (!rows.length) throw new KillSheetError("The file is empty.");
  const warnings = [];
  const plain = rows.map((r) => (r.length === 1 ? amount(r[0], commaDecimal([r[0]], ",")) : null));
  if (plain.filter((x) => x !== null).length >= Math.max(1, rows.length - 1)) {
    const trades = plain.filter((x) => x !== null).map((pnl) => ({ pnl }));
    return done({ source: "numbers", trades, currency: null, capital: null, warnings });
  }
  const head = rows[0].map(name), body = rows.slice(1);
  const at = Object.fromEntries(Object.entries(COL).map(([k, re]) => [k, head.findIndex((h) => re.test(h))]));
  if (at.pnl < 0) at.pnl = head.findIndex((h) => /p&l|pnl|profit|result/.test(h) && !/%|cum|factor/.test(h));
  if (at.time < 0) at.time = head.findIndex((h) => /(?:close|exit).*(?:time|date)|(?:time|date).*(?:close|exit)/.test(h));
  if (at.time < 0) at.time = head.findIndex((h) => /time|date/.test(h));
  if (at.pnl < 0) throw new KillSheetError("No profit and loss column found. It should be called Net P&L, Profit or PnL.");
  const col = (i) => body.map((r) => r[i] ?? "");
  const comma = Object.fromEntries(["pnl", "price", "qty", "cum", "cumPct"].map((k) => [k, at[k] >= 0 && commaDecimal(col(at[k]), sep)]));
  const num = (r, k) => (at[k] >= 0 ? amount(r[at[k]], comma[k]) : null);
  const slashes = at.time >= 0 ? col(at.time).map((v) => /^(\d{1,2})[-./](\d{1,2})[-./]\d{4}/.exec(v.trim())).filter(Boolean) : [];
  const dayFirst = slashes.some((m) => +m[1] > 12);
  if (slashes.length && !dayFirst && !slashes.some((m) => +m[2] > 12)) warnings.push("Dates like 03/04 could be read either way. They were read month first.");
  const time = (r) => (at.time >= 0 ? when(r[at.time], dayFirst) : null);
  const currency = /([a-z]{3,5})\)?$/.exec(head[at.pnl].replace(/^(?:net )?(?:p&l|pnl|profit|result)/, "").trim())?.[1]?.toUpperCase() ?? null;

  const paired = at.id >= 0 && at.type >= 0 && col(at.type).some((v) => /^exit/i.test(v.trim()));
  if (!paired) {
    let bad = 0;
    const trades = [];
    for (const r of body) {
      const pnl = num(r, "pnl");
      if (pnl === null) { bad++; continue; }
      trades.push({ pnl, exit: time(r), qty: num(r, "qty") });
    }
    if (bad) warnings.push(`${bad} row${bad === 1 ? " has" : "s have"} no readable P&L and ${bad === 1 ? "was" : "were"} left out.`);
    return done({ source: "csv", trades, currency, capital: null, warnings });
  }

  const byId = new Map();
  for (const r of body) {
    const id = r[at.id]?.trim();
    if (!id) continue;
    const slot = byId.get(id) ?? byId.set(id, {}).get(id);
    if (/^exit/i.test(r[at.type].trim())) slot.exit ??= r; else if (/^entry/i.test(r[at.type].trim())) slot.entry ??= r;
  }
  let open = 0, bad = 0;
  const caps = [], trades = [];
  for (const [id, { entry, exit }] of byId) {
    if (!exit || (at.signal >= 0 && /^open$/i.test(exit[at.signal]?.trim() ?? ""))) { open++; continue; }
    const pnl = num(exit, "pnl");
    if (pnl === null) { bad++; continue; }
    const cum = num(exit, "cum"), pct = num(exit, "cumPct");
    // Cumulative P&L over cumulative % is the account the test started with. The % is rounded, so use the large ones.
    if (cum !== null && pct !== null && Math.abs(pct) >= 1) caps.push([Math.abs(pct), (cum / pct) * 100]);
    trades.push({
      id: Number(id), pnl, exit: time(exit), entry: entry ? time(entry) : null, qty: num(exit, "qty"),
      in: entry ? num(entry, "price") : null, out: num(exit, "price"), dir: /short/i.test(exit[at.type]) ? -1 : 1,
    });
  }
  trades.sort((a, b) => a.id - b.id);
  if (open) warnings.push(`${open} open trade${open === 1 ? " was" : "s were"} left out.`);
  if (bad) warnings.push(`${bad} trade${bad === 1 ? " has" : "s have"} no readable P&L and ${bad === 1 ? "was" : "were"} left out.`);
  caps.sort((a, b) => b[0] - a[0]);
  const capital = caps.length ? Number(caps[0][1].toPrecision(3)) : null;
  return done({ source: "tradingview", trades, currency, capital: capital > 0 ? capital : null, warnings });
}

function done(set) {
  if (!set.trades.length) throw new KillSheetError("No closed trades found in the file.");
  if (set.trades.length > LIMITS.maxTrades) throw new KillSheetError(`The file holds ${set.trades.length} trades. The limit is ${LIMITS.maxTrades}.`);
  if (set.trades.every((t) => t.exit != null)) set.trades = set.trades.map((t, i) => [t, i]).sort((a, b) => a[0].exit - b[0].exit || a[1] - b[1]).map(([t]) => t);
  return set;
}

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
  const rho = lag > 1 / Math.sqrt(n) ? Math.min(0.6, lag + 1 / n) : 0;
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
 * The same number of trades again, drawn with replacement in short blocks so that streaks survive. Each path first
 * redraws the backtest itself, because the backtest's own average is a guess too. Returns sorted samples.
 */
export function replays(x, { paths = LIMITS.paths, seed = 20261222, length = x.length } = {}) {
  const n = x.length, R = random(seed), block = Math.max(1, Math.round(Math.cbrt(n))), go = 1 / block;
  const deep = new Float64Array(paths), end = new Float64Array(paths), still = new Float64Array(paths);
  const own = new Float64Array(n), path = new Float64Array(length);
  const fill = (from, to) => { let i = 0; for (let k = 0; k < to.length; k++) { i = k === 0 || R() < go ? Math.floor(R() * n) : (i + 1) % n; to[k] = from[i]; } };
  for (let b = 0; b < paths; b++) {
    fill(x, own); fill(own, path);
    let total = 0, high = 0, worst = 0;
    for (let k = 0; k < length; k++) { total += path[k]; if (total > high) high = total; else if (high - total > worst) worst = high - total; }
    deep[b] = worst; end[b] = total; still[b] = quiet(path);
  }
  deep.sort(); end.sort(); still.sort();
  return { deep, end, still, block, paths };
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

const spread = (v) => { const m = sum(v) / v.length; return Math.sqrt(sum(v.map((x) => (x - m) ** 2)) / v.length) / Math.abs(m); };

/**
 * How the trades are put on one scale. A strategy that always trades the same size is judged in money. One that sizes
 * from the account makes its late trades larger, so each is judged as its share of the account before it (as a log, so
 * they still add up).
 */
function scale(set) {
  const { trades, capital } = set;
  const pnl = trades.map((t) => t.pnl);
  const sized = trades.every((t) => t.qty > 0 && t.in > 0);
  const value = sized ? trades.map((t) => t.qty * t.in) : null;
  let account = null;
  if (capital) {
    account = []; let e = capital;
    for (const p of pnl) { account.push(e); e += p; }
    if (e <= 0 || account.some((v, i) => v <= 0 || pnl[i] / v <= -0.99)) account = null;
  }
  const steady = sized && spread(trades.map((t) => t.qty)) < 0.01; // always one contract, or always 100 shares
  const compounding = !!(account && value && !steady && spread(value.map((v, i) => v / account[i])) < 0.8 * spread(value));
  return { pnl, value, account, compounding };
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
  if (!base.value || !trades.every((t) => t.entry != null && t.exit != null && t.exit >= t.entry && t.out > 0)) return null;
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
 * The state of the strategy under what you drag: how many versions were tried, an extra cost for the average trade, the
 * best trades taken away, the market's own move taken out. Dead: nothing is left, or luck does as well more often than
 * not. In doubt: luck does as well more than 1 time in 20, or the file can't be tested. The luck number leaves the best
 * trades in, because taking winners out on purpose would bend it.
 */
export function vitals(sheet, { tries = 1, cost = 0, best = 0, market: out = false } = {}) {
  const x = series(sheet.base, cost, out && sheet.market ? sheet.market.gifts : null), test = luck(x);
  const taken = best > 0 ? bestTrades(x).order.slice(0, best) : [], y = Float64Array.from(x);
  for (const i of taken) y[i] = 0;
  const left = sum(y), chance = test.p === null ? null : bestOf(test.p, tries);
  const net = sheet.base.compounding ? sheet.base.account[0] * Math.expm1(left) : left;
  const why = left <= 0 ? "profit" : chance === null ? "untested" : chance >= 0.5 ? "luck" : chance >= LIMITS.level ? "doubt" : null;
  return { state: why === "profit" || why === "luck" ? "dead" : why ? "doubt" : "alive", why, chance, test, net, x: y, taken };
}

/** Everything on the sheet. `tries` is only for the line about your own count: every other number stands without it. */
export function killSheet(set, { tries = null, paths = LIMITS.paths, seed = 20261222, capital = null } = {}) {
  const input = capital ? { ...set, capital } : set;
  const base = scale(input), x = series(base), n = x.length;
  const net = sum(base.pnl), test = luck(x), kept = sum(x);
  const alive = net > 0 && kept > 0;
  const best = alive ? bestTrades(x) : null;
  const passes = test.p !== null && test.p < LIMITS.level;

  const cost = { profit: null, evidence: null, percent: null };
  if (alive) {
    const even = base.compounding ? solve((c) => sum(series(base, c)), 0, (net / n) * 20) : net / n;
    cost.profit = even;
    if (passes) cost.evidence = solve((c) => { const q = luck(series(base, c)); return q.p === null ? -1 : LIMITS.level - q.p; }, 0, even);
  }
  const drift = market(input, base);
  if (drift && alive) cost.percent = cost.profit / (drift.point * (sum(base.value) / n));

  const dd = drawdown(x), sample = n >= 10 ? replays(x, { paths, seed }) : null;
  const show = (v) => (base.compounding ? -Math.expm1(-v) : v); // log fall to a share of the account
  const last = quiet(x);
  const halves = [sum(base.pnl.slice(0, Math.floor(n / 2))), sum(base.pnl.slice(Math.floor(n / 2)))];
  const need = test.sharpe > 0 ? Math.ceil(((1.645 + 0.8416) / test.sharpe) ** 2 * ((1 + (test.rho ?? 0)) / (1 - (test.rho ?? 0)))) : null;
  return {
    source: set.source, currency: set.currency, warnings: set.warnings, capital: input.capital ?? null, compounding: base.compounding,
    trades: n, net, wins: test.wins, losses: test.losses, first: set.trades[0].entry ?? set.trades[0].exit ?? null, last: set.trades.at(-1).exit ?? null,
    alive, passes, luck: test,
    tries: test.p === null || !alive ? null : { evidence: passes ? Math.floor(triesTo(test.p, LIMITS.level)) : 0, coin: Math.ceil(triesTo(test.p, 0.5)), yours: tries ? { tries, p: bestOf(test.p, tries) } : null },
    cost, best: best && { count: best.count, share: best.count / n, order: best.order },
    market: drift && { ...drift, passes: drift.test.p !== null && drift.test.p < LIMITS.level },
    quiet: { trades: last, share: last / n, since: last ? (set.trades[n - last].exit ?? null) : null, usual: sample ? sample.still.filter((v) => v >= last).length / sample.still.length : null },
    halves, need,
    drawdown: { backtest: show(dd.worst), usual: sample ? show(quantile(sample.deep, 0.5)) : null, line: sample ? show(quantile(sample.deep, LIMITS.line)) : null, watch: sample ? show(quantile(sample.deep, LIMITS.watch)) : null, from: dd.from, to: dd.to, flat: dd.flat, flatFrom: dd.flatFrom, flatTo: dd.flatTo, share: base.compounding },
    loses: sample ? sample.end.filter((v) => v <= 0).length / sample.end.length : null,
    x: Array.from(x), base,
  };
}
