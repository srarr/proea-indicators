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
import { DESIGN, GROUPS, coins, flipped, interval, long, madeUp, parse, picks, quick, rowsHash, short, stateOf, summary, unzip, verdicts } from "./industries.mjs";
import { RULES } from "./real-prices.mjs";
import { random } from "./kill-sheet.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), PAGE = read("./industries.md").replace(/\s+/g, " "), DATA = JSON.parse(read("./industries.json")), says = (w) => assert.ok(PAGE.includes(w), w);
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

test("a rule decides on one close and trades at the next, and no day counts both for the pick and after it", () => {
  const set = madeUp(7), one = { ...set, names: set.names.slice(0, 1), r: set.r.slice(0, 1) }, r = set.r[0].map((x) => x / 100), p = []; let v = 1; for (const x of r) p.push((v *= 1 + x));
  const rows = picks(one, quick()), at = (y) => set.days.findIndex((d) => d >= `${y}-01-01`), close = (a, b, w) => assert.ok(Math.abs(a - b) < 1e-9, w); assert.ok(rows.length > 40);
  for (const q of rows) {
    const pos = long(RULES[q.rule].run(p, q.setting));
    // the same money counted day by day: a day pays only if the rule said so two closes before it ends, one to decide on and one to buy at
    const made = (from, to) => { const last = at(to); let sum = 0, n = 0, run = null; for (let i = at(from) + 1; i <= last; i++) { if (pos[i - 2]) run = (run ?? 1) * (1 + r[i]); if (run !== null && (!pos[i - 1] || i === last)) { sum += run - 1 - DESIGN.cost; n++; run = null; } } return [sum, n]; };
    const [[got, n], [next, m]] = [made(q.start, q.start + 10), made(q.start + 10, q.start + 15)], name = `${q.rule} ${q.start}`;
    assert.deepEqual([n, m], [q.trades, q.afterTrades], name); close(got / 10, q.picked, name); close(next / 5, q.after, name);
  }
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

test("every summary and every answer is what the picks, the coins and the worlds say", () => {
  assert.deepEqual(short(summary(DATA)), DATA.summary); assert.deepEqual(verdicts(DATA.summary), DATA.verdicts);
  assert.deepEqual([DATA.rowsHash, DATA.last, DATA.cost, DATA.worlds.length, DATA.coins.length], [DESIGN.rows, DESIGN.last, DESIGN.cost, DESIGN.worlds, DESIGN.names.length * DESIGN.starts.length]);
  for (const q of DATA.rows) { assert.equal(stateOf(q.p, q.p, q.tries), q.alone); assert.equal(stateOf(q.p, q.worst, q.tries), q.says); assert.ok(DESIGN.starts.includes(q.start) && q.trades >= DESIGN.least && RULES[q.rule].grid.some((s) => s.join() === q.setting.join())); }
});

test("the page and README.md print the study's own numbers", () => {
  const { groups, gaps, coin, against, share, aliveBefore1975: old, aliveFrom1975: late } = DATA.summary, pct = (v, d = 2) => `${Number((100 * v).toFixed(d))}%`.replace("-", "−"), span = (i, d = 2) => `${pct(i.low, d)} to ${pct(i.high, d)}`, page = read("./industries.md"), readme = read("./README.md"), flat = readme.replace(/\s+/g, " ");
  const { half, often } = coin, every = groups["All the picks"], alive = groups.ALIVE, alone = groups["The trades alone pass"];
  for (const [name, g] of Object.entries(groups).slice(0, 5)) {
    const label = name === "All the picks" ? "Every pick" : name;
    assert.ok(page.includes(`| ${label} | ${g.count} | ${g.starts} | ${pct(g.picked)} | ${pct(g.said)} | ${pct(g.after)} | ${g.made} of ${g.count} |`), label);
    assert.ok(page.includes(`| ${label}, timing only | ${pct(g.pickedOut)} | ${pct(g.saidOut)} | ${pct(g.afterOut)} | ${span(g.interval.afterOut)} | ${g.madeOut} of ${g.count} |`), `${label}, timing only`);
  }
  for (const [label, g] of [["Every pick", every], ["ALIVE until version 2.5.0", alone], ["ALIVE now", alive]]) assert.ok(readme.includes(`| ${label} | ${g.count} | ${pct(g.picked)} | ${pct(g.said)} | ${pct(g.after)} | ${pct(g.afterOut)} |`), label);
  assert.deepEqual(DATA.verdicts, { coin: null, worlds: false, aliveEarns: null, aliveLeads: null, tooHopeful: null, secondPass: null }); says("one came out for the sheet, five can't tell, and none against"); assert.ok(flat.includes("One of the six answers is for the sheet, five can't tell, and none is against"));
  says(`it was ALIVE ${pct(half.alive.mean, 1)} of the time (interval ${span(half.alive, 1)}), five days in six ${pct(often.alive.mean, 1)} (${span(often.alive, 1)})`); says(`The trades alone passed ${pct(half.alone.mean, 1)} and ${pct(often.alone.mean, 1)} of the time. The worst start year was ${pct(Math.max(half.worst, often.worst), 1)}, from ${half.worstStart}`); assert.ok(half.worst > often.worst);
  assert.ok(flat.includes(`ALIVE ${pct(often.alive.mean, 1)} to ${pct(half.alive.mean, 1)} of the time, and its trades alone passed ${pct(half.alone.mean, 1)} to ${pct(often.alone.mean, 1)}`));
  says(`${pct(against.alive.mean, 1)} of the picks were ALIVE there, and ${pct(against.alone.mean, 1)} passed on the trades alone. By rule it was ${pct(against.breakout.mean, 1)} for the breakout, ${pct(against.cross.mean, 1)} for the averages and ${pct(against.reversion.mean, 1)} for Bollinger`); assert.ok(flat.includes(`Where nothing can be timed, ${pct(against.alive.mean, 1)} of the best-of-many picks were ALIVE`));
  says(`${pct(alive.afterOut)} a year over the market's own move, and the interval holds zero`); assert.ok(flat.includes(`The ${pct(alive.afterOut)} proves no edge`) && flat.includes(`holds zero (${span(alive.interval.afterOut)})`)); assert.ok(alive.interval.afterOut.low < 0);
  says(`${pct(gaps.rest.mean)} a year better than the other picks from the same start year (${span(gaps.rest)})`); says(`did ${pct(gaps.kept.mean)} a year better than those that lost it (${span(gaps.kept)})`);
  const { late: more, lateOut: less } = every.interval; says(`What came was ${pct(more.mean)} a year more than the sheet expected (${span(more)})`); says(`it was ${pct(-less.mean)} less (${span(less)}). For ALIVE it was ${pct(alive.interval.late.mean)} more and ${pct(-alive.interval.lateOut.mean)} less`);
  for (const [label, k] of [["Picks that pass on the trades alone", "alone"], ["Picks called ALIVE", "alive"], ["Picks called DEAD", "dead"], ["Every pick, the next five years, timing only", "afterOut"], ["ALIVE, the next five years, timing only", "aliveOut"], ["ALIVE over the rest, timing only", "gap"]]) { const q = against[k]; assert.ok(page.includes(`| ${label} | ${pct(q.real)} | ${pct(q.mean)} | ${span(q)} | ${q.p.toFixed(3)} |`), label); }
  says(`the most was ${pct(Math.max(...DATA.worlds.map((w) => w.alive)), 1)}, so p is the smallest`); assert.equal(against.alive.p, short(2 / (DESIGN.worlds + 1)));
  assert.deepEqual(Object.keys(against).filter((k) => against[k].p < 0.05), ["alive", "breakout", "cross", "afterOut", "aliveAfter", "aliveOut"]); assert.equal(Object.keys(against).length, 13); says("We held thirteen numbers beside the worlds. The table has six of them, `industries.json` has all. Six have a p under 0.05, and they are not six findings: three count the same ALIVE picks, three the same five years");
  says(`${pct(share.alive.mean, 1)} of them were ALIVE, and the interval runs from ${span(share.alive, 1)}`);
  // before and after 1975: how many were ALIVE, and which way each start year went
  const mean = (g, f) => g.reduce((a, q) => a + q[f], 0) / g.length, [early, since] = [(q) => q.start < 1975, (q) => q.start >= 1975].map((keep) => DATA.rows.filter(keep)), now = late.count / since.length;
  says(`${old.count} of the ${alive.count} start before 1975. That is ${pct(old.count / early.length, 1)} of the ${early.length} picks of those years`); says(`From 1975 on it was ${late.count} of ${since.length}, or ${pct(now, 1)}, and the worlds give that too`); assert.ok(now > against.alive.low && now < against.alive.high);
  assert.ok(flat.includes(`${old.count} of the ${alive.count} start before 1975`) && flat.includes(`From 1975 on ${late.count} of ${since.length} picks were ALIVE, which luck gives too, and those ${late.count} lost ${pct(-late.afterOut)} a year against the market's own move`));
  const ahead = DESIGN.starts.flatMap((start) => { const g = DATA.rows.filter((q) => q.start === start && q.says === "alive"); return g.length ? [[start, mean(g, "afterOut") > 0]] : []; });
  assert.deepEqual([ahead.filter(([s]) => s <= 1965).map(([, up]) => up), ahead.filter(([s]) => s > 1965).map(([, up]) => up)], [Array(8).fill(true), Array(6).fill(false)]); says("In each of the eight start years up to 1965 the ALIVE picks beat the market's own move in the next five years. In each of the six later ones that had any, they fell behind it");
  says(`The ${old.count} made ${pct(old.afterOut)} a year over it, and the ${late.count} lost ${pct(-late.afterOut)} a year against it`); assert.equal(late.starts, 5);
  // luck ends under zero, because a pick pays for its trades: so an interval that leaves zero out is not yet a finding
  const dead = groups.DEAD.interval.afterOut, paid = (mean(DATA.rows, "afterTrades") * DESIGN.cost) / DESIGN.after; assert.ok(Math.abs(paid + against.afterOut.mean) < 0.001);
  assert.deepEqual(Object.entries(groups).slice(0, 5).filter(([, g]) => g.interval.afterOut.low > 0 || g.interval.afterOut.high < 0).map(([k]) => k), ["DEAD"]); assert.ok(dead.low < against.afterOut.mean && dead.high > against.afterOut.mean);
  says(`A pick pays for its trades, ${pct(paid)} a year on the real prices, so where nothing can be timed it ends at ${pct(against.afterOut.mean)}`); says(`DEAD is the only row whose interval leaves zero out, but ${pct(against.afterOut.mean)} lies inside it`);
  says(`${pct(mean(early, "afterOut"))} a year for the picks from before 1975, and ${pct(mean(since, "afterOut"))} since`);
  assert.equal(Math.round((5 * every.made) / every.count), 4); says("Four picks in five made money");
  says(`as about ${Math.round(share.alive.worth)} separate picks would. On what ALIVE earned, the ${alive.count} tell as much as about ${Math.round(alive.interval.afterOut.worth)}`); says(`in the market ${pct(every.inMarket, 0)} of the time. The industries themselves grew by ${pct(every.hold)} a year`);
  says(`There ${DATA.trial.alive} of ${DATA.trial.picks} picks came out ALIVE`); assert.equal(Object.keys(GROUPS).length, 6);
});
