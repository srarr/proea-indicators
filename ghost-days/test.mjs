// Ghost Days' tests: node --test ghost-days/test.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { after, field, ghost, GhostError, grade, line, lines, moment, reach, season, shuffled, ticket, timeOf } from "./ghost.mjs";
import { pack, unpack } from "./chain.mjs";
import { html } from "./build.mjs";
import { typedAfter } from "./cli.mjs";
import { openFile } from "./desk.mjs";
import { PriceError, readPrices } from "./prices.mjs";
import { LEAST, lengthAt, painWords, tooShort } from "./words.mjs";

const dice = (s) => { const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.bell = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); return r; };
/** A market with no memory: `days` days of 5-minute bars, 24 hours a day, each bar made of `fine` steps. `mood(d)` sets how lively day d is. */
function market({ days = 300, tf = 5, seed = 1, fine = 20, vol = 0.0008, mood = () => 1, drift = 0, start = Date.UTC(2025, 0, 6) } = {}) {
  const r = dice(seed), bars = []; let p = 1000;
  for (let d = 0; d < days; d++) { const m = mood(d, r); for (let i = 0; i < 1440 / tf; i++) { const o = p; let h = p, l = p; for (let f = 0; f < fine; f++) { p *= Math.exp((vol * m * r.bell()) / Math.sqrt(fine) + drift / fine); h = Math.max(h, p); l = Math.min(l, p); } bars.push({ t: start + d * 864e5 + i * tf * 6e4, o, h, l, c: p }); } }
  return { bars, tf, clock: "UTC", digits: 2, notes: [] };
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not within ${by} of ${b}`);
const bell = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), y = 0.3989423 * Math.exp((-x * x) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - y : y; };

test("a walk with no memory reaches a price as often as the formula says", () => {
  // The chance that a random walk touches a distance x within time T is 2 (1 - N(x / sd)). Bars made of 20 steps see a little less.
  const S = line(market({ days: 900, seed: 5, fine: 60 })), V = moment(S, { d: 899, k: 95 }), sd = 0.0008 * Math.sqrt(V.len);
  const seen = V.by.reduce((s, x) => s + x, 0) / V.by.length; near(seen, 1, 0.03, "stretch on a market that never changes");
  for (const z of [0.5, 1, 1.5, 2]) near(reach(V, V.price * Math.exp(z * sd)).at(-1), 2 * (1 - bell(z)), 0.03, `touch at ${z} sd`);
});

test("with time enough, the target comes first 1 time in 1 + R", () => {
  const S = line(market({ days: 900, seed: 6, fine: 60 })), V = moment(S, { d: 899, k: 10 }), a = V.price * V.usual;
  for (const R of [1, 2, 3]) { const T = ticket(V, { stop: a * 0.12, target: a * 0.12 * R }), sure = T.target + T.stop; near(T.target / sure, 1 / (1 + R), 0.035, `${R}R`); near(T.target + T.stop + T.neither, 1, 1e-9, "sum"); }
});

test("the three odds are a plain count over the ghosts", () => {
  const S = line(market({ days: 120, seed: 7, mood: (d, r) => Math.exp(0.4 * r.bell()) })), V = moment(S, { d: 110, k: 100 }), a = V.price * V.usual, up = V.price + a * 0.4, dn = V.price - a * 0.2;
  let w = 0, l = 0, o = 0;
  for (let q = 0; q < V.past.length; q++) for (const flip of [false, true]) { const g = ghost(V, q, flip); let r = 2; for (let i = 0; i < V.len; i++) { if (g.l[i] <= dn * (1 + 1e-12)) { r = 1; break; } if (g.h[i] >= up * (1 - 1e-12)) { r = 0; break; } } if (r === 0) w++; else if (r === 1) l++; else o++; }
  const T = ticket(V, { stop: V.price - dn, target: up - V.price }), n = 2 * V.past.length;
  assert.equal(T.days, V.past.length); near(T.target, w / n, 1e-12, "target"); near(T.stop, l / n, 1e-12, "stop"); near(T.neither, o / n, 1e-12, "neither");
});

test("long and short of the same distances get the same odds", () => {
  const S = line(market({ days: 200, seed: 8, drift: 0.00002 })), V = moment(S, { d: 190, k: 60 }), x = 0.004, y = 0.008, p = V.price;
  const a = ticket(V, { side: "long", stop: p * (1 - Math.exp(-x)), target: p * (Math.exp(y) - 1) }), b = ticket(V, { side: "short", stop: p * (Math.exp(x) - 1), target: p * (1 - Math.exp(-y)) });
  near(a.target, b.target, 1e-12, "target"); near(a.stop, b.stop, 1e-12, "stop");
});

test("the map, one price and one trade agree with each other", () => {
  const S = line(market({ days: 150, seed: 9 })), V = moment(S, { d: 140, k: 40 }), ds = [0.002, 0.005, 0.01, 0.02], f = field(V, ds), W = V.len + 1;
  ds.forEach((x, r) => { const one = reach(V, V.price * Math.exp(x)), under = reach(V, V.price * Math.exp(-x)); for (const i of [1, 10, 50, V.len]) { near(f[r * W + i], one[i], 1e-6, "map"); near(one[i], under[i], 1e-12, "above and below"); } });
  for (let r = 1; r < ds.length; r++) assert.ok(f[r * W + V.len] <= f[(r - 1) * W + V.len], "further is rarer");
  near(reach(V, V.price * Math.exp(0.02)).at(-1), ticket(V, { stop: V.price * 0.9, target: V.price * (Math.exp(0.02) - 1) }).target, 1e-12, "with a stop out of reach");
});

test("nothing after the moment can change the odds", () => {
  const set = market({ days: 160, seed: 10, mood: (d, r) => Math.exp(0.5 * r.bell()) }), at = { d: 120, k: 100 }, ask = (x) => { const V = moment(line(x), at); return { ...ticket(V, { stop: V.price * 0.005, target: V.price * 0.01 }), outs: null, lively: V.lively }; };
  const cut = (120 * 288 + 101), later = { ...set, bars: set.bars.map((b, i) => (i < cut ? b : { ...b, h: b.h * 3, l: b.l / 3, c: b.c * 2 })) }, short = { ...set, bars: set.bars.slice(0, cut) };
  assert.deepEqual(ask(later), ask(set)); assert.deepEqual(ask(short), ask(set));
});

test("a day that is not over can't be a ghost", () => {
  const S = line(market({ days: 120, seed: 11 })), V = moment(S, { d: 100, k: 280 }); // runs into the next day
  assert.ok(V.len > 7); assert.equal(V.past.at(-1), 98); assert.equal(moment(S, { d: 100, k: 100 }).past.at(-1), 99);
});

test("lively days are known to be lively, and the report card shows it", () => {
  let m = 0; const S = line(market({ days: 330, seed: 12, mood: (d, r) => { m = 0.93 * m + 0.25 * r.bell(); return Math.exp(m); } })); let g; for (g of grade(S, { replays: 200 }));
  assert.ok(g.enough); assert.equal(g.done, g.of);
  for (const n of ["quiet", "middle", "busy"]) for (const c of [0, 1, 2]) near(g[n].said[c], g[n].happened[c], 0.05, `${n} ${c}`);
  assert.ok(g.better.is + g.better.give < 0, "beats made-up days"); assert.ok(Math.abs(g.quiet.shuffled[2] - g.quiet.happened[2]) > 0.08, "made-up days miss the quiet ones");
});

test("on a market with no memory at all, made-up days are as good, and it doesn't claim to win", () => {
  const S = line(market({ days: 330, seed: 13, fine: 20 })); let g; for (g of grade(S, { replays: 400 }));
  assert.ok(Math.abs(g.better.is) < 0.006, `gap ${g.better.is}`);
});

test("costs: the points to beat bring the average back to zero", () => {
  const S = line(market({ days: 120, seed: 14 })), V = moment(S, { d: 110, k: 60 }), free = ticket(V, { stop: 5, target: 10 }), T = ticket(V, { stop: 5, target: 10, cost: 2 });
  near(T.costR, 0.4, 1e-12, "cost in R"); near(T.mean, free.mean - 0.4, 1e-12, "average"); assert.ok(T.mean < 0);
  // turning that many of the stops into targets is worth exactly what is missing: each one is a stop less and a target more
  near(T.beat * (T.ratio + 1), -T.mean, 1e-12, "comes out even"); near(T.need, T.target + T.beat, 1e-12, "need");
  // and the average is the one you get from the numbers on the screen
  near(T.mean, T.target * T.ratio - T.stop + T.neither * T.openWorth - T.costR, 1e-9, "by hand");
});

test("too little history is refused in words, and so are impossible trades", () => {
  const S = line(market({ days: 50, seed: 15 }));
  assert.throws(() => moment(S), (e) => e instanceof GhostError && /^This needs at least 64 full days before that moment, and there are 50\./.test(e.message));
  const V = moment(line(market({ days: 120, seed: 15 })), { d: 110, k: 60 });
  assert.throws(() => ticket(V, { stop: 0, target: 1 }), GhostError); assert.throws(() => ticket(V, { side: "short", stop: 1, target: V.price * 2 }), GhostError);
});

// ---- files
const pad = (n) => String(n).padStart(2, "0"), P = (t) => { const d = new Date(t); return { y: d.getUTCFullYear(), m: pad(d.getUTCMonth() + 1), d: pad(d.getUTCDate()), H: pad(d.getUTCHours()), M: pad(d.getUTCMinutes()), day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), summer: d.getUTCMonth() > 2 && d.getUTCMonth() < 10 }; };
const week = (b) => P(b.t).day % 6 !== 0, f = (x) => x.toFixed(2);
const shares = (b) => week(b) && P(b.t).min >= 570 && P(b.t).min < 960;
const file = (keep, row, head, o = {}) => [...(head ? [head] : []), ...market({ days: 150, seed: 3, ...o }).bars.filter(keep).map(row)].join("\r\n");
const FILES = {
  "TradingView, times with a zone": [file(shares, (b) => { const p = P(b.t); return `${p.y}-${p.m}-${p.d}T${p.H}:${p.M}:00-05:00,${f(b.o)},${f(b.h)},${f(b.l)},${f(b.c)},9`; }, "time,open,high,low,close,Volume"), { tf: 5, M: 78, at: "09:30" }],
  "TradingView, Unix seconds": [file(() => true, (b) => `${b.t / 1000},${b.o},${b.h},${b.l},${b.c}`, "time,open,high,low,close"), { tf: 5, M: 288, at: "00:00", clock: "UTC" }],
  "shares in UTC, summer and winter": [file((b) => { const p = P(b.t); return week(b) && p.min >= (p.summer ? 810 : 870) && p.min < (p.summer ? 1200 : 1260); }, (b) => `${b.t},${f(b.o)},${f(b.h)},${f(b.l)},${f(b.c)}`, "timestamp,open,high,low,close"), { tf: 5, M: 78, note: /moves by an hour/ }],
  "MetaTrader 5": [file(week, (b) => { const p = P(b.t); return [`${p.y}.${p.m}.${p.d}`, `${p.H}:${p.M}:00`, f(b.o), f(b.h), f(b.l), f(b.c), 7, 0, 1].join("\t"); }, "<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\t<TICKVOL>\t<VOL>\t<SPREAD>"), { tf: 5, M: 288, at: "00:00" }],
  "MetaTrader 4, no names": [file(week, (b) => { const p = P(b.t); return [`${p.y}.${p.m}.${p.d}`, `${p.H}:${p.M}`, f(b.o), f(b.h), f(b.l), f(b.c), 7].join(); }), { tf: 5, M: 288, note: /no column names/ }],
  "NinjaTrader, a future with an hour off": [file((b) => { const p = P(b.t); return !(p.min >= 1020 && p.min < 1080) && p.day !== 6 && !(p.day === 0 && p.min < 1080) && !(p.day === 5 && p.min >= 1020); }, (b) => { const p = P(b.t); return `${p.y}${p.m}${p.d} ${p.H}${p.M}00;${f(b.o)};${f(b.h)};${f(b.l)};${f(b.c)};3`; }), { tf: 5, M: 276, at: "18:00" }],
  "Sierra Chart": [file(week, (b) => { const p = P(b.t); return `${p.y}/${+p.m}/${+p.d}, ${p.H}:${p.M}:00, ${f(b.o)}, ${f(b.h)}, ${f(b.l)}, ${f(b.c)}, 9`; }, "Date, Time, Open, High, Low, Last, Volume"), { tf: 5, M: 288 }],
  "European numbers and dates": [file(week, (b) => { const p = P(b.t), g = (x) => x.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return `${p.d}.${p.m}.${p.y} ${p.H}:${p.M};${g(b.o)};${g(b.h)};${g(b.l)};${g(b.c)}`; }, "Date;Open;High;Low;Close"), { tf: 5, M: 288 }],
  "American dates, AM and PM, newest first": [file(shares, (b) => { const p = P(b.t); return `${+p.m}/${+p.d}/${p.y},${+p.H % 12 || 12}:${p.M} ${+p.H < 12 ? "AM" : "PM"},"${b.o.toLocaleString("en-US")}",${f(b.h)},${f(b.l)},${f(b.c)}`; }, null).split("\r\n").reverse().join("\n").replace(/^/, "Date,Time,Open,High,Low,Close\n"), { tf: 5, M: 78, at: "09:30" }],
};
for (const [name, [text, want]] of Object.entries(FILES)) test(`reads ${name}`, () => {
  const set = readPrices(text), S = line(set); assert.equal(S.tf, want.tf); assert.equal(S.M, want.M);
  if (want.at) assert.equal(new Date(timeOf(S, S.n - 1, 0)).toISOString().slice(11, 16), want.at);
  if (want.clock) assert.equal(set.clock, want.clock);
  if (want.note) assert.match(S.notes.join(" "), want.note);
  const V = moment(S, { d: S.n - 2, k: 20 }); assert.ok(V.past.length >= 40); assert.ok(after(V).length === V.len); assert.ok(lines(V).length >= 6);
  for (const b of set.bars) assert.ok(b.h >= Math.max(b.o, b.c) && b.l <= Math.min(b.o, b.c));
});

/** Whole days of a market: round the clock, or only from `from` to `to`, in minutes. The last day can stop at minute `till`. */
const wholeDays = (days, { from = 0, to = 1440, till = to, tf = 15 } = {}) => { const { bars } = market({ days, tf, fine: 2, seed: 21 }), last = Math.floor(bars.at(-1).t / 864e5); return bars.filter((b) => { const m = (b.t % 864e5) / 6e4; return m >= from && m < (Math.floor(b.t / 864e5) === last ? till : to); }); };
const asFile = (bars, tf = 15) => ({ bars, tf, clock: "UTC", digits: 2, notes: [] });
const opens = (S) => { try { moment(S, { ...S.last, len: lengthAt(S, S.last) }); return true; } catch (e) { if (!(e instanceof GhostError)) throw e; return false; } };

test("62 and 63 whole days are refused, 64 open, and the sentence says so", () => {
  for (const [what, o] of [["round the clock", {}], ["a share", { from: 570, to: 960 }], ["bars of an hour", { tf: 60 }]]) for (const [days, good] of [[62, false], [63, false], [64, true]]) {
    const bars = wholeDays(days, o), S = openFile(asFile(bars, o.tf)), says = tooShort(S, bars.length); assert.equal(S.n, days, what);
    assert.equal(opens(S), good, `${what}, ${days} days: the engine`); if (good) assert.equal(says, "", what); else assert.ok(says.includes(`are ${days} days. It needs 64. `), `${what}: ${says}`);
  }
  assert.equal(LEAST, 64);
  // a file that ends in the middle of a day needs only that day more: 62 whole ones and a part of the next
  for (const [days, good] of [[62, false], [63, true]]) { const bars = wholeDays(days, { till: 600 }), S = openFile(asFile(bars)); assert.equal(opens(S), good); assert.equal(tooShort(S, bars.length) === "", good, `${days} days, the last one half`); }
  // daily bars: ten days ahead, so 73
  for (const [days, good] of [[72, false], [73, true]]) { const bars = wholeDays(days, { tf: 1440 }), S = openFile(asFile(bars, 1440)), says = tooShort(S, bars.length); assert.equal(opens(S), good); assert.equal(says, good ? "" : "72 daily bars are too few. It needs 73. Export a longer history."); }
});

test("the engine's own refusal never says that there is enough", () => {
  let seen = 0; for (const [S, len] of [[line(asFile(wholeDays(66))), undefined], [line(asFile(wholeDays(66))), 300], [line(asFile(wholeDays(75, { tf: 1440 }), 1440)), undefined]]) for (let d = 50; d < S.n; d++) for (const k of S.M > 1 ? [40, 94, 95] : [0]) {
    let words = ""; try { moment(S, { d, k, len }); } catch (e) { words = e.message; } if (!words) continue; const m = /at least (\d+) (?:full days before|closed bars up to) that moment, and there are (\d+)\./.exec(words); assert.ok(m && +m[1] > +m[2], words); seen++;
    // as many days more as it asks for, and it opens
    const more = d + (+m[1] - +m[2]); if (more < S.n) assert.doesNotThrow(() => moment(S, { d: more, k, len }), words);
  }
  assert.ok(seen > 60); const S = line(asFile(wholeDays(90))); assert.throws(() => moment(S, { d: 85, k: 40, most: 20 }), /^Error: The latest 20 days are too few: 20 of them can be used here, and it needs 40\. Take more of them\.$/);
});

test("every page that says how many days a file needs says the same", () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), day = /(\d+) ?(?:trading days or more|days or more|días o más|dias ou mais|дней|วันขึ้นไป|天的数据|日分以上|일치 이상)/g;
  for (const f of ["README.md", "../README.md", ...["es", "ja", "ko", "pt-BR", "ru", "th", "zh-CN"].map((l) => `../docs/readme/README.${l}.md`), "../skills/ghost-days/SKILL.md"]) { const said = [...read(f).matchAll(day)].map((m) => +m[1]); assert.ok(said.length && said.every((n) => n === LEAST), `${f}: ${said}`); }
  assert.ok(read("app.mjs").includes("`CSV, ${LEAST} days or more`"));
});

test("the command line refuses 62 and 63 days and answers from 64, and a page it saves keeps the ticket, its length too", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ghost-days-")), iso = (x) => new Date(x).toISOString().slice(0, 19).replace("T", " "), cli = fileURLToPath(new URL("cli.mjs", import.meta.url)); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = (days) => { const f = join(dir, `${days}.csv`); writeFileSync(f, ["time,open,high,low,close", ...wholeDays(days).map((b) => [iso(b.t), b.o, b.h, b.l, b.c].join())].join("\n")); return f; }, run = (...a) => spawnSync(process.execPath, [cli, ...a, "--no-grade"], { encoding: "utf8" });
  for (const days of [62, 63]) { const r = run(file(days)); assert.equal(r.status, 1); assert.match(r.stderr, new RegExp(`are ${days} days\\. It needs 64\\.`)); }
  const r = run(file(64)); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Target first/);
  // a moment of one's own inside a file of 63 days has its 62 days
  const inside = run(join(dir, "63.csv"), "--at", `${iso(wholeDays(63).at(-1).t).slice(0, 10)} 10:00`); assert.equal(inside.status, 0, inside.stderr);
  // so does one that ends today, on a file that stops half an hour before midnight
  const late = join(dir, "late.csv"); writeFileSync(late, readFileSync(join(dir, "63.csv"), "utf8").split("\n").slice(0, -2).join("\n")); assert.match(run(late).stderr, /are 63 days\. It needs 64\./); assert.equal(run(late, "--bars", "1").status, 0);
  // the start of a saved page: by the clock where that can say it, else as a count of bars
  const start = (...a) => { const out = join(dir, "page.html"), r = run(...a, "--html", out); assert.equal(r.status, 0, r.stderr); assert.doesNotMatch(r.stderr, /can't open/); return JSON.parse(/^const all=(\[.*\]);$/m.exec(readFileSync(out, "utf8"))[1])[0]; };
  const long = start("--bars", "130"); assert.equal(long.start.bars, 130); assert.equal(long.start.until, undefined); assert.equal(long.own, false, "the example is nobody's own file"); const short = start("--bars", "20"); assert.deepEqual([short.start.until, short.start.bars], ["19:00", undefined]);
});

test("a page made for one ticket is marked, and the page itself is not", () => {
  const page = html({ name: "x", prices: "" }); assert.ok(page.includes("asked:!!about.start") && page.includes("!x.own && !x.asked && !loop"));
});

test("how far it went against them: said of all who got there, not of those who were first", () => { assert.equal(painWords({ pain: 0.2 }), "Half of the ghosts that got there had first gone 0.2 of the way to the stop."); assert.equal(painWords({ pain: null }), ""); });

test("daily bars run on for ten days", () => {
  const all = market({ days: 700, tf: 60, seed: 4 }).bars, text = ["time,open,high,low,close"]; for (let i = 0; i < all.length; i += 24) { const b = all.slice(i, i + 24); text.push([new Date(b[0].t).toISOString().slice(0, 10), b[0].o, Math.max(...b.map((x) => x.h)), Math.min(...b.map((x) => x.l)), b[23].c].join()); }
  const S = line(readPrices(text.join("\n"))), V = moment(S); assert.equal(S.M, 1); assert.equal(V.len, 10); assert.equal(V.past.at(-1), S.n - 1 - 11 + 0); let g; for (g of grade(S, { compare: false })); near(g.all.said[0], g.all.happened[0], 0.05, "target");
});

test("files it can't read are refused in words that say what to do", () => {
  const no = (text, re) => assert.throws(() => readPrices(text), (e) => e instanceof PriceError && re.test(e.message), re.source);
  no("", /no prices/); no("PK\x03\x04zz", /Save it as CSV/); no("hello\nworld", /columns/); no("time,open,high,low\n1,2,3,4\n2,3,4,5", /columns|close/);
  no("time,open,high,low,volume\n1700000000,2,3,1,4\n1700000300,3,4,2,5", /"close"/);
  const ticks = ["time,open,high,low,close"]; let t = 1700000000; const r = dice(3); for (let i = 0; i < 300; i++) { t += 60 + Math.floor(r() * 5000); ticks.push([t, 5, 5, 5, 5].join()); } no(ticks.join("\n"), /evenly spaced/);
});

test("prices survive packing", () => {
  const bars = market({ days: 3, seed: 2 }).bars, u = unpack(pack(bars, { tick: 0.01, start: bars[0].t / 1000 })); assert.equal(u.bars.length, bars.length);
  bars.forEach((b, i) => { assert.equal(u.bars[i].t, b.t); for (const k of ["h", "l", "c"]) near(u.bars[i][k], b[k], 0.0051, k); });
  const three = unpack(pack(bars, { tick: 0.01, start: bars[0].t / 1000 }), { join: 3 }); assert.equal(three.bars.length, bars.length / 3); near(three.bars[0].h, Math.max(...bars.slice(0, 3).map((b) => b.h)), 0.0051, "joined");
});

test("made-up days are drawn as described: near the same time of day, from the last 59 days", () => {
  const S = line(market({ days: 120, seed: 21 })), a = shuffled(S, 100, 60, 200, [0.004], [0.004], { replays: 4000 })[0][0]; near(a[0], a[1], 0.02, "one to one is even"); near(a[0] + a[1] + a[2], 1, 1e-9, "sum");
});

// ---- one tape, many clocks
const HR = 36e5, us = season("US"), eu = season("EU"), iso = (t) => new Date(t).toISOString().slice(0, 19);
/** A made-up market on New York's clock: `open` to `close` in minutes (a close before the open runs through midnight), Monday to Friday. */
function tape({ from = "2025-02-02", days = 330, open, close, tf = 5, seed = 3, short = 0, tick = 0.25, start = 5000 }) {
  const rnd = dice(seed), bars = []; let p = start; const len = (((close - open + 1440) % 1440) || 1440) / tf;
  for (let d = 0; d < days; d++) {
    const t0 = Date.parse(`${from}T00:00Z`) + d * 864e5 + open * 6e4, w = new Date(t0).getUTCDay(); if (close <= open ? w === 5 || w === 6 : w === 0 || w === 6) continue;
    for (let i = 0; i < (short && w === (close <= open ? 4 : 5) ? len - short : len); i++) { const o = p; p = Math.max(tick, Math.round((p * Math.exp((rnd() + rnd() + rnd() - 1.5) * 0.0016)) / tick) * tick); bars.push({ t: t0 + i * tf * 6e4, o, h: Math.max(o, p) + tick, l: Math.min(o, p) - tick, c: p }); }
  }
  return bars;
}
const utcOf = (t) => t + (us(t) ? 4 : 5) * HR, text = (bars, f) => `time,open,high,low,close\n${bars.map((b) => `${f(b.t)},${b.o},${b.h},${b.l},${b.c}`).join("\n")}`;
const odds = (S, { back, after, len }) => { const V = moment(S, { d: S.n - 1 - back, k: after, len }), T = ticket(V, { stop: 0.2 * V.usual * V.price, target: 0.4 * V.usual * V.price }); return [T.target, T.stop, T.neither, V.price].map((x) => +x.toFixed(9)); };
const CLOCKS = {
  "UTC in seconds": [(b) => text(b, (t) => utcOf(t) / 1000), "New York time"], "UTC with a Z": [(b) => text(b, (t) => `${iso(utcOf(t))}Z`), "New York time"],
  "a clock that never changes, Bangkok": [(b) => text(b, (t) => iso(utcOf(t) + 7 * HR)), "the clock of the file, winter time"], "Berlin's clock": [(b) => text(b, (t) => iso(utcOf(t) + (eu(utcOf(t)) ? 2 : 1) * HR)), "the clock of the file"],
  "NinjaTrader: UTC, and the time a bar ends": [(b) => b.map((x) => `${iso(utcOf(x.t) + 3e5).replace(/[-:]/g, "").replace("T", " ")};${x.o};${x.h};${x.l};${x.c};9`).join("\n"), "New York time"], "the time a bar ends": [(b) => text(b, (t) => iso(t + 3e5)), "the clock of the file"],
};
for (const [market, how] of [["a future with a break at 17:00", { open: 18 * 60, close: 17 * 60 }], ["a share, 09:30 to 16:00", { open: 570, close: 960, days: 420, tick: 0.01, start: 180 }]]) test(`${market} gets the same odds from every clock`, () => {
  const bars = tape(how), home = line(readPrices(text(bars, iso))), asks = [{ back: 2, after: 40, len: 20 }, { back: 60, after: 55, len: 12 }, { back: 130, after: 10, len: 30 }], want = asks.map((a) => odds(home, a));
  assert.equal(home.open * 5, how.open); assert.equal(home.clock, "the clock of the file");
  for (const [name, [write, clock]] of Object.entries(CLOCKS)) { const S = line(readPrices(write(bars))); assert.deepEqual(asks.map((a) => odds(S, a)), want, name); assert.equal(S.clock, clock, name); if (clock === "New York time") assert.equal(timeOf(S, 9, 7), timeOf(home, 9, 7), name); }
});
test("a currency's day starts when its week opens, in any clock", () => {
  const bars = tape({ open: 17 * 60, close: 17 * 60, tick: 0.00001, start: 1.08 }), home = line(readPrices(text(bars, iso))), utc = line(readPrices(text(bars, (t) => `${iso(utcOf(t))}Z`)));
  assert.equal(home.open * 5, 1020); assert.equal(home.M, 288); assert.ok(!home.notes.some((x) => /short/.test(x))); assert.equal(utc.clock, "New York time"); assert.deepEqual(odds(utc, { back: 50, after: 150, len: 60 }), odds(home, { back: 50, after: 150, len: 60 }));
});
test("only a moment later than the file is called one, also when it is typed in UTC", () => {
  const bars = tape({ open: 18 * 60, close: 17 * 60, days: 100 }), S = line(readPrices(text(bars, (t) => utcOf(t) / 1000))), end = bars.at(-1).t + 5 * 6e4, at = (t) => iso(t).slice(0, 16).replace("T", " "), day = (t) => iso(t).slice(0, 10); assert.equal(S.clock, "New York time");
  const evening = bars.findLast((b) => new Date(b.t).getUTCHours() === 20).t; assert.notEqual(day(utcOf(evening)), day(evening)); // 20:00 in New York is the next day in UTC
  for (const [typed, later] of [[at(end), false], [at(end + 4 * 6e4), false], [at(end + 5 * 6e4), true], [day(end), false], [day(end + 864e5), true], [`${at(utcOf(evening))}Z`, false], [`${at(utcOf(end))}Z`, false], [`${at(utcOf(end + HR))} UTC`, true], ["2020-01-01", false], [undefined, false]]) assert.equal(typedAfter(S, typed), later, typed);
});
test("a market that never shuts keeps its clock and starts at midnight", () => { const S = line(readPrices(text(market({ days: 80, fine: 2 }).bars, (t) => `${iso(t)}Z`))); assert.equal(S.clock, "UTC"); assert.equal(S.open, 0); assert.equal(S.M, 288); });
test("the report card works on a short file with short Fridays", () => {
  const S = line(readPrices(text(tape({ open: 18 * 60, close: 17 * 60, days: 130, short: 60 }), iso))); let g; for (g of grade(S, { replays: 20 })); assert.ok(g.enough !== undefined && g.rows.length > 0);
});
test("the smallest step of the prices is found", () => { assert.equal(readPrices(text(tape({ open: 570, close: 960, days: 30 }), iso)).tick, 0.25); assert.equal(readPrices(text(tape({ open: 570, close: 960, days: 30, tick: 0.01, start: 180 }), iso)).tick, 0.01); });
test("bars that touched both lines are counted and said", () => { const S = line(market({ days: 120, fine: 4 })), V = moment(S, { d: 100, k: 60 }), T = ticket(V, { stop: 0.02 * V.usual * V.price, target: 0.02 * V.usual * V.price }); assert.ok(T.counts.both > 0 && T.counts.both <= T.counts.stop); });
test("a target that is jumped over is filled at the open, like a stop", () => {
  const S = line(market({ days: 100, fine: 2 })), V = moment(S, { d: 90, k: 100, len: 40 }), dist = 0.05 * V.usual * V.price, before = ticket(V, { stop: dist, target: dist }), j = V.past[3] * S.M + V.k + before.outs[6];
  assert.ok(before.outs[6] !== 0); const i = Math.abs(before.outs[6]), up = before.outs[6] > 0, a = V.past[3] * S.M + V.k; // move that bar's open far beyond the line
  S.O[a + i] = S.C[a] + (up ? 1 : -1) * 3 * Math.log(1 + dist / V.price) / V.by[3]; const now = ticket({ ...V, high: undefined, low: undefined }, { stop: dist, target: dist });
  assert.equal(now.outs[6], before.outs[6]); near(Math.abs(now.worth[6]), 3, 0.05, "the jump, in R"); assert.equal(now.target, before.target); assert.ok(j);
  near(now.worth.reduce((s, x) => s + x, 0) / now.worth.length, now.mean, 1e-9, "the mean of the ghosts' own results");
});
test("nights and weekends filled with the last price are a shut market", () => {
  const b = tape({ open: 17 * 60, close: 17 * 60, days: 200, tick: 0.00001, start: 1.08 }), full = []; for (const x of b) { let p = full.at(-1); while (p && x.t - p.t > 3e5) { p = { t: p.t + 3e5, o: p.c, h: p.c, l: p.c, c: p.c }; full.push(p); } full.push(x); }
  const A = line(readPrices(text(b, iso))), B = line(readPrices(text(full, iso))), q = { back: 5, after: 100, len: 50 }; assert.ok(full.length > b.length * 1.2); assert.equal(B.n, A.n); assert.deepEqual(odds(B, q), odds(A, q)); assert.match(B.notes.join(" "), /market was shut/);
});
test("yesterday is yesterday, also after a half day and at midnight", () => {
  const b = tape({ open: 570, close: 960, days: 150, tick: 0.01, start: 180 }), days = [...new Set(b.map((x) => Math.floor(x.t / 864e5)))], half = days[80], cut = b.filter((x) => Math.floor(x.t / 864e5) !== half || x.t % 864e5 < 780 * 6e4), S = line(readPrices(text(cut, iso))), d = S.days.findIndex((t) => Math.floor(t / 864e5) === days[81]), own = cut.filter((x) => Math.floor(x.t / 864e5) === half), L = Object.fromEntries(lines(moment(S, { d, k: 20 })).map((x) => [x.name, x.price]));
  near(L["Yesterday's high"], Math.max(...own.map((x) => x.h)), 1e-6, "the half day's high"); near(L["Yesterday's close"], own.at(-1).c, 1e-6, "its close"); assert.ok(L["5-day low"] <= L["Today's low"] + 1e-9);
  const Z = line(market({ days: 90, fine: 2 })), M = Object.fromEntries(lines(moment(Z, { d: 80, k: Z.M - 1, len: 100 })).map((x) => [x.name, x.price])); near(M["Yesterday's close"], Math.exp(Z.C[81 * Z.M - 1]), 1e-6, "at midnight the day that just ended is yesterday"); assert.equal(M["Today's open"], undefined);
});
test("a future's night, opening bell and first half hour", () => {
  const b = tape({ open: 18 * 60, close: 17 * 60, days: 200 }).map((x) => ((x.t % 864e5) / 6e4 >= 570 && (x.t % 864e5) / 6e4 < 960 ? { ...x, h: x.h + 6, l: x.l - 6 } : x)), S = line(readPrices(text(b, iso))); assert.equal(((S.open + S.bell) * 5) % 1440, 570);
  const names = (k) => lines(moment(S, { d: S.n - 3, k })).map((x) => x.name); assert.ok(!names(S.bell - 2).includes("Overnight high")); assert.ok(names(S.bell).includes("09:30 open")); assert.ok(names(S.bell + 8).includes("First 30 minutes' high"));
});
test("a bar that is still open is left out, when the file's clock can be placed", () => {
  const b = tape({ open: 570, close: 960, days: 60 }), t = b.at(-1).t, zone = "-04:00", A = readPrices(text(b, (x) => iso(x) + (us(utcOf(x)) ? "-04:00" : "-05:00"))), real = utcOf(t); assert.ok(zone);
  assert.equal(line(A, { now: real + 6e4 }).last.k, line(A).last.k - 1); assert.equal(line(A, { now: real + 4e5 }).last.k, line(A).last.k); assert.match(line(A, { now: real + 6e4 }).notes.join(" "), /isn't finished/);
  const plain = readPrices(text(b, iso)); assert.equal(line(plain, { now: real + 6e4 }).last.k, line(plain).last.k);
});
test("4-hour bars are refused, and daily bars get the wider margin of starts that overlap", () => {
  assert.throws(() => line({ bars: market({ days: 90, tf: 240, fine: 2 }).bars, tf: 240 }), /1-hour bars/); let said = 0, plain = 0;
  for (let seed = 1; seed <= 12; seed++) { const S = line(market({ days: 500, tf: 1440, seed, fine: 24, vol: 0.012 })), V = moment(S), T = ticket(V, { stop: 0.02 * V.price, target: 0.04 * V.price }); said += T.give; plain += 1.96 * Math.sqrt(Array.from({ length: T.days }, (_, q) => ((T.outs[2 * q] < 0) + (T.outs[2 * q + 1] < 0)) / 2).reduce((v, x) => v + (x - T.stop) ** 2, 0) / T.days ** 2); }
  assert.ok(said > 1.4 * plain, `${said / 12} against ${plain / 12}`);
});

test("a set marked still keeps its times", () => {
  const bars = []; for (let d = 0; d < 200; d++) { const day = Date.UTC(2026, 0, 5) + d * 864e5, w = new Date(day).getUTCDay(); if (w === 0 || w === 6) continue; const summer = day > Date.UTC(2026, 2, 8); let p = 100; for (let i = 0; i < 26; i++) { const c = p + Math.sin(d * 7 + i * 3); bars.push({ t: day + (summer ? 13.5 : 14.5) * 36e5 + i * 9e5, o: p, h: Math.max(p, c) + 0.1, l: Math.min(p, c) - 0.1, c }); p = c; } }
  const set = { bars, tf: 15, clock: "UTC", digits: 2, notes: [] };
  assert.equal(line(set).clock, "New York time"); assert.equal(line({ ...set, still: true }).clock, "UTC");
});
