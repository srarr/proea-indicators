// What the stamp does to daily returns: how often ALIVE goes to a strategy that knows nothing, how many real edges are
// still found, what each step of the test is there for, and how often the kill line stops one that still works.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/curves.mjs            prints the tables and writes curves.json (some minutes; WORKERS=2 leaves cores free)
//   node kill-sheet/curves.mjs --check    runs a tenth of it and fails when a rate has moved away from curves.json
//   node kill-sheet/curves.mjs --design   the same on the seeds that the rule was set on, and writes nothing
//
// Every price here is made up, so the truth is known. A coin says when to hold and for how long. Without an edge it knows
// nothing about the days it holds. With one, those days pay a little more: `sharpe` is what that alone makes in a year,
// over its swings, in a market that goes nowhere and before it misses a part of its first and last day.
//
// `days` is the plain t-test on the daily returns, and `raw` the sheet's luck test on months with the market left in. The next
// four take the market out, and still ask for `raw`. `slope` does it as a regression of all months at once would. `byMonth` and
// `byDay` use the average exposure, as the sheet does, and test only months or only days. `both` asks for the two. `stamp` is what
// the sheet says with the prices beside it: how often it is ALIVE, after what was made while the market stood still came off too,
// and with its two refusals (another market's prices, more held after a loss). `stopped`, `caught` and `whileItRises` are the kill
// line on those that were, for kinds with a hundred of them or more: over as many months again it stopped one that still works,
// caught one whose edge was gone in a market that stood still, and in one that rose on.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { LIMITS, behind, luck, random, tail, vitals } from "./kill-sheet.mjs";
import { curveSheet, holding } from "./returns.mjs";

const OUT = new URL("./curves.json", import.meta.url), RUNS = 1000, DESIGN = 1e6, PUBLISHED = 9e8;
const like = (year, swing) => ({ mu: Math.log1p(year) / 252, sd: swing / Math.sqrt(252) });
const INDEX = { ...like(0.09, 0.18), years: 15 }, COIN = { ...like(0.5, 0.65), years: 8, hold: 6, gap: 6 }, FLAT = { mu: 0, sd: 0.012 };
const EDGES = { half: ["Holds half of the time", {}], seldom: ["Holds one day in five", { hold: 5, gap: 20 }], sides: ["Long and short", { both: true }], sized: ["Always in, the size changes", { sized: true }], part: ["Gets in and out in the middle of a day, holding a week", { hold: 5, gap: 5, part: true }], weeks: ["Holds half of the time, and the file has one row a week", { every: 5 }] };
/** `hold` and `gap` are the average days in and out of the market, `edge` the Sharpe ratio of what it knows. */
export const CASES = {
  flat: { label: "Buys at random, in a market that goes nowhere", ...FLAT },
  index: { label: "Buys at random, in one that rises 9% a year", ...INDEX },
  often: { label: "The same, holding five days in six", ...INDEX, hold: 17, gap: 3 },
  coin: { label: "Buys at random, in one that rises 50% a year", ...COIN },
  sides: { label: "Long and short at random, rising 9% a year", ...INDEX, both: true },
  sized: { label: "Always in, with a random size, rising 9% a year", ...INDEX, sized: true },
  wild: { label: "Wild and calm spells, rising 9% a year", ...INDEX, wild: true },
  wildCoin: { label: "Wild and calm spells, rising 50% a year", ...COIN, years: 6, wild: true },
  spells: { label: "Good and bad years, holding for months", ...INDEX, hold: 120, gap: 120, spells: 252, tilt: 0.2 },
  seldom: { label: "In the market one day in twelve", ...INDEX, hold: 5, gap: 55 },
  geared: { label: "Three times the market's size", ...INDEX, size: 3 },
  short: { label: "Only three years of history", ...INDEX, years: 3 },
  holds: { label: "Buys once and holds", ...INDEX, always: true },
  late: { label: "The day in the file is a day late", ...INDEX, hold: 20, late: 1 },
  smooth: { label: "Priced late: each day is spread over five", ...INDEX, hold: 40, gap: 20, smooth: 5 },
  booked: { label: "The account moves only when a trade closes", ...INDEX, hold: 40, gap: 20, booked: true },
  part: { label: "Gets in and out in the middle of a day", ...INDEX, hold: 5, gap: 5, part: true },
  clock: { label: "Its day ends a third of a day before the prices' day", ...INDEX, clock: 1 / 3 },
  weeks: { label: "The file has one row a week", ...INDEX, every: 5 },
  calm: { label: "Holds more while the market is calm", ...INDEX, wild: true, calm: true },
  trend: { label: "Holds while the last 200 days rose", ...INDEX, wild: true, trend: 200 },
  dips: { label: "Holds more the deeper the market fell", ...INDEX, dips: true },
  doubles: { label: "Doubles up after a loss", ...INDEX, years: 10, doubles: true },
  puts: { label: "Sells puts at a fair price, and the crash never came", ...INDEX, years: 10, puts: true },
  pays: { label: "Holds ten days in eleven, dividends missing in the prices", ...INDEX, hold: 100, gap: 10, paid: 0.02 },
  cash: { label: "Its idle money earns 3% a year", ...INDEX, hold: 20, gap: 20, cash: 0.03 },
  bonds: { label: "Holds 60% of this market and 40% of a calmer one", ...INDEX, always: true, size: 0.6, second: 0.4 },
  other: { label: "With the prices of another market", ...INDEX, other: 0 },
  near: { label: "Holds five days in six, with prices 70% like it", ...INDEX, hold: 17, gap: 3, other: 0.7 },
  close: { label: "Buys once and holds, with prices 80% like it", ...INDEX, always: true, other: 0.8 },
  ...Object.fromEntries(Object.entries(EDGES).flatMap(([k, [label, how]]) => [0.5, 0.8, 1.2].map((edge) => [`${k}${10 * edge}`, { label, ...like(0.09, 0.18), years: 10, ...how, edge, real: true }]))),
  // these came later and stand last, because the place in this list is a part of the seed
  weekday: { label: "Out on one weekday, which swings twice as much", ...INDEX, skips: 5 },
  news: { label: "Out on the days of news, one in eight, which swing twice as much", ...INDEX, skips: 8 },
  split: { label: "Buys at random in a stock that rises 25% a year, two splits left in its prices", ...like(0.25, 0.35), years: 12, splits: 2 },
  against: { label: "Long, but short on one weekday, which swings three times as much, rising 14% a year", ...like(0.14, 0.17), years: 15, skips: 5, swings: 3, turn: -1 },
  leverage: { label: "Eight times the market's size in a calm market, out on one weekday, which swings twice as much", ...like(0.05, 0.05), years: 15, skips: 5, size: 8 },
  crumbs: { label: "Doubles up after a loss, from half a percent of the account to 16%", ...INDEX, years: 10, doubles: true, size: 0.02 },
};
const STEPS = ["raw", "slope", "byMonth", "byDay", "both"];

/** One made-up history, day by day: the market's returns, what was held, and the strategy's own returns. */
export function days({ mu, sd, years = 10, hold = 10, gap = 10, both = false, sized = false, always = false, size = 1, edge = 0, wild = false, spells = 0, tilt = 0, late = 0, smooth = 0, booked = false, part = false, clock = 0, calm = false, trend = 0, dips = false, doubles = false, puts = false, paid = 0, cash = 0, second = 0, other = null, skips = 0, swings = 2, turn = 0, splits = 0 }, R, { from = 0 } = {}) {
  const N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), n = Math.round(252 * years), held = new Float64Array(n);
  // now and then a day is much larger than the rest, and a wild day makes the next one wilder
  const fat = () => { let c = 0; for (let i = 0; i < 5; i++) c += N() ** 2; return N() / Math.sqrt(c / 3); };
  const loud = (i) => skips > 0 && i % skips === skips - 1; // a day that is known to be wild, long before it comes
  if (skips) held.fill(size).forEach((_, i) => { if (loud(i)) held[i] = turn * size; }); else if (always) held.fill(size); else for (let i = sized ? 0 : Math.floor(R() * gap * 2); i < n;) {
    const out = Math.min(n, i + 1 + Math.floor(R() * hold * 2)), q = sized ? 2 * R() : both && R() < 0.5 ? -size : size;
    held.fill(q, i, out); i = sized ? out : out + 1 + Math.floor(R() * gap * 2);
  }
  let run = 0, high = 0, open = 0, lot = 0.25, swing = 1, was = 0, spell = 1, square = 0; for (const q of held) square += q * q;
  const pays = edge ? edge / Math.sqrt(252) / Math.sqrt(square / n) : 0, m = new Float64Array(n), r = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    if (wild) swing = 0.01 + 0.07 * swing * was * was + 0.92 * swing;
    if (spells && R() < 1 / spells) spell = -spell;
    was = wild ? fat() : N();
    // what the past says it holds, and nothing more: calm days, a rise so far, a fall from the high, its own losses
    if (calm) held[i] = Math.min(4, 1 / swing);
    if (trend) { held[i] = i >= trend && run > 0 ? 1 : 0; }
    if (dips) { const fell = high - run; held[i] = fell < 0.02 ? 0.5 : fell < 0.05 ? 1 : fell < 0.1 ? 2 : 3; }
    if (doubles) { if (open >= 0.004) { open = 0; lot = 0.25; } else if (open < -0.04 * lot) lot = Math.min(8, 2 * lot); held[i] = lot * size; }
    m[i] = Math.exp(mu + (spells ? (spell * tilt) / 252 : 0) - (sd * sd) / 2 + (i < from ? 0 : pays) * sd * held[i] + sd * Math.sqrt(swing) * (loud(i) ? swings : 1) * was) - 1; r[i] = held[i] * m[i];
    run += Math.log1p(m[i]) - (trend && i >= trend ? Math.log1p(m[i - trend]) : 0); high = Math.max(high, run); open += r[i] / size;
  }
  let own = r;
  if (puts) own = sold(m, sd);
  if (paid) own = r.map((v, i) => v + (held[i] * paid) / 252);
  if (cash) own = r.map((v, i) => (held[i] ? v : cash / 252));
  if (second) own = r.map((v) => v + second * (0.04 / 252 + (0.06 / Math.sqrt(252)) * N()));
  if (booked) { own = new Float64Array(n); let run = 1; for (let i = 0; i < n; i++) { if (held[i]) run *= 1 + r[i]; if (held[i] && !held[i + 1]) { own[i] = run - 1; run = 1; } } }
  // in at the open and out at the open: the first day has no night, and the last one is only that. A night is a quarter of the swings
  if (part) own = r.map((v, i) => { if (!held[i]) return 0; const night = m[i] / 4 + Math.sqrt(3 / 16) * sd * N(); return !held[i - 1] ? held[i] * (m[i] - night) : !held[i + 1] ? held[i] * night : v; });
  if (smooth) own = r.map((_, i) => { let s = 0; for (let k = 0; k < smooth; k++) s += r[i - k] ?? 0; return s / smooth; });
  if (late) own = r.map((_, i) => r[i - late] ?? 0);
  // the prices that are given: the market's own, or those of one that shares only a part of its swings
  if (clock) { const first = m.map((v) => (1 - clock) * v + Math.sqrt(clock * (1 - clock)) * sd * N()); return { own, given: m.map((v, i) => first[i] + (i ? m[i - 1] - first[i - 1] : 0)) }; }
  if (splits) return { own, given: m.map((v, i) => (i && i % Math.floor(n / (splits + 1)) === 0 ? (1 + v) / 4 - 1 : v)) }; // four shares for one
  const given = other === null ? m : m.map((v) => other * v + Math.sqrt(1 - other * other) * sd * N() + (1 - other) * mu);
  return { own, given };
}
/** The normal distribution, and the fair price of a put that pays once every ten years or so for a crash of 30% in a day. */
const below = (z) => 1 - tail(z), put = (s, k, t, sd) => { if (t <= 0) return Math.max(0, k - s); let v = 0, odds = Math.exp((-0.1 * t) / 252); for (let n = 0; n < 3; n++) { const at = s * Math.exp((0.03 * t) / 252) * 0.7 ** n, q = sd * Math.sqrt(t), d = Math.log(at / k) / q + q / 2; v += odds * (k * below(q - d) - at * below(-d)); odds *= (0.1 * t) / 252 / (n + 1); } return v; };
/** What selling a new one each month returns, 4% under the price, day by day. There is no crash in these days, so the premium for it stays. */
function sold(m, sd) { let s = 1, k = 0, left = 0, was = 0, start = 1; return m.map((v) => { if (!left) { start = s; k = 0.96 * s; left = 21; was = put(s, k, left, sd); } s *= 1 + v; const now = put(s, k, --left, sd), made = (was - now) / start; was = now; return made; }); }
/** The working days since 2005, as whole days. */
const WORK = []; for (let d = 12784; WORK.length < 12000; d++) if (![0, 6].includes((d + 4) % 7)) WORK.push(d);
const grown = (r) => { let s = 0; return Array.from(r, (v) => (s += Math.log1p(v))); };
/** The same history as the reader hands it on: a curve, and the prices of its market. */
export function files({ own, given }, every = 1) {
  const last = (x) => x.filter((_, i) => i % every === every - 1), t = last(WORK.slice(1, own.length + 1));
  return [{ curve: true, source: "returns", kind: "returns", column: "return", rows: t.length, every: { 5: "week", 21: "month" }[every] ?? "day", t, g: last(grown(own)), from: WORK[0], bench: null, warnings: [] }, { t: WORK.slice(0, own.length + 1), g: [0, ...grown(given)], from: WORK[0], column: "Adj Close", warnings: [] }];
}
const plain = (x) => { const n = x.length; let s = 0, q = 0; for (const v of x) s += v; for (const v of x) q += (v - s / n) ** 2; return tail((s / n / Math.sqrt(q / (n - 1))) * Math.sqrt(n)); };
const per = (x, k) => Float64Array.from({ length: Math.floor(x.length / k) }, (_, i) => { let g = 1; for (let j = i * k; j < (i + 1) * k; j++) g *= 1 + x[j]; return g - 1; });
/** Which ways to take the market out let it pass, once the results as they stand passed: see the top. */
function ways(own, given) {
  const r = per(own, 21), m = per(given, 21), one = luck(Float64Array.from(r, Math.log1p)), got = { raw: 0, slope: 0, byMonth: 0, byDay: 0, both: 0 }; if (one.p === null || one.p >= LIMITS.level || one.mean <= 0) return got;
  const { held, at } = holding(own, given), passes = (y, x, b) => { const q = luck(y.map((v, i) => v - b * x[i])); return q.p !== null && q.p < LIMITS.level ? 1 : 0; }, mr = r.reduce((a, v) => a + v, 0) / r.length, mm = m.reduce((a, v) => a + v, 0) / m.length;
  let xy = 0, xx = 0; r.forEach((v, i) => { xy += (v - mr) * (m[i] - mm); xx += (m[i] - mm) ** 2; });
  got.raw = 1; got.slope = passes(r, m, xy / xx); got.byMonth = passes(r, m, held); got.byDay = passes(own, at, held); got.both = got.byMonth * got.byDay; return got;
}

if (!isMainThread && workerData?.runs) {
  const { runs, part, parts, seed } = workerData, got = {};
  Object.entries(CASES).forEach(([name, how], c) => {
    const g = (got[name] = { n: 0, months: 0, days: 0, raw: 0, slope: 0, byMonth: 0, byDay: 0, both: 0, stamp: 0, stopped: 0, caught: 0, hidden: 0 });
    for (let r = part; r < runs; r += parts) {
      const R = random(seed + 1e6 * (c + 1) + r), made = days(how, R), [curve, prices] = files(made, how.every), s = curveSheet(curve, { prices, line: null }), alive = vitals(s).state === "alive";
      g.n++; g.months += s.trades; g.days += plain(made.own) < LIMITS.level ? 1 : 0; g.stamp += alive ? 1 : 0;
      for (const [k, v] of Object.entries(ways(made.own, made.given))) g[k] += v;
      if (!how.real || !alive) continue;
      // the line of the ones that people would trade, and as many months again: with the edge, without it in a market that stands still, and without it in one that rises on
      const { line } = curveSheet(curve, { prices, paths: 1000 }), next = (more) => { const [q] = files(days({ ...how, ...more }, R), how.every); return behind(curveSheet(q, { line: null }).x, line.raw.climb).worst > line.raw.line; };
      if (!line) continue;
      g.stopped += next({}) ? 1 : 0; g.caught += next({ edge: 0, mu: 0 }) ? 1 : 0; g.hidden += next({ edge: 0 }) ? 1 : 0;
    }
  });
  parentPort.postMessage(got);
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/").split("/").at(-1))) {
  const check = process.argv.includes("--check"), design = process.argv.includes("--design"), runs = check ? RUNS / 10 : RUNS, seed = design ? DESIGN : PUBLISHED, parts = Math.max(1, Math.min(Number(process.env.WORKERS) || 8, availableParallelism()));
  const done = await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((yes, no) => new Worker(new URL(import.meta.url), { workerData: { runs, part, parts, seed } }).on("message", yes).on("error", no))));
  const share = (v) => Math.round(1000 * v) / 1000, rates = {}, pct = (v) => `${(100 * v).toFixed(1).padStart(5)}%`;
  for (const [name, { label, real, edge }] of Object.entries(CASES)) {
    const all = done.map((d) => d[name]).reduce((a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + b[k]]))), of = (k) => share(all[k] / all.n);
    rates[name] = { label, real: !!real, ...(real ? { sharpe: edge } : {}), months: Math.round(all.months / all.n), days: of("days"), ...Object.fromEntries(STEPS.map((k) => [k, of(k)])), stamp: of("stamp"), ...(real && all.stamp > 99 ? { stopped: share(all.stopped / all.stamp), caught: share(all.caught / all.stamp), whileItRises: share(all.hidden / all.stamp) } : {}) };
    const q = rates[name]; console.log(`${real ? `edge ${edge.toFixed(1)}` : "nothing "}  ${label.padEnd(56)} ${String(q.months).padStart(4)} months  plain days ${pct(q.days)}   ${STEPS.map((k) => `${k} ${pct(q[k])}`).join("  ")}   ALIVE ${pct(q.stamp)}${q.stopped !== undefined ? `   line stops ${pct(q.stopped)}, catches ${pct(q.caught)}, ${pct(q.whileItRises)} while the market rises` : ""}`);
  }
  if (check) {
    const was = JSON.parse(readFileSync(OUT, "utf8")).rates, off = Object.keys(CASES).filter((k) => ["days", ...STEPS, "stamp"].some((w) => Math.abs(rates[k][w] - was[k][w]) > 4 * Math.sqrt(Math.max(0.02, was[k][w] * (1 - was[k][w])) / runs))); // as in markets.mjs
    if (off.length) { console.error(`Moved away from curves.json: ${off.join(", ")}`); process.exit(1); }
    console.log("Agrees with curves.json.");
  } else if (!design) writeFileSync(OUT, `${JSON.stringify({ runs, level: LIMITS.level, seeds: { rule: DESIGN, here: PUBLISHED }, rates }, null, 1).replace(/\{\s+"label"[^}]*\}/g, (m) => m.replace(/\n\s*/g, " "))}\n`);
}
