// The same trade at every hour, counted again: node --test ghost-days/desk.test.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// The first test needs study.json and the study's prices (data/eth.bin.gz, btc, arb). They stand beside this file; in a folder without
// them, name theirs: STUDY=../ghost-days node --test desk.test.mjs. Without them it is skipped, and says so.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { PICTURED } from "./app.mjs";
import { unpack } from "./chain.mjs";
import { byHour, gotTo, hoursOf, odds, openFile, proof, wider } from "./desk.mjs";
import { after, moment, timeOf, usualRange } from "./ghost.mjs";
import { race } from "./picture.mjs";
import { readPrices } from "./prices.mjs";
import { barsUntil, clockWords, evenly, hourMean, hourOdds, hoursDays, hoursGap, hoursGive, hoursHead, hoursKind, hoursLine, hoursMoney, hoursRaw, hourTicket, leftWords, lengthAt, meanWords, moodOf, ratioWords, rawMean, reachGive, reachWords, ticketAt, timeAfter } from "./words.mjs";

const DIR = [process.env.STUDY, fileURLToPath(new URL(".", import.meta.url))].find((d) => d && existsSync(join(d, "study.json"))), HOURS = [2, 6, 10, 14, 18, 21], FROM = { eth: "2024-01-01", btc: "2000-01-01", arb: "2000-01-01" };
/** The last days of the file on which this hour was counted, and the value that a third of a list reaches or passes. */
const realDays = (S, x) => { const out = []; for (let d = S.n - 1 - (S.last.k < S.M - 1 ? 1 : 0); out.length < x.days; d--) if (S.real[d * S.M + x.k]) out.push(d); return out; }, upper = (a) => [...a].sort((p, q) => p - q)[Math.floor((2 * a.length) / 3)];
const all = (S, q) => { let x; for (x of byHour(S, q)); return x; };

test("the hours of the study: every number of study.json, on its three markets", { skip: DIR ? false : "study.json is not here. Name its folder: STUDY=<folder>" }, () => {
  const study = JSON.parse(readFileSync(join(DIR, "study.json")));
  for (const m of Object.keys(FROM)) {
    const S = openFile({ ...unpack(gunzipSync(readFileSync(join(DIR, `data/${m}.bin.gz`)))), name: m }), most = S.n - Math.max(0, S.days.findIndex((t) => t >= Date.parse(FROM[m])));
    for (const [stop, ratio] of [[0.1, 1], [0.2, 2], [0.35, 3]]) { const { times } = all(S, { stop, target: stop * ratio, most }); for (const h of HOURS) { const want = study[m].byEntry.find((x) => x.hour === h && x.stop === stop && x.ratio === ratio), got = times.find((x) => +x.at.slice(0, 2) === h); assert.deepEqual([got.target, got.stop, got.neither].map((v) => +v.toPrecision(5)), want.happened, `${m} at ${h}, stop ${stop}, ${ratio}R`); assert.equal(got.trades, want.trades); } }
  }
});

test("how far 1 in 3 got: the study's own table, over its three markets", { skip: DIR ? false : "by-hour.json is not here. Name its folder: STUDY=<folder>" }, () => {
  const want = JSON.parse(readFileSync(join(DIR, "by-hour.json"))), pool = Object.fromEntries(HOURS.map((h) => [h, []])), money = [0, 0, 0];
  for (const m of Object.keys(FROM)) {
    const S = openFile({ ...unpack(gunzipSync(readFileSync(join(DIR, `data/${m}.bin.gz`)))), name: m }), most = S.n - Math.max(0, S.days.findIndex((t) => t >= Date.parse(FROM[m]))), { times } = all(S, { stop: 0.2, target: 0.4, most });
    for (const h of HOURS) { const x = times.find((y) => +y.at.slice(0, 2) === h), days = realDays(S, x), far = days.flatMap((d) => [true, false].map((long) => gotTo(S, d * S.M + x.k, x.len, 0.2 * usualRange(S, d), long))); assert.equal(far.length, x.trades); assert.equal(x.third, upper(far), `${m} at ${h}`); pool[h].push(...far); money[0] += x.trades; money[1] += x.mean * x.trades; money[2] += x.close.mean * x.trades; }
  }
  for (const h of HOURS) { const row = want.find((y) => y.hour === h); assert.equal(pool[h].length, row.trades); assert.ok(Math.abs(upper(pool[h]) - row.third) < 6e-5, `${h}: ${upper(pool[h])} ${row.third}`); }
  // "Book it at that close, and an average of 0.02R becomes 0.01R"
  assert.deepEqual([money[0], (money[1] / money[0]).toFixed(2), (money[2] / money[0]).toFixed(2)], [39960, "0.02", "0.01"]);
});

// ---- made-up markets, as the lines of a file
const dice = (s) => { const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.bell = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); return r; };
/** Days of 5-minute bars on the market's own clock, from minute `from` to minute `to`, weekdays only. `short(i)` is where day i ends early, `gap` the size of a jump overnight, `pace(m)` how lively that minute is, `holes` how often a bar is missing. */
function made({ days, from, to, price, vol, digits = 2, seed = 1, gap = 0, holes = 0, short = () => 0, weekends = false, tf = 5, pace = () => 1 }) {
  const r = dice(seed), out = []; let p = price; const round = (x) => +x.toFixed(digits);
  for (let i = 0, t = Date.UTC(2025, 5, 2); i < days; t += 864e5) { if (!weekends && [0, 6].includes(new Date(t).getUTCDay())) continue; p *= Math.exp(gap * r.bell()); const long = short(i) || to, mood = Math.exp(0.4 * r.bell()); i++;
    for (let m = from; m < long; m += tf) { const v = [p]; for (let j = 0; j < 6; j++) v.push((p *= Math.exp((vol * mood * pace(m) * r.bell() * Math.sqrt(tf / 5)) / Math.sqrt(6)))); if (m > from && m + tf < long && r() < holes) continue; out.push({ t: t + m * 6e4, o: round(v[0]), h: round(Math.max(...v)), l: round(Math.min(...v)), c: round(p) }); } }
  return out;
}
const file = (bars, name) => openFile(readPrices(["time,open,high,low,close", ...bars.map((b) => [new Date(b.t).toISOString().slice(0, 16).replace("T", " "), b.o, b.h, b.l, b.c].join())].join("\n"), { name }));
const share = made({ days: 200, from: 570, to: 960, price: 180, vol: 0.0012, gap: 0.012, holes: 0.02, short: (i) => (i === 150 ? 780 : 0) }), future = made({ days: 190, from: -360, to: 1020, price: 6400, vol: 0.0006, gap: 0.004, holes: 0.01, seed: 3, pace: (m) => (m >= 570 && m < 960 ? (m < 600 ? 4 : 2.2) : 0.7) }), coin = made({ days: 170, from: 0, to: 1440, price: 3000, vol: 0.0014, seed: 4, weekends: true, tf: 15 });

/** The same count from the lines of the file: no engine. The usual day is the mean of ln(high ÷ low) over the 14 days before. `end`: the minute of the day at which the trade is closed. */
function recount(bars, { at }, { stop, target, end, tf, from }) {
  const days = new Map(); for (const b of bars) { const m = (b.t / 6e4) % 1440, d = Math.floor((b.t / 6e4 - from) / 1440); if (!days.has(d)) days.set(d, []); days.get(d).push({ ...b, close: (((m - from + 1440) % 1440) + from) + tf }); }
  // a half day is left out of everything on the page, and the file's notes say so
  for (const [d, x] of days) if (x.length < 0.6 * Math.max(...[...days.values()].map((y) => y.length))) days.delete(d);
  const clock = +at.slice(0, 2) * 60 + +at.slice(3), want = clock <= from + 1e-9 ? clock + 1440 : clock > from + 1440 ? clock - 1440 : clock, list = [...days.values()], tall = list.map((day) => Math.log(Math.max(...day.map((b) => b.h)) / Math.min(...day.map((b) => b.l)))), n = { target: 0, stop: 0, neither: 0, both: 0 }, r = [], shut = [], past = []; let count = 0;
  for (let d = list.length - 1; d >= 0 && count < 250; d--) {
    const day = list[d], i = day.findIndex((b) => b.close === want); if (i < 0 || d < Math.max(14, Math.min(62, list.length - 250))) continue; count++;
    const p = day[i].c, u = tall.slice(d - 14, d).reduce((s, x) => s + x, 0) / 14, rest = day.slice(i + 1).filter((b) => b.close <= end);
    for (const side of [1, -1]) {
      const S0 = p * Math.exp(-side * stop * u), T0 = p * Math.exp(side * target * u), hits = (b, line, up) => (up ? b.h >= line * (1 - 1e-13) : b.l <= line * (1 + 1e-13)); let done = null, close = null;
      for (const b of rest) { const s = hits(b, S0, side < 0), t = hits(b, T0, side > 0); if (s) { const fill = Math.abs(Math.log(b.o / p)) > stop * u && side * (b.o - p) < 0 ? b.o : S0; n.stop++; if (t) n.both++; done = (side * Math.log(fill / p)) / (stop * u); close = (side * Math.log(b.c / p)) / (stop * u); past.push(done - close); break; } if (t) { const fill = side * Math.log(b.o / p) > target * u ? b.o : T0; n.target++; done = (side * Math.log(fill / p)) / (stop * u); close = (side * Math.log(b.c / p)) / (stop * u); break; } }
      if (done === null) { n.neither++; const c = rest.length ? rest.at(-1).c : p; done = (side * (c / p - 1)) / (stop * u); } r.push(done); shut.push(close ?? done);
    }
  }
  return { n, days: count, r, shut, past, mean: r.reduce((s, x) => s + x, 0) / r.length };
}
for (const [name, bars, o, untils, step] of [["a share with gaps, holes and a half day", share, { tf: 5, from: 570, end: 960 }, ["", "15:30"], 30], ["a future with a night", future, { tf: 5, from: -360, end: 1020 }, ["", "16:00"], 30], ["a coin round the clock", coin, { tf: 15, from: 0, end: 1440 }, ["", "20:00"], 60]])
  test(`${name}: every hour counted again from the lines of its file`, () => {
    const S = file(bars, name); assert.equal(!!S.bell, name.includes("future")); assert.equal(/1 short day left out/.test(S.notes.join()), name.includes("half day"));
    for (const until of untils) for (const [stop, R] of [[0.2, 2], [0.1, 1], [0.35, 3], [0.03, 4]]) for (const whole of S.bell ? [false, true] : [false]) {
      const x = all(S, { stop, target: stop * R, until, all: whole }), end = until ? +until.slice(0, 2) * 60 + +until.slice(3) : o.end; assert.ok(x.times.length >= 8, `${x.times.length} times`); const every = { r: [], shut: [], past: [] }, avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
      for (const h of x.times) { const y = recount(bars, h, { stop, target: stop * R, ...o, end }), what = `${h.at}, stop ${stop}, ${R}R, until ${until || "the close"}`; assert.deepEqual(h.counts, y.n, what); assert.equal(h.days, y.days, what); assert.equal(h.trades, 2 * y.days); assert.ok(Math.abs(h.mean - y.mean) < 1e-9, `${what}: ${h.mean} ${y.mean}`); assert.ok(Math.abs(h.target + h.stop + h.neither - 1) < 1e-12); assert.ok(Math.abs(h.close.mean - avg(y.shut)) < 1e-9, `${what}, at the close of the bar: ${h.close.mean}`); assert.ok(h.sure > h.give.mean || (h.give.mean === 0 && y.r.every((v, i) => i % 2 || Math.abs(v + y.r[i + 1]) < 1e-9)), `${what}: ${h.sure} ${h.give.mean}`); for (const k in every) every[k].push(...y[k]); }
      if (!x.few.length) for (const [is, want] of [[x.sum.mean, avg(every.r)], [x.sum.close.mean, avg(every.shut)], [x.sum.beyond, avg(every.past)]]) assert.ok(Math.abs(is - want) < 1e-9, `all hours together: ${is} ${want}`);
    }
  });

test("the clock times: every full hour or half hour with an hour left, and the end the page has", () => {
  const S = file(share, "share"), F = file(future, "future"), C = file(coin, "coin"), at = (S, q) => hoursOf(S, q).map((x) => x.at), run = (a, b, step) => Array.from({ length: (b - a) / step + 1 }, (_, i) => { const m = (a + i * step + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; });
  assert.deepEqual(at(C), run(60, 1380, 60)); assert.deepEqual(at(S), run(600, 900, 30)); assert.deepEqual(at(F), run(570, 930, 30)); assert.deepEqual(at(F, { all: true }), run(-300, 960, 60)); assert.deepEqual(at(C, { until: "20:00" }), run(60, 1140, 60)); assert.deepEqual(at(F, { until: "15:45" }), run(570, 870, 30));
  for (const [Z, clock] of [[S, "15:30"], [F, "16:00"], [C, "20:00"]]) for (const until of ["", clock]) for (const x of hoursOf(Z, { until, all: true })) { const d = Z.n - 9; assert.equal(clockWords(timeAfter({ S: Z, d, k: x.k, len: x.len }, 0)), x.at); if (until) assert.equal(barsUntil(Z, { d, k: x.k }, until), x.len, `${x.at} until ${until}`); else { assert.equal(lengthAt(Z, { d, k: x.k }), x.len, `${x.at}: nothing typed runs as long as its column`); if (Z === C) assert.equal(moment(Z, { d, k: x.k }).len, x.len); } }
  assert.deepEqual(hoursOf(file(made({ days: 200, from: 0, to: 1440, price: 100, vol: 0.02, tf: 1440, weekends: true }), "daily")), []);
});

test("the end nobody chose: tonight's midnight while an hour is left, and a close while three bars are left too", () => {
  const C = file(coin, "coin"), S = file(share, "share"), F = file(future, "future"), day = (Z, tf) => file(made({ days: 200, from: Z.from, to: Z.to, price: 100, vol: 0.02, tf, weekends: Z.on }), "x"), left = (Z, n, d = Z.n - 9) => { const k = Z.M - 1 - n, V = moment(Z, { d, k, len: lengthAt(Z, { d, k }) }); return V.len === n ? "today" : V.len === n + Z.M ? "the next day" : String(V.len); };
  // a coin on bars of 15 minutes: 21:00 and 23:00 run to midnight, 23:15 and midnight itself to the next one. The engine alone says the same
  assert.deepEqual([12, 4, 3, 0].map((n) => left(C, n)), ["today", "today", "the next day", "the next day"]); for (const n of [40, 12, 4, 3, 0]) { const at = { d: C.n - 9, k: C.M - 1 - n }; assert.equal(moment(C, at).len, lengthAt(C, at)); }
  // a share and a future shut for real: three bars of 5 minutes stay today, two don't
  for (const Z of [S, F]) assert.deepEqual([4, 3, 2].map((n) => left(Z, n)), ["today", "today", "the next day"]);
  // bars of one hour: the last one of the day is an hour on a coin, and half an hour on a share that opens at 09:30
  assert.deepEqual([3, 2, 1, 0].map((n) => left(day({ from: 0, to: 1440, on: true }, 60), n)), ["today", "today", "today", "the next day"]); const H = day({ from: 570, to: 960, on: false }, 60); assert.deepEqual([3, 2, 1].map((n) => left(H, n)), ["today", "today", "the next day"]);
  // India: seven bars of one hour from 09:15, and the last one has 15 minutes
  const I = day({ from: 555, to: 930, on: false }, 60); assert.equal(I.mins, 375); assert.deepEqual([3, 2, 1].map((n) => left(I, n)), ["today", "today", "the next day"]); assert.equal(clockWords(timeAfter({ S: I, d: I.n - 9, k: 5, len: 1 }, 1)), "15:30");
  // the hint counts that short bar as short, and the engine alone takes the same end
  const hint = (Z, n, at = { d: Z.n - 9, k: Z.M - 1 - n }) => leftWords(moment(Z, { ...at, len: lengthAt(Z, at) })); assert.deepEqual([2, 1, 0].map((n) => hint(I, n)), ["1 h 15 min", "6 h 30 min", "6 h 15 min"]); assert.deepEqual([2, 1, 0].map((n) => hint(H, n)), ["1 h 30 min", "7 h", "6 h 30 min"]); assert.deepEqual([12, 3, 0].map((n) => hint(C, n)), ["3 h", "24 h 45 min", "24 h"]);
  for (const Z of [H, I]) for (const n of [2, 1, 0]) { const at = { d: Z.n - 9, k: Z.M - 1 - n }; assert.equal(moment(Z, at).len, lengthAt(Z, at)); }
  assert.equal(lengthAt(C, { d: C.n - 9, k: 83 }, { until: "02:00" }), 20); // what somebody types stays
});

test("a stop and target of one's own: the check under the headline and the column count the same trades", () => {
  for (const [bars, name] of [[share, "share"], [future, "future"], [coin, "coin"]]) { const S = file(bars, name), x = all(S, { stop: 0.15, target: 0.3 }), h = x.times[3], V = moment(S, { d: S.n - 2, k: h.k, len: h.len }), u = V.usual * V.price; let p; for (p of proof(V, { stop: 0.15 * u, target: 0.3 * u })); const y = all(S, { stop: 0.15, target: 0.3, most: p.days }).times.find((z) => z.at === h.at); if (y.days === p.days) assert.ok(Math.abs(y.target - p.came) < 1e-12, `${name}: ${y.target} ${p.came}`); else assert.ok(Math.abs(y.target - p.came) < 0.05); }
});

test("how far 1 in 3 got, counted again in prices: the bar of the stop does not count, and the target changes nothing", () => {
  for (const [bars, name] of [[share, "share"], [coin, "coin"]]) {
    const S = file(bars, name), H = all(S, { stop: 0.2, target: 0.4 }), other = all(S, { stop: 0.2, target: 0.9 });
    H.times.forEach((x, i) => {
      const far = realDays(S, x).flatMap((d) => { const a = d * S.M + x.k, p = Math.exp(S.C[a]), step = Math.exp(0.2 * usualRange(S, d)); return [1, -1].map((side) => { let best = p; for (let j = a + 1; j <= a + x.len; j++) { const [hi, lo] = [Math.exp(S.H[j]), Math.exp(S.L[j])]; if (side > 0 ? lo <= p / step + 1e-12 : hi >= p * step - 1e-12) break; best = side > 0 ? Math.max(best, hi) : Math.min(best, lo); } return (side * Math.log(best / p)) / Math.log(step); }); });
      assert.ok(Math.abs(upper(far) - x.third) < 1e-9, `${name} at ${x.at}: ${x.third} ${upper(far)}`); assert.equal(other.times[i].third, x.third); assert.ok(x.thirdGive[0] <= x.third && x.third <= x.thirdGive[1]); const hit = far.filter((r) => r >= 2).length / far.length; assert.ok(Math.abs(hit - x.target) < 0.012, `${name} at ${x.at}: 2R was reached ${hit}, came first ${x.target}`);
    });
  }
  const eth = all(openFile(example("demo")), { stop: 0.2, target: 0.4 }), at = (w) => eth.times.find((x) => x.at === w); assert.equal(reachWords(at("14:00")), "1.5R"); assert.equal(reachGive(at("14:00")), "1.5R (1.4 to 1.7)"); assert.ok(at("22:00").third < at("02:00").third / 2);
});

test("what the day did: a line touched to the tick is touched, counted again in whole ticks", () => {
  const S = openFile(example("demo")), t = (p) => Math.round(10 * p); let exact = 0;
  for (const stop of [36.3, 23.4, 30, 12.5]) for (let d = 80; d < S.n - 1; d += 2) for (let k = 24; k < 60; k += 5) for (const up of [1, -1]) {
    const V = moment(S, { d, k }), x = race(V, { side: up > 0 ? "long" : "short", stop, target: 2 * stop }), e = t(V.price), s = t(stop); let want = "neither";
    for (const z of after(V)) { const [bad, good] = up > 0 ? [e - t(z.l), t(z.h) - e] : [t(z.h) - e, e - t(z.l)]; if (bad === s || good === 2 * s) exact++; if (bad >= s) { want = "stop"; break; } if (good >= 2 * s) { want = "target"; break; } }
    assert.equal(x.end, want, `${stop}, day ${d}, bar ${k}, ${up > 0 ? "long" : "short"}`);
  }
  assert.ok(exact >= 20, `${exact} touches to the tick`);
});

test("a file too short says how many days it had, and no number", () => {
  const S = file(made({ days: 70, from: 570, to: 960, price: 50, vol: 0.001, seed: 8 }), "short"), x = all(S, { stop: 0.2, target: 0.4 }); assert.equal(x.times.length, 0); assert.ok(x.days > 40 && x.days < 60, `${x.days}`); assert.equal(x.few.length, 11);
});

test("the margin holds: on markets with no memory, 95 in 100 of the averages lie within it of even", () => {
  let inside = 0, n = 0; for (let seed = 20; seed < 32; seed++) { const S = file(made({ days: 200, from: 570, to: 960, price: 400, vol: 0.001, digits: 4, seed }), "walk"); for (const x of all(S, { stop: 0.2, target: 0.4 }).times) { n++; inside += Math.abs(x.mean) <= x.give.mean; } }
  assert.ok(inside / n > 0.85, `${inside} of ${n}`);
});

// ---- what the averages can bear
/** The same bars, each one's direction drawn by a coin: whatever is left has nothing to do with a memory of the market. */
const flipped = (bars, seed) => { const r = dice(seed); let p = Math.log(bars[0].o); return bars.map((b) => { const [h, l, c] = [b.h, b.l, b.c].map((x) => Math.log(x / b.o)), up = r() < 0.5, a = p; p += up ? c : -c; return { t: b.t, o: Math.exp(a), h: Math.exp(a + (up ? h : -l)), l: Math.exp(a + (up ? l : -h)), c: Math.exp(p) }; }); };
// the examples as they were when these numbers were written down: newest.mjs puts newer days behind them
const example = (f, join = 3) => { const set = unpack(gunzipSync(readFileSync(new URL(`data/${f}.bin.gz`, import.meta.url))), { join }); return { ...set, bars: set.bars.filter((b) => b.t < PICTURED) }; }, plus = /above even|\+\d|makes? money|earns?/;

test("a tight stop is above even only by its booking: the plus stays when a coin draws every bar's direction, and goes when it is booked at the close of its bar", () => {
  for (const f of ["demo", "demo-btc"]) { const set = example(f), shut = [], kinds = [set, ...[7, 8, 9, 10].map((seed) => ({ ...set, bars: flipped(set.bars, seed) }))].map((s) => { const H = all(openFile(s), { stop: 0.0256, target: 0.1709 }); shut.push(H.sum.close.mean); assert.ok(H.sum.mean > 0.2, `${f}: booked at the line ${H.sum.mean}`); assert.ok(Math.abs(H.sum.close.mean) <= H.sum.close.sure, `${f}: booked at the close ${H.sum.close.mean}, give or take ${H.sum.close.sure}`); assert.ok(H.sum.beyond > 0.4); const w = hoursMoney(H); assert.doesNotMatch(w, plus); assert.match(w, /^No average is given: the stop is booked at its line, but the bars that hit it closed 0\.\d\dR beyond it on average\./); for (const x of H.times) assert.doesNotMatch(hourMean(x, H), plus); assert.match(hoursRaw(H), /all of them together come to [+−]?0\.0\dR, not \+0\.\d\dR: the rest is bookkeeping, not money\./); return hoursKind(H); }); assert.deepEqual(kinds, Array(5).fill("booked"));
    // one draw of coins spreads by 0.03R (60 draws: 0.002R on average), so four of them by 0.015R
    const four = shut.slice(1).reduce((s, x) => s + x, 0) / 4; assert.ok(Math.abs(four) < 0.05, `${f}: ${four}`); }
  // an ordinary scalper's stop as well; and the example as it opens has an average
  for (const [stop, R] of [[0.1, 2], [0.05, 3]]) for (const f of ["demo", "demo-btc"]) assert.doesNotMatch(hoursMoney(all(openFile(example(f)), { stop, target: stop * R })), plus, `${f}, stop ${stop}`);
});

test("fewer hits is not less money: said for BTC, where it holds, and not for ETH, where the early hours made more", () => {
  const [eth, btc] = ["demo", "demo-btc"].map((f) => all(openFile(example(f)), { stop: 0.2, target: 0.4 }));
  assert.ok(eth.times.some((x) => !evenly(x.mean, x.give.mean)) && Math.abs(eth.gap.mean) > eth.gap.give, `${eth.gap.mean} ${eth.gap.give}`); assert.ok(btc.times.every((x) => evenly(x.mean, x.give.mean)) && Math.abs(btc.gap.mean) <= btc.gap.give);
  assert.match(hoursMoney(btc), /^Before costs the average came out about even at every hour\. Fewer hits is not less money: more trades just end in between\.$/); assert.match(hoursMoney(eth), /^Before costs no hour stood out: the average stayed within 0\.09R of even, as luck alone does over 23 hours\. The missing hits did not turn into stops: those got rarer too, and more trades ended in between\.$/);
  // the gap by hand: 01:00 to 08:00 against 16:00 to 23:00
  const m = (xs) => xs.reduce((s, x) => s + x.mean, 0) / xs.length; for (const H of [eth, btc]) assert.ok(Math.abs(H.gap.mean - (m(H.times.slice(0, 8)) - m(H.times.slice(-8)))) < 1e-9);
});

// The rule names an hour on 1 in 20 such shares by luck: 35 of 750 when it was measured. Of 60 that is 3, and more than 7 come once in 100 tries. Each hour looked at alone named one on more than half of them.
test("looked at together: of 60 shares with no memory about 1 in 20 gets an hour that stands out, not every second one", () => {
  for (const [n, weeks, t] of [[1, 50, 1.0357], [12, 14, 1.8359], [24, 36, 1.7205], [24, 50, 1.6755]]) assert.ok(Math.abs(wider(n, weeks) / t - 1) < 0.005, `Student's t for ${n} looks and ${weeks} weeks: ${wider(n, weeks)}`);
  let named = 0; for (let seed = 100; seed < 160; seed++) { const H = all(file(made({ days: 84, from: 570, to: 960, price: 400, vol: 0.001, digits: 4, seed }), "walk"), { stop: 0.2, target: 0.4 }); if (["low", "odd"].includes(hoursKind(H))) named++; } assert.ok(named <= 7, `${named} of 60`);
});

test("one hour as whole numbers: the target is its own share rounded, and the three add up to 100", () => {
  for (const f of ["demo", "demo-btc"]) for (const [stop, R] of [[0.2, 2], [0.1, 1], [0.35, 3]]) for (const x of all(openFile(example(f)), { stop, target: stop * R }).times) { const o = hourOdds(x); assert.equal(o.target, Math.round((100 * x.counts.target) / x.trades), x.at); assert.equal(o.target + o.stop + o.neither, 100); for (const k of ["stop", "neither"]) assert.ok(Math.abs(o[k] - 100 * x[k]) <= 0.76 && o[k] >= 0, `${x.at} ${k}: ${o[k]} for ${100 * x[k]}`); }
});

test("days, margins and small targets: each hour's own", () => {
  const thin = file(share.filter((b) => { const m = (b.t / 6e4) % 1440; return m < 750 || m % 30 || Math.floor(b.t / 864e5) % 7 < 3; }), "thin"), H = all(thin, { stop: 0.2, target: 0.4 }), a = H.times.map((x) => x.days); assert.ok(Math.min(...a) < Math.max(...a)); assert.equal(hoursDays(H), `${Math.min(...a)} to ${Math.max(...a)} real days`);
  const eth = all(openFile(example("demo")), { stop: 0.2, target: 0.4 }), top = (k) => Math.max(...eth.times.map((x) => Math.round(100 * x.give[k]))); assert.equal(hoursDays(eth), "250 real days"); assert.ok(top("neither") > top("target")); assert.equal(hoursGive(eth), `Target first is give or take ${top("target")} in 100, the other two up to ${Math.max(top("stop"), top("neither"))}.`);
  assert.deepEqual([2, 0.04, 0.5, 20].map(ratioWords), ["2.0", "0.04", "0.5", "20.0"]);
});

test("the picture and its column: two trades of different length come first, else how lively the day is, only when it is so", () => {
  const S = openFile(example("demo")), H = all(S, { stop: 0.2, target: 0.4 }), at = (d, k, len) => { const V = moment(S, { d, k, len }), { stop, target } = ticketAt(V, { part: 0.2 }), T = odds(V, { side: "long", stop: V.price - stop, target: target - V.price }), x = H.times.find((y) => y.k === k); return { V, T, x, words: hoursGap(V, T, H) }; };
  const late = at(S.n - 5, 87, 104); assert.match(late.words, /^The picture above says \d+, for a trade that runs 26 h, to midnight UTC on \d+ \w+\. The one at 22:00 here runs 2 h\.$/); assert.doesNotMatch(at(S.n - 5, 87).words, /for a trade that runs/);
  let quiet = 0, lively = 0; for (let d = S.n - 60; d < S.n - 1; d++) { const { V, T, x, words } = at(d, 55, 40), diff = T.target - x.target; if (/quieter/.test(words)) { quiet++; assert.ok(diff < 0 && moodOf(V) < 0); } else if (/livelier/.test(words)) { lively++; assert.ok(diff > 0 && moodOf(V) > 0); } else if (words) assert.match(words, /: it is about this one day\. This counts 250 days of all kinds\.$/); } assert.ok(quiet > 3 && lively > 3, `${quiet} ${lively}`);
});

test("the words say what the numbers say", () => {
  const row = (at, target, neither, mean, give = 0.06) => ({ at, target, neither, stop: 1 - target - neither, mean, sure: 1.6 * give, close: { mean, sure: 1.7 * give }, trades: 500, days: 250, give: { target: 0.03, stop: 0.03, neither: 0.03, mean: give }, counts: { target: Math.round(500 * target), stop: Math.round(500 * (1 - target - neither)), neither: Math.round(500 * neither), both: 0 } }), pack = (times, more = {}) => ({ times, sum: { mean: 0.01, give: 0.03, sure: 0.05, close: { mean: 0.01, sure: 0.05 }, beyond: 0.1 }, gap: { mean: 0.02, give: 0.04 }, ...more }), say = (xs, me, more) => `${hoursLine(xs, me).map(([w]) => w).join("")} ${hoursMoney(pack(xs, more))}`;
  assert.equal(say([row("02:00", 0.3, 0.05, 0.01), row("21:00", 0.08, 0.7, -0.02)]), "The target came first 30 times in 100 when entered at 02:00 and 8 times at 21:00. Before costs the average came out about even at every hour. Fewer hits is not less money: more trades just end in between.");
  assert.doesNotMatch(say([row("02:00", 0.3, 0.05, 0.01), row("21:00", 0.08, 0.7, -0.02)], null, { gap: { mean: 0.05, give: 0.04 } }), /not less money/);
  assert.match(say([row("02:00", 0.3, 0.05, 0.08), row("14:00", 0.25, 0.2, 0.01), row("21:00", 0.08, 0.7, -0.02)], "14:00"), /25 times at 14:00, where you stand, and 8 times at 21:00\. Before costs no hour stood out: the average stayed within 0\.08R of even, as luck alone does over 3 hours\. The missing hits did not turn into stops/);
  const bad = say([row("02:00", 0.3, 0.05, -0.21), row("14:00", 0.25, 0.2, 0.01), row("21:00", 0.08, 0.7, -0.02)]); assert.match(bad, /Before costs the average came out below even at 1 of 3 hours, by up to 0\.21R a trade, give or take 0\.06, and about even at the others\. The missing hits/); assert.doesNotMatch(bad, /not less money/); assert.match(say([row("02:00", 0.3, 0.05, -0.21), row("21:00", 0.08, 0.7, -0.3)]), /below even at all 2 hours, by up to 0\.30R/);
  const odd = say([row("02:00", 0.3, 0.05, 0.31), row("21:00", 0.08, 0.7, -0.02)]); assert.match(odd, /further from even than luck explains at 1 of 2 hours\. That is how these days ran, not what luck pays\./); for (const w of [odd, bad]) assert.doesNotMatch(w, plus);
  assert.doesNotMatch(say([row("02:00", 0.3, 0.05, 0.01), row("21:00", 0.28, 0.06, -0.02)]), /in between/); assert.match(say([row("02:00", 0, 0.05, 0), row("21:00", 0, 0.6, 0)]), /^This target never came first/); assert.doesNotMatch(bad, /best|worst|should/);
  assert.equal(hoursHead(pack([row("02:00", 0.3, 0.05, 0), row("21:00", 0.08, 0.7, 0)])), "Same trade. Target first: 30 in 100 at 02:00, 8 at 21:00."); assert.equal(hoursHead(pack([row("02:00", 0.3, 0.01, 0), row("21:00", 0.29, 0.02, 0)])), "Same trade. The hour hardly matters."); assert.equal(hoursHead(pack([row("02:00", 0, 0.05, 0), row("21:00", 0, 0.7, 0)])), "Same trade. This target never came first.");
  assert.ok(evenly(0.05, 0.01) && !evenly(-0.06, 0.05)); const S = file(coin, "coin"), V = moment(S, { d: S.n - 2, k: 55 }), q = hourTicket(V); assert.ok(Math.abs(q.stop - 0.2) < 1e-9 && Math.abs(q.target - 0.4) < 1e-9); assert.equal(timeOf(S, 0, 0) % 864e5, 0);
});

test("the ghosts' average in words: close to even, and the count itself where it is far above", () => {
  const T = { mean: 0.026, costR: 0.06, meanGive: 0.044, ratio: 2, target: 0.18, stop: 0.4, neither: 0.42, openWorth: 0.27, counts: { target: 118, stop: 254, neither: 266, both: 0, of: 638 } };
  assert.equal(meanWords(T), "Before costs luck is close to even: the 42 tend to end ahead. Costs take 0.06R.");
  assert.equal(meanWords({ ...T, ratio: 0.5, openWorth: -0.16, costR: 0 }), "Before costs luck is close to even.");
  assert.equal(meanWords({ ...T, mean: 0.14 }), "Before costs luck should be even. On these days it ended 0.20R ahead, long and short alike. Costs take 0.06R.");
  assert.match(meanWords({ ...T, mean: -0.2 }), /^The average ghost loses 0\.20R after your costs, give or take 0\.04\.$/); assert.match(rawMean(T).note, /^Before costs\. Long and short both show it, so it is no direction to trade\./);
});
