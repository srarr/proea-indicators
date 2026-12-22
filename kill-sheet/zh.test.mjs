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
import { judged, killSheet, liveOf, random, vitals } from "./kill-sheet.mjs";
import { CASES, trades } from "./markets.mjs";
import { parseTrades } from "./reader.mjs";
import { browser } from "./stand-in.mjs";
import { adviceWords, catchWords, chanceWords, expectWords, killLines, limitWords, lineWords, liveWords, moneyWords, nowWords, postLength, rareWords, ratesWords, revealWords, shareText, slowWords, stampWords, strictWords, turnedWords, versionsWords, whyWords } from "./words.mjs";
import { SAYS, chinese, firstLanguage, share, used, zh } from "./zh.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), EX = read("example/aud-usd-best-of-100.csv"), NEXT = read("example/aud-usd-the-next-five-years.csv");
const SHOWN = ["reader.mjs", "kill-sheet.mjs", "words.mjs", "card.mjs", "app.mjs", "returns.mjs", "returns-page.mjs"]; // the modules whose words land on the page

/* ---------- what counts as Chinese ---------- */

/** Names that stay as they are, and may stand beside another English word. */
const NAMES = /Kill Sheet|KILL SHEET|IN DOUBT|Net P&L|Net profit|TradingView|TradeStation|MetaTrader|CSV|XLSX/g;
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
  /^(?:date and time|size qty|stake amount|(?:entry|exit) bar|contract name|(?:entered|exited) at|(?:entry|exit) time|no picture)$/, /^take that off with the cost slider$/];

test("every sentence in the sources has a Chinese one", () => {
  const forms = (en) => { const m = /\(([^()]*\|[^()]*|s)\)/.exec(en); return m ? (m[1] === "s" ? ["", "s"] : m[1].split("|")).flatMap((w) => forms(en.slice(0, m.index) + w + en.slice(m.index + m[0].length))) : [en]; };
  const have = SAYS.flatMap(([en]) => forms(en)).join("\n").replace(/\{\w+\}/g, "\0"), missing = [];
  // what a hole of zh.mjs holds is said by the functions behind it, which the next tests ask
  const holes = /^(?:almost every time|(?:less than )?1 time in(?: over a million| 100)?|% of the account|times in 100|(?:more than|over) 10,000|less than 1%|the other|the (?:last|day)|(?:ahead of|behind)|separate stretch(?:es)?|losing trades|winning trades|other symbols|trades and)$/;
  const parts = [...SHOWN.flatMap((f) => literals(read(f)).map((q) => ({ ...q, f }))), { f: "build.mjs", line: 0, parts: Object.values(EXAMPLE).filter((q) => typeof q === "string" && q !== EXAMPLE.name) }];
  for (const { f, line, parts: list } of parts) for (const part of list) {
    if (typeof part !== "string" || !talks(part) || NOT_SHOWN.some((re) => re.test(part))) continue;
    for (const one of part.split(/(?<=[.?!])\s+/)) { const t = one.trim().replace(/^\$\d/, "").replace(/\$\d/g, "\0").replace(/(?:about )?1 time in \d+/g, "\0").replace(/\d[\d,]*/g, "\0").replace(/^[.,:;)%]\s*|\s*[.(,:]$/g, ""); if (talks(one) && english(zh(one)) && !holes.test(one.trim()) && !have.replace(/\d[\d,]*/g, "\0").includes(t)) missing.push(`${f}:${line}  ${one.trim()}`); }
  }
  assert.deepEqual(missing, [], "add these to SAYS in zh.mjs, or to NOT_SHOWN here when no reader sees them");
});

/** The ways a piece of code in a hole can come out, as far as its own words go. A null is a value that only the run knows. */
function outcomes(code) {
  code = code.trim(); let depth = 0, quote = null, ask = -1, other = -1, deep = 0;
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
  const many = /^(?:count|plural)\(.*, ("[^"]*")(?:, ("[^"]*"))?\)$/.exec(code);
  if (many) { const [one, more = `${one}s`] = many.slice(1).filter(Boolean).map((q) => JSON.parse(q)); return [`1 ${one}`, `7 ${more}`]; }
  const all = literals(code), only = all.at(0);
  return only && only.at === 0 && all.length === (code[0] === "`" ? all.length : 1) && /["`]$/.test(code) && closes(code) ? expand(only.parts) : [null];
}
const closes = (code) => literals(`${code};"end"`).at(-1).parts[0] === "end" && !/^(["`])[\s\S]*?\1\s*[^\s]/.test(code.replace(/\$\{[^}]*\}/g, "")), literalsClose = (code) => { let d = 0; for (let i = 0; i < code.length - 1; i++) { if (code[i] === "(") d++; else if (code[i] === ")" && !--d) return false; } return true; };
const expand = (parts) => parts.reduce((list, p) => list.flatMap((head) => (typeof p === "string" ? [[...head, p]] : outcomes(p.code).map((q) => [...head, ...(Array.isArray(q) ? q : [q])]))), [[]]);

test("each message of the reader and of the engine is there whole, whatever stands in its holes", () => {
  let n = 0; const missing = [];
  for (const f of ["reader.mjs", "kill-sheet.mjs"]) {
    const all = literals(read(f)), lines = all.filter((q) => talks(q.parts.filter((p) => typeof p === "string").join(" ")) && !NOT_SHOWN.some((re) => re.test(q.parts[0])));
    // a hole can also take a piece of a sentence that stands elsewhere in the module: how the reader found a column
    const pieces = lines.filter((q) => /^[a-z]/.test(q.parts[0])).flatMap((q) => expand(q.parts)).map((q) => q.map((p) => p ?? "Zed").join(""));
    for (const how of pieces.filter((q) => /^(?:by|because) /.test(q))) checked(`The header isn't in English. The profit was read from the column Zed, ${how}.`, f);
    const whole = lines.filter((q) => /^[A-Z]/.test(q.parts[0] || "A") && /[.?]$/.test(q.parts.at(-1)));
    for (const { line, parts } of whole) for (const form of expand(parts)) {
      n++; const holes = form.filter((p) => p === null).length, fit = (fills) => { for (let k = 0; k < fills.length ** holes; k++) { let left = k; const en = form.map((p) => { if (p !== null) return p; const w = fills[left % fills.length]; left = Math.floor(left / fills.length); return w; }).join(""), cn = zh(en); if (!english(cn) && numbers(cn) === numbers(en)) return true; } return false; };
      if (!fit(["Zed", "12", "40 ES and 20 YM trades"]) && !fit(["Zed", "12", ...pieces])) missing.push(`${f}:${line}  ${form.map((p) => p ?? "…").join("")}`);
    }
  }
  assert.ok(n > 100, `${n} messages were found`); assert.deepEqual(missing, [], "add these to SAYS in zh.mjs");
});

/* ---------- 2: the words, over every state ---------- */

test("the words that the page and the command line share, over every state they know", () => {
  const list = (n, f) => parseTrades(Array.from({ length: n }, (_, i) => f(i)).join("\n")), ex = parseTrades(EX), rare = list(200, (i) => (i % 20 === 19 ? -600 - i : 100 + (i % 7)));
  const share0 = { ...killSheet(list(200, (i) => (i % 3 ? 50 : -60)), { capital: 10000, size: "account" }), currency: "USD" };
  const sheets = [killSheet(ex, { tries: 100 }), killSheet(ex), killSheet(ex, { tries: 9999, ideas: 800 }), killSheet(rare), killSheet(list(300, (i) => (i % 3 ? 50 : -20))), killSheet(list(20, (i) => (i % 3 ? 50 : -60))), killSheet(list(40, () => 5)), killSheet(list(60, (i) => (i % 20 ? -1 : 50))), killSheet(list(60, (i) => (i % 2 ? 5 : -7))), share0];
  for (const p of [0.999, 0.76, 0.3, 0.05, 0.004, 1e-5, 1e-9]) checked(`Luck alone does this well ${chanceWords(p)}.`, "odds");
  for (const s of sheets) {
    const { tries, ideas } = s.asked, v = vitals(s, { tries, ideas });
    for (const words of [...killLines(s), lineWords(s), lineWords(s, null), expectWords(s, s.line), rareWords(s), nowWords(v), `What luck makes in ${versionsWords(tries, ideas)}.`, ...(s.line ? [adviceWords(s, s.line), catchWords(s, s.line), ratesWords(s, s.line), turnedWords(s.line), limitWords(s, s.line), slowWords(s, s.line)] : []), ...[0, 0.001, 0.02, 0.5, 1].flatMap((p) => { const q = { catches: { gone: p, turned: p }, pace: 1 }; return [catchWords(s, q), ratesWords(s, q), turnedWords(q)]; })]) if (words) checked(words, "words");
    for (const why of ["profit", "luck", "untested", null]) for (const [cost, best] of [[0, 0], [3, 0], [0, 4], [3, 4]]) for (const state of why === "luck" ? ["dead"] : ["alive", "doubt"]) checked(whyWords(s, { why, state, test: s.luck, chance: why === "luck" ? 0.7 : 0.02, net: 500 }, { tries, ideas, cost, best }), "why");
    checked(whyWords({ ...s, luck: { why: "same" } }, { why: "untested", test: {} }), "why");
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
/** Drives the page through what a person can do, and hands every text on it to `look(where, texts)`. The buttons are found by their English words. */
async function tour(p, look) {
  let clock = 0; globalThis.requestAnimationFrame = (f) => setTimeout(() => f((clock += 700)));
  const $ = (s) => p.root.querySelector(s), press = (re) => { const b = p.root.querySelectorAll("button").find((b) => re.test(b.words)); assert.ok(b, `no button ${re}`); b.click(); };
  const see = async (name) => { await p.settled(); await new Promise((r) => setTimeout(r, 110)); await p.settled(); look(name, texts(p)); };
  const type = (sel, v, kind = "input") => { const n = $(sel); assert.ok(n, sel); n.value = v; n.fire(kind); };
  const drag = (id, f) => { const n = $(`#ks-${id}`); n.value = Math.round(n.getAttribute("max") * f); n.fire("input"); };
  const words = async (name) => { const c = p.seen.copied.length, d = p.seen.downloads; press(/^Copy/); await p.until(() => p.seen.copied.length > c, "copy"); press(/^Save/); await p.until(() => p.seen.downloads > d, "picture"); await tick(); look(`${name}: copied`, [p.seen.copied.at(-1).slice(0, 10)]); look(`${name}: copied`, [p.seen.copied.at(-1).split("\n\n")[0].split("\n").slice(1).join("\n")]); look(`${name}: picture`, [...p.seen.pictures.at(-1).matchAll(/<(?:text|title)[^>]*>([^<]*)</g)].map((m) => m[1].replace(/&amp;/g, "&"))); look(`${name}: buttons`, texts(p)); };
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
const driven = async (t, options) => { const p = browser(t, options), all = []; await tour(p, (where, list) => all.push([where, list])); return all; };

test("the page says in Chinese what it says in English, with the same numbers", async (t) => {
  const en = await driven(t, { chinese }), cn = await driven(t, { chinese, language: "zh" });
  assert.deepEqual(cn.map(([w]) => w), en.map(([w]) => w)); let n = 0;
  en.forEach(([where, list], i) => {
    const now = cn[i][1];
    if (where === "playing") return now.forEach((w) => assert.equal(english(w), null, `${where}: ${w}`)); // each run is caught at another moment
    assert.equal(now.length, list.length, where);
    list.forEach((w, k) => { n++; if (/copied$/.test(where) && /Give or take/.test(w) && !/上下浮动/.test(now[k])) w = w.replace(/ Give or take .*/, ""); same(w, now[k], where); assert.equal(now[k].includes("\u2060"), w.includes("\u2060"), "a minus sign stays with its number"); });
    if (/copied$/.test(where)) now.forEach((w, k) => assert.ok(postLength(w) <= 280, `${where}: ${postLength(w)}`));
  });
  // a word that stands alone gets past english(): what is left has to be a stamp, a month, a currency, a market, or a word of the files above
  const own = new Set("ALIVE DEAD AUD USD EUR THB Profit PnL P&L commission ES YM NQ CL GC SI ZB ZN mine one same wins lost baht rare two strong rose basket stretches grown marked own faded undated eight euro risked".split(" ")), left = new Map(cn.flatMap(([where, list]) => list.flatMap((w) => (w.replace(NAMES, "|").replace(HOME, "|").match(/[A-Za-z][A-Za-z&’']+/g) ?? []).map((q) => [q, `${where}: ${w}`]))));
  assert.deepEqual([...left].filter(([w]) => !own.has(w) && !/^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(w)), []);
  assert.ok(n > 10000, `${n} texts were compared`);
  const all = cn.flatMap(([, list]) => list).join("\n"); for (const w of ["ALIVE（活着）", "IN DOUBT（存疑）", "DEAD（死了）", "ALIVE?（活着？）", "已越线", "落后", "实盘？", "表头不是英文。", "替我杀死它"]) assert.ok(all.includes(w), w);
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

test("the picture in Chinese: its own fonts, no text over its room, and the English one stays as it was", () => {
  const s = killSheet(parseTrades(EX), { tries: 100 }), q = liveOf(s, parseTrades(NEXT)), late = { ...q, lead: "The next 68, never seen before", how: "never seen before" }, about = { name: EXAMPLE.name, home: "github.com/srarr/proea-indicators" }, card = { say: zh, lang: "zh-CN" };
  const HAN = /[\u2e80-\u9fff\uff01-\uff60]/, width = (w, size) => [...w].reduce((t, ch) => t + (HAN.test(ch) ? 1 : /[A-Z0-9%@]/.test(ch) ? 0.7 : /[ .,:·/]/.test(ch) ? 0.35 : 0.6), 0) * size;
  for (const [sheet, more] of [[s, {}], [s, { reveal: late }], [s, { live: q }], [s, { live: { ...q, ask: "size" } }], [s, { counted: false }], [s, { cost: 3, market: 5000 }], [killSheet(parseTrades(EX)), { counted: false, name: "黄金四小时突破策略".repeat(9) }], [judged(s, { tries: 9999, ideas: 800 }), { reveal: late }], [killSheet(parseTrades(rows(60, (i) => (i % 2 ? 5 : -7)))), {}], [{ ...s, tries: null, luck: { ...s.luck, p: null, why: "flat" } }, {}]]) for (const dark of [true, false]) {
    const en = cardSvg(sheet, { ...about, ...more, dark }), cn = cardSvg(sheet, { ...about, ...more, dark, ...card }), all = [...cn.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"([^>]*)>([^<]*)</g)];
    assert.equal(cardSvg(sheet, { ...about, ...more, dark, say: (w) => w }), en); assert.doesNotMatch(en, /PingFang|lang=/); assert.match(cn, /lang="zh-CN" font-family="[^"]*'PingFang SC'[^"]*'Microsoft YaHei'[^"]*'Noto Sans CJK SC'/);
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
    // it works only where the English says "works", and nothing is proved, safe or advised
    assert.equal(/有效/.test(cn), /\bworks?\b/.test(en), `${en}\n  ${cn}`); assert.doesNotMatch(cn, /证明|可靠|安全|推荐|值得|能赚钱|用不到/, `${en}\n  ${cn}`); if (/保证/.test(cn)) assert.match(cn, /不是保证/);
  }
  assert.ok(n > 12, `${n} odds`);
  // one word for one thing, on the page and on the front page in Chinese
  const front = readFileSync(new URL("../docs/readme/README.zh-CN.md", import.meta.url), "utf8"); for (const [what, text] of [["zh.mjs", SAYS.map(([, cn]) => cn).join("\n")], ["README.zh-CN.md", front]]) assert.doesNotMatch(text, /赢利|佣金|止损线/, what);
  for (const [p, cn] of [[0.999, "几乎每次"], [0.76, "每 100 次有 76 次"], [0.05, "每 20 次有 1 次"], [0.004, "每 250 次有 1 次"], [1e-9, "一百万次以上才有 1 次"]]) assert.equal(zh(`Luck alone usually does this well: ${chanceWords(p)}.`), `光靠运气，通常就能做到这么好：${cn}。`);
  assert.equal(zh("If the edge turned against you by as much, it would catch it less than 1 time in 100."), "如果优势变成同样大的劣势，这条线每 100 次不到 1 次能抓到。");
  assert.equal(zh("At live trade 31 it passed its kill line."), "到实盘第 31 笔，它越过了停用线。"); assert.equal(zh("At hidden trade 31 it passed its kill line."), "到隐藏部分的第 31 笔，它越过了停用线。");
  assert.match(zh("too few wins to test"), /盈利/); assert.match(zh("too few losses to test"), /亏损/); assert.match(zh("Trade less than 1% of the size in this file, and expect about $2 a trade."), /仓位要小于这个文件里的 1%/);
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
