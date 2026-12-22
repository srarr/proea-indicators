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
  let s = String(raw ?? "").replace(/[\s\u00a0\u202f\u2009]/g, "").replace(/[−\u2012\u2013]/g, "-"), sign = 1;
  for (let i = 0; i < 4; i++) {
    if (/^-?\(.*\)$/.test(s)) { sign = -1; s = s.replace(/[()-]/g, ""); }
    s = s.replace(/^\p{Sc}|\p{Sc}$|%$/gu, "").replace(AROUND, "");
    if (/^[-+]/.test(s)) { if (s[0] === "-") sign = -sign; s = s.slice(1); }
  }
  if (/^[\d.,'’]+-$/.test(s)) { sign = -sign; s = s.slice(0, -1); }
  s = s.replace(/['’](?=\d{3})/g, "");
  return /^[\d.,]*\d[\d.,]*$/.test(s) ? { sign, digits: s } : null;
}

/** How a column writes its numbers: { comma: 1.234,56 rather than 1,234.56, sure: whether the column shows it }. */
function style(values, sep) {
  let comma = 0, dot = 0, three = 0, big = false, of = "";
  for (const v of values) {
    const s = bare(v)?.digits;
    if (!s) continue;
    const c = s.lastIndexOf(","), d = s.lastIndexOf("."), at = Math.max(c, d);
    if (at < 0) { if (Number(s) >= 1000) big = true; continue; }
    if (c >= 0 && d >= 0) { if (c > d) comma++; else dot++; continue; }
    const mark = c >= 0 ? "," : ".", many = s.split(mark).length > 2;
    if (many) { if (mark === ",") dot++; else comma++; } // 1,234,567 can only be thousands
    else if (s.length - at - 1 !== 3 || /^0?[.,]/.test(s)) { if (mark === ",") comma++; else dot++; } else { three++; of = mark; }
  }
  if (comma || dot) return { comma: comma > dot, sure: true };
  // every mark has three digits after it: thousands, when no plain number reaches 1,000 and there is more than one
  if (three > 1 && !big) return { comma: of === ".", sure: false };
  return { comma: three ? of === "," && sep === ";" : sep === ";", sure: !three };
}

const amount = (raw, comma) => {
  const b = bare(raw);
  if (!b) return null;
  const s = comma ? b.digits.replace(/\./g, "").replace(",", ".") : b.digits.replace(/,/g, "");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? b.sign * Number(s) : null;
};
/** One number and nothing else, with its thousands in threes. "2,-50" is two cells and not a number. */
const single = (line) => { const b = bare(line); return !!b && /^(?:\d+(?:[.,]\d*)?|[.,]\d+|\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,3}(?:\.\d{3})+(?:,\d+)?)$/.test(b.digits); };

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
/** A time on the file's own clock, as milliseconds, or null. No time zone is applied. */
export function when(raw, dayFirst) {
  const s = String(raw ?? "").trim();
  if (/^\d{5}(?:\.\d+)?$/.test(s) && +s > 20000 && +s < 80000) return Math.round((+s - 25569) * 86400) * 1000; // Excel's day count
  if (/^1\d{9}$/.test(s)) return +s * 1000;
  if (/^1\d{12}$/.test(s)) return +s;
  let m, y, mo, d;
  if ((m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(.*)$/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4}|\d{2})(?!\d)(.*)$/.exec(s))) { [mo, d] = dayFirst ? [+m[2], +m[1]] : [+m[1], +m[2]]; y = +m[3]; } else if ((m = /^(?:[a-z]{3,9},? )?([a-z]{3})[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})(.*)$/i.exec(s))) [mo, d, y] = [MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2], +m[3]];
  else if ((m = /^(?:[a-z]{3,9},? )?(\d{1,2})[ -]([a-z]{3})[a-z]*\.?[ -](\d{4}|\d{2})(?!\d)(.*)$/i.exec(s))) [d, mo, y] = [+m[1], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[3]];
  else return null;
  if (y < 100) y += 2000;
  const t = /(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([ap]m)?/i.exec(m[4]);
  let h = t ? +t[1] : 0;
  if (t?.[4]) h = (h % 12) + (/p/i.test(t[4]) ? 12 : 0);
  const ms = Date.UTC(y, mo - 1, d, h, t ? +t[2] : 0, t?.[3] ? +t[3] : 0);
  return mo >= 1 && new Date(ms).getUTCMonth() === mo - 1 && y > 1900 && y < 2200 ? ms : null;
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
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

const tidy = (h) => String(h ?? "").replace(/^\uFEFF/, "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[()[\]]/g, " ").replace(/\s+/g, " ").trim();
// The P&L column, best name first. What is still open, what adds up, and what is only a part of it never counts.
const NOT = /%|percent|\bpct\b|\bcum|factor|\btake\b|target|unreali[sz]ed|floating|\bopen\b|\bmax|running|total|balance|run-?up|drawdown|\bmfe\b|\bmae\b|\bper\b|average|\bavg\b|equity|ratio|excursion/;
const RANK = [/^net (?:p ?& ?l|pnl|p\/l|profit(?:\/loss)?|result|gain)\b|\bnet$/, /reali[sz]ed|^closed? /, /p ?& ?l|\bpnl\b|p\/l|profit(?:\/| and | or )loss/, /profit/, /^(?:result|gain|gain\/loss|net|return|amount won)$|result/];
const PNL = /p ?& ?l|\bpnl\b|p\/l|profit|\bresult\b|\bgain\b|^net$/;
const rank = (h) => (!PNL.test(h) || NOT.test(h) ? 99 : RANK.findIndex((re) => re.test(h)) + (/gross/.test(h) ? 10 : 0));
const headerAt = (rows) => rows.findIndex((r, i) => i < 60 && r.some((h) => rank(tidy(h)) < 99 && !bare(h)) && (r.length > 1 || i === 0));

function table(text) {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/^sep=.\n/i, ""), top = clean.split("\n").slice(0, 80).join("\n");
  const at = [",", ";", "\t", "|"].map((sep) => { const rows = split(top, sep, true), h = headerAt(rows); return { sep, h, wide: h < 0 ? 0 : rows[h].length }; }).filter((q) => q.h >= 0).sort((a, b) => b.wide - a.wide)[0];
  if (!at) noColumn(split(clean, ",", true)[0]);
  return { sep: at.sep, rows: split(clean, at.sep) };
}
function noColumn(first = []) {
  const names = first.map((h) => String(h).trim()).filter(Boolean).slice(0, 12);
  if (names.some((h) => PNL.test(tidy(h)) && /%|percent|pct/i.test(h))) fail("The file only has the profit as a percent. Kill Sheet needs a column with the profit in money, named Net P&L, Profit or PnL.");
  fail(`No profit and loss column found. It should be named Net P&L, Profit or PnL.${names.length ? ` The first row says: ${names.join(", ").slice(0, 160)}.` : ""}`);
}

/* ---------- trades ---------- */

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
    if (n && (n >= 0.8 * lines.length || rest.length === sums.length) && !lines.some((l, i) => !good[i] && l.split(/[,;\t]/).length > 2) && !twoColumns(lines, good)) {
      const keep = lines.filter((_, i) => good[i]), { comma, sure } = style(keep, /^[^.]*$/.test(keep.join("")) && keep.some((l) => /,\d{1,2}$/.test(l)) ? ";" : ",");
      if (!sure) warnings.push(`Numbers like ${keep.find((l) => /[.,]/.test(l)).trim()} were read as thousands.`);
      if (comma && keep.every((l) => l.includes(","))) warnings.push(`Numbers like ${keep[0].trim()} were read with a comma as the decimal mark.`);
      if (sums.length) warnings.push(`${count(sums.length, "total")} left out: ${sums[0].trim().slice(0, 40)}.`);
      const lost = rest.filter((l) => !sums.includes(l));
      if (lost.length) warnings.push(`${count(lost.length, "line")} left out, because ${lost.length === 1 ? "it is" : "they are"} not a number: ${lost[0].trim().slice(0, 40)}.`);
      return done({ source: "numbers", trades: keep.map((l) => ({ pnl: amount(l, comma) })), currency: null, capital: null, warnings });
    }
  }
  const { sep, rows } = sheet ? { sep: ",", rows: input.rows } : table(String(input));
  if (!rows.length) fail("The file is empty.");
  const h = headerAt(rows);
  if (h < 0) noColumn(rows[0]);
  const head = rows[h].map(tidy), same = (r) => r.length >= head.length && head.every((x, i) => tidy(r[i]) === x);
  let body = rows.slice(h + 1);
  const col = (i) => body.map((r) => String(r[i] ?? ""));
  const find = (...res) => { for (const re of res) { const i = head.findIndex((x) => re.test(x)); if (i >= 0) return i; } return -1; };

  // a table may be followed by others (an MT5 report): it ends where a row no longer looks like it
  const wide = body.findIndex((r) => r.slice(head.length).some((x) => String(x ?? "").trim() !== ""));
  if (wide >= 0) fail(`Row ${(h + wide + 2).toLocaleString("en-US")} has ${count(body[wide].length, "cell")} and the header has ${head.length}. Is a number written with a comma and no quotes?`);

  const names = head.map((x, i) => [rank(x), i]).filter(([r]) => r < 99).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const share = (i) => { const v = col(i).filter((x) => x.trim() !== ""); return v.length ? v.filter((x) => bare(x)).length / v.length : 0; };
  const pick = names.find(([, i]) => share(i) >= 0.5) ?? names[0], P = pick[1];
  const at = {
    pnl: P, id: find(/^trade ?(?:#|number|no\.?|num\.?|id)?$/, /^(?:#|id|no\.?|n°|nr\.?|position|deal)$/, /^(?:n°|nr\.?|no\.?|#).*trade|trade.*(?:#|n°|id)$/), type: find(/^type$/, /^side$/, /^(?:buy|long)\/(?:sell|short)$/, /^market pos/, /^direction$/), signal: find(/^signal$/),
    way: find(/^direction$/, /^entry$/), qty: find(/^(?:(?:position )?size(?: qty)?|contracts|quantity|qty\.?|volume|lots?|shares|units)$/), cum: find(/^cum.*(?:p ?& ?l|pnl|profit)(?!.*%)/), cumPct: find(/^cum.*(?:p ?& ?l|pnl|profit).*%/),
  };
  // two columns of the same name (MT5's Time and Price) are the entry and the exit
  const twins = (re) => head.map((x, i) => (re.test(x) ? i : -1)).filter((i) => i >= 0);
  const times = twins(/^(?:date|time|date ?[/&] ?time|date and time)(?: .+)?$/), prices = twins(new RegExp(`^price(?: (?:${CODES}))?$`, "i"));
  at.out = find(/(?:exit|close|sell|sold).*(?:time|date|timestamp)|(?:time|date).*(?:exit|close)/); at.in = find(/(?:entry|open|buy|bought).*(?:time|date|timestamp)|(?:time|date).*(?:entry|open)/);
  if (at.out < 0) at.out = times.length ? times.at(-1) : find(/time|date/); if (at.in < 0 && times.length > 1) at.in = times[0];
  at.priceIn = find(/^(?:entry|open|buy) ?price|^avg\.? entry/); at.priceOut = find(/^(?:exit|close|sell) ?price|^avg\.? exit/);
  if (at.priceIn < 0 && prices.length > 1) { at.priceIn = prices[0]; at.priceOut = prices.at(-1); }
  at.price = prices.length === 1 ? prices[0] : -1;

  const styles = {}, num = (r, i) => { if (i < 0) return null; const q = (styles[i] ??= sheet ? { comma: false, sure: true } : style(col(i), sep)); return amount(r[i], q.comma); };
  // totals at the foot, and headers repeated by joined files
  const first = (r) => String(r.find((x) => String(x ?? "").trim() !== "") ?? "").trim(), dated = at.out >= 0;
  const isSum = (r, i) => /^(?:grand |sub-?)?(?:total|totals|sum|summary)\b/i.test(first(r)) || (dated && i === body.length - 1 && body.length > 5 && !String(r[at.out] ?? "").trim() && body.slice(0, -1).every((q) => String(q[at.out] ?? "").trim()));
  const sums = body.filter(isSum).length;
  if (sums) warnings.push(`${count(sums, "total row")} left out.`);
  let file = 0;
  body = body.filter((r, i) => !isSum(r, i)).map((r) => { if (same(r)) { file++; return null; } r.file = file; return r; }).filter(Boolean);
  if (!body.length) fail("The file has a header and no trades.");

  const slashes = [at.out, at.in].filter((i) => i >= 0).flatMap((i) => col(i).map((v) => /^(\d{1,2})[-./](\d{1,2})[-./](?:\d{4}|\d{2})(?!\d)/.exec(v.trim())).filter(Boolean)), dayFirst = slashes.some((m) => +m[1] > 12);
  if (slashes.length && !dayFirst && !slashes.some((m) => +m[2] > 12)) warnings.push("Dates like 03/04 could be read either way. They were read month first.");
  const time = (r, i) => (i >= 0 ? when(r[i], dayFirst) : null);
  const label = String(rows[h][P]).trim(), code = new RegExp(`(?:^|[\\s(])(${CODES})\\)?$`, "i").exec(label)?.[1]?.toUpperCase() ?? null;
  const currency = code ?? (/\$/.test(label) || col(P).some((v) => /^[-+−(]*\$/.test(v.trim())) ? "USD" : null);
  num(body[0], P);
  if (!styles[P].sure) warnings.push(`Numbers like ${col(P).find((v) => /[.,]/.test(v))?.trim()} were read as thousands.`);
  const set = { currency, capital: null, warnings };
  const long = (r, i) => { const t = i < 0 ? "" : String(r[i]).toLowerCase(); return /short|sell/.test(t) ? -1 : /long|buy/.test(t) ? 1 : null; };

  /* TradingView's list: an entry row and an exit row for each trade */
  const kind = at.type >= 0 ? col(at.type) : [], isExit = (r) => /^exit/i.test(String(r[at.type]).trim()), isEntry = (r) => /^entry/i.test(String(r[at.type]).trim());
  if (at.id >= 0 && kind.some((v) => /^exit/i.test(v.trim()))) {
    // rows of one trade stand together; an entry and an exit that stand apart meet by their number
    const groups = [], waiting = new Map();
    for (const r of body) {
      const id = String(r[at.id] ?? "").trim();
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
        const pnl = num(x, P), cum = num(x, at.cum), pct = num(x, at.cumPct);
        if (pnl === null) { bad++; continue; }
        // Cumulative P&L over cumulative % is the account the test started with. The % is rounded, so use the large ones.
        if (cum !== null && pct !== null && Math.abs(pct) >= 1) caps.push([Math.abs(pct), (cum / pct) * 100]);
        out.push({ id: Number(g.id), pnl, cum, exit: time(x, at.out), entry: e ? time(e, at.out) : null, qty: num(x, at.qty), in: e ? num(e, at.price) : null, out: num(x, at.price), dir: long(x, at.type) ?? 1, open: at.signal >= 0 && /^open$/i.test(String(x[at.signal] ?? "").trim()) });
      }
    }
    // an exit named Open is a position still running, unless later trades have closed since
    const closed = Math.max(...out.filter((t) => !t.open).map((t) => t.exit ?? -Infinity)), keep = out.filter((t) => { const running = t.open && !(t.exit !== null && t.exit < closed); if (running) open++; return !running; });
    keep.forEach((t) => delete t.open);
    if (keep.every((t) => Number.isFinite(t.id)) && file === 0) keep.sort((a, b) => a.id - b.id);
    if (open) warnings.push(`${count(open, "open trade")} left out.`);
    if (bad) warnings.push(`${count(bad, "trade")} left out, because the P&L can't be read.`);
    caps.sort((a, b) => b[0] - a[0]);
    set.capital = caps.length && caps[0][1] > 0 ? Number(caps[0][1].toPrecision(3)) : null;
    return done({ ...set, source: "tradingview", trades: keep });
  }

  /* MetaTrader's deals: the money sits on the rows that close */
  const ways = at.way >= 0 ? col(at.way).map((v) => v.trim().toLowerCase()) : [], deals = ways.some((v) => v === "out") && ways.some((v) => v === "in");
  const cash = /^(?:balance|credit|deposit|withdrawal|correction|bonus|charge|commission|interest|dividend)/i, idle = at.type >= 0 ? body.filter((r) => cash.test(String(r[at.type]).trim())).length : 0;
  if (idle) { body = body.filter((r) => !cash.test(String(r[at.type]).trim())); warnings.push(`${count(idle, "row")} left out: deposits, withdrawals and other bookings.`); }

  /* a trade on two rows whose words are in another language: the same number and the same P&L twice */
  const twice = !deals && body.length >= 10 && body.length % 2 === 0 && body.every((r, i) => i % 2 || (num(r, P) !== null && num(r, P) === num(body[i + 1], P) && (at.id < 0 || r[at.id] === body[i + 1][at.id])));
  if (twice) {
    body = body.map((r, i) => (i % 2 ? null : (time(r, at.out) ?? 0) >= (time(body[i + 1], at.out) ?? 0) ? r : body[i + 1])).filter(Boolean);
    warnings.push("Each trade stands on two rows in this file. One of them was read.");
  }

  /* costs that stand in their own columns */
  const costs = head.map((x, i) => (/^(?:commissions?|swap|fees?|taxes|comm\.?)(?: |$)/.test(x) ? i : -1)).filter((i) => i >= 0 && i !== P && col(i).some((v) => amount(v, false)));
  const mt = costs.length > 0 && head.some((x) => x === "swap") && head[P] === "profit", net = /\bnet\b/.test(head[P]);
  if (mt) warnings.push("Commission and swap were added to the profit.");
  else if (costs.length && !net) warnings.push(`The P&L column was read as it stands. If it is before the ${rows[h][costs[0]].trim().toLowerCase()} in the file, take that off with the cost slider.`);
  if (pick[0] >= 10) warnings.push(`Only a gross column was found (${label}), so costs are missing.`); else if (names.length > 1 && pick[0] > 0) warnings.push(`The P&L was read from the column ${label}.`);

  let bad = 0, owed = 0, sample = "";
  const trades = [];
  for (const r of body) {
    const fee = mt ? costs.reduce((s, i) => s + (num(r, i) ?? 0), 0) : 0, way = deals ? String(r[at.way]).trim().toLowerCase() : "out";
    if (deals && !way.includes("out")) { owed += fee; continue; }
    const pnl = num(r, P);
    if (pnl === null) { bad++; sample ||= String(r[P] ?? "").trim(); continue; }
    const side = long(r, at.type), qty = num(r, at.qty);
    let [a, b] = [time(r, at.in), time(r, at.out)], [p, q] = [num(r, at.priceIn), num(r, at.priceOut)], dir = deals && side ? -side : side;
    if (a !== null && b !== null && a > b && head.some((x) => /bought|buy/.test(x))) { [a, b] = [b, a]; [p, q] = [q, p]; dir = -1; } // sold first: a short
    trades.push({ pnl: pnl + fee + owed, exit: b, entry: a, qty: qty === null ? null : Math.abs(qty), in: p, out: q, dir });
    owed = 0;
  }
  if (deals) warnings.push("The file lists deals. Each one that closes was read as a trade.");
  if (!trades.length) fail(sample ? `The column ${label} has no number Kill Sheet can read. Its first cell says: ${sample.slice(0, 40)}.` : "No closed trades found in the file.");
  if (bad) warnings.push(`${count(bad, "row")} left out, because the P&L can't be read${sample ? `: ${sample.slice(0, 30)}` : ""}.`);
  return done({ ...set, source: "csv", trades });
}

/** Puts the trades in the order they closed. */
function done(set) {
  let { trades } = set;
  if (!trades.length) fail("No closed trades found in the file.");
  if (trades.length > MAX_TRADES) fail(`The file holds ${count(trades.length, "trade")}. The limit is ${MAX_TRADES.toLocaleString("en-US")}.`);
  const dated = trades.filter((t) => t.exit != null), falling = dated.length > 1 && dated.filter((t, i) => i && t.exit < dated[i - 1].exit).length > dated.filter((t, i) => i && t.exit > dated[i - 1].exit).length;
  if (falling) trades = [...trades].reverse(); // a newest-first list, also inside one day
  if (dated.length === trades.length) trades = trades.map((t, i) => [t, i]).sort((a, b) => a[0].exit - b[0].exit || a[1] - b[1]).map(([t]) => t);
  else if (dated.length) set.warnings.push(`${count(trades.length - dated.length, "date")} can't be read, so the trades stay in the file's own order${falling ? ", turned around" : ""}.`);
  // the account before the first trade in the file: a list that was cut knows it from its running total
  const cum = trades[0].cum;
  set.start = set.capital && cum != null ? set.capital + cum - trades[0].pnl : set.capital;
  trades.forEach((t) => delete t.cum);
  return { ...set, trades };
}

/* ---------- files ---------- */

/** The bytes of a file: UTF-8 or UTF-16 text, or an Excel workbook (.xlsx). */
export async function readBytes(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b[0] === 0x50 && b[1] === 0x4b) return workbook(b);
  if (b[0] === 0xd0 && b[1] === 0xcf) fail("This is an old Excel file (.xls). Save it as .xlsx or CSV.");
  const text = new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "utf-8").decode(b);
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
    const rows = [...text.matchAll(tag("row"))].map((r) => {
      const out = [];
      let next = 0;
      for (const c of (r[2] ?? "").matchAll(tag("c"))) {
        const i = attr(c[1], "r") ? place(attr(c[1], "r")) : next, t = attr(c[1], "t"), v = [...(c[2] ?? "").matchAll(tag("v"))][0]?.[2] ?? null;
        next = i + 1;
        if (i > 200) continue;
        while (out.length < i) out.push("");
        out[i] = t === "s" ? words[+v] ?? "" : t === "inlineStr" ? [...(c[2] ?? "").matchAll(tag("t"))].map((q) => plain(q[2] ?? "")).join("") : t === null || t === "n" ? (v === null ? "" : /e/i.test(v) ? String(Number(Number(v).toFixed(12))) : v) : plain(v ?? "");
      }
      return out;
    }).filter((r) => r.some((x) => x.trim() !== ""));
    sheets.push({ name: plain(attr(m[1], "name") ?? ""), rows });
  }
  const list = sheets.filter((s) => s.rows.length > 1 && headerAt(s.rows) >= 0).sort((a, c) => /list of trades/i.test(c.name) - /list of trades/i.test(a.name) || /trade|deal|position|history/i.test(c.name) - /trade|deal|position|history/i.test(a.name))[0];
  if (!list) fail(`No sheet with a profit and loss column. The workbook has: ${sheets.map((s) => s.name).join(", ").slice(0, 160)}.`);
  const width = Math.max(...list.rows.map((r) => r.length));
  const set = parseTrades({ rows: list.rows.map((r) => [...r, ...Array(Math.max(0, Math.min(width, list.rows[headerAt(list.rows)].length) - r.length)).fill("")]) });
  if (!set.capital) for (const r of sheets.flatMap((s) => s.rows)) if (/^initial capital/i.test(r[0] ?? "")) { const v = amount(r[1], false) ?? amount(r[2], false); if (v > 0) { set.capital = v; set.start ??= v; break; } }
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
