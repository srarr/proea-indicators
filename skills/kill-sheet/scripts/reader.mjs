// Kill Sheet's reader: a list of trades from TradingView, MetaTrader 4 and 5, NinjaTrader, a broker or a spreadsheet.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One file, no dependencies, no network, no Node imports. It never guesses in silence: what it leaves out or can't read
// is in `warnings`, and a file that can't be read right is an error that says what to change.
//
//   import { readBytes, parseTrades } from "./reader.mjs";
//   const set = await readBytes(bytes);        // CSV, text, the Excel file TradingView saves, or MetaTrader's web page
//   const set = parseTrades(text);             // the text of a CSV, or one number a line

export const MAX_TRADES = 20000;
export class KillSheetError extends Error {}
const fail = (words) => { throw new KillSheetError(words); };
const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** Text without the codes that a terminal would act on: a file from somebody else may hold them. NUL stays, it tells a table from another file. */
export const still = (words) => words.replace(/[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, "");

/* ---------- numbers and dates ---------- */

const CODES = "USD|EUR|GBP|JPY|CHF|AUD|CAD|NZD|INR|THB|IDR|SGD|HKD|CNY|CNH|KRW|TWD|BRL|MXN|ZAR|TRY|RUB|PLN|SEK|NOK|DKK|CZK|HUF|ILS|AED|SAR|MYR|PHP|VND|FDUSD|USDT|USDC|BUSD|DAI|BTC|ETH|BNB|SOL", FIAT = CODES.replace(/\|BTC.*/, "");
// A$, US$ and HK$ are dollars with a country, and cTrader writes a size as "0.20 Lots"
const AROUND = new RegExp(`^(?:${CODES}|Rs\\.?|kr\\.?|zł|[A-Z]{1,2}\\$)|(?:${CODES}|kr\\.?|zł|R|lots?)$`, "i");
const DOLLARS = { "": "USD", US: "USD", A: "AUD", AU: "AUD", C: "CAD", CA: "CAD", NZ: "NZD", HK: "HKD", S: "SGD", SG: "SGD", NT: "TWD", R: "BRL", MX: "MXN" };
const MARKS = { "€": "EUR", "£": "GBP", "₹": "INR", "₩": "KRW", "฿": "THB", "₽": "RUB", "₺": "TRY", "₫": "VND", "₪": "ILS", "￥": "¥", zł: "PLN" }, CODE = new RegExp(`(?:^|[^A-Z])(${CODES})(?![A-Z])`, "i");
/** The dollar that a cell or a header names: "$12" and "P&L$" are USD, "-A$12" is AUD. Null without a dollar sign, and for a country that isn't in the list. */
const dollar = (words) => (words.includes("$") ? DOLLARS[/(?:^|[^A-Z&])([A-Z]{1,2})\$/i.exec(words)?.[1].toUpperCase() ?? ""] ?? null : null);
/** The money that a cell is in, when the cell says so: "12.50 EUR", "€12", "A$12". A mark that several countries use, as ¥ or kr, stands for itself: it is still another money than the dollar beside it. */
const moneyIn = (x) => { const s = typeof x === "string" ? x : "", m = /[A-Z]{0,2}\p{Sc}/iu.exec(s)?.[0].toUpperCase() ?? /(?<![a-z])(?:kr|zł|rs)(?![a-z])/i.exec(s)?.[0].toLowerCase(); return dollar(s) ?? MARKS[m] ?? CODE.exec(s)?.[1].toUpperCase() ?? m ?? null; };
/** A dollar and the coins that stand for one are one money. */
const kin = (c) => (/^(?:USDT|USDC|FDUSD|BUSD|DAI)$/.test(c) ? "USD" : c);
// a market under Currency, as in a forex journal: EUR/USD, EUR-USD, EURUSD
const PAIR = new RegExp(`^(?:[A-Z\\d]{2,10}/[A-Z\\d]{2,10}|(?:${CODES}|XAU|XAG|XPT|XPD)[-_. ]?(?:${CODES}|XAU|XAG|XPT|XPD))$`, "i");
const POWER = /^\d+(?:[.,]\d+)?e[-+]?\d{1,3}$/i; // 1.2e-05, as pandas writes a small profit

/** The digits of a money cell, with its sign: "(1,234.50)" gives { sign: -1, digits: "1,234.50" }. Null for words. */
function bare(raw) {
  if (typeof raw === "string" && /^-?\d[\d.,]*$/.test(raw)) return raw[0] === "-" ? { sign: -1, digits: raw.slice(1) } : { sign: 1, digits: raw }; // most cells are plain
  let s = String(raw ?? "").replace(/[\s\u00a0\u202f\u2009]/g, "").replace(/[−\u2010-\u2015\ufe63\uff0d]/g, "-"), sign = 1;
  for (let i = 0; i < 4; i++) {
    if (/^-?\(.*\)$/.test(s)) { sign = -1; s = s.replace(/[()-]/g, ""); }
    s = s.replace(/^\p{Sc}|\p{Sc}$|%$/gu, "").replace(AROUND, "");
    if (/^[-+]/.test(s)) { if (s[0] === "-") sign = -sign; s = s.slice(1); }
  }
  if (/^[\d.,'’]+-$/.test(s)) { sign = -sign; s = s.slice(0, -1); }
  s = s.replace(/['’](?=\d{3})/g, "");
  if (POWER.test(s)) { const v = Number(s.replace(",", ".")); return v < 1e15 ? { sign, digits: v.toFixed(20) } : null; }
  return /^[\d.,]+$/.test(s) && /\d/.test(s) ? { sign, digits: s } : null; // two looks, so that a long cell can't make it hang
}

/** The decimal mark a money cell shows by itself: "," or ".", "" when it has none, null when 1,250 could be either. */
function mark(s) {
  const c = s.lastIndexOf(","), d = s.lastIndexOf("."), at = Math.max(c, d), of = c > d ? "," : ".";
  if (at < 0) return "";
  if (c >= 0 && d >= 0) return of;
  if (s.split(of).length > 2) return of === "," ? "." : ","; // 1,234,567 can only be thousands
  return s.length - at - 1 !== 3 || at > 3 || /^0?[.,]/.test(s) ? of : null;
}
/**
 * How a column writes its numbers: { comma: 1.234,56 rather than 1,234.56, sure: whether the column shows it, mixed }.
 * `others` is asked when it doesn't: the mark that the rest of the table shows, true for a comma.
 */
function style(values, sep, others = null) {
  let comma = 0, dot = 0, three = 0, big = false, of = "";
  for (const v of values) {
    const s = typeof v === "number" || /\de[-+]?\d/i.test(v) ? null : bare(v)?.digits; // a power of ten says nothing about the column's own mark
    if (!s) continue;
    const m = mark(s);
    if (m === "") big ||= Number(s) >= 1000; else if (m === null) { three++; of = s.includes(",") ? "," : "."; } else if (m === ",") comma++; else dot++;
  }
  if (comma || dot) return { comma: comma > dot, sure: true, mixed: comma > 0 && dot > 0 };
  const table = three ? others?.() ?? null : null;
  if (table !== null) return { comma: table, sure: false };
  // every mark has three digits after it: thousands, when no plain number reaches 1,000 and there is more than one
  if (three > 1 && !big) return { comma: of === ".", sure: false };
  return { comma: three ? of === "," && sep === ";" : sep === ";", sure: !three };
}

/** The decimal mark of a table, from its first rows: true for a comma, false for a dot, and null when no column shows it or they differ. */
function habit(rows, width) {
  const top = rows.slice(0, 300), seen = new Set();
  for (let i = 0; i < width; i++) { const s = style(top.map((r) => r[i]).filter((x) => typeof x === "string" && amount(x) !== null), ","); if ("mixed" in s) seen.add(s.mixed ? null : s.comma); }
  return seen.size === 1 ? [...seen][0] : null;
}
const once = (make) => { let has = false, v; return () => { if (!has) { v = make(); has = true; } return v; }; };

/** A bond future's price in 32nds: 110'16 is 110 and 16/32, and 110'165 is 110 and 16.5/32. Null for any other cell. */
function thirtySeconds(raw) {
  const m = /^\s*(\d{2,3})['’-](\d{2})([0-35-8]?)\s*$/.exec(String(raw ?? ""));
  return m && Number(m[2]) < 32 && m[1] >= 80 && m[1] < 200 ? Number(m[1]) + (Number(m[2]) + { "": 0, 0: 0, 1: 0.125, 2: 0.25, 3: 0.375, 5: 0.5, 6: 0.625, 7: 0.75, 8: 0.875 }[m[3]]) / 32 : null; // 38'015 is thirty-eight thousand
}

/** The number in a cell. Thousands stand in groups, also the Indian way: 12,34,567. Anything else is not a number. */
const amount = (raw, comma = false) => {
  if (typeof raw === "number") return raw;
  const b = bare(raw);
  if (!b) return null;
  const point = mark(b.digits) ?? (comma ? "," : "."), [whole, part = "", more] = point ? b.digits.split(point) : [b.digits], other = point === "," ? "." : ",";
  if (more !== undefined || part.includes(other) || (whole.includes(other) && !/^\d{1,3}(?:[.,]\d{2,3})*[.,]\d{3}$/.test(whole))) return null;
  const v = Number(`${whole.replaceAll(other, "") || 0}.${part || 0}`);
  return v < 1e15 ? b.sign * v : null; // more than any account holds, and the test can't take the cube of it
};
const readAs = (raw, comma) => `${String(raw).trim()} was read as ${amount(raw, comma)}`;
/** One number and nothing else. "2,-50" and "2 80.25" are two cells and not a number. */
const single = (line) => !/\d\s+(?!\d{3}(?!\d))\S*\d|\t/.test(line.trim()) && amount(line) !== null;

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DAY = 86400000;
/** A time of day, as milliseconds: "9:35", "1:05:30 p.m.", or Excel's part of a day. */
function clock(raw) {
  if (typeof raw === "number") return raw >= 0 && raw < 1 ? Math.round(raw * 86400) * 1000 : null;
  const t = /(?:^|\D)(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([ap]\.?m\b)?/i.exec(raw ?? "") ?? /^\s*(\d{2})(\d{2})(\d{2})\s*$/.exec(raw ?? "");
  if (!t) return null;
  let h = +t[1];
  if (t[4]) h = (h % 12) + (/p/i.test(t[4]) ? 12 : 0);
  return ((h * 60 + +t[2]) * 60 + (t[3] ? +t[3] : 0)) * 1000;
}
const SERIAL = /^\s*\d{5}(?:\.\d+)?\s*$/;
/** A time on the file's own clock, as milliseconds, or null. No time zone is applied. `dayFirst` is true, false or "year". */
export function when(raw, dayFirst) {
  const s = String(raw ?? "").trim();
  if (/^\d{5}(?:\.\d+)?$/.test(s) && +s > 20000 && +s < 80000) return Math.round((+s - 25569) * 86400) * 1000; // Excel's day count
  if (/^1\d{9}$/.test(s)) return +s * 1000;
  if (/^1\d{12}$/.test(s)) return +s;
  let m, y, mo, d;
  if ((m = /^((?:19|20)\d{2})(\d{2})(\d{2})(?:[ ;T](.*))?$/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]]; else if (dayFirst === "year" && (m = /^(\d{2})[-./](\d{1,2})[-./](\d{1,2})(?!\d)(.*)$/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(.*)$/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4}|\d{2})(?!\d)(.*)$/.exec(s))) { [mo, d] = dayFirst ? [+m[2], +m[1]] : [+m[1], +m[2]]; y = +m[3]; } else if ((m = /^(?:[a-z]{3,9},? )?([a-z]{3})[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})(.*)$/i.exec(s))) [mo, d, y] = [MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2], +m[3]];
  else if ((m = /^(?:[a-z]{3,9},? )?(\d{1,2})[ -]([a-z]{3})[a-z]*\.?[ -](\d{4}|\d{2})(?!\d)(.*)$/i.exec(s))) [d, mo, y] = [+m[1], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[3]];
  else return null;
  if (y < 100) y += y >= 69 ? 1900 : 2000; // 9/22/86 is 1986. The turn stands at 69, as in C and Python, so a file reads the same in every year
  const ms = Date.UTC(y, mo - 1, d);
  return mo >= 1 && new Date(ms).getUTCMonth() === mo - 1 && y > 1900 && y < 2200 ? ms + (clock(m[4]) ?? 0) : null;
}

/* ---------- the table ---------- */

function split(text, sep, loose = false) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"' && cell.trim() === "") { quoted = true; cell = ""; } // a quote opens a cell only at its start
    else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c;
  }
  if (quoted && !loose) fail(`A quote mark opened in row ${(rows.length + 1).toLocaleString("en-US")} is never closed.`);
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return full(rows);
}
const empty = (x) => x === null || x === undefined || String(x).trim() === "";
/** The rows that hold something. One that follows an empty row has `gap`. */
const full = (rows) => rows.filter((r, i) => { const some = r.some((x) => !empty(x)); if (some && i && rows[i - 1].every(empty)) r.gap = true; return some; });

// "Net P&L (USD)", "net_pnl" and "NetPnL" are one name
const tidy = (h) => String(h ?? "").replace(/^\uFEFF/, "").replace(/_/g, " ").replace(/P([nN])L/g, " P$1l").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();
// The P&L column, best name first. What is still open, what adds up, what is only a part of it and what might have been never counts.
const NOT = /%|percent|missed|planned|potential|expected|flat to flat|\bpct\b|\bcum|factor|\btake\b|target|unreali[sz]ed|floating|\bopen\b|\bmax|running|total|balance|run-?up|drawdown|\bmfe\b|\bmae\b|\bper\b|average|\bavg\b|equity|ratio|excursion|report/;
const NET = new RegExp(`^net (?:${CODES})$`, "i"); // cTrader's "Net USD"
const RANK = [/^(?:reali[sz]ed )?net (?:reali[sz]ed )?(?:p ?& ?l|pnl|p\/l|profit(?:\/loss)?|result|gain)\b|\bnet$|after (?:fees?|costs?|commissions?)|^pnlcomm$/, /reali[sz]ed|^closed? /, /p ?& ?l|\bpnl\b|p\/l|profit(?:\/| and | or )loss/, /profit/, /^(?:result|gain|gain\/loss|net|return|amount won)$|result/];
const PNL = /p ?& ?l|\bpnl(?:comm)?\b|p\/l|profit|\bresult\b|\bgain\b|^net$/, UNIT = /\b(?:pips?|points?|pts|ticks?|r-?multiple)\b|(?:p ?& ?l|pnl|profit|gain|result|p\/l) (?:in )?r$|^price pnl/;
const rank = (h) => { if (NET.test(h)) return 0; if (!PNL.test(h) || NOT.test(h)) return 99; const i = RANK.findIndex((re) => re.test(h)); return (i < 0 ? 5 : i) + (/gross/.test(h) ? 10 : 0) + (UNIT.test(h) ? 20 : 0); };
// A header names the P&L and holds no number. "Gross Profit: 2,300" is a line of a report.
const isHead = (r, least = 2) => r.filter((x) => !empty(x)).length >= least && !r.some((h) => bare(h)) && r.some((h) => rank(tidy(h)) < 99 && !/:\s*$/.test(String(h)));
const headerAt = (rows) => { const i = rows.findIndex((r) => isHead(r)); return i >= 0 ? i : rows.length && isHead(rows[0], 1) ? 0 : -1; };
/** A report holds several tables under each other. One ends at the next table's name or header. */
const TITLE = /^(?:(?:open |closed |working |pending )?(?:orders|deals|positions|trades|transactions)|results|summary|statistics|account summary)\s*:?$/i, KNOWN = /^(?:time|date|symbol|type|volume|price|order|deal|ticket|item|size|state|comment|qty|quantity|side|direction|s \/ l|t \/ p)$/;
function tables(rows) {
  const out = [];
  for (let from = 0, none = false; from < rows.length;) {
    let h = from; // the next header, as headerAt() finds it, without a copy of the rows for each table
    while (!none && h < rows.length && !isHead(rows[h])) h++;
    if (none ||= h === rows.length) { if (!isHead(rows[from], 1)) break; h = from; }
    const names = rows[h].map(tidy), same = (r) => names.every((x, i) => tidy(r[i]) === x);
    let end = h + 1;
    for (; end < rows.length; end++) {
      const r = rows[end], cells = r.filter((x) => !empty(x));
      if (cells.length === 1 ? TITLE.test(String(cells[0]).trim()) : !cells.some((x) => bare(x)) && (isHead(r) || cells.filter((x) => KNOWN.test(tidy(x))).length >= 3) && !same(r)) break;
    }
    const above = h ? rows[h - 1].filter((x) => !empty(x)) : [];
    out.push({ h, end, name: above.length === 1 && TITLE.test(String(above[0]).trim()) ? String(above[0]).trim().replace(/:$/, "") : null });
    from = end;
  }
  return out;
}

function table(text) {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/^sep=.\n/i, ""), top = clean.split("\n").slice(0, 200).join("\n");
  const look = (part) => [",", ";", "\t", "|"].map((sep) => { const rows = split(part, sep, true), h = headerAt(rows); return { sep, wide: h < 0 ? 0 : rows[h].length }; }).filter((q) => q.wide).sort((a, b) => b.wide - a.wide)[0];
  const at = look(top) ?? look(clean) ?? [",", ";", "\t"].map((sep) => ({ sep })).find(({ sep }) => foreignAt(split(top, sep, true), sep));
  if (!at) noColumn(split(clean, ",", true)[0]);
  return { sep: at.sep, rows: split(clean, at.sep) };
}
const percent = () => fail("The file only has the profit as a percent. Kill Sheet needs a column with the profit in money, named Net P&L, Profit or PnL.");
function noColumn(first = []) {
  const names = first.map((h) => String(h).trim()).filter(Boolean).slice(0, 12);
  if (names.some((h) => PNL.test(tidy(h)) && /%|percent|pct/i.test(h))) percent();
  fail(`No profit and loss column found. It should be named Net P&L, Profit or PnL.${names.length ? ` The first row says: ${names.join(", ").slice(0, 160)}.` : ""}`);
}

/* ---------- TradingView in another language ---------- */

/**
 * Whether `total` adds `part` up: each step of the one is the other, in either order of time. Both are lists of numbers.
 * With `ids`, the numbers of the trades, a step over a number that is missing says nothing, and trade 1 starts from 0.
 * A trade that made nothing says nothing either: two columns full of zeros agree in most rows. Null when too few rows tell.
 */
function addsUp(part, total, places, ids = null) {
  const slack = 2.01 * 10 ** -places;
  let n = 0, up = 0, down = 0, size = 0;
  if (ids?.[0] === 1 && part[0] !== null && total[0] !== null) { n++; size += Math.abs(total[0]); if (Math.abs(total[0] - part[0]) <= slack) up++; }
  for (let i = 1; i < total.length; i++) {
    if (ids && ids[i] - ids[i - 1] > 1) continue;
    if ([part[i], part[i - 1], total[i], total[i - 1]].includes(null)) continue;
    const step = total[i] - total[i - 1], near = slack + 2e-7 * Math.abs(total[i]);
    if (Math.abs(step) <= near && Math.abs(part[i]) <= near && Math.abs(part[i - 1]) <= near) continue;
    n++; size += Math.abs(step);
    if (Math.abs(step - part[i]) <= near) up++;
    if (Math.abs(step + part[i - 1]) <= near) down++;
    if (n === 40 && Math.max(up, down) < 30) return false;
  }
  if (n < 3) return null;
  const good = Math.max(up, down); // the last trade may be open, with a total of its own
  return good >= 3 && size > 5 * slack * n && good >= Math.min(n - 1, 0.95 * n);
}
/** The numbers of a column, and the most decimals it shows. */
function numbers(cells, sep, others = null) {
  const { comma } = style(cells, sep, others);
  let places = 0;
  for (const x of cells) {
    const d = typeof x === "number" ? String(x) : bare(x)?.digits ?? "", point = typeof x === "number" ? "." : mark(d) ?? (comma ? "," : ".");
    if (point && d.includes(point)) places = Math.max(places, d.length - d.lastIndexOf(point) - 1);
  }
  return { all: cells.map((x) => amount(x, comma)), places: Math.min(places, 8) };
}
/**
 * TradingView's list with its names in any language. No word is looked up. The exit is the later of the two rows of a
 * trade. The running total is the column that adds another one up, and that other one is the profit; when too few trades
 * are left to see it, the places of the columns with a percent tell. A trade that made money tells which way it went. It
 * gives the header in English and `say`, the English for each word in the type column; `lost` when the columns can't be
 * told apart; and null when the rows are no such list.
 */
function anyLanguage(names, rows, sep) {
  if (names.length < 8 || rows.length < 2) return null;
  const word = (x) => String(x ?? "").trim(), whole = (x) => /^\d+$/.test(word(x)), few = (r) => r.filter((x) => !empty(x)).length < names.length / 2; // a row with the totals
  const id = names.findIndex((_, i) => i < 3 && rows.every((r) => empty(r[i]) || whole(r[i]) || few(r)) && rows.filter((r) => whole(r[i])).length >= rows.length / 2);
  if (id < 0) return null;
  if (few(rows.at(-1)) || !rows.every((r) => empty(r[id]) || whole(r[id]))) rows = rows.filter((r) => !few(r));
  const others = once(() => habit(rows, names.length) ?? (sep === "," ? false : null));
  // its own order of columns: a percent stands behind the profit, the running total and the two excursions
  const pct = names.map((x, i) => (/[%％]/.test(word(x)) ? i - id : -1)).filter((i) => i >= 0).join(), now1 = pct === "8,10,12,14", old = pct === "7,9,11,13", none = now1 || old ? { lost: true } : null;
  const groups = new Map();
  let now = "";
  for (const r of rows) { now = word(r[id]) || now; const k = `${r.file ?? 0}|${now}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  const pairs = [...groups.values()].filter((g) => g.length === 2);
  if (none ? pairs.length < 0.5 * groups.size || !pairs.length : pairs.length < 3 || pairs.length < 0.8 * groups.size) return none;
  const alike = (i) => pairs.filter(([a, b]) => word(a[i]) === word(b[i])).length >= 0.95 * pairs.length, cols = names.map((_, i) => i).filter((i) => i !== id), sharing = (i, test) => rows.filter((r) => test(r[i])).length / rows.length;
  const date = cols.find((i) => Math.max(sharing(i, (x) => when(x, false) !== null), sharing(i, (x) => when(x, true) !== null)) >= 0.95);
  const money = cols.filter((i) => i !== date && !/[%％]/.test(word(names[i])) && !pairs.some(([a]) => /%/.test(word(a[i]))) && alike(i) && sharing(i, (x) => bare(x)) >= 0.9);
  if (date === undefined || money.length < 3) return none;

  // the type stands before the signal: a few words, and each of them always on the later row or always on the earlier one
  const orders = [false, true].filter((d) => sharing(date, (x) => when(x, d) !== null) >= 0.95).map((d) => pairs.map(([a, b]) => Math.sign(when(b[date], d) - when(a[date], d))));
  let role = null, blind = false, type = -1;
  for (const i of cols) {
    if (role || i === date || alike(i)) continue;
    const said = pairs.map(([a, b]) => [word(a[i]), word(b[i])]);
    if (said.some(([a, b]) => a === b || !a || !b || bare(a) || bare(b)) || new Set(said.flat()).size > 8) continue;
    for (const late of orders) {
      const is = new Map(), put = (w, v) => { if ((is.get(w) ?? v) !== v) return false; is.set(w, v); return true; };
      const spread = () => { for (let more = true; more;) { more = false; for (const [a, b] of said) if (is.has(a) !== is.has(b)) { is.has(a) ? put(b, -is.get(a)) : put(a, -is.get(b)); more = true; } } };
      if (!said.every(([a, b], k) => !late[k] || (put(a, -late[k]) && put(b, late[k])))) continue;
      spread();
      // one entry and several exits under one number
      for (const g of groups.values()) if (g.length > 2) { const w = g.map((r) => word(r[i])), out = w.find((x) => w.filter((y) => y === x).length > 1); if (out && !is.has(out) && w.some((x) => x !== out)) { put(out, 1); spread(); } }
      // both rows on one bar: TradingView writes the exit first or the entry first, in the whole list
      const first = new Set(said.filter(([a]) => is.has(a)).map(([a]) => is.get(a)));
      let unsure = false;
      for (let q; (q = said.find(([a]) => !is.has(a)));) { unsure ||= first.size !== 1; put(q[0], first.size === 1 ? [...first][0] : 1); spread(); }
      if (said.some(([a, b]) => is.get(a) === is.get(b))) continue;
      role = is; blind = unsure; type = i;
      break;
    }
  }
  if (!role || rows.some((r) => !empty(r[type]) && !role.has(word(r[type])))) return none;

  const nth = (r) => Number(word(r[id]) || NaN), exits = rows.filter((r) => role.get(word(r[type])) === 1), numbered = exits.every((r) => Number.isFinite(nth(r)));
  if (exits.length > 1 && nth(exits[0]) > nth(exits.at(-1))) exits.reverse();
  if (numbered) exits.sort((a, b) => (a.file ?? 0) - (b.file ?? 0) || nth(a) - nth(b));
  const ids = numbered ? exits.map(nth) : null, read = Object.fromEntries(money.map((i) => [i, numbers(exits.map((r) => r[i] ?? ""), sep, others)])), sums = (p, t) => addsUp(read[p].all, read[t].all, Math.min(read[p].places, read[t].places), ids);
  let P, sum, price, added = false;
  if ((now1 && date === id + 2) || (old && date === id + 3)) {
    const p = id + (old ? 6 : 7), t = id + (old ? 8 : 13), up = id + (old ? 10 : 9), rate = numbers(exits.map((r) => r[p + 1] ?? ""), sep, others).all;
    if ([p, t, up].every((i) => money.includes(i)) && read[up].all.every((v) => v === null || v >= 0) && exits.every((_, k) => !(read[p].all[k] * rate[k] < 0))) { [P, sum] = [p, t]; price = id + 4; added = sums(p, t); }
  }
  for (const p of money) for (const t of money) if (P === undefined && p !== t && sums(p, t)) { [P, sum] = [p, t]; added = true; }
  if (P === undefined) { P = money.filter((i) => rank(tidy(names[i])) < 9).sort((a, b) => rank(tidy(names[a])) - rank(tidy(names[b])))[0]; if (P === undefined) return none ?? { lost: true }; }

  // a trade that made money went the way of the price, whatever the costs were
  const at = numbers(exits.map((r) => r[P] ?? ""), sep, others).all, entry = new Map([...groups].map(([k, g]) => [k, g.find((r) => role.get(word(r[type])) === -1)])), of = (r) => entry.get(`${r.file ?? 0}|${word(r[id])}`);
  const ways = (i) => {
    const px = numbers(rows.map((r) => r[i] ?? ""), sep, others).all, by = new Map(rows.map((r, k) => [r, px[k]])), pull = new Map();
    exits.forEach((r, k) => { const e = of(r), move = e ? by.get(r) - by.get(e) : 0; if (at[k] > 0 && move) { const w = word(r[type]), q = pull.get(w) ?? [0, 0]; q[move > 0 ? 0 : 1]++; pull.set(w, q); } });
    const way = new Map([...pull].map(([w, [a, b]]) => [w, a >= 0.95 * (a + b) ? 1 : b >= 0.95 * (a + b) ? -1 : 0])), outs = [...role].filter(([, v]) => v === 1).map(([w]) => w);
    if (outs.length === 2) for (const [w, v] of [outs, [...outs].reverse()]) if (way.get(w) && !way.get(v)) way.set(v, -way.get(w));
    return outs.length > 1 && outs.every((w) => way.get(w) === way.get(outs[0])) ? null : way;
  };
  let way = null;
  if (!blind) for (const i of price !== undefined ? [price] : cols.filter((i) => i > date && i !== type && !alike(i) && sharing(i, (x) => bare(x)) >= 0.9)) { const w = ways(i); if (w && ![...w.values()].includes(0) && w.size) { way = w; price = i; break; } }
  if (!way) price = undefined;
  const qty = price === undefined || price + 1 === P || !money.includes(price + 1) || read[price + 1].all.some((v) => v < 0) ? -1 : price + 1;
  const say = new Map([...role].map(([w, v]) => [w, v < 0 ? "Entry" : way?.get(w) ? `Exit ${way.get(w) > 0 ? "long" : "short"}` : "Exit"]));
  const head = names.map(() => "?"), money$ = new RegExp(`(${CODES})\\)?\\s*$`, "i").exec(String(names[P]))?.[1]?.toLowerCase() ?? "", put = (i, s) => { if (i >= 0 && i !== undefined) head[i] = `${s} ${money$}`.trim(); };
  put(P, "net p&l"); put(sum, "cumulative p&l"); put(price, "price"); head[id] = "trade #"; head[type] = "type"; head[date] = "date and time";
  if (qty >= 0) head[qty] = "size qty";
  if (sum !== undefined && /[%％]/.test(String(names[sum + 1] ?? ""))) head[sum + 1] = "cumulative p&l %";
  return { head, say, type, why: added ? `because ${word(names[sum])} adds it up` : sum !== undefined ? "by its place in TradingView's list" : "by its name", broken: added === false && sum !== undefined && exits.length > 3 && !!ids && ids.filter((v, i) => i && v - ids[i - 1] === 1).length > 2 };
}
/** Where such a list starts in a sheet whose header has no name this reader knows. The first rows tell. */
function foreignAt(rows, sep = ",") {
  const h = rows.findIndex((r) => r.filter((x) => !empty(x)).length >= 8 && !r.some((x) => bare(x)));
  return h >= 0 && anyLanguage(rows[h], rows.slice(h + 1, h + 601), sep) ? { h, end: rows.length, name: null } : null;
}

/* ---------- MetaTrader's reports ---------- */

const STAMP = /^\s*\d{4}\.\d{1,2}\.\d{1,2} \d{1,2}:\d{2}(?::\d{2})?\s*$/, isStamp = (x) => typeof x === "string" && STAMP.test(x), isId = (x) => /^\s*\d+\s*$/.test(String(x ?? "")), isSide = (x) => /^\s*(?:buy|sell)\s*$/i.test(String(x ?? ""));
const TOTAL = /^total net profit:?$/i, DEAL = "Time,Deal,Symbol,Type,Direction,Volume,Price,Order,Cost,Commission,Fee,Swap,Profit,Balance,Comment".split(",");
/**
 * MetaTrader's own lists, found by the shape of their rows. The names over the columns are translated, their order and the
 * words buy, sell, in and out are not. It gives one table with its header in English, and null when there is none.
 */
function metaTrader(raw) {
  const rows = raw.map((r) => { let n = r.length; while (n && empty(r[n - 1])) n--; return n < r.length ? r.slice(0, n) : r; }), notes = [], word = (x) => String(x ?? "").trim();
  const money = rows.slice(0, 60).flat().map((x) => new RegExp(`^(?:.*(?::\\s*|\\())?(${CODES})(?:,.*|\\))?$`).exec(word(x).slice(0, 90))?.[1]).find(Boolean) ?? null;
  const give = (head, list, capital, more = []) => {
    const at = rows.findIndex((r) => r.some((x) => TOTAL.test(word(x)))), r = rows[at] ?? [], says = at < 0 ? null : amount(r.slice(r.findIndex((x) => TOTAL.test(word(x))) + 1).find((x) => !empty(x))), adds = ["Commission", "Fee", "Taxes", "Swap", "Profit"].reduce((t, n) => t + (head.includes(n) ? total(list, head.indexOf(n)) : 0), 0);
    if (says !== null && Math.abs(says - adds) > 0.05 + 0.01 * list.length + 1e-6 * Math.abs(says)) notes.push(`The report says that the result is ${says.toFixed(2)}, and the trades in its list add up to ${adds.toFixed(2)}. Some of them may be missing.`);
    return { rows: [head, ...more, ...list], notes, capital: capital > 0 ? Number(capital.toFixed(2)) : null, currency: money };
  };
  const total = (list, i) => list.reduce((t, r) => t + (amount(r[i]) ?? 0), 0), late = (cash, i, from) => cash.filter((r) => word(r[i]) > from);
  const follows = (off, n) => { if (off > 0.02 * n) notes.push(`The balance in the report doesn't follow from its trades in ${count(off, "row")}, so some of them may be missing.`); };

  // MetaTrader 4's tester: a row for each order, and the profit on the row that closes it
  const hash = rows.findIndex((r) => word(r[0]) === "#" && r.length === 10);
  if (hash >= 0) {
    const open = new Map(), cut = [], list = [];
    let last = null, first = null, off = 0;
    for (const r of rows.slice(hash + 1)) {
      if (!isId(r[0]) || !isStamp(r[1])) continue;
      const id = word(r[3]), won = amount(r[8]), size = amount(r[4]);
      if (won === null) { if (isSide(r[2])) open.set(id, { r, size }); continue; } // the rest are changes to an order
      // what is left of an order that was closed in part goes on under a new number
      let from = open.get(id) ?? null;
      if (!from) { const i = cut.findIndex((c) => Math.abs(c.size - size) < 1e-9); if (i >= 0) [from] = cut.splice(i, 1); }
      open.delete(id);
      if (from && size !== null && from.size - size > 1e-9) if (cut.push({ r: from.r, size: from.size - size }) > 50) cut.shift();
      list.push([id, from?.r[1] ?? "", from?.r[2] ?? "", r[4], from?.r[5] ?? "", r[1], r[5], r[8]]);
      const now = amount(r[9]);
      if (now !== null) { if (last === null) first = now - won; else if (Math.abs(now - last - won) > 0.02) off++; last = now; }
    }
    follows(off, list.length);
    return list.length ? give("Order,Open Time,Type,Size,Open Price,Close Time,Close Price,Profit".split(","), list, first) : null;
  }

  // MetaTrader 4's statement
  const lines = rows.filter((r) => isId(r[0]) && isStamp(r[1])), shut = lines.filter((r) => isSide(r[2]) && isStamp(r[8]) && r.length > 13);
  if (shut.length || lines.some((r) => isSide(r[2]) && r.length > 13)) {
    if (!shut.length) fail("The report has no closed trades.");
    const cash = lines.filter((r) => /^(?:balance|credit)$/i.test(word(r[2]))), from = shut.map((r) => word(r[1])).sort()[0], open = lines.filter((r) => isSide(r[2]) && !isStamp(r[8])).length, gone = lines.filter((r) => isStamp(r[8]) && !isSide(r[2])).length;
    if (open) notes.push(`${count(open, "open trade")} left out.`);
    if (gone) notes.push(`${count(gone, "cancelled order")} left out.`);
    // the row under the list adds it up
    const sum = rows[rows.indexOf(shut.at(-1)) + 1] && rows.slice(rows.indexOf(shut.at(-1)) + 1).find((r) => r.length === 14 && r.slice(0, 10).every(empty)), says = sum && [10, 11, 12, 13].reduce((t, i) => t + (amount(sum[i]) ?? 0), 0), adds = [10, 11, 12, 13].reduce((t, i) => t + total(shut, i), 0);
    if (sum && Math.abs(says - adds) > 0.02 + 1e-6 * Math.abs(says)) notes.push(`The report says that its closed trades made ${says.toFixed(2)}, and the ones in the list add up to ${adds.toFixed(2)}.`);
    const end = rows.map((r) => r.findIndex((x) => /^balance:$/i.test(word(x)))).map((i, k) => (i < 0 ? null : rows[k].slice(i + 1).find((x) => bare(x)))).find((x) => x != null), after = late(cash, 1, from);
    return give("Ticket,Open Time,Type,Size,Symbol,Open Price,S / L,T / P,Close Time,Close Price,Commission,Taxes,Swap,Profit".split(","), shut, after.length || end == null ? null : amount(end) - (sum ? says : adds), after);
  }

  // MetaTrader 5: positions with both prices, or else deals
  const way = (x) => /^(?:in|out|in\/out|out by)$/i.test(word(x)), at = rows.findIndex((r) => isStamp(r[0]) && isId(r[1]) && isSide(r[3]) && way(r[4])), spots = rows.filter((r) => isStamp(r[0]) && isId(r[1]) && isSide(r[3]) && isStamp(r[8]) && bare(r[9]) && bare(r[12]));
  let deals = null;
  if (at > 0) {
    let top = at;
    while (top > 0 && isStamp(rows[top - 1][0]) && isId(rows[top - 1][1])) top--;
    const wide = rows[top - 1]?.length, head = DEAL.filter((n) => (n !== "Cost" || wide === 15) && (n !== "Fee" || wide !== 13)), list = [];
    if (top > 0 && wide === head.length) {
      for (let i = top; i < rows.length && isStamp(rows[i][0]) && isId(rows[i][1]); i++) list.push(rows[i]);
      const bal = head.indexOf("Balance"), parts = ["Commission", "Fee", "Swap", "Profit"].map((n) => head.indexOf(n)).filter((i) => i >= 0), is = list.map((r) => amount(r[bal]));
      let off = 0, n = 0;
      for (let i = 1; i < list.length; i++) if (is[i] !== null && is[i - 1] !== null) { n++; if (Math.abs(is[i] - is[i - 1] - parts.reduce((t, k) => t + (amount(list[i][k]) ?? 0), 0)) > 0.02) off++; }
      if (off > 0.5 * n) fail("The columns of this MetaTrader report can't be told apart. Set the terminal to English, and save the report again.");
      follows(off, n);
      const first = list.findIndex((r) => isSide(r[3])), after = list.slice(first).filter((r) => !isSide(r[3]));
      deals = { head, list: list.slice(first), capital: after.length || first < 1 ? null : is[first - 1] };
    }
  }
  if (spots.length) {
    if (deals) notes.push("The file holds several tables. The one named Positions was read.");
    return give("Time,Position,Symbol,Type,Volume,Price,S / L,T / P,Time,Price,Commission,Swap,Profit".split(","), spots.map((r) => r.slice(0, 13)), deals?.capital);
  }
  return deals && deals.list.some((r) => /out/i.test(word(r[4]))) ? give(deals.head, deals.list, deals.capital) : null;
}

/** Whether a sheet holds MetaTrader's list under names in another language. */
const mtAbroad = (rows) => rows.slice(0, 3000).some((r) => r.some(isStamp) && r.some(isSide)) && !rows.some((r) => ["time", "symbol", "type"].every((n) => r.some((x) => tidy(x) === n)));
const SIGNS = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", minus: "-", ndash: "-" };
const decoded = (s) => still(s.includes("&") ? s.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|([a-z]{2,6}));/gi, (all, hex, dec, name) => { const n = hex ? parseInt(hex, 16) : +dec; return name ? SIGNS[name.toLowerCase()] ?? all : n < 0x110000 ? String.fromCodePoint(n) : all; }) : s).replace(/\s+/g, " ").trim();
/** The rows of the tables in a web page. It goes through the text once, from left to right, so no page can make it hang. */
function tableRows(text) {
  const rows = [], raw = /<\/(?:style|script|title|textarea)/gi;
  let row = null, cell = null, blank = 0, room = 6e6, at = 0;
  const shut = () => {
    if (cell && !cell.hidden && row.length + blank < 200) { while (blank > 0) { row.push(""); blank--; } row.push(decoded(cell.text)); blank = cell.span - 1; }
    cell = null;
  };
  const end = () => { shut(); if (row && !row.hidden && row.some((x) => x !== "")) { rows.push(row); if ((room -= row.length) < 0) fail("This report is too large. Save a shorter period."); } row = null; blank = 0; };
  for (;;) {
    const open = text.indexOf("<", at);
    if (cell && open !== at) cell.text += text.slice(at, open < 0 ? text.length : open);
    if (open < 0) break;
    if (text.startsWith("<!--", open)) { at = text.indexOf("-->", open + 4) + 3; if (at < 3) break; continue; }
    const name = /^\/?[a-z][a-z\d]*/i.exec(text.slice(open + 1, open + 16))?.[0].toLowerCase() ?? "";
    if (!name && !/[!?/]/.test(text[open + 1] ?? "")) { if (cell) cell.text += "<"; at = open + 1; continue; }
    // the tag ends at the first > that stands outside a quoted value
    let to = open + 1, quote = "", value = false;
    for (; to < text.length; to++) { const c = text[to]; if (quote) { if (c === quote) quote = ""; } else if (c === ">") break; else if ((c === '"' || c === "'") && value) quote = c; if (c !== " ") value = c === "="; }
    if (to >= text.length) break;
    at = to + 1;
    if (/^(?:style|script|title|textarea)$/.test(name)) { raw.lastIndex = at; const m = raw.exec(text); if (!m) break; at = m.index; continue; }
    if (name === "tr" || name === "td" || name === "th") {
      const tag = text.slice(open + 1 + name.length, Math.min(to, open + 1500)), said = /colspan|hidden|display/i.test(tag) ? Object.fromEntries([...tag.matchAll(/([a-z-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gi)].map((m) => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? ""])) : {};
      const hidden = "hidden" in said || /(?:^|\s)hidden(?:\s|$)/i.test(said.class ?? "") || /display\s*:\s*none/i.test(said.style ?? "");
      if (name === "tr") { end(); row = []; row.hidden = hidden; } else { shut(); row ??= []; cell = { text: "", span: Math.min(200, Math.max(1, parseInt(said.colspan ?? "1", 10) || 1)), hidden }; }
    } else if (name === "/td" || name === "/th") shut(); else if (/^\/?t(?:r|able)$/.test(name)) end(); else if (cell && /^\/?(?:br|div|p|li)$/.test(name)) cell.text += " ";
  }
  end();
  return rows;
}
/** A report that MetaTrader saved as a web page. */
function page(text) {
  const rows = tableRows(text), top = text.slice(0, 4000), made = /MetaQuotes|content="(?:client terminal|strategy tester)"|<title>strategy tester/i.test(top), mt = metaTrader(rows);
  if (!mt) fail(/optimi[sz]ation report/i.test(top) ? "This is an optimization report: one row for each pass, and no trades. Run the pass you want by itself, and save that report." : made ? "This MetaTrader report has no list of closed trades. Save the whole report from the tester, or the account history." : "This is a web page, and not a report that MetaTrader saved. Save the list of trades as CSV or XLSX, and open that file.");
  const set = reported(mt);
  if (!/<\/html\s*>/i.test(text.slice(-500))) set.warnings.unshift("The report looks cut off, because its end is missing. Save it again to have all the trades.");
  return set;
}
/** The trades of a table that `metaTrader` found, with the account and the currency that the report names. */
function reported(mt) {
  const set = parseTrades({ rows: mt.rows, signed: true });
  set.warnings.unshift(...mt.notes);
  set.currency ??= mt.currency; set.capital ??= mt.capital; set.start ??= mt.capital;
  return set;
}

/* ---------- rows that open and rows that close ---------- */

const TURNS = /^(?:in\/out|(?:long|short) ?(?:>|->|to) ?(?:long|short)|revers\w*|flip)\b/, OPENS = /^(?:entry|enter(?:ed)?|(?:position |trade )?open(?:ed|ing)?|in|(?:buy|sell) (?:to )?open)\b/, SHUTS = /^(?:(?:partial |full |position |trade )?(?:exit(?:ed)?|clos(?:e|ed|ing))|out|cover|(?:buy|sell) (?:to )?(?:close|cover)|take profit|stop ?loss|stop(?:ped)?(?: out)?|target|trail(?:ing)?|liquidat\w*|reduce|partial|tp ?\d?|sl)\b/;
/**
 * Goes through a list where a trade opens on one row and closes on another, and gives each closing row what it closed:
 * { entry, in, dir, qty, fees }, with the fees of both rows. Where more than one entry could be meant, the time and the
 * price stay unknown. `read` gives { how, blank, sym, dir, qty, price, at, fees, whole, flat }: `how` is "open", "close",
 * "turn" for a close that opens the other way with the rest, or "fill" when only the position tells; `blank` is a row
 * without a profit, which is no trade; `dir` is the direction of
 * what it opens or closes; `whole` joins what it opens with the position that is there; `turns`, in a list of fills, says
 * whether a close larger than the position `has`, bought at `p`, is a "turn" by its profit. When it isn't one, a part can
 * have been opened before the file starts, or the profit is after fees that the file doesn't show: `unsure`. And `flat`
 * says whether a close at this row's price makes 0 on a position bought at `p`, because a fill with a profit of 0 that
 * doesn't is an opening.
 */
function linked(rows, read) {
  const books = new Map(), link = new Map(), near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1);
  let lost = 0, unsure = false;
  for (const r of rows) {
    const f = read(r), lots = books.get(f.sym) ?? [];
    if (!books.has(f.sym)) books.set(f.sym, lots);
    let left = f.qty, how = f.how, dir = f.dir, older = false;
    if (how === "fill") { const l = lots.find((l) => l.dir === -f.dir); how = l && f.flat(l.in) ? "turn" : "open"; if (how === "turn") dir = -f.dir; }
    if (how === "close" && f.turns && left !== null) { const l = lots.find((l) => l.dir === dir); if (l?.qty > 0 && left > l.qty * (1 + 1e-6)) { if (f.turns(l.in, l.qty, dir)) how = "turn"; else older = true; } }
    if (how !== "open") {
      const many = lots.length > 1000, mine = (many ? lots.slice(0, 1000) : lots).filter((l) => dir === null || l.dir === null || l.dir === dir), all = mine.reduce((t, l) => t + (l.qty ?? 0), 0), size = mine.filter((l) => left !== null && l.qty !== null && near(l.qty, left)), one = mine.every((l) => l.in === mine[0].in && l.entry === mine[0].entry);
      const pick = mine.length > 1 && size.length === 1 ? size : mine, sure = mine.length > 0 && !many && !older && (one || size.length === 1 || (left !== null && left >= all * (1 - 1e-9)));
      let paid = 0, took = 0, entry = null;
      const fees = f.fees.map(() => 0), side = dir ?? (mine.every((l) => l.dir === mine[0].dir) ? pick[0]?.dir ?? null : null);
      if ((!mine.length || older) && !f.blank) { lost++; unsure ||= older; }
      for (const l of pick) {
        const q = left === null || l.qty === null ? l.qty ?? 1 : Math.min(l.qty, left), part = l.qty ? q / l.qty : 1;
        l.fees.forEach((v, i) => { fees[i] += v * part; l.fees[i] -= v * part; });
        paid += (l.in ?? NaN) * q; took += q; entry = entry === null ? l.entry : Math.min(entry, l.entry);
        if (l.qty !== null) l.qty -= q;
        if (left !== null) left -= q;
        if (part > 1 - 1e-9) lots.splice(lots.indexOf(l), 1);
        if (left === null || left < 1e-9 * took) break;
      }
      const own = how === "turn" && f.qty && took < f.qty ? took / f.qty : 1;
      link.set(r, { entry: sure ? entry : null, in: !sure || !took || !Number.isFinite(paid) ? null : one ? mine[0].in : paid / took, dir: side, qty: how === "turn" && took ? took : f.qty, fees: fees.map((v, i) => v + f.fees[i] * own) });
    }
    if (how === "turn" && !(left > 1e-9 * f.qty)) continue;
    if (how !== "close") {
      const to = how === "turn" ? -dir : dir, lot = f.whole && lots.find((l) => l.dir === to);
      const mine = how === "turn" ? f.fees.map((v) => (v * left) / f.qty) : [...f.fees];
      // an exchange goes by the average price of the whole position, and by that of 1 over the price where a contract is paid in its coin
      if (lot) { lot.in = f.coin() ? (lot.qty + left) / (lot.qty / lot.in + left / f.price) : (lot.in * lot.qty + f.price * left) / (lot.qty + left); lot.qty += left; mine.forEach((v, i) => { lot.fees[i] += v; }); } else lots.push({ qty: left, in: f.price, entry: f.at, dir: to, fees: mine });
    }
  }
  return { link, lost, unsure, open: [...books.values()].reduce((t, l) => t + l.length, 0) };
}
/**
 * Which of the cost columns are in the P&L already, as their places in `costs`: price move times size times one number
 * for each market is the P&L before all costs, so the P&L falls short of it by those that are in it. Null when the
 * numbers don't settle it. `list` holds { pnl, costs, move, sym }, with each cost as a positive number.
 */
function costsIn(list, places) {
  const n = list[0]?.costs.length ?? 0, round = 0.51 * 10 ** -places, use = list.filter((t) => t.move && t.pnl !== null && (!n || Math.max(...t.costs.map(Math.abs)) > 6 * round)), sets = n > 3 ? [[], [...Array(n).keys()]] : Array.from({ length: 2 ** n }, (_, b) => [...Array(n).keys()].filter((i) => (b >> i) & 1));
  const slack = (t) => 1.1 * round + 1e-7 * Math.abs(t.pnl) + 0.1 * Math.min(...t.costs.filter(Boolean).map(Math.abs), n ? Infinity : 0), whole = (t, set) => set.reduce((v, i) => v + t.costs[i], t.pnl);
  const decide = (score, enough) => { const top = Math.max(...score), first = score.indexOf(top); return enough && top >= 0.95 && score.lastIndexOf(top) === first && (!n || score.some((v) => v < 0.5)) ? sets[first] : null; };
  const plain = decide(sets.map((set) => use.filter((t) => Math.abs(whole(t, set) - t.move) <= slack(t)).length / use.length), use.length >= 3);
  if (plain) return plain;
  // one contract is worth its own amount for each point: the largest move of a market shows it, and the others must agree.
  // A trade whose costs stand to its move as they do there fits every answer, so it proves nothing.
  const by = new Map();
  for (const t of use) { const k = t.sym ?? ""; if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
  const load = (t) => t.costs.reduce((v, c) => v + c, 0) / t.move, groups = [...by.values()].map((g) => { const top = g.reduce((a, b) => (Math.abs(b.move) > Math.abs(a.move) ? b : a)); return { top, rest: n ? g.filter((t) => Math.abs(load(t) - load(top)) > 0.1 * Math.abs(load(top)) + 1e-12) : [] }; }).filter((g) => g.rest.length > 1), all = groups.reduce((t, g) => t + g.rest.length, 0);
  return decide(sets.map((set) => groups.reduce((sum, { top, rest }) => { const k = whole(top, set) / top.move; return sum + (k > 0 ? rest.filter((t) => Math.abs(whole(t, set) - k * t.move) <= slack(t)).length : 0); }, 0) / all), all >= 3);
}

/* ---------- trades ---------- */

/**
 * The rows that a list holds twice, because the same export was joined to it again or the dates of two exports overlap:
 * `twice`, and `alike`, those that only look like an earlier one. `file` on each row is the part it stands in. An overlap
 * has its rows in both parts, one after the other. Equal rows here and there prove nothing: two journals that write only
 * the day, and stop at the same loss, share many losses and hardly a win, so without those rows luck would look like an
 * edge. So four in five rows of the stretch that two parts would share must follow each other in both, and what they say
 * besides the day and their number `id` must be as rare as 20 throws of a coin that all land right. The
 * rows of the file tell how rare. NinjaTrader and TradingView number the trades of each export from 1 and start its running `totals`
 * at 0: when every part counts from 1 like that, the number and the totals say nothing about which trade it is.
 */
function repeats(body, id, totals) {
  const parts = [], places = new Map(), twice = new Set(), alike = new Set(), share = new Map(), day = (x) => when(x, false) ?? when(x, true), cell = (x) => String(x ?? "").trim();
  for (const r of body) (parts[r.file] ??= []).push(r);
  const own = new Set(id >= 0 && parts.every((rows) => { const n = new Set(rows.map((r) => cell(r[id])).filter(Boolean)); for (let k = 1; k <= n.size; k++) if (!n.has(String(k))) return false; return n.size > 0; }) ? [id, ...totals] : []);
  const said = (r) => r.map((x, i) => { const s = i === id || own.has(i) ? "" : cell(x), d = /^\D{0,12}\d/.test(s) ? day(s) : null; return d === null ? s : d % DAY; }).join("\u0001"), bits = once(() => { for (const r of body) share.set(said(r), (share.get(said(r)) ?? 0) + 1 / body.length); return (r) => -Math.log2(share.get(said(r))); });
  parts.forEach((rows, f) => {
    // two equal rows of one part are two trades: the first, the second and so on are looked for one by one
    const nth = new Map(), by = new Map(), mine = rows.map((r) => { const k = r.map((x, i) => (own.has(i) ? "" : cell(x))).join("\u0001"), i = (nth.get(k) ?? 0) + 1; nth.set(k, i); return `${i}\u0001${k}`; });
    mine.forEach((k, j) => { for (const [e, i] of places.get(k) ?? []) { if (!by.has(e)) by.set(e, []); by.get(e).push([i, j]); alike.add(rows[j]); } });
    for (const [e, hits] of by) {
      const [[i0, j0], [i1, j1]] = [hits[0], hits.at(-1)], after = [parts[e].length - 1 - i1, rows.length - 1 - j1], span = Math.max(i1 - i0, j1 - j0) + Math.min(i0, j0) + Math.min(...after);
      const on = hits.filter(([i, j], q) => q && i === hits[q - 1][0] + 1 && j === hits[q - 1][1] + 1).length;
      if (on >= 0.8 * span && hits.reduce((t, [, j]) => t + bits()(rows[j]), 0) >= 20) for (const [, j] of hits) twice.add(rows[j]);
    }
    mine.forEach((k, j) => { const p = places.get(k); if (!p) places.set(k, [[f, j]]); else if (p.length < 50) p.push([f, j]); });
  });
  return { twice, alike };
}
/** Interactive Brokers' statement puts every section in one file, and its name in the first cell of each row. */
function ibkr(rows) {
  if (!rows.some((r) => r[0] === "Trades" && r[1] === "Header")) return rows;
  const list = rows.filter((r) => r[0] === "Trades" && (r[1] === "Header" || (r[1] === "Data" && /^(?:order|trade)$/i.test(r[2] ?? ""))));
  return list.length > 1 ? list : rows;
}
/** "a,b" over "1,2" is a table with two columns, not a list of 1.2s. */
const twoColumns = (lines, good) => !good[0] && [",", ";", "\t"].some((c) => lines.every((l) => l.split(c).length === 2));
/** The text of a CSV or a list of numbers, or { rows } from a spreadsheet. */
export function parseTrades(input) {
  const sheet = typeof input === "object" && input !== null && Array.isArray(input.rows), warnings = [];
  if (!sheet) {
    const lines = String(input).replace(/^\uFEFF/, "").split(/\r\n?|\n/).filter((l) => l.trim() !== ""), good = lines.map(single);
    if (!lines.length) fail("The file is empty.");
    const n = good.filter(Boolean).length, rest = lines.filter((_, i) => !good[i] && i > 0);
    const sums = rest.filter((l) => /^\W*(?:grand |sub)?(?:total|sum|net|balance)\b/i.test(l));
    if (n >= lines.length / 2 && lines.filter((l, i) => good[i] && /\d\s*%\s*$/.test(l)).length > n / 2) percent(); // a list of numbers, and not a report with a margin level in it
    const counted = n > 2 && lines.filter((_, i) => good[i]).every((l, i) => new RegExp(`^\\s*${i + 1}\\s+\\S`).test(l)); // "1 120.50", "2 180.25": a number and a profit
    if (n && !counted && (n >= 0.8 * lines.length || rest.length === sums.length) && !lines.some((l, i) => !good[i] && l.split(/[,;\t]/).length > 2) && !twoColumns(lines, good)) {
      const keep = lines.filter((_, i) => good[i]), { comma, sure } = style(keep, /^[^.]*$/.test(keep.join("")) && keep.some((l) => /,\d{1,2}$/.test(l)) ? ";" : ",");
      if (!sure) warnings.push(`${readAs(keep.find((l) => /[.,]/.test(l)), comma)}.`);
      if (comma && keep.every((l) => l.includes(","))) warnings.push(`Numbers like ${keep[0].trim()} were read with a comma as the decimal mark.`);
      if (sums.length) warnings.push(`${count(sums.length, "total")} left out: ${sums[0].trim().slice(0, 40)}.`);
      const lost = rest.filter((l) => !sums.includes(l));
      if (lost.length) warnings.push(`${count(lost.length, "line")} left out, because ${lost.length === 1 ? "it is" : "they are"} not a number: ${lost[0].trim().slice(0, 40)}.`);
      return done({ source: "numbers", trades: keep.map((l) => ({ pnl: amount(l, comma) })), currency: null, capital: null, warnings });
    }
  }
  const { sep, rows } = sheet ? { sep: ",", rows: input.rows } : table(String(input));
  if (!rows.length) fail("The file is empty.");
  const mt5 = sheet && !input.signed && mtAbroad(rows) ? metaTrader(rows) : null;
  if (mt5) return reported(mt5);
  const kept = ibkr(rows), all = tables(kept).map((t) => ({ ...t, rows: kept })), alone = all.length ? null : foreignAt(rows, sep), hasMoney = ({ rows: q, h, end }) => q[h].some((x, i) => rank(tidy(x)) < 99 && q.slice(h + 1, end).some((r) => bare(r[i])));
  if (alone) all.push({ ...alone, rows });
  if (!all.length) noColumn(rows[0]);
  const { rows: list, h, end, name } = all.find((t) => hasMoney(t) && !/^open /i.test(t.name ?? "")) ?? all.find(hasMoney) ?? all[0];
  const rest = all.filter((t) => t.h !== h && hasMoney(t) && !/^open /i.test(t.name ?? "")).reduce((t, q) => t + q.end - q.h - 1, 0);
  if (name && all.filter(hasMoney).length > 1) warnings.push(`The file holds several tables. The one named ${name} was read.`);
  else if (rest) warnings.push(`The file holds several lists with different columns. Only the first was read, and ${count(rest, "row")} of the others left out.`);
  const styled = new Set(sheet ? list.slice(h + 1, end).flatMap((r) => r.days ?? []) : []); // the columns that a workbook shows as days
  const own = list[h].map(tidy), same = (r) => r.length >= own.length && own.every((x, i) => tidy(r[i]) === x), english = own.includes("type") && list.slice(h + 1, h + 9).some((r) => r.some((x) => /^(?:entry|exit) (?:long|short)$/i.test(String(x).trim())));
  let files = 0;
  const odd = english ? null : anyLanguage(list[h], list.slice(h + 1, end).filter((r) => { if (same(r)) { files++; return false; } if (files) r.file = files; return true; }), sep), head = odd?.head ?? own;
  if (odd?.lost) fail("This looks like TradingView's list of trades in another language, and its columns can't be told apart. Set TradingView to English, and export the whole list again.");
  if (head.some((x) => /\b(?:shares|ctrs|contracts|units)\b.*(?:profit|pnl|p ?& ?l)/.test(x))) fail("This list puts the size and the profit in one column, as TradeStation does. Make a file with one column, Net profit, and one row for each trade.");
  let body = list.slice(h + 1, end).map((r) => (odd && !same(r) ? Object.assign([...r], { gap: r.gap, [odd.type]: odd.say.get(String(r[odd.type] ?? "").trim()) ?? r[odd.type] }) : r));
  // a size with its coin behind it, as Binance writes it: 0.25ETH
  const coin = own.findIndex((x) => x === "symbol"), glued = coin < 0 ? -1 : own.findIndex((x) => x === "quantity");
  if (glued >= 0 && /[a-z]$/i.test(String(body[0]?.[glued] ?? "").trim())) body = body.map((r) => { const q = String(r[glued] ?? "").trim(), unit = /^[\d.,]*\d([a-z\d]*[a-z])$/i.exec(q)?.[1]; return unit && String(r[coin]).toUpperCase().startsWith(unit.toUpperCase()) ? Object.assign([...r], { gap: r.gap, [glued]: q.slice(0, -unit.length) }) : r; });
  // backtrader's own clock counts the days since the year 1
  own.forEach((x, i) => { if (/^dt ?(?:open|clos)/.test(x)) body = body.map((r) => (/^7[0-5]\d{4}(?:\.\d+)?$/.test(String(r[i]).trim()) ? Object.assign([...r], { gap: r.gap, [i]: new Date(Math.round((r[i] - 719163) * 86400) * 1000).toISOString() }) : r)); });
  const col = (i) => body.map((r) => String(r[i] ?? "")), raw = (i) => body.map((r) => r[i]), others = once(() => habit(body, head.length));
  const find = (...res) => { for (const re of res) { const i = head.findIndex((x) => re.test(x)); if (i >= 0) return i; } return -1; }, has = (...names) => names.every((x) => head.includes(x));

  // more cells than the header: a comma inside a number moved everything after it one place to the right
  if (!sheet) {
    const wide = body.findIndex((r) => r.length > head.length && (r.slice(head.length).some((x) => !empty(x)) || (sep === "," && body.some((q) => q.length === head.length))));
    if (wide >= 0) fail(`A row has ${count(body[wide].length, "cell")} and the header has ${head.length}: ${body[wide].join(sep).slice(0, 60)}. Is a number written with a comma and no quotes?`);
  }

  // "Profit (EUR)" comes before "Profit", and a currency alone lifts no other name: Myfxbook has "ProfitMissed(EUR)" beside
  // "Profit". A day's or an account's profit, and the best one there was, come last: they are read when there is no other
  const coin1 = new RegExp(` (?:${CODES}|\\$|€|£)$`, "i"), twin = (x, i) => { const y = x.replace(coin1, ""); return y !== x && head.some((z, k) => k !== i && (z === y || z.startsWith(`${y} `))); }, aside = ([, i]) => (/\b(?:best|day|daily|previous)\b|^account (?!currency)/.test(head[i]) ? 1 : 0);
  const names = head.map((x, i) => [rank(x) - (twin(x, i) ? 0.5 : 0), i]).filter(([r]) => r < 90).sort((a, b) => aside(a) - aside(b) || a[0] - b[0] || a[1] - b[1]);
  const share = (i, test) => { const v = raw(i).filter((x) => !empty(x)); return v.length ? v.filter(test).length / v.length : 0; };
  const money = names.filter(([, i]) => share(i, (x) => /%\s*$/.test(String(x))) < 0.5);
  if (!money.length) percent();
  let pick = money.find(([, i]) => share(i, (x) => bare(x)) >= 0.5) ?? money[0];
  // a running total under the name of a profit: another column holds what each trade adds to it
  if (!odd && !english) {
    const sum = numbers(raw(pick[1]), sep, others), part = head.findIndex((x, i) => i !== pick[1] && !/%|\b(?:balance|pct|percent|return|size|qty|quantity|volume|contracts|shares|lots?|units|price|rate|days?|bars?|duration)\b/.test(x) && share(i, (v) => bare(v)) >= 0.9 && ((q) => addsUp(q.all, sum.all, Math.min(q.places, sum.places)))(numbers(raw(i), sep, others)));
    if (part >= 0) { warnings.push(`The P&L was read from the column ${String(list[h][part]).trim()}, because ${String(list[h][pick[1]]).trim()} adds it up.`); pick = [0, part]; }
  }
  const P = pick[1];
  // AmiBroker calls the exit "Ex. date" and "Ex. Price", the entry only "Date" and "Price", and the side "Trade"
  const ami = head.some((x) => /^ex\. ?date/.test(x)), closer = find(/^clos(?:e|ing) (?:direction|side)$/);
  const SIDES = [/^type$/, /^side$/, /^(?:buy|long)\/(?:sell|short)$/, /^market pos/, /^(?:trade |position |open(?:ing)? |entry )?direction$/, /^action$/, /^(?:trade type|position side|long\/short|l\/s)$/, ...(ami ? [/^trade$/] : [])];
  // a side in one letter, or in Spanish or Portuguese, is written out, so that everything below finds it. "S" alone under Type can be a stock, and Hyperliquid's A and B are neither
  const SAID = { b: "buy", l: "long", s: "s", compra: "buy", comprar: "buy", venta: "sell", venda: "sell", vender: "sell" }, low = (x) => String(x ?? "").trim().toLowerCase();
  head.forEach((x, i) => {
    if (i !== closer && !SIDES.some((re) => re.test(x))) return;
    const there = new Set(raw(i).map(low).filter((w) => Object.hasOwn(SAID, w)));
    if (!there.size || (x === "type" && there.size < 2 && [...there][0].length < 2) || share(i, (w) => there.has(low(w))) < 0.9) return;
    body = body.map((r) => (there.has(low(r[i])) ? Object.assign([...r], { gap: r.gap, [i]: low(r[i]) !== "s" ? SAID[low(r[i])] : there.has("l") ? "short" : "sell" }) : r));
  });
  const at = {
    pnl: P, id: find(/^trade ?(?:#|number|no\.?|num\.?|id)?$/, /^(?:#|id|no\.?|n°|nr\.?|position|deal)$/, /^(?:n°|nr\.?|no\.?|#).*trade|trade.*(?:#|n°|id)$/), type: find(...SIDES), signal: find(/^signal$/),
    way: find(/^direction$/, /^entry$/), qty: -1, cum: find(/^cum.*(?:p ?& ?l|pnl|profit)(?!.*%)/), cumPct: find(/^cum.*(?:p ?& ?l|pnl|profit).*%/), status: find(/^(?:status|state)$/), sample: find(/^sample(?: type)?$/, /^is ?\/ ?oos$/), sym: -1,
  };
  // the column that says long or short, buy or sell, before one that says market or limit
  const sided = (i) => share(i, (x) => /\b(?:long|short|buy|sell|bought|sold)\b/i.test(String(x))) >= 0.5, side1 = SIDES.map((re) => head.findIndex((x, i) => re.test(x) && i !== at.type && sided(i))).find((i) => i >= 0) ?? -1;
  if (at.type >= 0 && !sided(at.type) && side1 >= 0 && !share(at.type, (x) => /^(?:entry|exit)/i.test(String(x).trim()))) at.type = side1;
  // a number is no name, and a name is no size: Bybit calls the market Contracts
  const named1 = (i) => share(i, (x) => /[a-z]/i.test(String(x))) >= 0.5, pickBy = (test, ...res) => { for (const re of res) { const i = head.findIndex((x, k) => re.test(x) && test(k)); if (i >= 0) return i; } return -1; };
  at.sym = pickBy(named1, /^(?:symbol|ticker|instrument|market|(?:currency |forex |trading )?pair|underlying|contract|product|security|asset)(?: name)?$/, /^(?:symbols|contracts|code|coin)$/, has("ticket") ? /^item$/ : /$^/);
  // eToro has no column for the market: its Action says "Buy Apple"
  if (at.sym < 0 && has("action", "open rate")) {
    const a = head.indexOf("action");
    body = body.map((r) => Object.assign([...r], { gap: r.gap, [head.length]: same(r) ? "symbol" : String(r[a] ?? "").trim().replace(/^(?:buy|sell|long|short)\s+/i, "") }));
    at.sym = head.length; head.push("symbol");
  }
  // and a forex journal can keep the pair under Currency: that is the market, and not the money that the profit is in
  // a column that names the account's or the result's own currency comes first: then Currency beside it is what the market is quoted in
  let purse = find(/^(?:account|profit|p ?& ?l|pnl|result) (?:currency|ccy)$|^currency (?:of )?(?:account|profit|p ?& ?l|pnl|result)$/, /^(?:currency(?: ?primary)?|ccy)$/);
  if (purse >= 0 && share(purse, (x) => PAIR.test(String(x).trim())) >= 0.5) { if (at.sym < 0) at.sym = purse; purse = -1; }
  at.qty = pickBy((i) => share(i, (x) => /^[-+(]?[\s\d.,]*\d/.test(String(x).trim())) >= 0.5, /^(?:(?:position |trade |total )?size(?: qty)?|contracts|(?:trade |buy |clos(?:ed|ing) )?quantity|(?:paired )?qty\.?|volume|closed vol\.?|lots?|shares|units(?:\/lots)?|sz)$/, has("stake amount") || has("trade p/l", "position") ? /^amount$/ : /$^/);
  const twins = (re) => head.map((x, i) => (re.test(x) ? i : -1)).filter((i) => i >= 0), prices = twins(new RegExp(`^price(?: (?:${CODES}))?$`, "i"));
  // Tradovate's Position History has the average of the whole position as Avg. Buy, and the price of the trade as Buy Price
  at.priceIn = find(/^(?:entry|open(?:ing)?|buy) ?(?:price|rate|level)/, /^(?:avg\.?|average) (?:entry|buy)|^cost per share$/); at.priceOut = find(/^(?:exit|clos(?:e|ing)|sell) ?(?:price|rate|level)/, /^(?:avg\.?|average) (?:exit|close|sell)|^proceeds per share$/, ami ? /^ex\. ?price/ : /$^/);
  if (ami && at.priceIn < 0) at.priceIn = head.indexOf("price");
  if (at.priceIn < 0 && prices.length > 1) { at.priceIn = prices[0]; at.priceOut = prices.at(-1); }
  at.price = prices.length === 1 ? prices[0] : find(/^(?:px|(?:fill|filled|exec|executed|trade|average|avg\.?|t\.) price)$/);

  /* The day and the time of the entry and the exit: [the column with the date, the column with the time when it stands apart] */
  const isDate = (i) => share(i, (x) => when(x, false) !== null || when(x, true) !== null || when(x, "year") !== null) >= 0.5 && !(/index$/.test(head[i]) && share(i, (x) => /^\s*\d+\s*$/.test(String(x))) >= 0.5), isClock = (i) => share(i, (x) => (typeof x === "number" ? x >= 0 && x < 1 : /^\s*\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?\s*(?:[ap]\.?m\.?)?\s*$/i.test(x))) >= 0.5;
  const OUT = [/(?:exit|clos(?:e|ed|ing)|sell|sold).*(?:time|date|stamp)|(?:time|date) ?(?:of )?(?:exit|clos)|^dt ?clos|^ex\. ?date/, /^(?:exit(?:ed)?|closed?)(?: at| on| index)?$/], IN = [/(?:entry|entered|open(?:ed|ing)?|buy|bought).*(?:time|date|stamp)|(?:time|date) ?(?:of )?(?:entry|open)|^dt ?open/, /^(?:entry|entered|open(?:ed)?)(?: at| on| index)?$/]; // vectorbt's "Exit Index" is a time, or the number of a bar
  const pickOf = (list, test) => { for (const re of list) { const i = head.findIndex((x, k) => re.test(x) && test(k)); if (i >= 0) return i; } return -1; };
  const plain = twins(/time|date|^day$/).filter((i) => ![...OUT, ...IN].some((re) => re.test(head[i]))), days = plain.filter(isDate), pair = days.filter((i) => head[i] === head[days[0]]);
  // "Entry" over 21,350.25 can be a price of the Nasdaq, or a day as Excel counts them. It is a day when the workbook shows it as one, when it or the exit stands within
  // two days of the date in the same row, and in a file with no other date when the rows run one way: days in a list do, prices don't
  const loose = twins(/^(?:entry|exit|open|close)(?: at)?$/).filter((i) => share(i, (x) => SERIAL.test(String(x))) >= 0.5), counted = once(() => {
    if (loose.some((i) => styled.has(i))) return true;
    const said = twins(/time|date|^day$/).filter((i) => !loose.includes(i) && !/expir|matur/.test(head[i]) && isDate(i)), both = body.filter((r) => loose.some((i) => SERIAL.test(String(r[i])))), beside = (r) => said.some((k) => [false, true, "year"].some((how) => loose.some((i) => Math.abs(r[i] - 25569 - (when(r[k], how) ?? NaN) / DAY) <= 2)));
    return said.length ? both.filter(beside).length >= 0.9 * both.length : loose.some((i) => { const steps = both.slice(1).map((r, k) => Math.sign(r[i] - both[k][i])), up = steps.filter((v) => v > 0).length, down = steps.filter((v) => v < 0).length; return Math.min(up, down) <= 0.02 * (up + down); });
  }), isDay = (i) => isDate(i) && (!loose.includes(i) || counted());
  let out = pickOf(OUT, isDay), into = pickOf(IN, isDay);
  if (ami && into < 0) into = head.findIndex((x) => /^date(?:\/time)?$/.test(x));
  const named = out >= 0, joined = !named && days.length ? pickOf(IN, isClock) : -1;
  // IG writes the close twice, as TextDate without a time and as DateUtc, and the opening as OpenDateUtc: the column with the opening's own name is its other half
  const half = out < 0 && into >= 0 ? days.find((i) => head[into].replace(/^(?:open(?:ed|ing)?|entry) /, "") === head[i]) : undefined;
  if (out < 0 && days.length) { out = half ?? pair.at(-1); if (into < 0 && pair.length > 1) into = pair[0]; }
  const late = out < 0 && into >= 0;
  if (late) out = into;
  const bareDay = (i) => i >= 0 && share(i, (x) => (typeof x === "number" ? x % 1 !== 0 : /\d:\d{2}|[ ;T]\d{6}$/.test(x))) < 0.5, spare = plain.find(isClock) ?? -1;
  at.out = [out, bareDay(out) ? (pickOf(OUT, isClock) >= 0 ? pickOf(OUT, isClock) : spare) : -1];
  at.in = joined >= 0 ? [out, joined] : [into, bareDay(into) ? pickOf(IN, isClock) : -1];
  const dated = out >= 0;

  if (!sheet && head[P + 1] === "" && body.some((r) => /^\W*\d{1,3}$/.test(String(r[P]).trim()) && /^\d{3}(?:\.\d+)?\)?$/.test(String(r[P + 1] ?? "").trim()))) fail(`A number in the column ${String(list[h][P]).trim()} is written with a comma and no quotes, so it stands in two cells.`);
  const styles = {}, num = (r, i) => (i < 0 ? null : amount(r[i], (styles[i] ??= style(raw(i), sep, i === P ? others : () => others() ?? (sep === "," ? false : null))).comma));
  // headers repeated by joined files, or on every page of one list
  let file = 0;
  body = body.filter((r) => { if (same(r)) { file++; return false; } r.file = file; return true; });
  const kinds = at.type >= 0 ? col(at.type) : [], tv = at.id >= 0 && kinds.some((v) => /^exit/i.test(v.trim()));
  if (file) {
    const { twice, alike } = repeats(body, at.id, twins(/^cum|\b(?:balance|equity)\b/)), n = body.length, both = into >= 0 && into !== out && !bareDay(out);
    // TradingView's trade has a row for the entry and one for the exit: it goes only when both stand there twice, because two versions can share an entry
    if (tv) { const trade = new Map(); let id = ""; for (const r of body) { id = String(r[at.id] ?? "").trim() || id; const k = `${r.file}|${id}`; if (!trade.has(k)) trade.set(k, []); trade.get(k).push(r); } for (const g of trade.values()) if (!g.every((r) => twice.has(r))) g.forEach((r) => twice.delete(r)); }
    body = body.filter((r) => !twice.has(r));
    const kept = body.filter((r) => alike.has(r)).length;
    if (body.length < n) warnings.push(`${count(n - body.length, "row")} left out, because ${n - body.length === 1 ? "it stands" : "they stand"} in the file twice.`);
    if (kept > (both ? 0 : 0.05 * n)) warnings.push(`${count(kept, "row")} ${kept === 1 ? "is" : "are"} the same as ${kept === 1 ? "a row" : "rows"} under an earlier header, and stayed in, because two trades can look alike. If the file holds one list twice, take one of them out.`);
  }
  // totals, and the figures that stand under a list
  const first = (r) => String(r.find((x) => !empty(x)) ?? "").trim(), hasDay = (r) => dated && /\d/.test(String(r[out] ?? "")), days1 = body.filter(hasDay).length, lastDay = body.findLastIndex(hasDay) + 1;
  const adds = (r) => { const v = body.filter((q) => q !== r).reduce((t, q) => t + (num(q, P) ?? 0), 0); return Math.abs(v - (num(r, P) ?? NaN)) < 0.01 + 1e-6 * Math.abs(v); };
  // SUM and TOTAL are also tickers: a row with a date, or a short name in capitals, is a total only when it adds up
  const isSum = (r) => (r.slice(0, 4).some((x) => /^(?:grand |sub-? ?)?totals?\b/i.test(String(x ?? "").trim())) || /^(?:sum|summary)\b/i.test(first(r))) && (dated ? !hasDay(r) : !/^(?:SUM|TOTAL)$/.test(first(r))) || (/^(?:sum|totals?)$/i.test(first(r)) && adds(r));
  const STAT = /^(?:net|gross|average|avg\.?|win ?(?:rate|%|ning)|winners?|losers?|wins|losses|profit(?: factor)?|expectancy|max(?:imum)?|min(?:imum)?|best|worst|largest|median|sharpe|number of|no\. of|# of|count|trades|commissions?|fees)\b/i, ticker = (x) => /^[A-Z.]{1,6}$/.test(x);
  // the last row of a file that was cut off has fewer cells than the others, and its last cell may be half a number
  const end1 = body.at(-1), digit = (r) => /^\s*\d/.test(String(r?.[0] ?? ""));
  if (!sheet && body.length > 2 && end1.length < head.length && body.filter((r) => r.length < head.length).length <= 1 + 0.02 * body.length && (digit(body.at(-2)) ? digit(end1) : end1.length > 1 && !STAT.test(first(end1))) && !isSum(end1)) {
    const half = P >= end1.length - 1;
    warnings.push(`The file looks cut off: its last row has ${count(end1.length, "cell")} and the header has ${head.length}.${half ? " That row was left out." : ""} Export the file again to have the rest.`);
    if (half) body.pop();
  }
  let foot = body.length;
  if (!tv && days1 > 1 && days1 >= 0.6 * lastDay) foot = lastDay;
  else if (!tv && !dated) { const gap = body.findLastIndex((r) => r.gap); while (foot && STAT.test(first(body[foot - 1])) && !ticker(first(body[foot - 1]))) foot--; if (gap > 0 && body.slice(gap).filter((r) => STAT.test(first(r)) || isSum(r)).length >= 0.5 * (body.length - gap)) foot = Math.min(foot, gap); }
  // under the last closing date, a row that has an opening date is a trade that is still open
  const stillOpen = (r) => named && into >= 0 && into !== out && /\d/.test(String(r[into] ?? "")), tail = body.slice(foot).filter((r) => !isSum(r)), under = tail.filter((r) => !stillOpen(r)), sums = body.filter(isSum).length;
  body = body.slice(0, foot).filter((r) => !isSum(r));
  const mostly = days1 > 1 && days1 >= 0.8 * body.length;
  if (sums) warnings.push(`${count(sums, "total row")} left out.`);
  if (tail.length > under.length) warnings.push(`${count(tail.length - under.length, "open trade")} left out.`);
  if (under.length) warnings.push(`${count(under.length, "row")} under the list left out${first(under[0]) ? `: ${under.slice(0, 3).map(first).join(", ").slice(0, 60)}` : ""}.`);
  if (!body.length) fail("The file has a header and no trades.");

  const parts = [out, into].filter((i) => i >= 0).flatMap((i) => col(i).map((v) => /^(\d{1,2})[-./](\d{1,2})[-./](\d{4}|\d{2})(?!\d)/.exec(v.trim())).filter(Boolean)), kindsOf = (k) => new Set(parts.map((m) => m[k])).size;
  // 24-01-16: the year stands first when the first number hardly changes and the last one does
  const yearFirst = parts.length > 1 && parts.every((m) => m[3].length === 2 && +m[1] > 12 && +m[2] <= 12) && kindsOf(1) < kindsOf(3), dayFirst = yearFirst ? "year" : parts.some((m) => +m[1] > 12);
  if (parts.length && !dayFirst && !parts.some((m) => +m[2] > 12)) warnings.push("Dates like 03/04 could be read either way. They were read month first.");
  const time = (r, [i, j]) => { const day = i >= 0 ? when(r[i], dayFirst) : null; return day === null || j < 0 ? day : day + (clock(r[j]) ?? 0); };
  const label = String(list[h][P]).trim(), code = new RegExp(`(?:^|[\\s(])(${CODES})\\)?$`, "i").exec(label)?.[1]?.toUpperCase() ?? null;
  const currency = code ?? dollar(label) ?? col(P).map(dollar).find(Boolean) ?? new RegExp(`\\d\\s?(${CODES})$`).exec(String(body[0]?.[P] ?? "").trim())?.[1] ?? null;
  num(body[0], P);
  if (!styles[P].sure) warnings.push(`${readAs(raw(P).find((v) => typeof v === "string" && /[.,]/.test(v)), styles[P].comma)}. If that is wrong, write the numbers with two decimals.`);
  if (styles[P].mixed) warnings.push(`The column ${label} uses a comma as the decimal mark in some rows and a dot in others. Each number was read by its own mark.`);
  if (pick[0] >= 20) warnings.push(`The only profit column is ${label}, so every amount here is in that unit and not in money.`);
  if (late) warnings.push("The file has no close time. The open time was used to put the trades in order.");
  const set = { currency, capital: null, warnings };
  const long = (r, i) => { const t = i < 0 ? "" : String(r[i]).toLowerCase(); return /short|sell/.test(t) ? -1 : /long|buy/.test(t) ? 1 : null; };

  /* TradingView's list: an entry row and an exit row for each trade */
  const isExit = (r) => /^exit/i.test(String(r[at.type]).trim()), isEntry = (r) => /^entry/i.test(String(r[at.type]).trim());
  if (tv) {
    // rows of one trade stand together; an entry and an exit that stand apart meet by their number
    const groups = [], waiting = new Map();
    let id = "";
    for (const r of body) {
      id = String(r[at.id] ?? "").trim() || id;
      if (!id || !(isExit(r) || isEntry(r))) continue;
      const last = groups.at(-1), part = isExit(r) ? "exits" : "entries";
      let g = last?.id === id && last.file === r.file && !(part === "entries" && last.entries.length) ? last : waiting.get(id);
      if (g && g !== last && (g.file !== r.file || g[part].length)) g = null;
      if (!g) { g = { id, file: r.file, entries: [], exits: [] }; groups.push(g); }
      g[part].push(r);
      if (g.exits.length && g.entries.length) waiting.delete(id); else waiting.set(id, g);
    }
    const caps = [], out = [];
    let open = 0, bad = 0;
    for (const g of groups) {
      const e = g.entries[0];
      if (!g.exits.length) { open++; continue; }
      for (const x of g.exits) {
        const paid = num(x, P) === null && e && g.exits.length === 1 ? e : x; // MultiCharts writes the profit on the entry
        const pnl = num(paid, P), cum = num(paid, at.cum), pct = num(paid, at.cumPct);
        if (pnl === null) { bad++; continue; }
        // Cumulative P&L over cumulative % is the account the test started with. The % is rounded, so use the large ones.
        if (cum !== null && pct !== null && Math.abs(pct) >= 1) caps.push([Math.abs(pct), (cum / pct) * 100]);
        out.push({ id: Number(g.id), pnl, cum, exit: time(x, at.out), entry: e ? time(e, at.out) : null, qty: num(x, at.qty), in: e ? num(e, at.price) : null, out: num(x, at.price), dir: long(x, at.type) ?? (side1 >= 0 && e ? long(e, side1) : null), open: odd ? x.some((c) => /^(?:open|开盘价|未決済)$/i.test(String(c ?? "").trim())) : at.signal >= 0 && /^open$/i.test(String(x[at.signal] ?? "").trim()) });
      }
    }
    // an exit named Open is a position still running, unless later trades have closed since
    const closed = Math.max(...out.filter((t) => !t.open).map((t) => t.exit ?? -Infinity)), keep = out.filter((t) => { const running = t.open && !(t.exit !== null && t.exit < closed); if (running) open++; return !running; });
    keep.forEach((t) => delete t.open);
    if (keep.every((t) => Number.isFinite(t.id)) && file === 0) keep.sort((a, b) => a.id - b.id);
    if (odd) warnings.push(`The header isn't ${own.includes("date and time") || own.includes("date/time") ? "TradingView's usual one" : "in English"}. The profit was read from the column ${label}, ${odd.why}${open ? "" : ". If the last trade is still open, it was counted"}.`);
    if (odd?.broken) warnings.push("The running total in the file doesn't follow from its trades, so some of them may be missing or changed.");
    // TradingView numbers its trades one after the other
    const nums = file ? [] : [...new Set(groups.map((g) => Number(g.id)))], gone = nums.length && nums.every(Number.isInteger) ? nums.reduce((a, b) => Math.max(a, b)) - nums.reduce((a, b) => Math.min(a, b)) + 1 - nums.length : 0;
    if (gone > 0) warnings.push(`${count(gone, "trade number")} ${gone === 1 ? "is" : "are"} missing from the list, so this is not the whole backtest. Export the whole list.`);
    if (open) warnings.push(`${count(open, "open trade")} left out.`);
    if (bad) warnings.push(`${count(bad, "trade")} left out, because the P&L can't be read.`);
    caps.sort((a, b) => b[0] - a[0]);
    set.capital = caps.length && caps[0][1] > 0 ? Number(caps[0][1].toPrecision(3)) : null;
    return done({ ...set, source: "tradingview", trades: keep });
  }

  /* a list where a trade opens on one row and closes on another: MetaTrader's deals, a log of entries and exits, or fills */
  // still running, in the same table as the closed ones: FX Blue writes "Open position" and "Pending order", with a close time in 1970
  const each = named && into >= 0 && into !== out, never = (r) => each && /(?:^|\D)(?:1970|1900|1899|0001)(?:\D|$)/.test(String(r[out] ?? "")) && time(r, at.in) > (time(r, at.out) ?? -Infinity), some = body.length;
  // only the column that says what a row is: the same words in a comment, a tag or the name of an entry belong to a closed trade
  const kindAt = twins(/^(?:(?:trade |position |deal |order |transaction )?(?:type|kind|status|state|side|direction)|trade|dir|action|event|operation|transaction|(?:position )?effect|leg|entry ?\/ ?exit|open ?\/ ?close)$/), says = (re) => (r) => kindAt.some((i) => re.test(String(r[i] ?? "").trim())), pending = says(/^(?:pending order|working order)$/i), stays = says(/^open (?:position|trade)$/i);
  body = body.filter((r) => !never(r) && !pending(r));
  const said = (r, i) => String(r[i] ?? "").trim().toLowerCase().replace(/[_-]/g, " "), ways = at.way >= 0 ? col(at.way).map((v) => v.trim().toLowerCase()) : [], deals = ways.some((v) => v === "out") && ways.some((v) => v === "in");
  const logs = (i) => { const v = body.map((r) => said(r, i)).filter((x) => x && !TURNS.test(x)), a = v.filter((x) => OPENS.test(x)).length, b = v.filter((x) => SHUTS.test(x)).length; return a > 0 && b > 0 && a + b >= 0.9 * v.length && a >= 0.1 * v.length; };
  const find1 = () => (deals ? at.way : head.findIndex((x, i) => /^(?:event|action|type|side|kind|operation|transaction(?: type)?|direction|dir|signal|(?:position )?effect|leg|(?:trade|order) type|entry ?\/ ?exit|open ?\/ ?close)$/.test(x) && logs(i)));
  // but in a log of openings and closings, where a trade has a row for each, those are the words of the row that opens
  let log = find1();
  if (log < 0) { body = body.filter((r) => !stays(r)); log = find1(); }
  let running = some - body.length;
  const cash = /^(?:balance|credit(?! (?:[a-z]+ ){0,3}(?:spread|condor|butterfly|vertical|diagonal|strangle))|depo(?:sit|\b)|with(?:drawal|$)|cash (?:in|out)\b|correction|bonus|charge|commission|interest|dividend|transfer|funding)/i, words = twins(/^(?:type|side|direction|action|kind|operation|transaction(?: type)?|event)$/);
  const drop = (test, say) => { const n = body.length; body = body.filter((r) => !test(r)); if (body.length < n) warnings.push(say(n - body.length)); };
  drop((r) => words.some((i) => cash.test(String(r[i] ?? "").trim())), (n) => `${count(n, "row")} left out: deposits, withdrawals and other bookings.`);
  // or the file says so in another way, or the exit has no date where every other trade has one
  const live = find(/^is open$/), legs = head.map((_, i) => i).filter((i) => kindAt.includes(i) || body.some((r) => /^close (?:long|short)$/i.test(String(r[i] ?? "").trim())));
  running += body.length; body = body.filter((r) => !((at.status >= 0 && /^(?:open|running|active|pending)$/i.test(String(r[at.status] ?? "").trim())) || (live >= 0 && /^(?:true|1)$/i.test(String(r[live] ?? "").trim())) || (log < 0 && legs.some((i) => /^open (?:long|short)$/i.test(String(r[i] ?? "").trim()))) || (named && mostly && !hasDay(r) && into >= 0 && !empty(r[into])))); running -= body.length;
  if (running) warnings.push(`${count(running, "open trade")} left out.`);
  const COST = /^(?:(?:entry|exit|open(?:ing)?|clos(?:e|ing)|total|clearing|exchange|ip|nfa|broker|trading|transaction) )?(?:commissions?|fees?|comm\.?)(?: |$)|^(?:swap|taxes)(?: |$)/, fee1 = head.map((x, i) => (COST.test(x) && !/%|\b(?:open|close|coin|currency|asset|rate|type|pct|percent)$/.test(x) ? i : -1)).filter((i) => i >= 0 && i !== P && col(i).some((v) => amount(v, false)));
  const wholeFee = fee1.filter((i) => /^total /.test(head[i])), costs = wholeFee.length ? wholeFee : fee1, net = /\bnet\b|after|comm$/.test(head[P]);
  // a list of fills books the profit on the fill that closes, and a zero on the one that opens: or, after costs, that fill's own fee
  // Interactive Brokers' statement has no column for the side: a size with a minus is a sale
  const bySign = at.qty >= 0 && side1 < 0 && !(at.type >= 0 && sided(at.type)) && [-1, 1].every((k) => raw(at.qty).some((v) => k * (amount(v) ?? 0) > 0)), linkable = (bySign || (at.type >= 0 && sided(at.type))) && at.qty >= 0 && at.price >= 0, gross = head.findIndex((x) => /^gross (?:p ?& ?l|pnl|p\/l|profit)$/.test(x));
  const ownFee = (r) => { const p = num(r, P), f = Math.abs(costs.reduce((t, i) => t + (num(r, i) ?? 0), 0)); return linkable && p < 0 && f > 0 && (gross >= 0 ? num(r, gross) === 0 && Math.abs(f + p) < 0.011 : Math.abs(f + p) <= 0.001 * f); };
  // Interactive Brokers' codes say of each fill whether it opens, closes or, as "C;O", turns the position
  const coded = head.findIndex((x, i) => /^(?:code|open ?\/ ?close ?indicator)$/.test(x) && share(i, (v) => /^(?:[A-Za-z]+;)*[OC](?:;[A-Za-z]+)*$/.test(String(v).replace(/\s/g, ""))) >= 0.9), codes = (r) => { const c = coded < 0 ? [] : said(r, coded).split(/\s*;\s*/); return c.includes("c") ? (c.includes("o") ? "turn" : "close") : c.includes("o") ? "open" : null; };
  // one such row can be chance: a close that made next to nothing. It takes three in ten, as openings are, or the codes
  const after = body.filter(ownFee).length >= 0.3 * body.length, none = (r) => (num(r, P) === 0 && !(gross >= 0 && num(r, gross))) || (after && ownFee(r)), fills = log < 0 && (at.qty >= 0 || at.type >= 0) && !named && at.in[0] < 0 && (body.filter(none).length >= 0.3 * body.length || body.some((r) => codes(r) === "open"));

  // bond futures write their prices in 32nds; one other price in the columns, and the mark is a thousands mark
  const cells = body.flatMap((r) => [r[at.priceIn], r[at.priceOut]]).filter((x) => !empty(x)), bond = cells.length > 1 && cells.every((x) => thirtySeconds(x) !== null), price = (r, i) => (bond ? thirtySeconds(r[i]) : num(r, i));

  /* a trade on two rows, under words that aren't English: the same number and the same P&L twice, with other words beside them */
  const other1 = [P, at.sym, at.qty, at.price, at.priceIn, at.priceOut, at.type], no = log >= 0 || body.length < 2 ? -1 : [at.id, 0, 1].find((i) => {
    if (i < 0 || other1.includes(i) || (i !== at.id && !/[#№°º]|\bn(?:r|um|o)?\b|\btrade\b|[^\x00-\x7f]/.test(head[i])) || !body.every((r) => (i === at.id ? /^\s*\d+\s*$/ : /^\s*\d{1,5}\s*$/).test(String(r[i] ?? "")))) return false;
    const n = new Set(raw(i).map(String)).size; // a trade has two rows or a few, an account has them all
    return n <= 0.8 * body.length && n >= 0.25 * body.length;
  }) ?? -1;
  if (no >= 0) {
    const groups = new Map(), said2 = (x) => String(x ?? "").trim(), spot = (x) => when(x, false) ?? when(x, true);
    for (const r of body) { const k = `${r.file}|${said2(r[no])}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
    const twice = (a, b) => num(a, P) !== null && num(a, P) === num(b, P) && (at.sym < 0 || said2(a[at.sym]) === said2(b[at.sym])) && a.some((x, i) => said2(x) !== said2(b[i]) && !empty(x) && !empty(b[i]) && !bare(x) && spot(x) === null), pairs = [...groups.values()].filter((g) => g.length === 2 && twice(...g));
    if (pairs.length >= 0.8 * groups.size) {
      // the dates may stand under a name that says nothing here
      const day = at.out[0] >= 0 ? at.out : [head.findIndex((_, i) => i !== no && pairs.every((g) => g.every((r) => spot(r[i]) !== null && when(r[i], true) === when(r[i], false)))), -1], alone = groups.size - pairs.length;
      at.out = day;
      body = pairs.map(([a, b]) => ((time(a, day) ?? 0) >= (time(b, day) ?? 0) ? a : b));
      warnings.push("Each trade stands on two rows in this file. One of them was read.");
      if (alone) warnings.push(`${count(alone, "trade number")} left out, because ${alone === 1 ? "it stands" : "they stand"} on one row, or on rows that differ.`);
    } else if ([...groups.values()].filter((g) => g.some((a, i) => g.some((b, k) => k > i && twice(a, b)))).length >= 0.5 * groups.size) fail(`The same trade number stands on more than one row with the same ${label}, so a trade can't be told from a part of one. Save a list with one row for each closed trade.`);
  }

  /* profits in several currencies are never one sum: those in the currency with the most trades are read, and the others are named */
  // a P&L that is called the account's or the base currency's is in one money already, whatever each market is quoted in
  if (code || dollar(label) || /\b(?:base|account|home|portfolio|reporting)\b/.test(head[P])) purse = -1;
  const theirs = (r) => { const w = String(r[purse] ?? "").trim(); return /^\W*([A-Z]{3,5})\W*$/i.exec(w)?.[1].toUpperCase() ?? (/^[A-Z]{0,2}\p{Sc}$/iu.test(w) ? moneyIn(w) : null); };
  // without a column for the market, coins under Currency are the markets, and not what the profit is paid in
  const paidIn = purse >= 0 && (at.sym >= 0 || body.every((r) => empty(r[purse]) || new RegExp(`^(?:${FIAT})$`).test(theirs(r)))), its = (r) => moneyIn(r[P]) ?? (paidIn ? theirs(r) : null);
  if (!code && !dollar(label)) {
    // the count of each money, and of each name it goes by: a file in USDT stays in USDT
    const n = new Map(), names = new Map(), add = (map, k) => map.set(k, (map.get(k) ?? 0) + 1), top = (map) => [...map].sort((a, b) => b[1] - a[1]);
    for (const r of body) { const c = num(r, P) ? its(r) : null; if (c) { add(n, kin(c)); add(names, c); } }
    const by = top(n), called = (k) => top(names).find(([c]) => kin(c) === k)[0], most = by.length ? called(by[0][0]) : null;
    if (by.length > 1) {
      body = body.filter((r) => [by[0][0], null].includes(kin(its(r)))); set.currency = null;
      warnings.push(`The file holds profits in ${by.slice(0, 8).map(([c, k]) => `${called(c)} (${k.toLocaleString("en-US")})`).join(", ")}. They can't be added up, so only the ${most} trades were read.${/primary/.test(head[purse]) || body.some((r) => moneyIn(r[P])) ? "" : ` If the whole column ${label} is in one currency, write it behind the column's name, like ${label} (USD).`}`);
    }
    if ((paidIn || by.length > 1) && /^[A-Z]{3,5}$/.test(most)) set.currency ??= most;
  }

  /* costs that stand in their own columns */
  const mt = costs.length > 0 && head.some((x) => x === "swap") && head[P] === "profit" && !head.includes("units/lots");
  // a cost written without a minus sign comes off all the same, also with a rebate among them; a swap can go either way
  const sign = costs.map((i) => (!input.signed && head[i] !== "swap" && raw(i).reduce((t, v) => t + Math.sign(amount(v) ?? 0), 0) > 0 ? -1 : 1)), feesOf = (r) => costs.map((i, k) => sign[k] * (num(r, i) ?? 0)), costNames = costs.map((i) => String(list[h][i]).trim());
  if (mt) warnings.push("Commission and swap were taken into the profit.");

  // a journal with the wins in one column and the losses in another
  const lossAt = /^(?:profit|win|gain)s?(?: [a-z$€£]{1,4})?$/.test(head[P]) ? find(/^loss(?:es)?(?: [a-z$€£]{1,4})?$/) : -1;
  if (lossAt >= 0) {
    if (body.some((r) => num(r, P) && num(r, lossAt))) fail(`The columns ${label} and ${String(list[h][lossAt]).trim()} are both filled in one row. Make one column with the result of each trade, named PnL.`);
    warnings.push(`The losses were read from the column ${String(list[h][lossAt]).trim()}.`);
  }
  /* each row that closes, with what it closed */
  const places = numbers(raw(P), sep, others).places, lean = [at.type, side1].find((i) => i >= 0 && i !== log && sided(i)) ?? -1;
  let link = null, flows = log >= 0;
  let opening = fills && body.some((r) => none(r) && num(r, P)); // the row that opens has its own fee as its result
  if (flows && !deals) {
    // the row that opens has no profit, or its own cost, or the same profit as the row that closes
    const opened = body.filter((r) => OPENS.test(said(r, log)) && !TURNS.test(said(r, log))), its = opened.filter((r) => num(r, P)), shut = body.filter((r) => SHUTS.test(said(r, log)));
    opening = its.length > 0.05 * opened.length && its.filter((r) => Math.abs(num(r, P) - feesOf(r).reduce((t, v) => t + v, 0)) < 1e-6 + 0.01 * Math.abs(num(r, P))).length >= 0.95 * its.length;
    if (opening) warnings.push("The cost that stands on the row that opens a trade was taken into its profit."); else if (its.length > 0.05 * opened.length && !shut.some((r) => num(r, P))) flows = false;
    else if (its.length > 0.05 * opened.length && Math.abs(its.reduce((t, r) => t + num(r, P), 0) - shut.reduce((t, r) => t + (num(r, P) ?? 0), 0)) > 0.02 * its.length) fail(`The rows that open a trade have a number in the column ${label} too, so the result of a trade can't be told. Save a list with one row for each closed trade.`);
  }
  if (fills && opening) warnings.push("The cost that stands on the row that opens a trade was taken into its profit.");
  if (flows || (fills && linkable)) {
    const size = (r) => { const q = num(r, at.qty); return q === null ? null : Math.abs(q); }, market = (r) => (at.sym < 0 ? "" : String(r[at.sym] ?? ""));
    // what a position makes for one unit of its point: by the price or, on a contract that is paid in its coin, by 1 over the price
    const move = (r, p, q, dir, coin) => dir * q * (coin ? 1 / p - 1 / num(r, at.price) : num(r, at.price) - p), won = (r, paid) => num(r, P) - (paid ? feesOf(r).reduce((t, v) => t + v, 0) : 0);
    // which of the two this list goes by, whether its P&L is after the fees of the closing fill, and the value of a point in each market: the numbers that most of its closes agree on
    const worth = once(() => {
      let best = { n: 0 };
      for (const coin of [false, true]) {
        const closed = [true, false].flatMap((turn) => [...linked(body, look(false, { turns: () => turn, coin })).link].filter(([, l]) => l.in > 0 && l.qty));
        for (const paid of [false, true]) {
          const by = new Map(), points = new Map(); let n = 0;
          for (const [r, l] of closed) { const m = move(r, l.in, l.qty, l.dir, coin), k = market(r); if (m) { if (!by.has(k)) by.set(k, []); by.get(k).push(won(r, paid) / m); } }
          for (const [k, all] of by) { let most = 0; all.sort((a, b) => a - b).forEach((v, i) => { let j = i; while (j && v - all[j - 1] <= 0.005 * Math.abs(v)) j--; if (v > 0 && i - j + 1 > most) { most = i - j + 1; points.set(k, all[(i + j) >> 1]); } }); n += most; if (most < 0.2 * all.length) points.delete(k); }
          if (n > best.n) best = { n, coin, paid, points };
        }
      }
      return best;
    });
    const fits = (r) => (p, has, dir) => { const { coin, paid, points } = worth(), m = points?.get(market(r)) * move(r, p, has, dir, coin); return Math.abs(won(r, paid) - m) <= 0.51 * 10 ** -places + 0.01 * Math.abs(m); };
    const look = (same, as = null) => (r) => {
      const t = flows ? said(r, log) : "", won = num(r, P), code = flows ? null : codes(r), how = !flows ? code ?? (none(r) ? "fill" : "close") : TURNS.test(t) ? "turn" : OPENS.test(t) ? "open" : SHUTS.test(t) || won ? "close" : null, w = /long|short|buy|sell/.test(t) ? t : lean >= 0 ? said(r, lean) : bySign && !flows ? (num(r, at.qty) < 0 ? "sell" : "buy") : "", side = { short: -1, long: 1 }[/long|short/.exec(w)?.[0]] ?? 0, act = /sell|sold/.test(w) ? -1 : /buy|bought/.test(w) ? 1 : null;
      return { how, blank: won === null, turns: flows ? null : code ? () => false : as?.turns ?? fits(r), coin: () => !flows && (as ?? worth()).coin, whole: !flows || (!deals && /long|short/.test(t)), sym: market(r), dir: side || (act && (how === "close" || how === "turn") && !same ? -act : act), qty: size(r), price: num(r, at.price), at: time(r, at.out), fees: [...feesOf(r), opening && (how === "open" || how === "fill") ? won : 0], flat: (p) => Math.abs(num(r, at.price) - p) * size(r) <= 0.51 * 10 ** -places + 1e-9 * p };
    };
    const day = body.map((r) => time(r, at.out)), rise = day.filter((v, i) => i && v > day[i - 1]).length, fall = day.filter((v, i) => i && v < day[i - 1]).length;
    if (fall > rise) body = [...body].reverse();
    const list1 = body;
    if (!day.includes(null) && rise && fall) body = body.map((r) => [r, time(r, at.out)]).sort((a, b) => a[1] - b[1]).map(([r]) => r);
    // each trade on an opening row and the closing row under it, in the order the trades closed: that pairs them, and a part
    // of a position has its opening row again
    const sym = (r) => String(r[at.sym] ?? ""), two = flows && !deals && rise && fall && body.length % 2 === 0 && list1.every((r, i) => { const n = list1[i - 1]; return i % 2 ? SHUTS.test(said(r, log)) && sym(r) === sym(n) && time(r, at.out) >= time(n, at.out) : OPENS.test(said(r, log)); });
    if (two) {
      const pairs = list1.map((r, i) => (i % 2 ? null : linked([r, list1[i + 1]], look(false)))).filter(Boolean);
      link = { link: new Map(pairs.flatMap((p) => [...p.link])), lost: pairs.reduce((t, p) => t + p.lost, 0), open: 0 };
      if (link.lost) { const same = list1.map((r, i) => (i % 2 ? null : linked([r, list1[i + 1]], look(true)))).filter(Boolean), lost = same.reduce((t, p) => t + p.lost, 0); if (lost < link.lost) link = { link: new Map(same.flatMap((p) => [...p.link])), lost, open: 0 }; }
    } else link = linked(body, look(false));
    // without dates the order of the rows is open, and so is what "sell" means on a row that closes: the entries settle both
    const other = (rows, same) => { if (link.lost) { const q = linked(rows, look(same)); if (q.lost < link.lost) { link = q; body = rows; } } };
    if (!rise && !fall) other([...body].reverse(), false);
    if (!deals && flows) { other(body, true); if (!rise && !fall) other([...body].reverse(), true); }
    if (fills && !opening) { const n = body.filter((r) => none(r) && !link.link.has(r)).length; if (n) warnings.push(`${count(n, "row")} with a profit of exactly 0 left out, as the fills that open a trade.`); }
    if (flows && !deals && link.open) warnings.push(`${count(link.open, "open trade")} left out.`);
    if (link.lost) warnings.push(link.unsure ? `${count(link.lost, "close")} ${link.lost === 1 ? "is" : "are"} larger than the position that the file had opened by then, so the entry isn't known.` : `${count(link.lost, "trade")} opened before the file starts, so the entry isn't known.`);
  } else if (fills) drop(none, (n) => `${count(n, "row")} with a profit of exactly 0 left out, as the fills that open a trade.`);

  // a journal with the amounts written without a sign, and a column that says win or loss
  const lost = (r, i) => /^(?:loss|lost|lose|loser|losing|l)$/i.test(String(r[i] ?? "").trim()), told1 = lossAt < 0 && !body.some((r) => num(r, P) < 0) ? head.findIndex((x, i) => i !== P && /^(?:result|outcome|status|win ?\/ ?los[st]s?|w ?\/ ?l)$/.test(x) && body.some((r) => lost(r, i)) && share(i, (v) => /^(?:win|won|winner|winning|w|profit|los[st]|lose|loss|loser|losing|l|be|b\/e|break ?-?even|scratch|flat)$/i.test(String(v).trim())) >= 0.9) : -1;
  if (told1 >= 0) warnings.push(`The amounts have no minus sign, so ${count(body.filter((r) => lost(r, told1) && num(r, P)).length, "row")} that the column ${String(list[h][told1]).trim()} calls a loss got one.`);

  let bad = 0, sample = "";
  const strike = find(/^strike(?: ?price)?$/), right = find(/^(?:put ?\/ ?call|call ?\/ ?put|option type|right)$/), sort = find(/^(?:asset|instrument|security|product) ?(?:class|type|category)$/);
  const isOption = (r) => (at.sym >= 0 && OPTION.test(String(r[at.sym] ?? "").trim())) || num(r, strike) > 0 || (right >= 0 && /^(?:c|p|calls?|puts?)$/i.test(String(r[right] ?? "").trim())) || (sort >= 0 && /\bopt(?:ion)?s?\b/i.test(String(r[sort] ?? "")));
  const trades = [], paid = [], short = find(/^is short$/), bought = at.in[0] >= 0 && at.out[0] >= 0 && /bought|buy/.test(head[at.in[0]]) && /sold|sell/.test(head[at.out[0]]), signs = at.type < 0 && at.qty >= 0 && at.priceIn >= 0 && at.priceOut >= 0 && (has("entry bar", "exit bar") || raw(at.qty).some((v) => amount(v) < 0 || /^\s*\+/.test(String(v)))); // IG writes +1 for a buy, and a list of buys has no minus
  for (const r of body) {
    const tie = link?.link.get(r);
    if (link && !tie) continue;
    const loss = lossAt >= 0 ? num(r, lossAt) : null, pnl = loss ? -Math.abs(loss) : told1 >= 0 && lost(r, told1) && num(r, P) ? -num(r, P) : num(r, P) ?? loss;
    if (pnl === null) { bad++; sample ||= String(r[P] ?? "").trim(); continue; }
    const qty = tie ? tie.qty : num(r, at.qty), fees = tie?.fees ?? [...feesOf(r), 0], before = fees.pop(), yes = short >= 0 ? String(r[short]).trim().toLowerCase() : "", shut = closer >= 0 ? long(r, closer) : null;
    let [a, b] = [time(r, at.in), time(r, at.out)], [p, q] = [price(r, at.priceIn), price(r, at.priceOut)], dir = tie ? tie.dir : long(r, at.type) ?? (/^(?:true|1)$/.test(yes) ? -1 : /^(?:false|0)$/.test(yes) ? 1 : signs && qty ? Math.sign(qty) : shut && -shut);
    if (tie) { a ??= tie.entry; p ??= tie.in; q ??= num(r, at.price); }
    // the times of a buy and a sell: what came first says long or short
    else if (a !== null && b !== null && bought && a !== b) { if (a > b) { [a, b] = [b, a]; [p, q] = [q, p]; dir = -1; } else dir ??= 1; }
    // a fill at the price of the entry closes it with no profit, and its own fee is in `before` already
    trades.push({ pnl: mt ? fees.reduce((t, v) => t + v, pnl) : (tie && fills && opening && none(r) ? 0 : pnl) + before, exit: b, entry: a, qty: qty === null ? null : Math.abs(qty), in: p, out: q, dir, ...(at.sym >= 0 ? { sym: rootOf(r[at.sym]) } : {}), ...(isOption(r) ? { option: true } : {}), ...(at.sample >= 0 ? { unseen: /^(?:oos|out)/i.test(String(r[at.sample] ?? "").trim()) } : {}) });
    paid.push(fees);
  }
  // some journals write the side of the closing order: when nearly every long makes money in a fall, the sides are turned
  const told = trades.filter((t) => t.dir && t.in > 0 && t.out > 0 && t.in !== t.out && t.pnl > 0);
  if (told.length > 2 && told.filter((t) => (t.out - t.in) * t.dir > 0).length < 0.1 * told.length) for (const t of trades) if (t.dir) t.dir = -t.dir;

  /* the costs: taken off only when the file shows that the P&L is before them */
  let bare1 = pick[0] >= 9 && pick[0] < 19;
  if (costs.length && !mt && trades.length) {
    const unit = (x) => /\d\s*([a-z]{2,6})$/i.exec(String(x ?? "").trim())?.[1].toUpperCase() ?? null, coinAt = find(/^(?:fees?|commissions?) (?:coin|currency|asset)$/), names1 = costNames.length < 3 ? costNames.join(" and ") : `${costNames.slice(0, -1).join(", ")} and ${costNames.at(-1)}`;
    const other = body.map((r) => (costs.some((i) => num(r, i)) ? (coinAt >= 0 ? String(r[coinAt] ?? "").trim().toUpperCase() : unit(costs.map((i) => r[i]).find((x) => unit(x)))) : null)).find((u, k) => u && u !== (unit(body[k][P]) ?? code ?? (at.sym >= 0 && String(body[k][at.sym] ?? "").toUpperCase().replace(/[^A-Z\d].*$/, "").endsWith(u) ? u : null)));
    const known = has("contract name", "entered at", "exited at", "fees") || has("entry time", "symbols", "exit time", "fees", "drawdown"), can = !other && pick[0] < 20 && !costs.some((i) => { const c = new RegExp(`(?:^| )(${CODES})$`, "i").exec(head[i])?.[1]; return c && code && c.toUpperCase() !== code; });
    const inside = opening ? costs.map((_, k) => k) : can ? costsIn(trades.map((t, k) => ({ pnl: t.pnl, sym: t.sym, move: t.dir && t.qty && t.in > 0 && t.out > 0 ? t.dir * (t.out - t.in) * t.qty : null, costs: paid[k].map((v) => -v) })), places) : null;
    const off = net ? [] : inside ? costs.map((_, k) => k).filter((k) => !inside.includes(k)) : known && can ? costs.map((_, k) => k) : [];
    if (off.length) {
      let sum = 0;
      trades.forEach((t, k) => { const v = off.reduce((x, i) => x + paid[k][i], 0); t.pnl += v; sum -= v; });
      bare1 = false;
      const said1 = off.map((k) => costNames[k]);
      warnings.push(`${said1.length < 3 ? said1.join(" and ") : `${said1.slice(0, -1).join(", ")} and ${said1.at(-1)}`} ${said1.length > 1 || /s$/i.test(said1[0]) ? "were" : "was"} taken off, ${sum.toLocaleString("en-US", { maximumFractionDigits: 2 })} in all, because ${inside ? `the column ${label} is the price move times the size, before costs` : `this platform writes ${label} before costs`}.`);
    } else if (other) warnings.push(`The P&L column was read as it stands. The costs under ${names1} are in ${other}, so they were not taken off. Do that with the cost slider.`);
    else if (net ? inside && inside.length < costs.length : !inside) warnings.push(`The P&L column was read as it stands. If it is before the ${costNames[0].toLowerCase()} in the file, take that off with the cost slider.`);
  }
  if (bare1) warnings.push(`Only a gross column was found (${label}), so costs are missing.`); else if (names.length > 1 && pick[0] > 0 && pick[0] < 20) warnings.push(`The P&L was read from the column ${label}.`);
  if (link && !deals && (log >= 0 || opening)) warnings.push("Each row that closes a trade was read as one trade.");
  if (deals) warnings.push("The file lists deals. Each one that closes was read as a trade.");
  if (!trades.length) fail(sample ? `The column ${label} has no number Kill Sheet can read. Its first cell says: ${sample.slice(0, 40)}.` : "No closed trades found in the file.");
  if (bad) warnings.push(`${count(bad, "row")} left out, because the P&L can't be read${sample ? `: ${sample.slice(0, 30)}` : ""}.`);
  return done({ ...set, source: "csv", trades });
}

/** An option by its name: "SPY 240119C00470000", ".SPY240119C470", "SPY 19JAN24 470 C", "TSLA 1/19/24 C 550", BTC-27DEC24-50000-C and NIFTY24JAN21500CE. */
const OPTION = /^[-.]?[A-Z]{1,6}\d?\s*\d{6}[CP]\d+(?:\.\d+)?$|[\s-]\d+(?:\.\d+)?[\s-]*(?:C|P|CALL|PUT)(?:\s|$)|\d\s+(?:C|P|CALL|PUT)\s*\d+(?:\.\d+)?$|\d\s*(?:CE|PE)$/i;
/**
 * The market a symbol stands for, so that a roll into the next contract or another strike isn't another market:
 * ESH6, "ES 03-26", "ES SEP26" and CME_MINI:ES1! are ES, and "SPY 240119C00470000" is SPY. Only what names a contract comes
 * off the end: "US 500" and "US 30", or "Spot Gold" and "Spot Silver", are two markets.
 */
const EXPIRY = new RegExp(`\\s+(?:\\(|CONVERTED AT |\\d{1,2}[-/]\\d{2}|(?:\\d{1,2}[- ]?)?(?:${MONTHS.join("|")})[- ]?'?\\d{2,4}(?!\\d)).*$`, "i");
const rootOf = (x) => {
  const s = String(x ?? "").trim().toUpperCase().replace(/^.*:/, "").replace(/\s+/g, " "), t = (OPTION.test(s) ? s.replace(/^[-.]/, "").split(/ |-(?=\d)/)[0] : s.replace(EXPIRY, "").replace(/^(\S+)(?: [A-Z]{2})? (?:EQUITY|INDEX|CURNCY|COMDTY)$/, "$1").replace(/^([A-Z\d]{1,4}) [FGHJKMNQUVXZ]\d{1,2}$/, "$1")).replace(/\d*!$/, "");
  return (/^([A-Z]{1,6})\d{6}[CP]\d+(?:\.\d+)?$/.exec(t) ?? /^(\/?[A-Z\d]{1,4})[FGHJKMNQUVXZ]\d{1,2}$/.exec(t))?.[1] ?? t;
};
/** The markets in the list with the trades of each, the largest first; null when the file names one or none. */
function marketsOf(trades) {
  const n = new Map();
  for (const t of trades) if (t.sym) n.set(t.sym, (n.get(t.sym) ?? 0) + 1);
  return n.size > 1 ? [...n].sort((a, b) => b[1] - a[1]) : null;
}

/** Puts the trades in the order they closed. */
function done(set) {
  let { trades } = set;
  if (!trades.length) fail("No closed trades found in the file.");
  if (trades.length > MAX_TRADES) fail(`The file holds ${count(trades.length, "trade")}. The limit is ${MAX_TRADES.toLocaleString("en-US")}.`);
  const dated = trades.filter((t) => t.exit != null), falling = dated.length > 1 && dated.filter((t, i) => i && t.exit < dated[i - 1].exit).length > dated.filter((t, i) => i && t.exit > dated[i - 1].exit).length;
  if (falling) trades = [...trades].reverse(); // a newest-first list, also inside one day
  if (!dated.length && set.source !== "numbers") set.warnings.push("No close time was read. The trades are taken in the file's order, first row first.");
  if (dated.length === trades.length) trades = trades.map((t, i) => [t, i]).sort((a, b) => a[0].exit - b[0].exit || a[1] - b[1]).map(([t]) => t);
  else if (dated.length) set.warnings.push(`${count(trades.length - dated.length, "date")} can't be read, so the trades stay in the file's own order${falling ? ", turned around" : ""}.`);
  // the account before the first trade in the file: a list that was cut knows it from its running total
  const cum = trades[0].cum;
  set.start = set.capital && cum != null ? set.capital + cum - trades[0].pnl : set.capital;
  trades.forEach((t) => delete t.cum);
  // the trades that the file marks as out of sample: StrategyQuant writes that column
  const unseen = trades.filter((t) => t.unseen).length;
  return { ...set, trades, unseen: unseen < trades.length ? unseen : 0, symbols: marketsOf(trades) };
}

/** Only one market's trades. */
export const only = (set, symbol) => ({ ...set, trades: set.trades.filter((t) => t.sym === symbol), symbols: null });

/**
 * Only the trades that the file marks as out of sample, or (`seen`) only the others. `capital` is the account the file
 * starts with; the trades that come before the first one kept have grown it.
 */
export function sample(set, seen = false, capital = null) {
  const keep = set.trades.filter((t) => !t.unseen === seen), first = set.trades.indexOf(keep[0]), from = capital ?? set.start ?? set.capital;
  return { ...set, trades: keep, unseen: 0, capital: from ? from + set.trades.slice(0, first).reduce((t, q) => t + q.pnl, 0) : null, start: null, symbols: marketsOf(keep) };
}

/* ---------- files ---------- */

/** What another reader of tables needs from this one (returns.mjs). */
export const cells = { split, amount, tidy, rank };
/**
 * Excel in China, Taiwan, Japan and Korea writes its plain CSV in a code page of its own. The right one reads every byte, and its first lines hold a word that such a
 * file has: a text in the wrong one doesn't, so nothing is guessed from the letters. Null for every other file.
 */
const ABROAD = [["gb18030", /日期|时间|收益|净值|盈亏|成交|收盘|资产|权益|交易/], ["shift_jis", /日付|日時|時間|損益|終値|資産|残高|約定|取引|決済/], ["big5", /日期|時間|損益|淨值|成交|收盤|資產|報酬|交易/], ["euc-kr", /날짜|일자|시간|수익|손익|종가|자산|거래|체결/]];
function abroad(b) {
  for (const [name, words] of ABROAD) { try { const text = new TextDecoder(name, { fatal: true }).decode(b); if (words.test(text.split("\n", 12).join("\n"))) return text; } catch { /* another one */ } }
  return null;
}
/** The bytes of a file: text in UTF-8, UTF-16 or a code page of Excel's, or an Excel workbook (.xlsx). `other` looks at each table first, and takes the ones that are no list of trades. */
export async function readBytes(bytes, other = null) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b[0] === 0x50 && b[1] === 0x4b) return workbook(b, other);
  if (b[0] === 0xd0 && b[1] === 0xcf) fail("This is an old Excel file (.xls). Save it as .xlsx or CSV.");
  let text;
  // Excel's plain CSV on Windows is not UTF-8, and says so by breaking
  if ((b[0] === 0xff && b[1] === 0xfe) || (b[0] && b[2] && !b[1] && !b[3] && b.length > 3)) text = new TextDecoder("utf-16le").decode(b); else if (b[0] === 0xfe && b[1] === 0xff) text = new TextDecoder("utf-16be").decode(b);
  else try { text = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { text = abroad(b) ?? new TextDecoder("windows-1252").decode(b); }
  text = still(text);
  if (/^[\s\uFEFF]*<\?xml/i.test(text) && !/<html/i.test(text.slice(0, 2000))) fail("This is an XML file, not a list of trades. Save the list as CSV or XLSX.");
  if (/^[\s\uFEFF]*<(?:!|\?xml|(?:html|head|body|meta|title|link|style|script|table|t[rdh]|div|center|p|span|font|h[1-6]|section|main)[\s>])/i.test(text)) return page(text);
  if (text.slice(0, 2000).includes("\0")) fail("This is not a text file. Save the list of trades as CSV or XLSX.");
  return other?.(text) ?? parseTrades(text);
}

async function workbook(b, other) {
  const files = await unzip(b), xml = (f) => files.get(f)?.() ?? null, tag = (name) => new RegExp(`<(?:\\w+:)?${name}(?=[\\s>/])([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${name}>)`, "g");
  const plain = (s) => still(s.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([\da-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&"));
  const attr = (s, name) => new RegExp(`(?:^|\\s)(?:\\w+:)?${name}="([^"]*)"`).exec(s)?.[1] ?? null;
  const book = await xml("xl/workbook.xml"), rels = await xml("xl/_rels/workbook.xml.rels");
  if (!book || !rels) fail("This .xlsx can't be read. Save the list of trades as CSV.");
  const where = Object.fromEntries([...rels.matchAll(tag("Relationship"))].map((m) => [attr(m[1], "Id"), attr(m[1], "Target")]));
  const words = [...((await xml("xl/sharedStrings.xml")) ?? "").matchAll(tag("si"))].map((m) => [...(m[2] ?? "").matchAll(tag("t"))].map((t) => plain(t[2] ?? "")).join(""));
  const place = (ref) => { let n = 0; for (const c of ref.replace(/\d/g, "")) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  // Excel for the Mac could count the days from 1904, and a workbook made there still does: 1,462 days later than the others.
  // The style of a cell says whether its number is a day, whatever the name above it is
  const old = [...book.matchAll(tag("workbookPr"))].some((m) => /^(?:1|true)$/.test(attr(m[1], "date1904") ?? "")), looks = (await xml("xl/styles.xml")) || "", isDay = (x) => typeof x === "number" && x > 18000 && x < 80000;
  const forms = new Map([...looks.matchAll(tag("numFmt"))].map((m) => [attr(m[1], "numFmtId"), plain(attr(m[1], "formatCode") ?? "").replace(/"[^"]*"|\[[^\]]*\]|[\\_*]./g, "")])), styled = (id) => (forms.has(id) ? /[ymdh]/i.test(forms.get(id)) : (id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 58));
  const days = new Set([...(/<(?:\w+:)?cellXfs[\s>][\s\S]*?<\/(?:\w+:)?cellXfs>/.exec(looks)?.[0] ?? "").matchAll(tag("xf"))].flatMap((m, i) => (styled(attr(m[1], "numFmtId")) ? [String(i)] : [])));
  const sheets = [];
  for (const m of book.matchAll(tag("sheet"))) {
    const to = where[/\sr:id="([^"]*)"/.exec(m[1])?.[1] ?? attr(m[1], "id")], text = to && (await xml(to.startsWith("/") ? to.slice(1) : `xl/${to}`));
    if (!text) continue;
    let line = 0, moved = false;
    const rows = full([...text.matchAll(tag("row"))].flatMap((r) => {
      const out = [], n = Number(attr(r[1], "r")) || line + 1, skipped = n > line + 1;
      line = n;
      let next = 0;
      for (const c of (r[2] ?? "").matchAll(tag("c"))) {
        const i = attr(c[1], "r") ? place(attr(c[1], "r")) : next, t = attr(c[1], "t"), v = [...(c[2] ?? "").matchAll(tag("v"))][0]?.[2] ?? null;
        next = i + 1;
        if (i > 200) continue;
        while (out.length < i) out.push("");
        out[i] = t === "s" ? words[+v] ?? "" : t === "inlineStr" ? [...(c[2] ?? "").matchAll(tag("t"))].map((q) => plain(q[2] ?? "")).join("") : t === null || t === "n" ? (!v?.trim() || !Number.isFinite(Number(v)) ? v ?? "" : /e/i.test(v) ? Number(Number(v).toFixed(12)) : Number(v)) : plain(v ?? "");
        if (days.has(attr(c[1], "s")) && isDay(out[i])) { (out.days ??= []).push(i); if (old) { out[i] += 1462; moved = true; } }
      }
      return skipped ? [[""], out] : [out];
    }));
    // without styles the name of the column has to tell
    if (old && !moved) { let day = []; for (const r of rows) { if (r.some((x) => typeof x === "number")) r.forEach((x, i) => { if (day[i] && isDay(x)) r[i] = x + 1462; }); else if (r.filter((x) => !empty(x)).length > 1) day = r.map((x) => /time|date|^(?:entered|exited|opened|closed|day)\b/.test(tidy(x))); } }
    sheets.push({ name: plain(attr(m[1], "name") ?? ""), rows });
  }
  const abroad = sheets.find((s) => mtAbroad(s.rows) && metaTrader(s.rows));
  if (abroad) return parseTrades({ rows: abroad.rows });
  // the sheet with the trades: TradingView's by its name, else the one with dates and the most rows
  const found = sheets.map((s) => { const far = foreignAt(s.rows), t = far ?? tables(s.rows)[0]; return t && { ...s, t, head: s.rows[t.h].map(tidy).join("|"), n: t.end - t.h - 1, day: !!far || s.rows[t.h].some((x, i) => /time|date|open|clos/.test(tidy(x)) && s.rows.slice(t.h + 1, t.end).some((r) => when(r[i], true) !== null || when(r[i], false) !== null)) }; }).filter((s) => s?.n > 0);
  if (other && (!found.length || sheets.length === 1)) for (const s of sheets) { const q = other({ rows: s.rows }); if (q) return q; } // beside a list of trades, an equity is not what counts
  if (!found.length) fail(`No sheet with a profit and loss column. The workbook has: ${sheets.map((s) => s.name).join(", ").slice(0, 160)}.`);
  const tv = found.find((s) => /list of trades/i.test(s.name)), main = tv ?? [...found].sort((a, c) => c.day - a.day || /trade|deal|position|history|log/i.test(c.name) - /trade|deal|position|history|log/i.test(a.name) || c.n - a.n)[0];
  // a sheet for each month: the same columns. One that repeats another's rows is a copy.
  const key = (r) => r.map((x) => String(x).trim()).join("|"), seen = new Set(), use = [];
  for (const s of tv ? [tv] : [main, ...found.filter((q) => q !== main && q.head === main.head).sort((a, c) => c.n - a.n)]) {
    const keys = s.rows.slice(s.t.h + 1, s.t.end).map(key);
    if (use.length && keys.filter((k) => seen.has(k)).length > 0.5 * keys.length) continue;
    keys.forEach((k) => seen.add(k)); use.push(s);
  }
  use.sort((a, c) => found.indexOf(a) - found.indexOf(c));
  const rows = use.length > 1 ? use.flatMap((s) => s.rows.slice(s.t.h, s.t.end)) : main.rows, width = Math.max(...rows.map((r) => r.length));
  const set = parseTrades({ rows: rows.map((r) => Object.assign([...r, ...Array(width - r.length).fill("")], { gap: r.gap, days: r.days })) }), left = tv ? [] : found.filter((s) => !use.includes(s));
  if (use.length > 1) set.warnings.unshift(`${count(use.length, "sheet")} with the same columns were read as one list: ${use.map((s) => s.name).join(", ").slice(0, 120)}.`);
  if (left.length) set.warnings.unshift(`The trades were read from the sheet ${use.map((s) => s.name).join(", ").slice(0, 60)}. Not read: ${left.map((s) => s.name).join(", ").slice(0, 120)}.`);
  if (!set.capital) for (const r of sheets.flatMap((s) => s.rows)) if (/^initial capital/i.test(r[0] ?? "")) { const v = amount(r[1]) ?? amount(r[2]); if (v > 0) { set.capital = v; set.start ??= v; break; } }
  return set;
}

/** The files inside a zip, each opened when it is asked for. */
async function unzip(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), files = new Map();
  let end = b.length - 22;
  while (end >= 0 && d.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) fail("This .xlsx is damaged. Save the list of trades as CSV.");
  let at = d.getUint32(end + 16, true), room = 0;
  for (let i = d.getUint16(end + 10, true); i > 0 && at + 46 <= b.length; i--) {
    const [how, size, full, n, x, c, from] = [d.getUint16(at + 10, true), d.getUint32(at + 20, true), d.getUint32(at + 24, true), d.getUint16(at + 28, true), d.getUint16(at + 30, true), d.getUint16(at + 32, true), d.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + n));
    files.set(name, async () => {
      const long = how === 0 ? size : full;
      if ((room += long) > 2e8) fail("This workbook is too large. Save the list of trades as CSV.");
      const start = from + 30 + d.getUint16(from + 26, true) + d.getUint16(from + 28, true), data = b.subarray(start, start + size);
      const raw = new Uint8Array(long), damaged = "This .xlsx is damaged. Save the list of trades as CSV.";
      let n = 0;
      // set() throws when more comes out than the file says, so a false size can't fill the memory
      try {
        const parts = (how === 0 ? new Blob([data]).stream() : new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).getReader();
        for (let p; !(p = await parts.read()).done; n += p.value.length) raw.set(p.value, n);
      } catch (e) { fail(e.code === "ERR_INVALID_ARG_VALUE" ? "Reading .xlsx needs Node 20.12 or newer. Update Node, or save the list of trades as CSV." : damaged); }
      if (n !== long) fail(damaged);
      return new TextDecoder().decode(raw);
    });
    at += 46 + n + x + c;
  }
  return files;
}
