// The page in Chinese: node --test kill-sheet/zh.test.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// The English sentence is the source, so a new or changed one has to fail here until zh.mjs has it. Three ways to find it:
// the sources are read for every sentence they hold, the words are asked about every state, and the whole page is driven
// twice, in English and in Chinese, and compared text by text.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CSS } from "./app.mjs";
import { EXAMPLE } from "./build.mjs";
import { cardSvg } from "./card.mjs";
import { CASES as HISTORIES, days, files } from "./curves.mjs";
import { judged, killSheet, liveOf, random, vitals } from "./kill-sheet.mjs";
import { CASES, trades } from "./markets.mjs";
import { parseTrades, readBytes } from "./reader.mjs";
import { CURVELESS, asCurve, asPrices, curveCard, curveCatch, curveExpect, curveFall, curveHead, curveKills, curveLine, curveMarket, curveNow, curveRates, curveRule, curveShare, curveSheet, curveSlow, curveVersions, curveWhy } from "./returns.mjs";
import { browser } from "./stand-in.mjs";
import { adviceWords, catchWords, chanceWords, expectWords, killLines, limitWords, lineWords, liveWords, moneyWords, nowWords, postLength, rareWords, ratesWords, revealWords, shareText, slowWords, stampOf, stampWords, strictWords, turnedWords, underWords, versionsWords, whyWords } from "./words.mjs";
import { SAYS, chinese, firstLanguage, share, used, zh } from "./zh.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), EX = read("example/aud-usd-best-of-100.csv"), NEXT = read("example/aud-usd-the-next-five-years.csv");
const SHOWN = ["reader.mjs", "kill-sheet.mjs", "words.mjs", "card.mjs", "app.mjs", "returns.mjs", "returns-page.mjs"]; // the modules whose words land on the page

/* ---------- what counts as Chinese ---------- */

/** Names that stay as they are, and may stand beside another English word: ours, those of other programs, and a few from the files below. */
const NAMES = /Kill Sheet|KILL SHEET|IN DOUBT|Net P&L|Net profit|TradingView|TradeStation|MetaTrader|CSV|XLSX|Adj Close|(?:Monthly|Cumulative) Return|Equity|[A-Z]{3}_close|momentum|[a-z]+\.csv/g;
const english = (words) => /[A-Za-z’']{2,}[\s,.;:]+[A-Za-z’']{2,}/.exec(words.replace(NAMES, "|"))?.[0] ?? null;
const numbers = (words) => (words.replaceAll("\u2060", "").match(/\d[\d,]*(?:\.\d+)?(?:e[+-]?\d+)?[KM%]?/g) ?? []).map((q) => q.replace(/,$/, "")).sort().join(" ");
const HOME = "home.example", same = (en, cn, where) => { if (en === HOME) return assert.equal(cn, en); assert.equal(english(cn), null, `${where}: English in the Chinese text\n  ${en}\n  ${cn}`); assert.equal(numbers(cn), numbers(en), `${where}: other numbers\n  ${en}\n  ${cn}`); assert.doesNotMatch(cn, /undefined|null|NaN|\{\w+\}/, where); };
const checked = (words, where) => { for (const one of String(words).split("\n")) same(one, zh(one), where); };

/* ---------- 1: every sentence in the sources ---------- */

/** The strings and templates of a module, with their lines. A template is a list of texts, and of the code in its holes. */
function literals(src) {
  const out = [], plain = (t) => t.replace(/\\(?:u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([\s\S]))/g, (_, u, x, c) => (u || x ? String.fromCharCode(parseInt(u ?? x, 16)) : { n: "\n", t: "\t", r: "\r", 0: "\0" }[c] ?? c));
  /** Reads code from `i` to the closing mark `stop` that has no opening one. */
  const code = (i, stop) => {
    for (let depth = 0, last = ""; i < src.length;) {
      const c = src[i], word = /^(?:return|typeof|case|in|of|else)\b/.exec(src.slice(i, i + 7))?.[0];
      if (src.startsWith("//", i)) { i = src.indexOf("\n", i); continue; }
      if (src.startsWith("/*", i)) { i = src.indexOf("*/", i) + 2; continue; }
      if (c === '"' || c === "'") { let j = i + 1; while (src[j] !== c) j += src[j] === "\\" ? 2 : 1; out.push({ at: i, parts: [plain(src.slice(i + 1, j))] }); i = j + 1; last = "x"; continue; }
      if (c === "`") { i = template(i); last = "x"; continue; }
      if (c === "/" && !/[\w$)\]]/.test(last)) { let j = i + 1; for (let set = false; src[j] !== "/" || set; j++) if (src[j] === "\\") j++; else if (src[j] === "[") set = true; else if (src[j] === "]") set = false; i = j + 1; while (/[a-z]/.test(src[i])) i++; last = "x"; continue; }
      if (word && !/[\w$.]/.test(src[i - 1] ?? "")) { i += word.length; last = "("; continue; }
      if ("{([".includes(c)) depth++; else if ("})]".includes(c)) { if (!depth && c === stop) return i; depth--; }
      if (!/\s/.test(c)) last = c;
      i++;
    }
    return src.length;
  };
  const template = (i) => {
    const one = { at: i, parts: [] }; let text = "";
    for (i++; src[i] !== "`";) if (src[i] === "\\") { text += src[i] + src[i + 1]; i += 2; } else if (src.startsWith("${", i)) { const e = code(i + 2, "}"); one.parts.push(plain(text), { code: src.slice(i + 2, e) }); text = ""; i = e + 1; } else text += src[i++];
    one.parts.push(plain(text)); out.push(one); return i + 1;
  };
  code(0, "");
  return out.sort((a, b) => a.at - b.at).map((q) => ({ ...q, line: src.slice(0, q.at).split("\n").length }));
}
/** Two words or more, apart from code, style and the names of columns. */
const talks = (t) => /(?:^|[\s(])[A-Za-z’',.%]{2,}\s+[A-Za-z’',.]{2,}/.test(t);
const NOT_SHOWN = [/^\s*\.ks\{/, /^system-ui,/, /^'PingFang SC'/, /^jan feb mar/, /^(?:Order|Ticket),Open Time,/, /^Another language than English/,
  /^(?:date and time|size qty|stake amount|(?:entry|exit) bar|contract name|(?:entered|exited) at|(?:entry|exit) time|open rate|no picture)$/, /^take that off with the cost slider$/];

test("every sentence in the sources has a Chinese one", () => {
  const forms = (en) => { const m = /\(([^()]*\|[^()]*|s)\)/.exec(en); return m ? (m[1] === "s" ? ["", "s"] : m[1].split("|")).flatMap((w) => forms(en.slice(0, m.index) + w + en.slice(m.index + m[0].length))) : [en]; };
  const have = SAYS.flatMap(([en]) => forms(en)).join("\n").replace(/\{\w+\}/g, "\0"), missing = [];
  // what a hole of zh.mjs holds is said by the functions behind it, which the next tests ask
  const holes = /^(?:almost every time|(?:less than )?1 time in(?: over a million| 100)?|% of the account|times in 100|(?:more than|over) 10,000|less than 1%|the other|the (?:last|day)|(?:ahead of|behind)|separate stretch(?:es)?|losing trades|winning trades|other symbols|trades and|the (?:side|size|entry and exit (?:prices|times|prices and times)))$/;
  const parts = [...SHOWN.flatMap((f) => literals(read(f)).map((q) => ({ ...q, f }))), { f: "build.mjs", line: 0, parts: Object.values(EXAMPLE).filter((q) => typeof q === "string" && q !== EXAMPLE.name) }];
  for (const { f, line, parts: list } of parts) for (const part of list) {
    if (typeof part !== "string" || !talks(part) || NOT_SHOWN.some((re) => re.test(part))) continue;
    for (const one of part.split(/(?<=[.?!])\s+/)) { const t = one.trim().replace(/^\$\d/, "").replace(/\$\d/g, "\0").replace(/(?:about )?1 time in \d+/g, "\0").replace(/\d[\d,]*/g, "\0").replace(/^[.,:;)%]\s*|\s*[.(,:]$/g, ""); if (talks(one) && english(zh(one)) && !holes.test(one.trim()) && !have.replace(/\d[\d,]*/g, "\0").includes(t)) missing.push(`${f}:${line}  ${one.trim()}`); }
  }
  assert.deepEqual(missing, [], "add these to SAYS in zh.mjs, or to NOT_SHOWN here when no reader sees them");
});

/** The ways a piece of code in a hole can come out, as far as its own words go. A null is a value that only the run knows. */
function outcomes(code) {
  code = code.trim(); if (/^(?:span|every)\b/.test(code)) return [unit]; let depth = 0, quote = null, ask = -1, other = -1, deep = 0;
  while (code.startsWith("(") && code.endsWith(")") && literalsClose(code)) code = code.slice(1, -1).trim();
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (quote) { if (c === "\\") i++; else if (c === quote && !deep) quote = null; else if (quote === "`" && c === "$" && code[i + 1] === "{") { deep++; i++; } else if (deep && c === "}") deep--; continue; }
    if (c === '"' || c === "`") { quote = c; continue; }
    if ("([{".includes(c)) depth++; else if (")]}".includes(c)) depth--;
    if (depth) continue;
    if (c === "?" && ask < 0 && !/[?.]/.test(code[i + 1]) && code[i - 1] !== "?") ask = i; else if (c === ":" && ask >= 0) { other = i; break; } else if (c === "?" && ask >= 0 && !/[?.]/.test(code[i + 1])) { other = -2; break; }
  }
  if (ask >= 0 && other > 0) return [...outcomes(code.slice(ask + 1, other)), ...outcomes(code.slice(other + 1))];
  const many = /^(?:count|plural)\(.*?, ("[^"]*")(?:, ("[^"]*"))?\)$/.exec(code);
  if (many) { const [one, more = `${one}s`] = many.slice(1).filter(Boolean).map((q) => JSON.parse(q)); return [`1 ${one}`, `7 ${more}`]; }
  const all = literals(code), only = all.at(0);
  return only && only.at === 0 && all.length === (code[0] === "`" ? all.length : 1) && /["`]$/.test(code) && closes(code) ? expand(only.parts) : [null];
}
/** What a hole for the length of a row holds: the same in the whole message. */
let unit = "day";
const closes = (code) => literals(`${code};"end"`).at(-1).parts[0] === "end" && !/^(["`])[\s\S]*?\1\s*[^\s]/.test(code.replace(/\$\{[^}]*\}/g, "")), literalsClose = (code) => { let d = 0; for (let i = 0; i < code.length - 1; i++) { if (code[i] === "(") d++; else if (code[i] === ")" && !--d) return false; } return true; };
const expand = (parts) => parts.reduce((list, p) => list.flatMap((head) => (typeof p === "string" ? [[...head, p]] : outcomes(p.code).map((q) => [...head, ...(Array.isArray(q) ? q : [q])]))), [[]]);

test("each message of the reader and of the engine is there whole, whatever stands in its holes", () => {
  let n = 0; const missing = [];
  for (const f of ["reader.mjs", "kill-sheet.mjs", "returns.mjs"]) {
    // what returns.mjs says about a sheet stands under a heading of its own there, and is asked over every state below
    const all = literals(read(f).split("/* ---------- the words ---------- */")[0]), lines = all.filter((q) => talks(q.parts.filter((p) => typeof p === "string").join(" ")) && !NOT_SHOWN.some((re) => re.test(q.parts[0])));
    // a hole can also take a piece of a sentence that stands elsewhere in the module: how the reader found a column
    const pieces = lines.filter((q) => /^[a-z]/.test(q.parts[0])).flatMap((q) => expand(q.parts)).map((q) => q.map((p) => p ?? "Zed").join(""));
    for (const how of pieces.filter((q) => /^(?:by|because) /.test(q))) checked(`The header isn't in English. The profit was read from the column Zed, ${how}.`, f);
    const last = (q) => q.parts.filter((p) => typeof p === "string" && p.trim()).at(-1), whole = lines.filter((q) => /^[A-Z]/.test(q.parts[0] || "A") && /[.?]\s*$/.test(last(q)));
    const weekly = (parts) => { unit = "week"; const all = expand(parts); unit = "day"; return all; };
    for (const { line, parts } of whole) for (const [at, form] of expand(parts).entries()) {
      n++; const holes = form.filter((p) => p === null).length, fit = (fills, form) => { for (let k = 0; k < fills.length ** holes; k++) { let left = k; const en = form.map((p) => { if (p !== null) return p; const w = fills[left % fills.length]; left = Math.floor(left / fills.length); return w; }).join(""), cn = zh(en); if (!english(cn) && numbers(cn) === numbers(en)) return true; } return false; };
      if (![["Zed", "12", "40 ES and 20 YM trades"], ["12", "1 Jan 2020"], ["Zed", "12", ...pieces], ["1 Jan 2020", "rose 12% in one day"], ["12", "Pick one."]].some((fills) => fit(fills, form) || fit(fills, weekly(parts)[at]))) missing.push(`${f}:${line}  ${form.map((p) => p ?? "…").join("")}`);
    }
  }
  assert.ok(n > 100, `${n} messages were found`); assert.deepEqual(missing, [], "add these to SAYS in zh.mjs");
});

/* ---------- 2: the words, over every state ---------- */

const iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
/** Files that are no curve and no prices, with the reader that is asked and a word of what it says. */
const REFUSED = (() => {
  const T = Array.from({ length: 300 }, (_, i) => 16000 + i + 2 * Math.floor(i / 5)), up = (i) => 1e4 * (1 + 0.001 * i + 0.01 * Math.sin(i)), r = (i) => (i % 3 ? 0.004 * Math.sin(i) : 0), table = (head, row) => `${head}\n${T.map((d, i) => row(iso(d), i)).join("\n")}\n`;
  return {
    "prices.csv": [table("Date,Open,High,Low,Close,Volume", (d, i) => `${d},${up(i)},${up(i)},${up(i)},${up(i)},5`), asCurve, /a market's prices, not/], "undated.csv": [`equity\n${T.map((_, i) => up(i)).join("\n")}`, asCurve, /This is an equity curve, not/], "zeros.csv": [T.map((_, i) => r(i)).join("\n"), asCurve, /numbers are exactly 0/],
    "pnl.csv": [table("date,pnl", (d, i) => `${d},${1e4 * r(i)}`), asCurve, /profit for each day/], "twice.csv": [table("date,equity", (d, i) => `${iso(T[i >> 1])},${up(i)}`), asCurve, /the same date/], "profit.csv": [table("date,equity", (d, i) => `${d},${up(i) - 1e4}`), asCurve, /starts at 0/], "broke.csv": [table("date,equity", (d, i) => `${d},${i === 200 ? -5 : up(i)}`), asCurve, /falls to 0 or below/],
    "years.csv": [`date,equity\n${T.slice(0, 12).map((_, i) => `${2005 + i}-12-31,${100 + 7 * i}`).join("\n")}`, asCurve, /only one row every/], "money.csv": [table("date,return", (d, i) => `${d},${1e5 * r(i)}`), asCurve, /looks like money/], "gone.csv": [table("date,return", (d, i) => `${d},${i === 200 ? "-100%" : `${100 * r(i)}%`}`), asCurve, /loses everything/], "thin.csv": [table("date,equity,note", (d, i) => `${d},${i < 4 ? up(i) : ""},${i}`), asCurve, /too few numbers/],
    "below.csv": [table("date,cum_returns", (d, i) => `${d},${i === 200 ? "-150%" : `${i / 10}%`}`), asCurve, /falls below -100%/], "strategies.csv": [table("date,momentum,carry", (d, i) => `${d},${r(i)},${-r(i)}`), asCurve, /holds 2 strategies/],
    "words.csv": ["a,b\n1,2\n", asPrices, /price file can't be read/], "empty.csv": [table("Date,Volume", (d) => `${d},5`), asPrices, /no column with prices/], "markets.csv": [table("Date,SPY_close,QQQ_close", (d, i) => `${d},${up(i)},${up(i)}`), asPrices, /several markets/],
  };
})();

test("the words that the page and the command line share, over every state they know", () => {
  const list = (n, f) => parseTrades(Array.from({ length: n }, (_, i) => f(i)).join("\n")), ex = parseTrades(EX), rare = list(200, (i) => (i % 20 === 19 ? -600 - i : 100 + (i % 7)));
  const share0 = { ...killSheet(list(200, (i) => (i % 3 ? 50 : -60)), { capital: 10000, size: "account" }), currency: "USD" };
  const sheets = [killSheet(ex, { tries: 100 }), killSheet(ex), killSheet(ex, { tries: 9999, ideas: 800 }), killSheet(rare), killSheet(list(300, (i) => (i % 3 ? 50 : -20))), killSheet(list(20, (i) => (i % 3 ? 50 : -60))), killSheet(list(40, () => 5)), killSheet(list(60, (i) => (i % 20 ? -1 : 50))), killSheet(list(60, (i) => (i % 2 ? 5 : -7))), share0];
  for (const p of [0.999, 0.76, 0.3, 0.05, 0.004, 1e-5, 1e-9]) checked(`Luck alone does this well ${chanceWords(p)}.`, "odds");
  for (const s of sheets) {
    const { tries, ideas } = s.asked, v = vitals(s, { tries, ideas });
    for (const words of [...killLines(s), lineWords(s), lineWords(s, null), expectWords(s, s.line), rareWords(s), nowWords(v), `What luck makes in ${versionsWords(tries, ideas)}.`, ...(s.line ? [adviceWords(s, s.line), catchWords(s, s.line), ratesWords(s, s.line), turnedWords(s.line), ...(s.compounding ? [] : [limitWords(s, s.line)]), underWords(s, s.line), slowWords(s, s.line)] : []), ...[0, 0.001, 0.02, 0.5, 1].flatMap((p) => { const q = { catches: { gone: p, turned: p }, pace: 1 }; return [catchWords(s, q), ratesWords(s, q), turnedWords(q)]; })]) if (words) checked(words, "words");
    for (const why of ["profit", "luck", "untested", null]) for (const [cost, best] of [[0, 0], [3, 0], [0, 4], [3, 4]]) for (const state of why === "luck" ? ["dead"] : ["alive", "doubt"]) checked(whyWords(s, { why, state, test: s.luck, chance: why === "luck" ? 0.7 : 0.02, net: 500 }, { tries, ideas, cost, best }), "why");
    checked(whyWords({ ...s, luck: { why: "same" } }, { why: "untested", test: {} }), "why");
    for (const why of ["wins", "losses", "size"]) for (const cost of why === "wins" ? [0, 3] : [0]) for (const market of [false, true]) checked(whyWords(s, { why: "untested", test: { why, wins: 4, losses: 4 } }, { cost, market }), "why"); // what a cost, or the market's move taken out, leaves
    checked(whyWords(s, { why: "untested", test: { why: "losses", wins: 9, losses: 4 } }, { cost: 3, market: true }), "why");
    for (const by of ["market", "together"]) for (const move of [null, 0.4, -0.4]) for (const hours of [1, 5, 24, 200]) for (const chance of [null, 0.08]) checked(strictWords({ ...s, market: { move }, stretches: { count: 12, long: hours * 36e5 } }, { by, chance: by === "market" ? 0.08 : chance }, { tries, ideas }), "strict");
    for (const by of ["market", "together"]) checked(nowWords({ by, state: "doubt" }), "now");
  }
  // where live trades stand: every question, and every reason for it
  const s = sheets[0], live = { trades: 40, net: -688, pace: -17.2, full: -172, by: 1, low: 1, high: 1, from: null, shows: null, counts: null, why: null, ask: null, line: s.line.line, crossed: null, creeps: false, room: 0.4, warned: null, like: 0.3, left: 0, over: 0, late: 0, undated: false, currency: "EUR", symbols: [["ES", 40], ["YM", 20]], notes: [] };
  const cases = [{ ask: "symbol" }, { ask: "symbol", symbols: [["ES", 40], ["YM", 20], ["NQ", 9], ["CL", 5], ["GC", 4], ["SI", 3], ["ZB", 1]] }, { trades: 0, left: 200 }, { trades: 0 }, { ask: "currency" }, { ask: "account" }, { ask: "whole" }, ...["few", "prices", "markets", "mixed", "varies", "either", null].flatMap((why) => [{ ask: "size", why, shows: 0.17, low: 0.17, high: 0.17 }, { ask: "size", why, shows: why ? null : 0.4, low: 0.1, high: 1 }, ...(["few", "prices"].includes(why) ? [{ ask: "size", why, counts: [20, 200] }] : [])]),
    { by: 0.17, low: 0.17, high: 0.17, from: "you" }, { by: 0.4, low: 0.1, high: 1, from: "you" }, { by: 0.5, low: 0.5, high: 0.5, from: "you", shows: 0.17 }, { crossed: 31 }, { crossed: 1204, creeps: true }, { like: 0.7 }, { like: 0.01 }, { like: 0.0001, warned: 41 }, { warned: 7, like: null }, { trades: 4000 }, { line: null }];
  for (const c of cases) for (const more of [{}, { left: 1, over: 1, late: 60 }, { left: 30, over: 4, late: -330 }, { undated: true }]) for (const named of [false, true]) checked(liveWords(s, { ...live, ...c, ...more }, s.line, { named }), JSON.stringify({ ...c, ...more }));
  for (const c of cases) checked(liveWords(share0, { ...live, ...c, pace: -0.0037, full: -0.02 }, share0.line), "a share of the account");
  checked("Kill Sheet: drag your backtest until it dies", "the title of the page"); checked(stampWords(s, live), "stamp"); for (const v of [0, 0.0012, 0.7, 45.4, 41804, 2.3e6]) for (const code of ["USD", "EUR", "THB", null]) checked(`${moneyWords(v, code)}, ${moneyWords(-v, code, true)}`, "money");
});

/** A made-up history of one kind (curves.mjs), as the reader hands it on: the first one that luck makes less than 2 times in 100, and that `fits`. */
const history = (name, more = {}, fits = () => true) => { for (let k = 1; ; k++) { const how = { ...HISTORIES[name], ...more }, [c, prices] = files(days(how, random(k)), how.every), s = curveSheet(c, { prices, line: null }); if (s.alive && s.luck.p !== null && s.luck.p < 0.02 && fits(s)) return { c, prices, s }; } };
const MONTHS = { an_edge: history("sides12"), half: history("half12"), other: history("other"), booked: history("booked"), often: history("often"), itself: history("holds"), close: history("close"), short: history("often", { size: -1, mu: -0.0004 }), rare: history("seldom", { gap: 200 }, (s) => s.busy < 30 && s.busy > 10),
  doubles: history("doubles", {}, (s) => s.strict.by === "adds"), paid: history("bonds", {}, (s) => s.strict.by === "still"), weeks: history("weeks"), other_weeks: history("other", { every: 5 }), paid_weeks: history("bonds", { every: 5 }, (s) => s.strict.by === "still"), split: history("split", {}, (s) => vitals(s).by === "split"), one_split: history("split", { splits: 1 }, (s) => vitals(s).by === "split") };
/** Half of a market, and a little more on each day that it moves, up or down: without the market it never loses, and that can't be tested. */
{ const { given } = days(HISTORIES.index, random(5)), [c, prices] = files({ own: given.map((v) => v / 2 + 0.15 * Math.abs(v)), given }); MONTHS.even = { c, prices }; }
for (const [name, more] of [["lost", { ...HISTORIES.flat, mu: -0.001 }], ["young", { ...HISTORIES.index, years: 2 }]]) { const [c, prices] = files(days(more, random(12))); MONTHS[name] = { c, prices }; }

test("the words for daily returns and equity curves, over every state they know", () => {
  const seen = new Set(), say = (words, where) => { if (words) checked(words, where); };
  for (const [name, { c, prices }] of Object.entries(MONTHS)) for (const given of ["none", "beside", "inside"]) for (const every of new Set([c.every, "day", "week", "month"])) for (const asked of [{ tries: 1, ideas: 1 }, { tries: 100, ideas: 1 }, { tries: 300, ideas: 7 }, { tries: 90000, ideas: 90000 }]) {
    if (every !== c.every && asked.tries !== 1) continue;
    const s = curveSheet({ ...c, every, bench: given === "inside" ? prices : null }, { ...(given === "beside" ? { prices } : {}), ...asked, paths: 200 }), v = vitals(s, asked), where = `${name}, prices ${given}, ${JSON.stringify(asked)}`; seen.add(`${v.state} ${v.by ?? v.why ?? ""}`.trim()); if (s.prices?.same) seen.add("itself");
    for (const words of [curveWhy(s, v, asked), stampOf(s, { counted: false }).ask && `If this was the only one: ${curveWhy(s, v).replace(/^L/, "l")}`, curveNow(v, s.every), `${curveHead(s)}.`, curveMarket(s) && `${curveMarket(s)}.`, curveExpect(s), curveLine(s), curveLine(s, null), curveFall(s), ...s.warnings, ...(s.alive ? curveKills(s) : []).flat(), s.tries && curveVersions(s.tries).replace(/, and luck.*/, ""), s.tries && curveVersions(s.tries), ...(s.line ? [`The rule: ${curveRule(s, s.line)}.`, curveSlow(s, s.line), curveRates(s, s.line), curveCatch(s, s.line)] : [])]) say(words, where);
    for (const counted of [true, false]) { const card = curveCard(s, { counted }); for (const words of [card.head, card.expect, card.dies, card.why, ...card.kills.flat()]) say(words, `the picture: ${where}`); say(curveShare(s, { counted }), `the copied text: ${where}`); }
  }
  for (const state of ["alive", "doubt another", "doubt market", "doubt rows", "doubt adds", "doubt still", "doubt split", "doubt clean", "doubt prices", "doubt few", "doubt untested", "doubt doubt", "dead profit", "dead luck", "itself"]) assert.ok(seen.has(state), `no history here is ${state}: ${[...seen].join(", ")}`);
  // what those histories don't reach: how much of it was the market, which way it went, how sharp the line is, and how many versions it takes
  const s = curveSheet(MONTHS.often.c, { prices: MONTHS.often.prices, paths: 200 }), v = vitals(s), one = (what) => ({ ...s, ...what });
  for (const share of [null, -0.4, 0.01, 0.4, 1.3]) for (const beta of [0.52, -0.52, 0]) for (const same of [false, true]) for (const move of [0.84, -0.3, 12.4]) for (const by of ["market", "another", "split"]) for (const count of by === "split" ? [1, 2, 5] : [0]) { const q = one({ prices: { ...s.prices, share, beta, same, move, splits: { count, day: s.first, move: move > 0 ? -1.4 : 0.7, every: count > 1 ? "day" : "row" } }, strict: { ...s.strict, by } }); for (const w of [curveMarket(q) && `${curveMarket(q)}.`, ...curveKills(q).flat(), ...curveCard(q).kills.flat(), curveWhy(q, { ...v, by }), curveWhy(q, { ...v, by }, { tries: 40, ideas: 2 })]) say(w, "the market's share"); }
  for (const unit of ["day", "week", "month"]) for (const why of ["losses", "wins"]) { const q = one({ prices: { ...s.prices, short: { n: 116, wins: 3, losses: 2, why, unit } }, strict: { by: "clean", p: null } }), u = { ...v, why: "clean", by: "clean", chance: null }; for (const w of [curveWhy(q, u), curveNow(u), curveCard(q).why]) say(w, "too even"); }
  for (const gone of [0, 0.001, 0.02, 0.5, 1]) for (const months of [1, 58]) for (const [line, climb] of [[0.4, 0.02], [0.9, 0.001]]) { const q = one({ trades: months }), l = { ...s.line, catches: { gone }, raw: { line, climb } }; for (const w of [curveRates(q, l), curveCatch(q, l), curveSlow(q, l), `So ${curveSlow(q, l)}.`, `The rule: ${curveRule(q, l)}.`, curveLine(q, l)]) say(w, "the line"); }
  for (const dead of [[1, 1], [35, 1186], [120, 14400], [20000, 4e8]]) { const q = one({ tries: { ideas: { doubt: 1, dead: dead[0] }, settings: { doubt: 1, dead: dead[1] } } }); for (const w of [curveVersions(q.tries), curveVersions(q.tries).replace(/, and luck.*/, ""), ...curveKills(q).flat(), ...curveCard(q).kills.flat()]) say(w, "how many versions"); }
  for (const why of ["trades", "wins", "losses", "same"]) { const q = one({ wins: 3, losses: 2, luck: { ...s.luck, p: null, why }, tries: null, line: null }), u = { state: "doubt", why: "untested", by: null, chance: null, test: q.luck }; for (const w of [curveWhy(q, u), curveNow(u), curveLine(q), ...curveKills(q).flat()]) say(w, "untested"); }
  say(CURVELESS, "what it can't say");
  // a word stands for months: a stretch, a rest or a need that said 笔 would call a month a trade
  for (const [en, cn] of SAYS) if (/\bmonths?\b/i.test(en) && !/\btrades?\b/i.test(en)) { assert.match(cn, /月|越线的那/, en); assert.doesNotMatch(cn, /笔|交易/, `${en}\n  ${cn}`); }
});

test("what the reader says about returns, equity curves and prices, from files that make it say so", async () => {
  const bytes = (w) => new TextEncoder().encode(w), told = async (text, how = asCurve) => { try { return (await readBytes(bytes(text), how)).warnings; } catch (e) { return [e.message]; } }, T = MONTHS.half.c.t.slice(0, 700), E = MONTHS.half.c.g.slice(0, 700).map((g) => 1e4 * Math.exp(g)), R = E.map((e, i) => (i ? e / E[i - 1] - 1 : 0));
  const table = (head, row) => `${head}\n${T.map((d, i) => row(iso(d), i)).join("\n")}\n`, all = [];
  for (const [text, how] of Object.values(REFUSED).concat([
    [table("date,return", (d, i) => `${d},${100 * R[i]}`)], [table("date,return", (d, i) => `${d},${9 * R[i]}`)], [table("date,cum_returns", (d, i) => `${d},${E[i] / 1e4 - 1}`)], [table("Date,Strategy,Benchmark", (d, i) => `${d},${100 * R[i]},${100 * R[(i + 1) % 700]}`)], [table("", (d, i) => `${d},${R[i]}`).slice(1)], [table("", (d, i) => `${d},${R[i]},${-R[i]}`).slice(1)],
    [table("date,a1,b1", (d, i) => `${d},${R[i]},${-R[i]}`), (q) => asCurve(q, { column: "a1" })], [table("date,a1,b1", (d, i) => `${d},${R[i]},${-R[i]}`), (q) => asCurve(q, { column: "c1" })], [`date,equity\n${T.filter((_, i) => i % 9 === 0 || i % 31 === 0).map((d, i) => `${iso(d + (i % 3))},${E[i]}`).join("\n")}`], [table("date,equity", (d, i) => `${d},${E[i] - 1e4}`), (q) => asCurve(q, { capital: 5 })]])) all.push(...(await told(text, how)));
  // logs, money from outside, a split, rows that are there twice or hold nothing, and a result for each day, week or month where a trade should be
  const P = MONTHS.half.prices.g.slice(0, 700).map(Math.exp), jump = (v, f) => v.map((x, i) => (i < 350 ? x : f(x))), some = (step, head, row) => `${head}\n${T.flatMap((d, i) => (i % step ? [] : [row(iso(d), i / step)])).join("\n")}\n`, pnl = (i) => (i % 9 ? 90 * Math.sin(7 * i) + 5 : -40);
  for (const [text, how] of [
    [table("date,cum_log_returns", (d, i) => `${d},${Math.log(E[i] / 1e4)}`)], [table("date,cum_log_returns,note", (d, i) => `${d},${Math.log(E[i] / 1e4)},${i}`)], [table("date,cum_log_returns,Benchmark", (d, i) => `${d},${Math.log(E[i] / 1e4)},${P[i]}`)], [table("date,cum_returns,Benchmark", (d, i) => `${d},${E[i] / 1e4 - 1},${P[i]}`)], [table("date,cum_returns,note", (d, i) => `${d},${E[i] / 1e4 - 1},${i}`)],
    ...[(x) => 2 * x, (x) => x / 2].flatMap((f) => [[table("date,equity", (d, i) => `${d},${jump(E, f)[i]}`)], [some(5, "date,equity", (d, i) => `${d},${jump(E, f)[5 * i]}`)], [table("date,close", (d, i) => `${d},${jump(P, f)[i]}`), asPrices], [some(5, "date,close", (d, i) => `${d},${jump(P, f)[5 * i]}`), asPrices]]), [table("date,equity", (d, i) => `${d},${E[i] + 900 * Math.floor(i / 60)}`)],
    [table("date,return", (d, i) => `${d},${R[i]}${i === 9 ? `\n${d},${R[i]}` : ""}`)], [table("date,return", (d, i) => `${d},${i === 9 ? "NaN" : R[i]}`)], [`date,return\n${[...T, ...T].map((d, i) => `${iso(d)},${R[i % 700]}`).join("\n")}`],
    [table("date,pnl", (d, i) => `${d},${pnl(i)}`)], [some(5, "date,pnl", (d, i) => `${d},${pnl(i)}`)], [some(21, "date,pnl", (d, i) => `${d},${pnl(i)}`)], [`date,pnl\n${T.flatMap((d, i) => (i % 3 ? [`${iso(d)},${pnl(i)}`] : [])).join("\n")}`],
    ...[["Daily", 2], ["Weekly", 5], ["Monthly", 21]].flatMap(([name, k]) => [[some(k, `Date,${name} P&L`, (d, i) => `${d},${pnl(i)}`)], [some(k, `Date,${name} P&L`, (d, i) => `${d},${i % 3 ? pnl(i) : 0}`)]]), ...[1, 5, 21, 60].map((k) => [some(k, "Date,Trades,P&L", (d, i) => `${d},${1 + (i % 4)},${pnl(i)}`)]),
    [table("date,benchmark", (d, i) => `${d},${P[i]}`)], [`return\n${R.join("\n")}`], [E.join("\n")], [T.map((_, i) => (0.01 * Math.sin(7 * i)).toFixed(6)).join("\n")], [`year,return\n${Array.from({ length: 40 }, (_, i) => `${1980 + i},0.0${1 + (i % 7)}`).join("\n")}`], [table("exit time,profit", (d, i) => `${d},${pnl(i)}`), asPrices], [table("", (d, i) => `${d},${P[i]},3,${P[i]},9`).slice(1), asPrices]]) { const said = await told(text, how); assert.ok(said.length, text.slice(0, 80)); all.push(...said); }
  assert.ok(all.length > 60, `${all.length}`); for (const w of all) checked(w, "a file of returns");
  for (const [, , re] of Object.values(REFUSED)) assert.ok(all.some((w) => re.test(w)), `nothing says ${re}`);
  // the name we give to a column that has none is ours, and turns; a column's own name stays whole
  assert.equal(zh("The strategy was read from the column without a name."), "策略取自“没有列名”这一列。"); assert.equal(zh("The file holds 3 strategies: v2. Final, without a name, live. Pick one."), "文件里有 3 个策略：“v2. Final, 没有列名, live”。请选一个。");
  for (const w of ["v2. Final", "Adj. Close", "cum. ret", "P. & L.", "luck", "黄金。第二版"]) {
    assert.equal(zh(`The strategy was read from the column ${w}, and its market from ${w}. The rows are not evenly spaced.`), `策略取自“${w}”这一列，它的市场取自“${w}”。各行的间隔不均匀。`); assert.equal(zh(`The strategy was read from the column ${w}. ${w} was read as a running return: 0.84 at the end is 84%.`), `策略取自“${w}”这一列。“${w}”按累计收益率来读：最后的 0.84 就是 84%。`);
    assert.equal(zh(`The strategy was read from the column ${w}, and its market from SPX. ${w} was read as a running return: 0.84 at the end is 84%.`), `策略取自“${w}”这一列，它的市场取自“SPX”。“${w}”按累计收益率来读：最后的 0.84 就是 84%。`); assert.equal(zh(`${w} was read as a running return: 0.84 at the end is 84%.`), `“${w}”按累计收益率来读：最后的 0.84 就是 84%。`);
    for (const [beside, cn] of [["", "策略取自“W”这一列。"], [", and its market from SPX", "策略取自“W”这一列，它的市场取自“SPX”。"]]) { assert.equal(zh(`The strategy was read from the column ${w}${beside}. ${w} was read as the return of each row.`), `${cn.replace("W", w)}“${w}”按每一行自己的收益率来读。`); assert.equal(zh(`The strategy was read from the column ${w}${beside}. ${w} was read as a running log return: 0.61 at the end is 84%.`), `${cn.replace("W", w)}“${w}”按累计对数收益率来读：最后的 0.61 就是 84%。`); assert.equal(zh(`The strategy was read from the column ${w}${beside}. ${w} was read as an account: 1.02 at the start and 1.84 at the end.`), `${cn.replace("W", w)}“${w}”按账户资金来读：开始是 1.02，最后是 1.84。`); }
    for (const went of ["rose", "fell"]) checked(`prices.csv, column Close. The market ${went} 84% in that time, with what looks like a split taken out.`, "a split"); assert.equal(zh(`prices ${w}.csv, column ${w}. The market rose 84% in that time.`), `“prices ${w}.csv”里的“${w}”这一列。这段时间市场涨了 84%。`); assert.equal(zh(` · ${w} · 116 months, 3 Jan 2005 to 27 Aug 2014`), ` · ${w} · 116 个月，3 Jan 2005 至 27 Aug 2014`); assert.equal(zh(`The column ${w} starts at 0, so it is a running profit and not an account. Add the account it started with to the number in every row, and call it Equity.`), `“${w}”这一列从 0 开始，所以它是累计盈亏，不是账户资金。请把起始账户资金加到每一行的数字上，并把列名写成 Equity。`);
  }
});

/* ---------- 3: the page, driven twice ---------- */

const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("\n"), stamp = (d, h = 15) => new Date(Date.UTC(2021, 0, 1 + d, h)).toISOString().replace("T", " ").slice(0, 19);
/** A made-up list with everything in it: `n` trades from day `from`, `m(i)` points each on `q(i)` units. */
const table = (from, n, { m, q = () => 1, at = 100, sym = null, code = "USD", prices = true, more = "", cell = () => "" }) => [`${sym ? "Symbol," : ""}Open time,Close time,Quantity,${prices ? "Entry price,Exit price," : ""}Profit ${code}${more}`, ...Array.from({ length: n }, (_, k) => { const i = from + k, v = m(i); return `${sym ? `${sym(i)},` : ""}${stamp(i, 10)},${stamp(i)},${q(i)},${prices ? `${at},${(at + v).toFixed(4)},` : ""}${(q(i) * v).toFixed(2)}${cell(i)}`; })].join("\n");
/** Points that have an edge for 200 trades and then `down`. */
const swing = (seed, up, down) => { const R = random(seed), a = Array.from({ length: 700 }, () => R()); return (i) => 10 * (a[i] - (i < 200 ? up : down)); };
/** A list as TradingView writes it in Chinese, made up here: two rows a trade, and the size follows the account when it is `grown`. */
const CHINESE = (from, n, m, grown = false) => { let sum = 0; return ["交易 #,类型,日期和时间,信号,价格 USD,仓位大小（数量）,净损益 USD,净损益 %,累计P&L USD,累计P&L %", ...Array.from({ length: n }, (_, k) => { const i = from + k, v = m(i) / 100, q = grown ? (10000 + sum) / 100 : 10, w = q * 100 * v; sum += w; const money = `${w.toFixed(4)},${(100 * v).toFixed(2)},${sum.toFixed(4)},${(sum / 100).toFixed(2)}`; return `${k + 1},多头出场,${stamp(i).slice(0, 16)},平仓,${(100 * (1 + v)).toFixed(4)},${q},${money}\n${k + 1},多头进场,${stamp(i, 10).slice(0, 16)},买入,100,${q},${money}`; })].join("\n"); };
const lucky = (name) => { for (let k = 1; ; k++) { const set = trades(CASES[name], random(k)), s = killSheet(set, { size: "money", paths: 20 }); if (s.luck.p < 0.02 && s.alive) return set; } };

/** Every text of the page, and every word that is only spoken. */
function texts(p) {
  const out = [], go = (n) => { if (n.className === "ks-tongue") return; if (n.nodeType === 3) { if (n.textContent.trim()) out.push(n.textContent); return; } for (const k of ["aria-label", "placeholder", "aria-valuetext"]) if (n.getAttribute(k)) out.push(n.getAttribute(k)); n.childNodes.forEach(go); };
  go(p.root); return out;
}
const tick = () => new Promise((r) => setTimeout(r));
/** What a person does on the page: finds a thing, presses a button by its English words, types, and takes the text and the picture away. */
function hands(p, look) {
  const $ = (s) => p.root.querySelector(s), press = (re) => { const b = p.root.querySelectorAll("button").find((b) => re.test(b.words)); assert.ok(b, `no button ${re}`); b.click(); };
  const type = (sel, v, kind = "input") => { const n = $(sel); assert.ok(n, sel); n.value = v; n.fire(kind); };
  const words = async (name) => { const c = p.seen.copied.length, d = p.seen.downloads; press(/^Copy/); await p.until(() => p.seen.copied.length > c, "copy"); press(/^Save/); await p.until(() => p.seen.downloads > d, "picture"); await tick(); look(`${name}: copied`, [p.seen.copied.at(-1).slice(0, 10)]); look(`${name}: copied`, [p.seen.copied.at(-1).split("\n\n")[0].split("\n").slice(1).join("\n")]); look(`${name}: picture`, [...p.seen.pictures.at(-1).matchAll(/<(?:text|title)[^>]*>([^<]*)</g)].map((m) => m[1].replace(/&amp;/g, "&"))); look(`${name}: buttons`, texts(p)); };
  return { $, press, type, words };
}
/** Drives the page through what a person can do, and hands every text on it to `look(where, texts)`. The buttons are found by their English words. */
async function tour(p, look) {
  let clock = 0; globalThis.requestAnimationFrame = (f) => setTimeout(() => f((clock += 700)));
  const { $, press, type, words } = hands(p, look);
  const see = async (name) => { await p.settled(); await new Promise((r) => setTimeout(r, 110)); await p.settled(); look(name, texts(p)); };
  const drag = (id, f) => { const n = $(`#ks-${id}`); n.value = Math.round(n.getAttribute("max") * f); n.fire("input"); };
  const narrow = async (name) => { const chart = $(".ks-stage").children[1], n = $("#ks-tries-n").value; chart.clientWidth = 340; type("#ks-tries-n", 101); await see(`${name}, as narrow as a phone`); chart.clientWidth = 600; type("#ks-tries-n", n); };
  const live = async (text, name = "live.csv") => { const i = p.root.querySelectorAll("input[type=file]")[1], n = p.seen.events.length; i.files = [{ name, size: 10, arrayBuffer: async () => new TextEncoder().encode(text).buffer }]; i.fire("change"); await p.until(() => p.seen.events.slice(n).some((k) => k === "live" || k === "error"), name); };

  await see("example"); await words("example"); await p.open("a,b\n1,2\n", "bad.csv"); await tick(); look("unreadable, on the example", texts(p));
  for (const [n, k] of [[1, 1], [2, 1], [256, 3], [5000, 1], [9999, 800], [100, 1]]) { type("#ks-tries-n", n); type("#ks-ideas", k); await see(`tries ${n}, ${k}`); await words(`tries ${n}, ${k}`); }
  for (const [id, f] of [["cost", 0.3], ["cost", 0.9], ["best", 0.9]]) { drag(id, f); await see(`${id} ${f}`); }
  await words("cost and best"); drag("cost", 0); await see("best alone"); drag("best", 0.03); await see("best one"); drag("best", 0); await see("best back");
  for (const most of [10000, 1e9, 10]) { type("#ks-most", most); await tick(); look(`size ${most}`, texts(p)); }
  press(/Kill it for me/); for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 4)); look("playing", texts(p)); } for (let was = -1; was !== clock;) { was = clock; await new Promise((r) => setTimeout(r, 90)); } await see("played");
  await live(EX, "too-early.csv"); look("live on the example", texts(p));
  press(/^Show the next five years/); await see("revealed"); await words("revealed"); await narrow("revealed");

  const m = swing(3, 0.42, 0.62), good = table(0, 200, { m });
  await p.open(good, "mine.csv"); await see("mine"); await words("mine");
  press(/only version/); await see("only version"); await words("only version");
  press(/^Hide my last third/); await see("hidden"); press(/^Show the last/); await see("hidden, shown"); await words("hidden, shown"); await narrow("hidden, shown"); press(/^Back to/); await see("back");
  type("#ks-tries-n", 9); await see("nine");
  await live(good); await see("live: only the backtest's own"); await live(table(150, 200, { m })); await see("live: the rest of the list"); await words("live: the rest of the list");
  await live(table(200, 60, { m, q: () => 0.17 })); await see("live: 17%"); await words("live: 17%"); press(/^Yes/); await see("live: yes"); await words("live: yes"); type("#ks-live-size", 2000, "change"); look("live: too large", [$("#ks-live-size").wrong]); type("#ks-live-size", 50, "change"); await see("live: 50%");
  await live(table(200, 60, { m, q: (i) => (i < 225 ? 0.1 : 1) })); await see("live: grew"); press(/^Yes/); await see("live: grew, yes");
  await live(table(200, 60, { m, prices: false, q: () => 20 })); await see("live: no prices, counts"); await words("live: no prices");
  await live(table(200, 2, { m, q: () => 3 })); await see("live: few"); await live(table(200, 60, { m, q: (i) => (i < 256 ? 0.1 : 1) })); await see("live: mixed");
  await live(table(200, 60, { m, code: "EUR" })); await see("live: euros"); await words("live: euros");
  await live(table(200, 60, { m, sym: (i) => (i % 3 ? "ESH1" : "YM1!") })); await see("live: two markets"); type("#ks-live-symbol", "ES", "change"); await see("live: ES");
  await live(rows(60, (i) => (i % 2 ? 6 : -2))); await see("live: no dates"); press(/backtest's size/); await see("live: my size"); await words("live: my size");
  for (const [n, lose] of [[14, -3.6], [30, -4], [60, -7]]) { await live(table(200, n, { m: (i) => (i % 2 ? 3 : lose) })); await see(`live: ${n} at ${lose}`); await words(`live: ${n} at ${lose}`); }
  await live(table(200, 260, { m: (i) => m(i % 200) })); await see("live: longer than the backtest");
  await live("a,b\n1,2\n", "bad.csv"); await tick(); look("live: unreadable", texts(p));

  // files the sheet judges in other ways
  for (const [name, text] of [["one.csv", "12"], ["same.csv", rows(40, () => 5)], ["wins.csv", rows(60, (i) => (i % 20 ? -1 : 50))], ["lost.csv", rows(60, (i) => (i % 2 ? 5 : -7))], ["baht.csv", table(0, 90, { m: swing(5, 0.4, 0.5), code: "THB", q: (i) => 1 + (i % 5) })], ["rare.csv", rows(200, (i) => (i % 20 === 19 ? -600 - i : 100 + (i % 7)))], ["two.csv", table(0, 120, { m: swing(9, 0.4, 0.5), sym: (i) => (i % 3 ? "ESH1" : "YM1!") })], ["strong.csv", rows(300, (i) => (i % 3 ? 50 : -20))]]) { await p.open(text, name); await see(name); await words(name); }
  p.app.load(lucky("stocks"), { name: "rose" }); await see("the market rose"); await words("the market rose"); { const b = $("input[type=checkbox]"); b.checked = true; b.fire("change"); } await see("without the market"); await words("without the market");
  p.app.load(lucky("basket"), { name: "basket" }); await see("many at once"); await words("many at once");
  const R = random(5), DAY = 864e5, few = Array.from({ length: 12 }, (_, w) => Array.from({ length: 8 }, (_, k) => { const v = 1 + 6 * (R() - 0.5); return { entry: w * 30 * DAY, exit: (w * 30 + 20) * DAY, in: 100, out: 100 + v, dir: 1, qty: 1, pnl: v, sym: `S${k}` }; })).flat();
  p.app.load({ source: "other", currency: "USD", warnings: [], capital: null, trades: few }, { name: "stretches" }); await see("twelve stretches"); await words("twelve stretches");
  // lists that TradingView wrote in Chinese: the backtest, and what came after it
  const g = swing(7, 0.38, 0.6);
  await p.open(CHINESE(0, 200, g), "策略测试器_交易清单.csv"); await see("a Chinese list"); await words("a Chinese list"); type("#ks-tries-n", 12); await live(CHINESE(200, 40, g)); await see("a Chinese list, live"); await words("a Chinese list, live");
  await p.open(CHINESE(0, 150, g, true), "grown.csv"); type("#ks-tries-n", 5); await see("grown"); type("#ks-most", 20); await words("grown"); drag("cost", 0.4); await see("grown, cost"); drag("cost", 0);
  await live(table(200, 40, { m: g, q: () => 50 })); await see("grown, live: which account"); await words("grown, live: which account"); type("#ks-live-account", 5000, "change"); await see("grown, live: 5000");
  // marked by the file
  await p.open(table(0, 120, { m: swing(11, 0.4, 0.5), more: ",Sample type", cell: (i) => (i < 80 ? ",InSample" : ",OutOfSample") }), "marked.csv"); await see("marked"); press(/out-of-sample/); await see("marked, hidden"); press(/^Show the/); await see("marked, shown"); await words("marked, shown"); await narrow("marked, shown");
  await p.open("a,b\n1,2\n", "bad.csv"); await tick(); look("unreadable", texts(p));

  // the example as a file of one's own: its live years pass the watch line
  await p.open(EX, "own.csv"); press(/only version/); await live(NEXT); await see("past the watch line"); await words("past the watch line"); await narrow("past the watch line");
  await p.open(good, "mine.csv"); await live(table(200, 60, { m, q: () => 2, at: 30 })); await see("two sizes at once");
  await p.open(table(0, 300, { m }), "faded.csv"); press(/^Hide my last third/); press(/^Show the last/); await see("crossed in the hidden part"); await words("crossed in the hidden part");
  await p.open(table(0, 120, { m: (i) => (i < 80 ? (i % 2 ? 0.3 : -0.5) : 0.9) }), "faded.csv"); press(/^Hide my last third/); await see("hidden, nothing left"); await words("hidden, nothing left"); press(/^Back to/); await see("back to all");
  await p.open(rows(120, (i) => (i % 3 ? 50 : -60)), "undated.csv"); press(/^Hide my last third/); await see("hidden, without dates"); type("#ks-tries-n", 9000); press(/^Show the last/); await see("shown, dead"); await words("shown, dead");
  // eight markets, a comma that could be either, lists whose costs or columns are a guess, and a size that varies by design
  await p.open(table(0, 160, { m, sym: (i) => ["ES", "NQ", "YM", "CL", "GC", "SI", "ZB", "ZN"][i % 8] }), "eight.csv"); await see("eight markets");
  await p.open("Datum;P&L\n01.02.2024;1.250\n02.02.2024;-3.100\n03.02.2024;2.400", "euro.csv"); await see("a comma or a dot");
 
  const stop = Array.from({ length: 260 }, (_, i) => (0.006 + 0.004 * Math.sin(i / 11) ** 2) * (0.85 + 0.3 * R())), risked = (from, n, calm) => ["Open time,Close time,Quantity,Entry price,Exit price,Profit USD,Commission", ...Array.from({ length: n }, (_, k) => { const i = from + k, away = 100 * stop[i] * calm, q = 500 / away, v = (m(i) / 4) * away; return `${stamp(i, 10)},${stamp(i)},${q.toFixed(3)},100,${(100 + v).toFixed(5)},${(q * v).toFixed(2)},${1 + (i % 3)}`; })].join("\n");
  await p.open(risked(0, 200, 1), "risked.csv"); await see("costs as they stand"); await live(risked(200, 60, 0.55)); await see("a size by design");
  // a long file while it is read, words that the command line gives, and buttons that fail
  { const done = p.open(rows(1200, (i) => ((i * 7919) % 97) - 45), "long.csv"); await p.until(() => /1,200/.test(p.words(".ks-busy")), "reading"); await tick(); look("reading", [p.words(".ks-busy")]); await done; for (const w of p.seen.busy) checked(w, "what it is doing"); for (const one of ["Reading your trades...", "Drawing your trades again 2,000 times to find the kill line..."]) { assert.ok(read("app.mjs").includes(one.split(" 2,000")[0])); checked(one, "a slow computer or a large file"); } }
  p.app.load(EX, { name: "", tries: 100, lede: "Made as the best of 100 versions. Drag it until it dies." }); await see("from the command line"); await p.open("a,b\n1,2\n", "bad.csv"); await tick(); look("unreadable, no name", texts(p));
  const fails = async () => { throw new Error("no"); }, button = (re) => p.root.querySelectorAll("button").find((b) => re.test(b.words)), told = async (re, word) => { press(re); await p.until(() => new RegExp(word).test(p.root.querySelectorAll("button").map((b) => b.textContent).join()), word); await tick(); look(`the button: ${word}`, [button(re).textContent, p.root.querySelectorAll(".ks-sr").at(-1).textContent]); };
  await told(/^Share/, "Shared|已分享"); navigator.share = fails; await told(/^Share/, "Can't share|分享不了"); navigator.clipboard.writeText = fails; document.execCommand = () => false; await told(/^Copy/, "Can't copy|复制不了"); globalThis.Image = class { set src(v) { setTimeout(() => this.onerror(new Error("no"))); } }; p.app.set("tries", 3); await told(/^Save/, "Can't save|保存不了");
}

/** A curve and its prices as the files that people have. */
const csv = { returns: ({ c }) => `date,return\n${c.t.map((d, i) => `${iso(d)},${Math.expm1(c.g[i] - (c.g[i - 1] ?? 0)).toFixed(8)}`).join("\n")}\n`, equity: ({ c }) => `Date,Equity\n${c.t.map((d, i) => `${iso(d)},${(1e5 * Math.exp(c.g[i])).toFixed(2)}`).join("\n")}\n`, prices: ({ prices: q }, name = "Close") => `Date,${name}\n${q.t.map((d, i) => `${iso(d)},${(100 * Math.exp(q.g[i])).toFixed(6)}`).join("\n")}\n`,
  both: ({ c, prices: q }) => `Date,Strategy,Benchmark\n${c.t.map((d, i) => `${iso(d)},${Math.expm1(c.g[i] - (c.g[i - 1] ?? 0)).toFixed(8)},${Math.expm1(q.g[i + 1] - q.g[i]).toFixed(8)}`).join("\n")}\n`, every: ({ c }, k) => `date,equity\n${c.t.map((d, i) => [d, i]).filter(([, i]) => i % k === 0).map(([d, i]) => `${iso(d)},${(1e5 * Math.exp(c.g[i])).toFixed(2)}`).join("\n")}\n` };
/** The same for a file of returns or equity: its prices, its versions, its size, and every box that opens. */
async function tourOfMonths(p, look) {
  const { $, press, type, words } = hands(p, look), see = async (name) => { await p.until(() => !p.root.querySelector("[data-waits]"), `the numbers: ${name}`); await tick(); look(name, texts(p)); }, M = MONTHS;
  const price = async (text, name) => { const i = p.root.querySelectorAll("input[type=file]")[2], n = p.seen.events.length; i.files = [{ name, size: 10, arrayBuffer: async () => new TextEncoder().encode(text).buffer }]; i.fire("change"); await p.until(() => p.seen.events.slice(n).some((k) => k === "prices" || k === "error"), name); };
  const drag = (v) => { const n = $("#ks-months-range"); n.value = v; n.fire("input"); n.fire("change"); }, narrow = async (name) => { const chart = p.root.querySelectorAll(".ks-stage")[1].children[1]; chart.clientWidth = 340; type("#ks-months-tries", 12); await see(`${name}, as narrow as a phone`); chart.clientWidth = 600; };
  const opened = () => p.root.querySelectorAll("details").forEach((d) => { d.open = true; });

  // without prices: the box asks for them, and no version makes it green. The example is drawn first: on a busy machine a part of it would be missing in one of the two runs
  await p.settled(); await p.open(csv.returns(M.an_edge), "returns.csv"); await see("returns"); await words("returns"); opened(); press(/only version/); await see("returns, only version"); await words("returns, only version");
  for (const [n, k] of [[2, 1], [256, 3], [100, 1], [90000, 90000]]) { type("#ks-months-tries", n); type("#ks-months-ideas", k); await see(`returns, ${n} of ${k}`); await words(`returns, ${n} of ${k}`); }
  type("#ks-months-ideas", 1); for (const v of [0, 300, 700, 1000]) { drag(v); await see(`returns, dragged to ${v}`); }
  drag(300); await see("returns, back"); opened(); for (const most of [0.1, 5, 90]) { type("#ks-months-most", most); await tick(); look(`the most to lose: ${most}%`, texts(p)); } await words("returns, with a size"); await narrow("returns");
  // prices that are refused, one after the other, and then the right ones
  const P = M.an_edge.prices, short = { prices: { t: P.t.slice(900), g: P.g.slice(900) } }, hole = { prices: { t: P.t.filter((_, i) => i < 500 || i > 700), g: P.g.filter((_, i) => i < 500 || i > 700) } };
  for (const [name, text] of [["short.csv", csv.prices(short)], ["hole.csv", csv.prices(hole)], ...["words.csv", "empty.csv", "markets.csv", "profit.csv"].map((k) => [k, REFUSED[k][0]])]) { await price(text, name); await tick(); look(`prices refused: ${name}`, texts(p)); }
  await price(csv.prices(M.an_edge), "prices.csv"); await see("prices"); await words("prices"); opened(); type("#ks-months-tries", 1); await see("prices, one version"); await words("prices, one version"); drag(960); await see("prices, 7,000"); type("#ks-months-most", 3); await tick(); look("prices, a size", texts(p));
  await p.open(csv.returns(M.an_edge), "again.csv"); await price(csv.prices(M.an_edge, "Adj Close"), "adjusted.csv"); await see("prices, not counted"); await words("prices, not counted"); await narrow("prices");
  await price(csv.prices(M.other), "other.csv"); await see("another market's prices"); await words("another market's prices");
  // each kind of history: prices in the same file, the market itself, one that is short, prices that explain a part, and too little to tell
  await p.open(csv.both(M.often), "often.csv"); await see("prices in the same file"); await words("prices in the same file"); type("#ks-months-tries", 3); await see("prices in the same file, three"); await words("prices in the same file, three");
  for (const [name, kind] of [["itself", "equity"], ["short", "returns"], ["close", "equity"], ["half", "equity"], ["booked", "equity"], ["rare", "returns"], ["lost", "equity"], ["young", "returns"], ["paid", "returns"], ["doubles", "equity"], ["paid_weeks", "returns"], ["split", "returns"], ["even", "equity"]]) { await p.open(csv[kind](M[name]), `${name}.csv`); await see(name); await words(name); await price(csv.prices(M[name]), "prices.csv"); await see(`${name}, with prices`); await words(`${name}, with prices`); }
  for (const [name, k] of [["weeks", 5], ["months", 21]]) { await p.open(csv.every(M.half, k), `${name}.csv`); await see(name); await words(name); await price(csv.prices(M.half), "prices.csv"); await see(`${name}, with prices`); await words(`${name}, with prices`); }
  await p.open(csv.returns(M.half), "days.csv"); await price(csv.every({ c: M.half.prices }, 21), "monthly.csv"); await see("prices by the month"); await words("prices by the month");
  // several strategies in one file are a question, and each name is a button; what is no curve says so, on the sheet before
  const E = M.half.c, two = `date,momentum,live,\n${E.t.map((d, i) => `${iso(d)},${Math.exp(E.g[i])},${Math.exp(-E.g[i])},${Math.exp(E.g[i] / 2)}`).join("\n")}`;
  await p.open(`date,Share,动量\n${E.t.map((d, i) => `${iso(d)},${E.g[i] - (E.g[i - 1] ?? 0)},${(E.g[i - 1] ?? 0) - E.g[i]}`).join("\n")}`, "names.csv"); look("strategies called like our own words", texts(p));
  await p.open(two, "strategies.csv"); look("several strategies", texts(p)); press(/^momentum$/); await p.until(() => /strategies/.test(p.words(".ks-name")), "momentum"); await see("one of several"); await words("one of several");
  const twenty = `date,${Array.from({ length: 20 }, (_, k) => `S${k + 1}`).join()}\n${E.t.map((d, i) => `${iso(d)},${Array.from({ length: 20 }, (_, k) => Math.exp(E.g[i] / (k + 1))).join()}`).join("\n")}`;
  await p.open(twenty, "twenty.csv"); look("twenty strategies", texts(p)); $(".ks-err select").value = "S20"; press(/^Open this one$/); await p.until(() => /twenty/.test(p.words(".ks-name")), "S20"); await see("the last of twenty"); await words("the last of twenty");
  for (const [name, [text, how]] of Object.entries(REFUSED)) if (how === asCurve) { await p.open(text, name); await tick(); look(`refused: ${name}`, texts(p)); }
  await p.open(csv.returns({ c: { t: E.t, g: E.g.map((g, i) => g - (i > 900 ? 6 : 0)) } }), "ruined.csv"); await tick(); look("refused: 99% in one month", texts(p));
  // as the command line packs it, and a list of trades after it
  p.app.load({ ...M.an_edge.c, bench: null }, { name: "", prices: M.an_edge.prices, tries: 40, ideas: 2, most: 10 }); await see("from the command line"); await words("from the command line"); p.app.set("tries", 5); await see("set by the host page");
  await p.open(EX, "own.csv"); await p.settled(); await see("a list of trades after it"); await words("a list of trades after it");
}
const driven = async (t, options, how = tour) => { const p = browser(t, options), all = []; await how(p, (where, list) => all.push([where, list])); return all; };
/** The two runs, text by text: no English left, the same numbers, and what is copied fits in one post. */
function compared(en, cn) {
  assert.deepEqual(cn.map(([w]) => w), en.map(([w]) => w)); let n = 0;
  en.forEach(([where, list], i) => {
    const now = cn[i][1];
    if (where === "playing") return now.forEach((w) => assert.equal(english(w), null, `${where}: ${w}`)); // each run is caught at another moment
    assert.equal(now.length, list.length, where);
    list.forEach((w, k) => { n++; if (/copied$/.test(where) && /Give or take/.test(w) && !/上下浮动/.test(now[k])) w = w.replace(/ Give or take .*/, ""); same(w, now[k], where); assert.equal(now[k].includes("\u2060"), w.includes("\u2060"), "a minus sign stays with its number"); });
    if (/copied$/.test(where)) now.forEach((w, k) => assert.ok(postLength(w) <= 280, `${where}: ${postLength(w)}`));
  });
  return n;
}
/** Words in Latin letters that the page still shows in Chinese, each with a place: a word that stands alone gets past english(). */
const latin = (cn, own) => [...new Map(cn.flatMap(([where, list]) => list.flatMap((w) => (w.replace(NAMES, "|").replace(HOME, "|").match(/[A-Za-z][A-Za-z&’']+/g) ?? []).map((q) => [q, `${where}: ${w}`]))))].filter(([w]) => !own.split(" ").includes(w) && !/^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)$/.test(w));

test("the page says in Chinese what it says in English, with the same numbers", async (t) => {
  const en = await driven(t, { chinese }), cn = await driven(t, { chinese, language: "zh" }), n = compared(en, cn);
  // a word that stands alone gets past english(): what is left has to be a stamp, a month, a currency, a market, or a word of the files above
  assert.deepEqual(latin(cn, "ALIVE DEAD AUD USD EUR THB Profit PnL P&L commission ES YM NQ CL GC SI ZB ZN mine one same wins lost baht rare two strong rose basket stretches grown marked own faded undated eight euro risked"), []);
  assert.ok(n > 10000, `${n} texts were compared`);
  const all = cn.flatMap(([, list]) => list).join("\n"); for (const w of ["ALIVE（活着）", "IN DOUBT（存疑）", "DEAD（死了）", "ALIVE?（活着？）", "已越线", "落后", "实盘？", "表头不是英文。", "替我杀死它"]) assert.ok(all.includes(w), w);
});

test("the page over a file of returns or equity says in Chinese what it says in English, with the same numbers", async (t) => {
  const en = await driven(t, { chinese }, tourOfMonths), cn = await driven(t, { chinese, language: "zh" }, tourOfMonths), n = compared(en, cn);
  // the columns and the files above keep their names, on a button too
  assert.deepEqual(latin(cn, "ALIVE DEAD AUD USD Close Strategy Benchmark SPY close QQQ note date equity return returns again often itself short half booked rare lost young weeks months days monthly paid doubles paid_weeks strategies names momentum carry live Share own cum split even twenty S1 S2 S3 S4 S5 S6 S7 S8 S9 S10 S11 S12 S13 S14 S15 S16 S17 S18 S19 S20"), []);
  assert.ok(n > 10000, `${n} texts were compared`);
  const at = (where, list = cn) => list.find(([w]) => w === where)[1].join("\n"), says = (where, ...what) => { for (const w of what) assert.ok(at(where).includes(w), `${where}: ${w}`); };
  says("returns", "IN DOUBT（存疑）", "这个文件是收益率，不是交易清单。一天不等于一笔交易，所以这张表按月来数。", "请加上它所做品种的价格", "添加它的价格"); says("prices, not counted", "ALIVE?（活着？）", "换一份价格"); says("prices", "“prices.csv”里的“Close”这一列"); says("prices in the same file", "同一个文件里的“Benchmark”这一列"); says("from the command line", "价格文件里的");
  says("lost", "DEAD（死了）"); says("months", "这里以月为单位。"); says("split, with prices", "很像拆股或合股。", "如果那些都是拆股或合股，这段时间市场其实涨了", "去掉看起来像拆股或合股的那部分之后，这段时间市场涨了"); says("even, with prices", "不算市场本身的涨跌，它的 174 个月里只有 0 个月亏损，而检验需要 5 个月。", "这么少，很少见。"); says("twenty strategies", "打开这一个"); says("weeks", "一周不等于一笔交易"); says("strategies called like our own words", "“Share, 动量”", "\nShare\n动量"); says("several strategies", "文件里有 3 个策略：“momentum, live, 没有列名”。请选一个。", "\nmomentum\nlive\n没有列名"); says("prices refused: hole.csv", "这一段没有价格。请提供覆盖整段时间的价格。"); assert.match(at("another market's prices"), /这些价格能解释它每日涨跌的 \d+%，而至少要 40%。/); assert.match(at("a list of trades after it"), /168 笔交易。/);
});

/* ---------- 4: the switch, the picture, the copied text ---------- */

test("the switch: the browser's choice, one press each way, and nothing changes for a host page that doesn't ask", async (t) => {
  assert.deepEqual(["zh", "zh-CN", "zh-SG", "zh-Hans", "zh-Hans-HK", "ZH-cn"].map(firstLanguage), Array(6).fill("zh")); assert.deepEqual(["zh-TW", "zh-HK", "zh-Hant", "zh-Hant-CN", "zh-MO", "en-US", "th", "", undefined].map((q) => firstLanguage(q ?? "")), Array(9).fill("en"));
  const host = browser(t), plain = texts(host); assert.equal(host.root.querySelector(".ks-tongue"), null); assert.equal(host.root.getAttribute("lang"), null); host.app.destroy();
  assert.throws(() => browser(t, { language: "zh" }), /zh\.mjs/);
  for (const [asked, on] of [["zh-CN", true], ["zh-TW", false], ["de-DE", false]]) {
    const p = browser(t, { language: null, chinese }, [asked, "en-US"]), bar = p.root.querySelector(".ks-tongue"), [cn, en] = bar.querySelectorAll("button"), note = p.root.querySelector(".ks-machine"); await p.settled();
    const state = (zhOn) => { assert.equal(p.root.getAttribute("lang"), zhOn ? "zh-CN" : "en"); assert.deepEqual([cn.getAttribute("aria-pressed"), en.getAttribute("aria-pressed"), note.hidden], [String(zhOn), String(!zhOn), !zhOn]); };
    state(on); assert.match(note.textContent, /机器翻译.*没有母语者检查过/); assert.match(note.querySelector("a").getAttribute("href"), /^https:\/\/github\.com\/srarr\/proea-indicators\/issues/);
    const turn = async (b) => { b.click(); await new Promise((r) => setTimeout(r, 110)); await p.settled(); };
    await turn(en); state(false); const first = texts(p); if (on === false) assert.deepEqual(first.slice(0, 5), plain.slice(0, 5));
    await turn(cn); state(true); const there = texts(p); there.forEach((w) => assert.equal(english(w), null, w)); assert.equal(p.seen.events.at(-1), "language");
    p.button(/^复制结果/).click(); await p.until(() => p.seen.copied.length, "copy"); await new Promise((r) => setTimeout(r)); assert.ok(p.button(/^已复制/)); assert.match(p.seen.copied[0], /^Kill Sheet：AUD\/USD 布林带回归/);
    await turn(en); state(false); assert.deepEqual(texts(p).map((w) => (w === "Copied" ? "Copy the result" : w)).filter((w) => w !== "Copied."), first, "back in English, letter for letter"); await new Promise((r) => setTimeout(r, 1900)); assert.ok(p.button(/^Copy the result/), "the button goes back to its own word");
    p.app.destroy(); assert.equal(p.root.getAttribute("lang"), null);
  }
});

test("a page without an example: nothing to press before a file is open, and what it says then is Chinese too", async (t) => {
  for (const language of ["en", "zh"]) {
    const p = browser(t, { example: null, chinese, language }); await tick(); const first = texts(p), shown = () => p.root.querySelectorAll("button").filter((b) => { let n = b; while (n && !n.hidden) n = n.parentNode; return !n && b.lang === undefined && !b.getAttribute("lang"); }).map((b) => b.textContent); assert.deepEqual(shown(), [language === "en" ? "Open your trades" : zh("Open your trades")]);
    if (language === "zh") first.forEach((w) => assert.equal(english(w), null, w)); else assert.ok(first.some((w) => /A backtest is a trading rule tried on past prices\. Open your own list of trades\.$/.test(w)));
    await p.open(EX, "own.csv"); await p.settled(); assert.ok(shown().length > 4); p.app.destroy();
  }
});

test("the switch while a curve is on the page: its chart, its boxes and what is read aloud turn too, and back again letter for letter", async (t) => {
  for (const [name, given] of [["an_edge", true], ["half", false]]) {
    const p = browser(t, { language: "en", chinese }), { $, press, type } = hands(p, () => {}), [cn, en] = p.root.querySelector(".ks-tongue").querySelectorAll("button"), wait = async () => { await new Promise((r) => setTimeout(r, 160)); await tick(); };
    await p.settled(); await p.open(csv.returns(MONTHS[name]), "returns.csv"); if (given) { const i = p.root.querySelectorAll("input[type=file]")[2]; i.files = [{ name: "prices.csv", size: 10, arrayBuffer: async () => new TextEncoder().encode(csv.prices(MONTHS[name])).buffer }]; i.fire("change"); await p.until(() => p.seen.events.includes("prices"), "prices"); }
    type("#ks-months-tries", 12); await wait(); type("#ks-months-most", 5); p.root.querySelectorAll("details").forEach((d) => { d.open = true; }); await wait();
    const stage = p.root.querySelectorAll(".ks-stage")[1], drawn = () => { const list = texts({ root: stage }); assert.ok(list.length > 5); return list; }, first = texts(p), label = drawn(); assert.ok(label.some((w) => /^The account at the end of each of 116 months: /.test(w))); assert.ok(label.includes("This backtest, at each month's end"));
    cn.click(); await wait(); const there = texts(p); there.forEach((w) => assert.equal(english(w), null, w)); assert.deepEqual(latin([["there", there]], "ALIVE DEAD USD Close returns"), []); assert.equal(drawn().length, label.length); assert.ok(drawn().some((w) => /^116 个月里，每个月末的账户：/.test(w))); assert.ok(drawn().includes("这个回测，每个月末")); assert.equal(drawn().includes("它做的品种"), given);
    // what is pressed and typed in Chinese is told in Chinese, once, and never kept as the English
    type("#ks-months-tries", 40); await wait(); const told = p.root.querySelectorAll("p").find((n) => n.className === "ks-sr" && n.getAttribute("aria-live")).textContent; assert.match(told, given ? /^ALIVE（活着）|^IN DOUBT（存疑）|^DEAD（死了）/ : /^IN DOUBT（存疑）/); assert.equal(english(told), null); type("#ks-months-tries", 12); await wait();
    en.click(); await wait(); assert.deepEqual(drawn(), label); const back = texts(p); back.forEach((w) => assert.doesNotMatch(w, /[\u4e00-\u9fff]/, w)); assert.deepEqual(back, first);
    p.app.destroy();
  }
});

test("the list of trades that was open before a curve stays away: through the switch, a new width and a late file of live trades", async (t) => {
  const p = browser(t, { language: "en", chinese }), [cn, en] = p.root.querySelector(".ks-tongue").querySelectorAll("button"), live = p.root.querySelectorAll("input[type=file]")[1], share = p.root.querySelector(".ks-share"), theirs = [".ks-todo", ".ks-grid", ".ks-kills", ".ks-panels"].map((k) => p.root.querySelector(k)), wait = () => new Promise((r) => setTimeout(r, 160)), pins = [];
  await p.settled(); p.button(/^Show the next five years$/).click(); await p.settled(); await p.open(csv.returns(MONTHS.half), "returns.csv"); await wait();
  const away = (when) => theirs.forEach((n) => assert.ok(n.hidden, `${n.className} is back: ${when}`)); away("opened"); for (const b of [cn, en, cn, en]) { b.click(); await wait(); away(b.textContent); } // it had its next years on the chart, and they are gone
  p.root.style.setProperty = (k, v) => pins.push(k); for (const f of p.seen.sized) f(); assert.deepEqual(pins, ["--pin"], "only the chart that is seen says how high it is");
  const box = share.parentNode, told = p.seen.events.length; assert.ok(live.hidden); live.files = [{ name: "live.csv", size: 10, arrayBuffer: async () => new TextEncoder().encode(NEXT).buffer }]; live.fire("change"); await wait(); away("live trades"); assert.equal(share.parentNode, box); assert.equal(p.seen.events.length, told);
  await p.open(EX, "mine.csv"); await p.settled(); theirs.forEach((n) => assert.ok(!n.hidden, n.className)); assert.ok(!live.hidden); assert.match(p.words(".ks-todo"), /^What now\? First count your versions/);
});

test("the picture in Chinese: its own fonts, no text over its room, and the English one stays as it was", () => {
  const s = killSheet(parseTrades(EX), { tries: 100 }), q = liveOf(s, parseTrades(NEXT)), late = { ...q, lead: "The next 68, never seen before", how: "never seen before" }, about = { name: EXAMPLE.name, home: "github.com/srarr/proea-indicators" }, card = { say: zh, lang: "zh-CN" };
  const curves = Object.entries(MONTHS).flatMap(([name, { c, prices }]) => [[false, 1, true], [true, 100, true], [true, 1, false], [true, 9999, true]].map(([given, tries, counted]) => { const q = curveSheet(c, { ...(given ? { prices } : {}), tries, ideas: Math.min(tries, 7), paths: 200 }); return [q, { counted, name: `${name}.csv`, curve: curveCard(q, { counted }) }]; }));
  const HAN = /[\u2e80-\u9fff\uff01-\uff60]/, width = (w, size) => [...w].reduce((t, ch) => t + (HAN.test(ch) ? 1 : /[A-Z0-9%@]/.test(ch) ? 0.7 : /[ .,:·/]/.test(ch) ? 0.35 : 0.6), 0) * size;
  for (const [sheet, more] of [[s, {}], [s, { reveal: late }], [s, { live: q }], [s, { live: { ...q, ask: "size" } }], [s, { counted: false }], [s, { cost: 3, market: 5000 }], [killSheet(parseTrades(EX)), { counted: false, name: "黄金四小时突破策略".repeat(9) }], [judged(s, { tries: 9999, ideas: 800 }), { reveal: late }], [killSheet(parseTrades(rows(60, (i) => (i % 2 ? 5 : -7)))), {}], [{ ...s, tries: null, luck: { ...s.luck, p: null, why: "flat" } }, {}], ...curves]) for (const dark of [true, false]) {
    const en = cardSvg(sheet, { ...about, ...more, dark }), cn = cardSvg(sheet, { ...about, ...more, dark, ...card }), all = [...cn.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"([^>]*)>([^<]*)</g)];
    assert.equal(cardSvg(sheet, { ...about, ...more, dark, say: (w) => w }), en); assert.doesNotMatch(en, /PingFang|lang=/); assert.match(cn, /lang="zh-CN" font-family="[^"]*'PingFang SC'[^"]*'Microsoft YaHei'[^"]*'Noto Sans CJK SC'/);
    if (more.curve) { for (const [, , , , , words] of all) assert.equal(english(words.replace(/&amp;/g, "&").replace(about.home, "|")), null, words); assert.ok(all.some(([, , , , , words]) => /个月/.test(words))); assert.ok(!all.some(([, , , , , words]) => /笔/.test(words)), more.name); }
    const stampLeft = Number(/<rect x="([\d.]+)" y="34"/.exec(cn)[1]);
    for (const [, x, y, size, rest, words] of all) { const w = width(words, +size) + (/letter-spacing="2"/.test(rest) ? 2 * words.length : 0), left = /"end"/.test(rest) ? x - w : /"middle"/.test(rest) ? x - w / 2 : +x, right = left + w; assert.ok(left >= 8 && right <= 1196, `${words}: ${left.toFixed()} to ${right.toFixed()}`); if (/"middle"/.test(rest)) assert.ok(left > stampLeft && right < 1152, `the stamp: ${words}`); if (y === "62") assert.ok(right < stampLeft, `the name runs into the stamp: ${words}`); }
  }
});

test("the copied text stays one post with its link, whatever the file is called", () => {
  const s = killSheet(parseTrades(EX), { tries: 9999, ideas: 800 }), one = killSheet(parseTrades(EX)), home = "github.com/srarr/proea-indicators", late = { ...liveOf(s, parseTrades(NEXT)), lead: "The next 68, never seen before" }, hundred = killSheet(parseTrades(EX), { tries: 100 });
  const bad = liveOf(hundred, { trades: Array.from({ length: 40 }, () => ({ pnl: -4000, exit: null })) }, hundred.line, { size: 1 });
  let e = 1e4; const grown = Array.from({ length: 240 }, (_, i) => { const p = e * (0.005 + [0.03, -0.02, 0.02, -0.03, -0.01, 0.01, 0.025, -0.025][(i * 5 + (i >> 3)) % 8]), q = e / 100; e += p; return [["Exit long", 1, 100 + p / q], ["Entry long", 0, 100]].map(([type, k, price]) => `${i + 1},${type},${stamp(2 * i + k).slice(0, 16)},x,${price.toFixed(6)},${q.toFixed(4)},${p.toFixed(2)},1,${(e - 1e4).toFixed(2)},${((e - 1e4) / 100).toFixed(4)}`).join("\n"); });
  const grow = killSheet(parseTrades(["Trade #,Type,Date and time,Signal,Price USD,Position size (qty),Net P&L USD,Net P&L %,Cumulative P&L USD,Cumulative P&L %", ...grown].join("\n")), { tries: 100 }), lag = liveOf(grow, { trades: Array.from({ length: 40 }, (_, i) => ({ pnl: i % 2 ? 20 : -180, exit: null })) }, grow.line, { size: 1, account: 1e4 }), seen = new Set();
  assert.ok(grow.compounding && !lag.crossed);
  for (const q of [s, one, hundred, grow]) for (const o of [{}, { counted: false }, { reveal: late }, { market: 5000 }, { live: bad }, { live: bad, reveal: late }, { live: lag }, { live: lag, reveal: { ...lag, lead: "The last 1,666, hidden until now" } }]) for (const name of ["", EXAMPLE.name, "x".repeat(300), "黄金策略".repeat(60)]) {
    const words = share(shareText(q, { name, home, ...o }), name), body = words.slice(0, -home.length - 2); assert.ok(postLength(body) + 2 + 23 <= 280, `${postLength(body)}: ${words}`); assert.ok(words.endsWith(`\n\n${home}`) && words.startsWith("Kill Sheet")); assert.equal(english(body), null, words); assert.doesNotMatch(body, /undefined|\n\n|：…/); seen.add(body.split("\n")[0] === "Kill Sheet" && name ? "no name" : "name");
  }
  assert.equal(seen.has("name"), true);
  for (const [kind, { c, prices }] of Object.entries(MONTHS)) for (const given of [true, false]) for (const [tries, ideas] of [[1, 1], [100, 3], [99999, 877]]) for (const counted of [true, false]) { const q = curveSheet(c, { ...(given ? { prices } : {}), tries, ideas, paths: 200 }); for (const name of ["", "returns.csv", "x".repeat(300), "黄金策略".repeat(60)]) {
    const words = share(curveShare(q, { name, home, counted }), name), body = words.slice(0, -home.length - 2); assert.ok(postLength(body) + 2 + 23 <= 280, `${kind}: ${postLength(body)}: ${words}`); assert.ok(words.endsWith(`\n\n${home}`) && words.startsWith("Kill Sheet")); assert.equal(english(body), null, words); assert.doesNotMatch(body, /undefined|\n\n|：…|笔/); assert.match(body, /个月/);
  } }
  // no post over months came near that length, so one is made too long: what to expect goes, and the months stay
  const long = share(`Kill Sheet\nIN DOUBT. ${"The market rose 774% in that time, and this is the market itself. ".repeat(5).trim()}\nExpect about 0.51% of the account a month, not 1.94% of the account. Give or take 0.37% of the account.\n116 months, +826%.`); assert.doesNotMatch(long, /预期|上下浮动/); assert.match(long, /\n116 个月，\+826%。$/);
  const three = killSheet(parseTrades(EX), { tries: 3 }), gone = liveOf(three, { trades: Array.from({ length: 40 }, () => ({ pnl: -4000, exit: null })) }, three.line, { size: 1 }); assert.ok(gone.crossed);
  const tight = shareText({ ...three, trades: 123456789, net: -1e12 }, { live: { ...gone, trades: 123456, net: -123456789012, crossed: 123456 } }); assert.match(tight, /It crossed the kill line\./); checked(tight, "a post with no room to spare");
});

test("words from the file stay whole: full stops, line breaks, and names that look like our own sentences", () => {
  const names = ["v2. Final", "Comm. USD", "n. a.", "Net Prof. USD\n(after fees)", "P. & L.", "Dead on arrival.", "It made no profit. Leave it", "a · 5 trades", "100 trades, 1 Jan 2020 to 2 Jan 2021", "ALIVE", "$1 $& ${n}", "1 time in 5", "黄金。第二版"];
  // the name of a file: all of it, on the page and in the picture
  for (const name of names) {
    assert.equal(zh(` · ${name} · 168 trades, 2 Jan 1990 to 3 Jan 2000`), ` · ${name} · 168 笔交易，2 Jan 1990 至 3 Jan 2000`); assert.equal(zh(` · ${name} · 1 trade`), ` · ${name} · 1 笔交易`);
    assert.equal(zh(`The file is empty. The sheet below is still ${name}.`), `文件是空的。下面仍然是“${name}”。`); assert.equal(zh(`KILL SHEET  ·  ${name}`), `KILL SHEET  ·  ${name}`); assert.equal(zh(`Kill Sheet: ${name}`), `Kill Sheet：${name}`);
  }
  // a cell or a column at the end of a sentence, with more sentences behind it
  for (const w of names.filter((q) => !/^(?:Dead|It made)/.test(q))) for (const [after, then] of [["", ""], [" Export the whole list.", "请导出完整的清单。"], [" The sheet below is still our example.", "下面仍然是我们的示例。"], [" 3 open trades left out.", "去掉了 3 笔未平仓交易。"]]) {
    assert.equal(zh(`The first row says: ${w}.${after}`), `第一行写着：“${w}”。${then}`); assert.equal(zh(`About the file: 2 totals left out: ${w}.${after}`), `关于这个文件：去掉了 2 个合计：“${w}”。${then}`);
    assert.equal(zh(`The columns ${w} and Loss are both filled in one row.${after}`), `同一行里，“${w}”和“Loss”两列都有数字。${then}`);
  }
  assert.equal(zh("The file is empty. Comm. USD and Swap were taken off, $12 in all, because this platform writes Profit before costs."), "文件是空的。扣掉了“Comm. USD、Swap”，合计 $12，因为这个平台写的“Profit”还没扣成本。");
  // through the reader itself: a cell without a number, and a line under the list
  const told = (text) => { try { return parseTrades(text).warnings.join(" "); } catch (e) { return e.message; } };
  assert.match(zh(told('Trade,Profit\n1,"n. a.\nsee note"\n2,x')), /它的第一格写着：“n\. a\.\nsee note”。$/); assert.match(zh(told("Date,Profit\n2024-01-01,5\n2024-01-02,-3\n2024-01-03,4\nGrand. sum,6\n")), /下方的 1 行：“Grand\. sum”。/);
  // markets: one that is called like a button, one that is a number, one with "and" in its name
  assert.equal(zh("Share (40)"), "Share (40)"); assert.equal(zh("luck (7)"), "luck (7)"); assert.equal(zh("The file holds 40 Gold and Silver and 20 600519 trades. All were taken as one strategy."), "这个文件里有 Gold and Silver（40 笔）、600519（20 笔）。全部当作一个策略。");
});

test("the stamp stays on one line: Chinese undoes only the balanced lines of English, never a nowrap", () => {
  const rules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, on, what]) => [on.trim(), what]), even = rules.filter(([, what]) => /text-wrap:(?:balance|pretty)/.test(what)).map(([on]) => on);
  const [[on]] = rules.filter(([, what]) => /text-wrap:wrap/.test(what)); assert.deepEqual(/:is\((.*)\)$/.exec(on)?.[1].split(",").sort(), even.sort()); // text-wrap also turns white-space:nowrap off
});

test("no row turns a number round, loses its not, or says more than the English", () => {
  let n = 0;
  for (const [en, cn] of SAYS) {
    // "{n} times in {n2}" is 每 {n2} 次有 {n} 次: the whole stands before the part
    for (const [, part, more, all] of en.matchAll(/\{(n\d*)\}(?: to \{(n\d*)\})?(?: times?| healthy strategy)? in \{(n\d*)\}/g)) { n++; const at = [`{${all}} `, `{${part}}`, more && `{${more}}`].filter(Boolean).map((q) => cn.indexOf(q)); assert.ok(at[0] >= 0 && at.every((q, i) => !i || q > at[i - 1]), `turned round: ${en}\n  ${cn}`); assert.match(cn.slice(0, at[0]), /每 $|一个 $/, `${en}\n  ${cn}`); }
    if (/\b(?:no|not|never|nothing|none|hardly|without)\b|n't\b/i.test(en) && !/^Without its \{n\} best trade\(s\) it made/.test(en)) assert.match(cn, /[不没无未别]/, `its not is lost: ${en}\n  ${cn}`);
    // it works only where the English says that it works or worked, and nothing is proved, safe or advised
    assert.equal(/有效/.test(cn), /\bwork(?:s|ed)?\b/.test(en), `${en}\n  ${cn}`); assert.doesNotMatch(cn, /证明|可靠|安全|推荐|值得|能赚钱|用不到/, `${en}\n  ${cn}`); if (/保证/.test(cn)) assert.match(cn, /不是保证/);
  }
  assert.ok(n > 12, `${n} odds`);
  // one word for one thing, on the page and on the front page in Chinese
  const front = readFileSync(new URL("../docs/readme/README.zh-CN.md", import.meta.url), "utf8"); for (const [what, text] of [["zh.mjs", SAYS.map(([, cn]) => cn).join("\n")], ["README.zh-CN.md", front]]) assert.doesNotMatch(text, /赢利|佣金|止损线/, what);
  for (const [p, cn] of [[0.999, "几乎每次"], [0.76, "每 100 次有 76 次"], [0.05, "每 20 次有 1 次"], [0.004, "每 250 次有 1 次"], [1e-9, "一百万次以上才有 1 次"]]) assert.equal(zh(`Luck alone usually does this well: ${chanceWords(p)}.`), `光靠运气，通常就能做到这么好：${cn}。`);
  assert.equal(zh("If the edge turned against you by as much, it would catch it less than 1 time in 100."), "如果优势变成同样大的劣势，这条线每 100 次不到 1 次能抓到。");
  assert.equal(zh("At live trade 31 it passed its kill line."), "到实盘第 31 笔，它越过了停用线。"); assert.equal(zh("At hidden trade 31 it passed its kill line."), "到隐藏部分的第 31 笔，它越过了停用线。");
  assert.match(zh("too few wins to test"), /盈利/); assert.match(zh("too few losses to test"), /亏损/); assert.match(zh("What fits is less than 1% of the size in this file. Expect about $2 a trade."), /合适的仓位小于这个文件里的 1%/);
});

test("a sentence that isn't there stays English, and what we wrote is never read as English again", () => {
  assert.equal(zh("Nobody wrote this one yet. Switch it off."), "Nobody wrote this one yet. 停掉它。"); assert.equal(zh("My gold strategy"), "My gold strategy");
  for (const [, cn] of SAYS) if (!/\{/.test(cn) && /[\u4e00-\u9fff]/.test(cn)) assert.equal(zh(cn), cn);
  assert.equal(zh("  "), "  "); assert.equal(zh("−\u2060$16,418"), "−\u2060$16,418");
});

test("no row of zh.mjs has gone stale: each one was needed by a test above", () => {
  assert.deepEqual(SAYS.map(([en]) => en).filter((en) => !used.has(en)), [], "take these out, or drive the state that says them");
  assert.equal(new Set(SAYS.map(([en]) => en)).size, SAYS.length, "a sentence stands twice");
  for (const [en, cn] of SAYS) { const holes = (w) => (w.match(/\{\w+\}/g) ?? []).sort().join(); assert.equal(holes(cn), holes(en), en); assert.doesNotMatch(cn, /稳赚|保证盈利|必赚|包赚/); if (/[\u4e00-\u9fff]/.test(cn)) assert.doesNotMatch(cn, /[\u4e00-\u9fff][,;:?!]/, `half-width marks: ${cn}`); }
});
