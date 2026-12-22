// Kill Sheet's reader: a list of trades from TradingView, MetaTrader 5, NinjaTrader, a broker or a spreadsheet.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One file, no dependencies, no network, no Node imports. It never guesses in silence: what it leaves out or can't read
// is in `warnings`, and a file that can't be read right is an error that says what to change.
//
//   import { readBytes, parseTrades } from "./reader.mjs";
//   const set = await readBytes(bytes);        // CSV, text, or the Excel file TradingView saves
//   const set = parseTrades(text);             // the text of a CSV, or one number a line

export const MAX_TRADES = 20000;
export class KillSheetError extends Error {}
const fail = (words) => { throw new KillSheetError(words); };
const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/* ---------- numbers and dates ---------- */

const CODES = "USD|EUR|GBP|JPY|CHF|AUD|CAD|NZD|INR|THB|IDR|SGD|HKD|CNY|CNH|KRW|TWD|BRL|MXN|ZAR|TRY|RUB|PLN|SEK|NOK|DKK|CZK|HUF|ILS|AED|SAR|MYR|PHP|VND|USDT|USDC|BUSD|DAI|BTC|ETH|BNB|SOL";
const AROUND = new RegExp(`^(?:${CODES}|Rs\\.?|kr\\.?|zł|R\\$)|(?:${CODES}|kr\\.?|zł|R)$`, "i");

/** The digits of a money cell, with its sign: "(1,234.50)" gives { sign: -1, digits: "1,234.50" }. Null for words. */
function bare(raw) {
  let s = String(raw ?? "").replace(/[\s\u00a0\u202f\u2009]/g, "").replace(/[−\u2010-\u2015\ufe63\uff0d]/g, "-"), sign = 1;
  for (let i = 0; i < 4; i++) {
    if (/^-?\(.*\)$/.test(s)) { sign = -1; s = s.replace(/[()-]/g, ""); }
    s = s.replace(/^\p{Sc}|\p{Sc}$|%$/gu, "").replace(AROUND, "");
    if (/^[-+]/.test(s)) { if (s[0] === "-") sign = -sign; s = s.slice(1); }
  }
  if (/^[\d.,'’]+-$/.test(s)) { sign = -sign; s = s.slice(0, -1); }
  s = s.replace(/['’](?=\d{3})/g, "");
  return /^[\d.,]*\d[\d.,]*$/.test(s) ? { sign, digits: s } : null;
}

/** The decimal mark a money cell shows by itself: "," or ".", "" when it has none, null when 1,250 could be either. */
function mark(s) {
  const c = s.lastIndexOf(","), d = s.lastIndexOf("."), at = Math.max(c, d), of = c > d ? "," : ".";
  if (at < 0) return "";
  if (c >= 0 && d >= 0) return of;
  if (s.split(of).length > 2) return of === "," ? "." : ","; // 1,234,567 can only be thousands
  return s.length - at - 1 !== 3 || at > 3 || /^0?[.,]/.test(s) ? of : null;
}
/** How a column writes its numbers: { comma: 1.234,56 rather than 1,234.56, sure: whether the column shows it, mixed }. */
function style(values, sep) {
  let comma = 0, dot = 0, three = 0, big = false, of = "";
  for (const v of values) {
    const s = typeof v === "number" ? null : bare(v)?.digits;
    if (!s) continue;
    const m = mark(s);
    if (m === "") big ||= Number(s) >= 1000; else if (m === null) { three++; of = s.includes(",") ? "," : "."; } else if (m === ",") comma++; else dot++;
  }
  if (comma || dot) return { comma: comma > dot, sure: true, mixed: comma > 0 && dot > 0 };
  // every mark has three digits after it: thousands, when no plain number reaches 1,000 and there is more than one
  if (three > 1 && !big) return { comma: of === ".", sure: false };
  return { comma: three ? of === "," && sep === ";" : sep === ";", sure: !three };
}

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
  return b.sign * Number(`${whole.replaceAll(other, "") || 0}.${part || 0}`);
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
  if (y < 100) y += 2000;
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
// The P&L column, best name first. What is still open, what adds up, and what is only a part of it never counts.
const NOT = /%|percent|\bpct\b|\bcum|factor|\btake\b|target|unreali[sz]ed|floating|\bopen\b|\bmax|running|total|balance|run-?up|drawdown|\bmfe\b|\bmae\b|\bper\b|average|\bavg\b|equity|ratio|excursion|report/;
const NET = new RegExp(`^net (?:${CODES})$`, "i"); // cTrader's "Net USD"
const RANK = [/^net (?:p ?& ?l|pnl|p\/l|profit(?:\/loss)?|result|gain)\b|\bnet$|after (?:fees?|costs?|commissions?)|^pnlcomm$/, /reali[sz]ed|^closed? /, /p ?& ?l|\bpnl\b|p\/l|profit(?:\/| and | or )loss/, /profit/, /^(?:result|gain|gain\/loss|net|return|amount won)$|result/];
const PNL = /p ?& ?l|\bpnl(?:comm)?\b|p\/l|profit|\bresult\b|\bgain\b|^net$/, UNIT = /\b(?:pips?|points?|pts|ticks?|r-?multiple)\b|(?:p ?& ?l|pnl|profit|gain|result|p\/l) (?:in )?r$|^price pnl/;
const rank = (h) => { if (NET.test(h)) return 0; if (!PNL.test(h) || NOT.test(h)) return 99; const i = RANK.findIndex((re) => re.test(h)); return (i < 0 ? 5 : i) + (/gross/.test(h) ? 10 : 0) + (UNIT.test(h) ? 20 : 0); };
// A header names the P&L and holds no number. "Gross Profit: 2,300" is a line of a report.
const isHead = (r, least = 2) => r.filter((x) => !empty(x)).length >= least && !r.some((h) => bare(h)) && r.some((h) => rank(tidy(h)) < 99 && !/:\s*$/.test(String(h)));
const headerAt = (rows) => { const i = rows.findIndex((r) => isHead(r)); return i >= 0 ? i : rows.length && isHead(rows[0], 1) ? 0 : -1; };
/** A report holds several tables under each other. One ends at the next table's name or header. */
const TITLE = /^(?:(?:open |closed |working |pending )?(?:orders|deals|positions|trades|transactions)|results|summary|statistics|account summary)\s*:?$/i, KNOWN = /^(?:time|date|symbol|type|volume|price|order|deal|ticket|item|size|state|comment|qty|quantity|side|direction|s \/ l|t \/ p)$/;
function tables(rows) {
  const out = [];
  for (let from = 0; from < rows.length;) {
    const at = headerAt(rows.slice(from));
    if (at < 0) break;
    const h = from + at, names = rows[h].map(tidy), same = (r) => names.every((x, i) => tidy(r[i]) === x);
    let end = h + 1;
    for (; end < rows.length; end++) {
      const r = rows[end], cells = r.filter((x) => !empty(x));
      if (cells.length === 1 ? TITLE.test(String(cells[0]).trim()) : !same(r) && (isHead(r) || (cells.filter((x) => KNOWN.test(tidy(x))).length >= 3 && !cells.some((x) => bare(x))))) break;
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
  const at = look(top) ?? look(clean) ?? [",", ";", "\t"].map((sep) => ({ sep })).find(({ sep }) => foreignAt(split(clean, sep, true), sep));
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

/** Whether `total` adds `part` up: each step of the one is the other, in either order of time. Both are lists of numbers. */
function addsUp(part, total, places) {
  const slack = 2.01 * 10 ** -places;
  let n = 0, up = 0, down = 0, size = 0;
  for (let i = 1; i < total.length; i++) {
    if ([part[i], part[i - 1], total[i], total[i - 1]].includes(null)) continue;
    const step = total[i] - total[i - 1], near = slack + 2e-7 * Math.abs(total[i]);
    n++; size += Math.abs(step);
    if (Math.abs(step - part[i]) <= near) up++;
    if (Math.abs(step + part[i - 1]) <= near) down++;
    if (n === 40 && Math.max(up, down) < 30) return false;
  }
  const good = Math.max(up, down); // the last trade may be open, with a total of its own
  return good >= 3 && size > 5 * slack * n && good >= Math.min(n - 1, 0.95 * n);
}
/** The numbers of a column, and the most decimals it shows. */
function numbers(cells, sep) {
  const { comma } = style(cells, sep);
  let places = 0;
  for (const x of cells) {
    const d = typeof x === "number" ? String(x) : bare(x)?.digits ?? "", point = typeof x === "number" ? "." : mark(d) ?? (comma ? "," : ".");
    if (point && d.includes(point)) places = Math.max(places, d.length - d.lastIndexOf(point) - 1);
  }
  return { all: cells.map((x) => amount(x, comma)), places: Math.min(places, 8) };
}
/**
 * TradingView's list with its names in any language. Nothing is looked up: the running total is the column that adds
 * another one up, that other one is the profit, the exit is the later of the two rows of a trade, the price is the first
 * number that differs between them, and a long is what makes money when the price goes up. It gives the header in English
 * and `say`, the English for each word in the type column. Null when the rows don't add up that way.
 */
function anyLanguage(names, rows, sep) {
  const at = (i) => rows.map((r) => r[i] ?? ""), whole = (x) => /^\d+$/.test(String(x).trim()), id = names.findIndex((_, i) => i < 3 && rows.length > 7 && at(i).every((x) => empty(x) || whole(x)) && at(i).filter(whole).length > rows.length / 2);
  if (id < 0 || names.length < 8) return null;
  const pairs = [];
  for (let i = 1; i < rows.length; i++) if (String(rows[i][id]) === String(rows[i - 1][id])) pairs.push([rows[i - 1], rows[i++]]);
  if (pairs.length < 4 || pairs.length < 0.45 * rows.length) return null;
  const two = (i) => pairs.map(([a, b]) => [a[i] ?? "", b[i] ?? ""]), alike = (i) => two(i).filter(([a, b]) => String(a) === String(b)).length >= 0.95 * pairs.length;
  const cols = names.map((_, i) => i).filter((i) => i !== id), day = (x) => when(x, false) ?? when(x, true), date = cols.find((i) => two(i).flat().filter((x) => day(x) !== null).length >= 1.8 * pairs.length);
  const money = cols.filter((i) => i !== date && !/[%％]/.test(String(names[i])) && alike(i) && two(i).filter(([a]) => bare(a)).length >= 0.9 * pairs.length), read = Object.fromEntries(money.map((i) => [i, numbers(two(i).map(([a]) => a), sep)]));
  let P, sum;
  for (const p of money) for (const t of money) if (P === undefined && p !== t && addsUp(read[p].all, read[t].all, Math.min(read[p].places, read[t].places))) [P, sum] = [p, t];
  if (P === undefined || date === undefined) return null;
  // the word of an exit stands on the later row; TradingView puts the type before the signal
  const late = two(date).map(([a, b]) => Math.sign(day(b) - day(a))), word = (x) => String(x).trim();
  const type = cols.find((i) => i !== date && !alike(i) && !two(i).flat().some((x) => bare(x) || empty(x)) && new Set(two(i).flat().map(word)).size <= 8);
  if (type === undefined) return null;
  const lean = new Map();
  two(type).forEach(([a, b], k) => { lean.set(word(a), (lean.get(word(a)) ?? 0) - late[k]); lean.set(word(b), (lean.get(word(b)) ?? 0) + late[k]); });
  if ([...lean.values()].some((v) => v === 0)) return null;
  const price = cols.find((i) => i > date && i !== type && !alike(i) && two(i).flat().filter((x) => bare(x)).length >= 1.8 * pairs.length), qty = price + 1 === P || !money.includes(price + 1) || read[price + 1].all.some((v) => v < 0) ? -1 : price + 1;
  const paid = price === undefined ? null : numbers(two(price).flat(), sep).all, pull = new Map();
  if (paid) two(type).forEach(([a, b], k) => { const out = lean.get(word(b)) > 0 ? 1 : 0, move = (paid[2 * k + out] - paid[2 * k + 1 - out]) * read[P].all[k], q = pull.get(word(out ? b : a)) ?? [0, 0]; pull.set(word(out ? b : a), [q[0] + move, q[1] + Math.abs(move)]); });
  const say = new Map([...lean].map(([w, v]) => { const [net, all] = pull.get(w) ?? [0, 0]; return [w, v < 0 ? "Entry" : Math.abs(net) > 0.6 * all ? `Exit ${net > 0 ? "long" : "short"}` : "Exit"]; }));
  const head = names.map(() => "?"), money$ = new RegExp(`(${CODES})\\)?\\s*$`, "i").exec(String(names[P]))?.[1]?.toLowerCase() ?? "", put = (i, s) => { if (i >= 0 && i !== undefined) head[i] = `${s} ${money$}`.trim(); };
  put(P, "net p&l"); put(sum, "cumulative p&l"); put(price, "price"); head[id] = "trade #"; head[type] = "type"; head[date] = "date and time";
  if (qty >= 0) head[qty] = "size qty";
  if (/[%％]/.test(String(names[sum + 1] ?? ""))) head[sum + 1] = "cumulative p&l %";
  return { head, say, type, by: String(names[sum]).trim() };
}
/** Where such a list starts in a sheet whose header has no name this reader knows. */
function foreignAt(rows, sep = ",") {
  const h = rows.findIndex((r) => r.filter((x) => !empty(x)).length >= 8 && !r.some((x) => bare(x)));
  return h >= 0 && anyLanguage(rows[h], rows.slice(h + 1), sep) ? { h, end: rows.length, name: null } : null;
}

/* ---------- trades ---------- */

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
    if (n && lines.filter((l) => /\d\s*%\s*$/.test(l)).length > n / 2) percent();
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
  const all = tables(ibkr(rows)).map((t) => ({ ...t, rows: ibkr(rows) })), alone = all.length ? null : foreignAt(rows, sep), hasMoney = ({ rows: q, h, end }) => q[h].some((x, i) => rank(tidy(x)) < 99 && q.slice(h + 1, end).some((r) => bare(r[i])));
  if (alone) all.push({ ...alone, rows });
  if (!all.length) noColumn(rows[0]);
  const { rows: list, h, end, name } = all.find(hasMoney) ?? all[0];
  if (name && all.filter(hasMoney).length > 1) warnings.push(`The file holds several tables. The one named ${name} was read.`);
  const own = list[h].map(tidy), same = (r) => r.length >= own.length && own.every((x, i) => tidy(r[i]) === x), english = own.includes("type") && list.slice(h + 1, h + 9).some((r) => r.some((x) => /^(?:entry|exit) (?:long|short)$/i.test(String(x).trim())));
  const odd = english ? null : anyLanguage(list[h], list.slice(h + 1, end).filter((r) => !same(r)), sep), head = odd?.head ?? own;
  if (head.some((x) => /\b(?:shares|ctrs|contracts|units)\b.*(?:profit|pnl|p ?& ?l)/.test(x))) fail("This list puts the size and the profit in one column, as TradeStation does. Make a file with one column, Net profit, and one row for each trade.");
  let body = list.slice(h + 1, end).map((r) => (odd && !same(r) ? Object.assign([...r], { gap: r.gap, [odd.type]: odd.say.get(String(r[odd.type] ?? "").trim()) ?? r[odd.type] }) : r));
  const col = (i) => body.map((r) => String(r[i] ?? "")), raw = (i) => body.map((r) => r[i]);
  const find = (...res) => { for (const re of res) { const i = head.findIndex((x) => re.test(x)); if (i >= 0) return i; } return -1; };

  // more cells than the header: a comma inside a number moved everything after it one place to the right
  if (!sheet) {
    const wide = body.findIndex((r) => r.length > head.length && (r.slice(head.length).some((x) => !empty(x)) || (sep === "," && body.some((q) => q.length === head.length))));
    if (wide >= 0) fail(`A row has ${count(body[wide].length, "cell")} and the header has ${head.length}: ${body[wide].join(sep).slice(0, 60)}. Is a number written with a comma and no quotes?`);
  }

  const names = head.map((x, i) => [rank(x) - (new RegExp(` (?:${CODES}|\\$|€|£)$`, "i").test(x) ? 0.5 : 0), i]).filter(([r]) => r < 90).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const share = (i, test) => { const v = raw(i).filter((x) => !empty(x)); return v.length ? v.filter(test).length / v.length : 0; };
  const money = names.filter(([, i]) => share(i, (x) => /%\s*$/.test(String(x))) < 0.5);
  if (!money.length) percent();
  let pick = money.find(([, i]) => share(i, (x) => bare(x)) >= 0.5) ?? money[0];
  // a running total under the name of a profit: another column holds what each trade adds to it
  if (!odd && !english) {
    const sum = numbers(raw(pick[1]), sep), part = head.findIndex((x, i) => i !== pick[1] && !/%|\bbalance\b/.test(x) && share(i, (v) => bare(v)) >= 0.9 && ((q) => addsUp(q.all, sum.all, Math.min(q.places, sum.places)))(numbers(raw(i), sep)));
    if (part >= 0) { warnings.push(`The P&L was read from the column ${String(list[h][part]).trim()}, because ${String(list[h][pick[1]]).trim()} adds it up.`); pick = [0, part]; }
  }
  const P = pick[1];
  const at = {
    pnl: P, id: find(/^trade ?(?:#|number|no\.?|num\.?|id)?$/, /^(?:#|id|no\.?|n°|nr\.?|position|deal)$/, /^(?:n°|nr\.?|no\.?|#).*trade|trade.*(?:#|n°|id)$/), type: find(/^type$/, /^side$/, /^(?:buy|long)\/(?:sell|short)$/, /^market pos/, /^direction$/, /^action$/), signal: find(/^signal$/),
    way: find(/^direction$/, /^entry$/), qty: find(/^(?:(?:position )?size(?: qty)?|contracts|quantity|qty\.?|volume|lots?|shares|units)$/), cum: find(/^cum.*(?:p ?& ?l|pnl|profit)(?!.*%)/), cumPct: find(/^cum.*(?:p ?& ?l|pnl|profit).*%/), status: find(/^(?:status|state)$/), sample: find(/^sample(?: type)?$/, /^is ?\/ ?oos$/), sym: find(/^(?:symbol|ticker|instrument|market|pair|underlying|contract|product|security|asset)(?: name)?$/),
  };
  if (at.sym >= 0 && share(at.sym, (x) => /[a-z]/i.test(String(x))) < 0.5) at.sym = -1; // a number is no name
  const twins = (re) => head.map((x, i) => (re.test(x) ? i : -1)).filter((i) => i >= 0), prices = twins(new RegExp(`^price(?: (?:${CODES}))?$`, "i"));
  at.priceIn = find(/^(?:entry|open|buy) ?price|^avg\.? entry/); at.priceOut = find(/^(?:exit|close|sell) ?price|^avg\.? exit/);
  if (at.priceIn < 0 && prices.length > 1) { at.priceIn = prices[0]; at.priceOut = prices.at(-1); }
  at.price = prices.length === 1 ? prices[0] : -1;

  /* The day and the time of the entry and the exit: [the column with the date, the column with the time when it stands apart] */
  const isDate = (i) => share(i, (x) => when(x, false) !== null || when(x, true) !== null || when(x, "year") !== null) >= 0.5, isClock = (i) => share(i, (x) => (typeof x === "number" ? x >= 0 && x < 1 : /^\s*\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?\s*(?:[ap]\.?m\.?)?\s*$/i.test(x))) >= 0.5;
  const OUT = [/(?:exit|clos(?:e|ed|ing)|sell|sold).*(?:time|date|stamp)|(?:time|date) ?(?:of )?(?:exit|clos)/, /^(?:exit(?:ed)?|closed?)(?: at| on)?$/], IN = [/(?:entry|entered|open(?:ed|ing)?|buy|bought).*(?:time|date|stamp)|(?:time|date) ?(?:of )?(?:entry|open)/, /^(?:entry|entered|open(?:ed)?)(?: at| on)?$/];
  const pickOf = (list, test) => { for (const re of list) { const i = head.findIndex((x, k) => re.test(x) && test(k)); if (i >= 0) return i; } return -1; };
  const plain = twins(/time|date|^day$/).filter((i) => ![...OUT, ...IN].some((re) => re.test(head[i]))), days = plain.filter(isDate), pair = days.filter((i) => head[i] === head[days[0]]);
  let out = pickOf(OUT, isDate), into = pickOf(IN, isDate);
  const named = out >= 0, joined = !named && days.length ? pickOf(IN, isClock) : -1;
  if (out < 0 && days.length) { out = pair.at(-1); if (into < 0 && pair.length > 1) into = pair[0]; }
  const late = out < 0 && into >= 0;
  if (late) out = into;
  const bareDay = (i) => i >= 0 && share(i, (x) => (typeof x === "number" ? x % 1 !== 0 : /\d:\d{2}|[ ;T]\d{6}$/.test(x))) < 0.5, spare = plain.find(isClock) ?? -1;
  at.out = [out, bareDay(out) ? (pickOf(OUT, isClock) >= 0 ? pickOf(OUT, isClock) : spare) : -1];
  at.in = joined >= 0 ? [out, joined] : [into, bareDay(into) ? pickOf(IN, isClock) : -1];
  const dated = out >= 0;

  if (!sheet && head[P + 1] === "" && body.some((r) => /^\W*\d{1,3}$/.test(String(r[P]).trim()) && /^\d{3}(?:\.\d+)?\)?$/.test(String(r[P + 1] ?? "").trim()))) fail(`A number in the column ${String(list[h][P]).trim()} is written with a comma and no quotes, so it stands in two cells.`);
  const styles = {}, num = (r, i) => (i < 0 ? null : amount(r[i], (styles[i] ??= style(raw(i), sep)).comma));
  // headers repeated by joined files
  let file = 0;
  body = body.filter((r) => { if (same(r)) { file++; return false; } r.file = file; return true; });
  const kinds = at.type >= 0 ? col(at.type) : [], tv = at.id >= 0 && kinds.some((v) => /^exit/i.test(v.trim()));
  // totals, and the figures that stand under a list
  const first = (r) => String(r.find((x) => !empty(x)) ?? "").trim(), hasDay = (r) => dated && /\d/.test(String(r[out] ?? "")), days1 = body.filter(hasDay).length, lastDay = body.findLastIndex(hasDay) + 1;
  const adds = (r) => { const v = body.filter((q) => q !== r).reduce((t, q) => t + (num(q, P) ?? 0), 0); return Math.abs(v - (num(r, P) ?? NaN)) < 0.01 + 1e-6 * Math.abs(v); };
  // SUM and TOTAL are also tickers: a row with a date, or a short name in capitals, is a total only when it adds up
  const isSum = (r) => (r.slice(0, 4).some((x) => /^(?:grand |sub-? ?)?totals?\b/i.test(String(x ?? "").trim())) || /^(?:sum|summary)\b/i.test(first(r))) && (dated ? !hasDay(r) : !/^(?:SUM|TOTAL)$/.test(first(r))) || (/^(?:sum|totals?)$/i.test(first(r)) && adds(r));
  const STAT = /^(?:net|gross|average|avg\.?|win ?(?:rate|%|ning)|winners?|losers?|wins|losses|profit(?: factor)?|expectancy|max(?:imum)?|min(?:imum)?|best|worst|largest|median|sharpe|number of|no\. of|# of|count|trades|commissions?|fees)\b/i, ticker = (x) => /^[A-Z.]{1,6}$/.test(x);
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
  const currency = code ?? (/\$/.test(label) || col(P).some((v) => /^[-+−(]*\$/.test(v.trim())) ? "USD" : null);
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
        out.push({ id: Number(g.id), pnl, cum, exit: time(x, at.out), entry: e ? time(e, at.out) : null, qty: num(x, at.qty), in: e ? num(e, at.price) : null, out: num(x, at.price), dir: long(x, at.type) ?? (odd ? null : 1), open: odd ? x.some((c) => /^(?:open|开盘价|未決済)$/i.test(String(c ?? "").trim())) : at.signal >= 0 && /^open$/i.test(String(x[at.signal] ?? "").trim()) });
      }
    }
    // an exit named Open is a position still running, unless later trades have closed since
    const closed = Math.max(...out.filter((t) => !t.open).map((t) => t.exit ?? -Infinity)), keep = out.filter((t) => { const running = t.open && !(t.exit !== null && t.exit < closed); if (running) open++; return !running; });
    keep.forEach((t) => delete t.open);
    if (keep.every((t) => Number.isFinite(t.id)) && file === 0) keep.sort((a, b) => a.id - b.id);
    if (odd) warnings.push(`The header isn't in English. The profit was read from the column ${label}, because ${odd.by} adds it up${open ? "" : ". If the last trade is still open, it was counted"}.`);
    if (open) warnings.push(`${count(open, "open trade")} left out.`);
    if (bad) warnings.push(`${count(bad, "trade")} left out, because the P&L can't be read.`);
    caps.sort((a, b) => b[0] - a[0]);
    set.capital = caps.length && caps[0][1] > 0 ? Number(caps[0][1].toPrecision(3)) : null;
    return done({ ...set, source: "tradingview", trades: keep });
  }

  /* MetaTrader's deals: the money sits on the rows that close */
  const ways = at.way >= 0 ? col(at.way).map((v) => v.trim().toLowerCase()) : [], deals = ways.some((v) => v === "out") && ways.some((v) => v === "in");
  const cash = /^(?:balance|credit|deposit|withdrawal|correction|bonus|charge|commission|interest|dividend|transfer|funding)/i, words = twins(/^(?:type|side|direction|action|kind|operation|transaction(?: type)?)$/);
  const drop = (test, say) => { const n = body.length; body = body.filter((r) => !test(r)); if (body.length < n) warnings.push(say(n - body.length)); };
  drop((r) => words.some((i) => cash.test(String(r[i] ?? "").trim())), (n) => `${count(n, "row")} left out: deposits, withdrawals and other bookings.`);
  // still running: the file says so, or the exit has no date where every other trade has one
  drop((r) => (at.status >= 0 && /^(?:open|running|active)$/i.test(String(r[at.status] ?? "").trim())) || r.some((x) => /^open (?:long|short)$/i.test(String(x ?? "").trim())) || (named && mostly && !hasDay(r) && into >= 0 && !empty(r[into])), (n) => `${count(n, "open trade")} left out.`);
  // a list of fills books the profit on the fill that closes, and a zero on the one that opens
  if (!deals && (at.qty >= 0 || at.type >= 0) && !named && at.in[0] < 0) { const none = (r) => num(r, P) === 0; if (body.filter(none).length >= 0.3 * body.length) drop(none, (n) => `${count(n, "row")} with a profit of exactly 0 left out, as the fills that open a trade.`); }

  // bond futures write their prices in 32nds; one other price in the columns, and the mark is a thousands mark
  const cells = body.flatMap((r) => [r[at.priceIn], r[at.priceOut]]).filter((x) => !empty(x)), bond = cells.length > 1 && cells.every((x) => thirtySeconds(x) !== null), price = (r, i) => (bond ? thirtySeconds(r[i]) : num(r, i));

  /* a trade on two rows whose words are in another language: the same number and the same P&L twice */
  if (!deals && at.id >= 0 && at.type >= 0 && body.length >= 10) {
    const groups = [];
    for (const r of body) { const g = groups.at(-1); if (g && g[0][at.id] === r[at.id] && g.length < 2 && g[0][at.type] !== r[at.type]) g.push(r); else groups.push([r]); }
    const pairs = groups.filter((g) => g.length === 2 && num(g[0], P) === num(g[1], P));
    if (pairs.length >= 0.8 * groups.length) {
      const alone = groups.length - pairs.length;
      body = pairs.map(([a, b]) => ((time(a, at.out) ?? 0) >= (time(b, at.out) ?? 0) ? a : b));
      warnings.push("Each trade stands on two rows in this file. One of them was read.");
      if (alone) warnings.push(`${count(alone, "open trade")} left out.`);
    }
  }

  /* costs that stand in their own columns */
  const costs = head.map((x, i) => (/^(?:commissions?|swap|fees?|taxes|comm\.?)(?: |$)/.test(x) ? i : -1)).filter((i) => i >= 0 && i !== P && col(i).some((v) => amount(v, false)));
  const mt = costs.length > 0 && head.some((x) => x === "swap") && head[P] === "profit" && !head.includes("units/lots"), net = /\bnet\b|after|comm$/.test(head[P]);
  // a cost written without a minus sign comes off all the same; a swap can go either way
  const sign = Object.fromEntries(costs.map((i) => [i, head[i] !== "swap" && !raw(i).some((v) => amount(v) < 0) ? -1 : 1]));
  if (mt) warnings.push("Commission and swap were taken into the profit.");
  else if (costs.length && !net) warnings.push(`The P&L column was read as it stands. If it is before the ${String(list[h][costs[0]]).trim().toLowerCase()} in the file, take that off with the cost slider.`);
  if (pick[0] >= 9 && pick[0] < 19) warnings.push(`Only a gross column was found (${label}), so costs are missing.`); else if (names.length > 1 && pick[0] > 0 && pick[0] < 20) warnings.push(`The P&L was read from the column ${label}.`);

  // a journal with the wins in one column and the losses in another
  const lossAt = /^(?:profit|win|gain)s?(?: [a-z$€£]{1,4})?$/.test(head[P]) ? find(/^loss(?:es)?(?: [a-z$€£]{1,4})?$/) : -1;
  if (lossAt >= 0) {
    if (body.some((r) => num(r, P) && num(r, lossAt))) fail(`The columns ${label} and ${String(list[h][lossAt]).trim()} are both filled in one row. Make one column with the result of each trade, named PnL.`);
    warnings.push(`The losses were read from the column ${String(list[h][lossAt]).trim()}.`);
  }
  let bad = 0, owed = 0, sample = "";
  const trades = [];
  for (const r of body) {
    const fee = mt ? costs.reduce((s, i) => s + sign[i] * (num(r, i) ?? 0), 0) : 0, way = deals ? String(r[at.way]).trim().toLowerCase() : "out";
    if (deals && !way.includes("out")) { owed += fee; continue; }
    const loss = lossAt >= 0 ? num(r, lossAt) : null, pnl = loss ? -Math.abs(loss) : num(r, P) ?? loss;
    if (pnl === null) { bad++; sample ||= String(r[P] ?? "").trim(); continue; }
    const side = long(r, at.type), qty = num(r, at.qty);
    let [a, b] = [time(r, at.in), time(r, at.out)], [p, q] = [price(r, at.priceIn), price(r, at.priceOut)], dir = deals && side ? -side : side;
    if (a !== null && b !== null && a > b && head.some((x) => /bought|buy/.test(x))) { [a, b] = [b, a]; [p, q] = [q, p]; dir = -1; } // sold first: a short
    trades.push({ pnl: pnl + fee + owed, exit: b, entry: a, qty: qty === null ? null : Math.abs(qty), in: p, out: q, dir, ...(at.sym >= 0 ? { sym: rootOf(r[at.sym]) } : {}), ...(at.sample >= 0 ? { unseen: /^(?:oos|out)/i.test(String(r[at.sample] ?? "").trim()) } : {}) });
    owed = 0;
  }
  if (deals) warnings.push("The file lists deals. Each one that closes was read as a trade.");
  if (!trades.length) fail(sample ? `The column ${label} has no number Kill Sheet can read. Its first cell says: ${sample.slice(0, 40)}.` : "No closed trades found in the file.");
  if (bad) warnings.push(`${count(bad, "row")} left out, because the P&L can't be read${sample ? `: ${sample.slice(0, 30)}` : ""}.`);
  return done({ ...set, source: "csv", trades });
}

/**
 * The market a symbol stands for, so that a roll into the next contract or another strike isn't another market:
 * ESH6, "ES 03-26" and CME_MINI:ES1! are ES, and "SPY 240119C00470000" is SPY.
 */
const rootOf = (x) => { const t = String(x ?? "").trim().toUpperCase().replace(/^.*:/, "").split(/\s+/)[0].replace(/\d*!$/, ""); return (/^([A-Z]{1,6})\d{6}[CP]\d+$/.exec(t) ?? /^(\/?[A-Z\d]{1,4})[FGHJKMNQUVXZ]\d{1,2}$/.exec(t))?.[1] ?? t; };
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

/** The bytes of a file: UTF-8 or UTF-16 text, or an Excel workbook (.xlsx). */
export async function readBytes(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b[0] === 0x50 && b[1] === 0x4b) return workbook(b);
  if (b[0] === 0xd0 && b[1] === 0xcf) fail("This is an old Excel file (.xls). Save it as .xlsx or CSV.");
  let text;
  // Excel's plain CSV on Windows is not UTF-8, and says so by breaking
  if (b[0] === 0xff && b[1] === 0xfe) text = new TextDecoder("utf-16le").decode(b); else if (b[0] === 0xfe && b[1] === 0xff) text = new TextDecoder("utf-16be").decode(b);
  else try { text = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { text = new TextDecoder("windows-1252").decode(b); }
  if (/^\s*<(?:!doctype|html)/i.test(text)) fail("This is a web page. Save the list of trades as CSV or XLSX.");
  if (text.slice(0, 2000).includes("\0")) fail("This is not a text file. Save the list of trades as CSV or XLSX.");
  return parseTrades(text);
}

async function workbook(b) {
  const files = await unzip(b), xml = (f) => files.get(f)?.() ?? null, tag = (name) => new RegExp(`<(?:\\w+:)?${name}(?=[\\s>/])([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${name}>)`, "g");
  const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([\da-f]+);/gi, (_, d) => String.fromCodePoint(parseInt(d, 16))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  const attr = (s, name) => new RegExp(`(?:^|\\s)(?:\\w+:)?${name}="([^"]*)"`).exec(s)?.[1] ?? null;
  const book = await xml("xl/workbook.xml"), rels = await xml("xl/_rels/workbook.xml.rels");
  if (!book || !rels) fail("This .xlsx can't be read. Save the list of trades as CSV.");
  const where = Object.fromEntries([...rels.matchAll(tag("Relationship"))].map((m) => [attr(m[1], "Id"), attr(m[1], "Target")]));
  const words = [...((await xml("xl/sharedStrings.xml")) ?? "").matchAll(tag("si"))].map((m) => [...(m[2] ?? "").matchAll(tag("t"))].map((t) => plain(t[2] ?? "")).join(""));
  const place = (ref) => { let n = 0; for (const c of ref.replace(/\d/g, "")) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  const sheets = [];
  for (const m of book.matchAll(tag("sheet"))) {
    const to = where[/\sr:id="([^"]*)"/.exec(m[1])?.[1] ?? attr(m[1], "id")], text = to && (await xml(to.startsWith("/") ? to.slice(1) : `xl/${to}`));
    if (!text) continue;
    let line = 0;
    const rows = full([...text.matchAll(tag("row"))].flatMap((r) => {
      const out = [], n = Number(attr(r[1], "r")) || line + 1, skipped = n > line + 1;
      line = n;
      let next = 0;
      for (const c of (r[2] ?? "").matchAll(tag("c"))) {
        const i = attr(c[1], "r") ? place(attr(c[1], "r")) : next, t = attr(c[1], "t"), v = [...(c[2] ?? "").matchAll(tag("v"))][0]?.[2] ?? null;
        next = i + 1;
        if (i > 200) continue;
        while (out.length < i) out.push("");
        out[i] = t === "s" ? words[+v] ?? "" : t === "inlineStr" ? [...(c[2] ?? "").matchAll(tag("t"))].map((q) => plain(q[2] ?? "")).join("") : t === null || t === "n" ? (v === null ? "" : /e/i.test(v) ? Number(Number(v).toFixed(12)) : Number(v)) : plain(v ?? "");
      }
      return skipped ? [[""], out] : [out];
    }));
    sheets.push({ name: plain(attr(m[1], "name") ?? ""), rows });
  }
  // the sheet with the trades: TradingView's by its name, else the one with dates and the most rows
  const found = sheets.map((s) => { const far = foreignAt(s.rows), t = far ?? tables(s.rows)[0]; return t && { ...s, t, head: s.rows[t.h].map(tidy).join("|"), n: t.end - t.h - 1, day: !!far || s.rows[t.h].some((x, i) => /time|date|open|clos/.test(tidy(x)) && s.rows.slice(t.h + 1, t.end).some((r) => when(r[i], true) !== null || when(r[i], false) !== null)) }; }).filter((s) => s?.n > 0);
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
  const set = parseTrades({ rows: rows.map((r) => Object.assign([...r, ...Array(width - r.length).fill("")], { gap: r.gap })) }), left = tv ? [] : found.filter((s) => !use.includes(s));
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
      if ((room += full) > 2e8) fail("This workbook is too large. Save the list of trades as CSV.");
      const start = from + 30 + d.getUint16(from + 26, true) + d.getUint16(from + 28, true), data = b.subarray(start, start + size);
      const raw = how === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      return new TextDecoder().decode(raw);
    });
    at += 46 + n + x + c;
  }
  return files;
}
