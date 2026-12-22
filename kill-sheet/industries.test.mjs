// Checks the study on markets that rose: how it reads the library's file, its rules, its intervals and its worlds.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// Run: node --test kill-sheet/industries.test.mjs. Node 20+, no dependencies, no network: every price here is made up. The
// real ones need the download: node kill-sheet/industries.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { DESIGN, coins, flipped, interval, long, madeUp, parse, picks, quick, rowsHash, stateOf, unzip } from "./industries.mjs";
import { RULES } from "./real-prices.mjs";
import { random } from "./kill-sheet.mjs";

const PAGE = readFileSync(new URL("./industries.md", import.meta.url), "utf8").replace(/\s+/g, " "), says = (w) => assert.ok(PAGE.includes(w), w);
/** The library's layout, with made-up returns. */
const TEXT = "Made up.\r\n\r\n  Average Value Weighted Returns -- Daily\r\n,NoDur,Durbl\r\n20250130,   0.10,  -1.25\r\n20250131,   2.00,   0.00\r\n20250203,   9.99,   9.99\r\n\r\n\r\n  Average Equal Weighted Returns -- Daily\r\n,NoDur,Durbl\r\n20250130,   7.00,   7.00\r\n\r\nCopyright\r\n";
/** A zip with one file, as small as the format allows. */
function zip(name, text) {
  const n = Buffer.from(name), body = deflateRawSync(Buffer.from(text, "latin1")), a = Buffer.alloc(30), b = Buffer.alloc(46), c = Buffer.alloc(22);
  a.writeUInt32LE(0x04034b50, 0); a.writeUInt16LE(8, 8); a.writeUInt32LE(body.length, 18); a.writeUInt32LE(text.length, 22); a.writeUInt16LE(n.length, 26);
  b.writeUInt32LE(0x02014b50, 0); b.writeUInt16LE(8, 10); b.writeUInt32LE(body.length, 20); b.writeUInt32LE(text.length, 24); b.writeUInt16LE(n.length, 28);
  c.writeUInt32LE(0x06054b50, 0); c.writeUInt16LE(1, 8); c.writeUInt16LE(1, 10); c.writeUInt32LE(46 + n.length, 12); c.writeUInt32LE(30 + n.length + body.length, 16);
  return Buffer.concat([a, n, body, b, n, c]);
}

test("the library's file is read as it is: the first table, up to the last date, and no missing day", () => {
  const set = parse(unzip(zip("a.csv", TEXT)));
  assert.deepEqual(set, { names: ["NoDur", "Durbl"], days: ["2025-01-30", "2025-01-31"], r: [[0.1, 2], [-1.25, 0]] });
  assert.equal(rowsHash(set), rowsHash(parse(TEXT.replaceAll("9.99", "1.11")))); // a later day changes the file and not the rows
  assert.notEqual(rowsHash(set), rowsHash(parse(TEXT.replace("-1.25", "-1.26"))));
  assert.throws(() => parse(TEXT.replace("-1.25", "-99.99")), /2025-01-30 has a missing return/);
  assert.throws(() => parse("a,b\n1,2\n"), /no table/); assert.throws(() => unzip(Buffer.from("not a zip file, only some words")), /not a zip/);
});

test("the rules are those of the first study with the short side left out, and the quick one gives the same positions", () => {
  const { r } = madeUp(3), p = []; let v = 100; for (const x of r[0].slice(0, 3000)) p.push((v *= 1 + x / 100));
  assert.deepEqual([...long([1, 0, -1, 1])], [1, 0, 0, 1]);
  const fast = quick(); let held = 0;
  for (const s of RULES.breakout.grid) { const a = long(RULES.breakout.run(p, s)), b = long(fast.breakout.run(p, s)); assert.deepEqual(b, a, s.join()); held += a.reduce((x, y) => x + y, 0); }
  assert.ok(held > 0); assert.equal(fast.cross, RULES.cross); assert.deepEqual(Object.values(RULES).map((q) => q.grid.length), [68, 88, 100]);
  // a pick by the original rules and by the quick ones, on one industry
  const set = madeUp(4), one = { ...set, names: set.names.slice(0, 1), r: set.r.slice(0, 1) }, only = (rules) => ({ breakout: rules.breakout }), a = picks(one, only(RULES)); assert.deepEqual(picks(one, only(fast)), a);
  for (const q of a) { assert.equal(q.says, stateOf(q.p, q.worst, q.tries)); assert.ok(q.trades >= DESIGN.least && q.picked > 0 && q.inMarket >= 0 && q.inMarket <= 1); assert.ok(q.pickedOut < q.picked + 1e-12 || q.hold < 0.2); }
});

test("a world where nothing can be timed keeps the size of every day and the average rise", () => {
  const set = madeUp(5), w = flipped(set, 9), mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  let up = 0;
  set.r.forEach((v, k) => { const m = mean(v); v.forEach((x, i) => { assert.ok(Math.abs(Math.abs(w.r[k][i] - m) - Math.abs(x - m)) < 1e-9); if (!k && w.r[k][i] === m + (x - m)) up++; }); assert.ok(Math.abs(mean(w.r[k]) - m) < 0.03); });
  assert.ok(Math.abs(up / set.days.length - 0.5) < 0.02); assert.deepEqual(flipped(set, 9), w);
  // one coin a day for all ten: two industries that moved together still do
  const together = ({ r }) => { const [a, b] = r, [ma, mb] = [mean(a), mean(b)]; return mean(a.map((x, i) => (x - ma) * (b[i] - mb))); }; assert.ok(Math.abs(together(w) / together(set) - 1) < 0.02);
});

test("a coin that only buys is ALIVE about 1 time in 20 on made-up prices that rose, and passes alone far more often", () => {
  const set = madeUp(6), got = [1930, 1950, 1970, 1990, 2010].map((s, k) => coins(set, k, s)), all = (kind, w) => got.reduce((a, c) => a + c[kind][w], 0) / got.length / DESIGN.each;
  for (const kind of Object.keys(DESIGN.coins)) { assert.ok(all(kind, 1) < 0.1, kind); assert.ok(all(kind, 0) >= all(kind, 1)); }
});

test("an interval counts start years, and the page says how often that holds the truth", () => {
  const R = random(3), N = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), T = 4000, held = [], picksHeld = [];
  const cases = [[17, () => 30, 0], [17, () => 30, 0.5], [17, () => Math.floor(R() * R() * 13), 0], [17, () => Math.floor(R() * R() * 13), 0.5], [17, () => Math.floor(R() * R() * 4), 0], [8, () => 1 + Math.floor(R() * 8), 0]];
  for (const [G, count, shared] of cases) {
    let hit = 0, naive = 0, none = 0;
    for (let t = 0; t < T; t++) {
      const u = Array.from({ length: G + 1 }, N), list = [];
      for (let s = 0; s < G; s++) { const c = Math.sqrt(1 - shared) * u[s] + Math.sqrt(shared) * u[s + 1]; for (let i = count(); i > 0; i--) list.push({ start: 1930 + 5 * s, v: Math.sqrt(0.6) * c + Math.sqrt(0.4) * N() }); }
      const q = interval(list); if (q.low === null) { none++; continue; }
      if (q.low <= 0 && q.high >= 0) hit++; if (Math.abs(q.mean) <= 1.96 * Math.sqrt(list.reduce((a, x) => a + (x.v - q.mean) ** 2, 0) / (list.length - 1) / list.length)) naive++;
    }
    held.push(hit / (T - none)); picksHeld.push(naive / (T - none));
  }
  const pct = (v) => Math.round(100 * v); says(`held the truth ${pct(Math.min(...held))} to ${pct(Math.max(...held))} times in 100. Counting picks held it ${pct(Math.min(...picksHeld))} to ${pct(Math.max(...picksHeld))} times in 100`);
  assert.deepEqual(interval([1, 2, 3, 4, 5].map((k) => ({ start: 1930 + 5 * k, v: k }))), { mean: 3, low: null, high: null, starts: 5, worth: null });
});

test("the page says what the code does", () => {
  const { days, starts, each, worlds, cost, least, names, first, last } = DESIGN, date = (d) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  says(`${days.toLocaleString("en-US")} days from ${date(first)} to ${date(last)}`); says(`up to ${starts.length * names.length * 3} picks: ${names.length} industries, 3 rules, ${starts.length} start years`); says(`${each} coins that are in the market half of the time and ${each} that`); says(`on ${worlds} worlds`); says(`pays ${100 * cost}% of its size`); says(`at least ${least} trades`); says(`starting in ${starts[0]}, ${starts[1]} and so on to ${starts.at(-1)}`);
});
