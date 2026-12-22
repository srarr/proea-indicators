// Ghost Days' reader: a price file from TradingView, MetaTrader 4 or 5, NinjaTrader, Sierra Chart or a spreadsheet.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// One file, no dependencies, no network, no Node imports. Times stay as the file writes them (a time zone behind a date is
// read as that place's clock), because a trading day is a day on the exchange's clock. What it guesses is in `notes`.
//
//   import { readPrices } from "./prices.mjs";
//   const set = readPrices(text);   // { bars: [{ t, o, h, l, c }], tf: minutes, clock, digits, notes }

export class PriceError extends Error {}
const fail = (words) => { throw new PriceError(words); };
export const MAX_BARS = 1500000;

const cells = (row, cut) => {
  if (!row.includes('"')) return row.split(cut).map((x) => x.trim());
  const out = []; let cur = "", quoted = false;
  for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === '"') { if (quoted && row[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted; } else if (c === cut && !quoted) { out.push(cur.trim()); cur = ""; } else cur += c; }
  out.push(cur.trim()); return out;
};
const MONTH = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/** A clock from "14:05", "14:05:30", "140530", "2:05 PM". Milliseconds after midnight, or null. */
function clockOf(x) {
  let m = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?\s*([ap]m)?$/i.exec(x);
  if (!m && /^\d{6}$/.test(x)) m = [x, x.slice(0, 2), x.slice(2, 4), x.slice(4)];
  if (!m && /^\d{4}$/.test(x)) m = [x, x.slice(0, 2), x.slice(2)];
  if (!m) return null;
  let h = +m[1]; const pm = m[4]?.toLowerCase();
  if (pm === "pm" && h < 12) h += 12;
  if (pm === "am" && h === 12) h = 0;
  return h > 24 || +m[2] > 59 ? null : ((h * 60 + +m[2]) * 60 + +(m[3] ?? 0)) * 1000;
}
/** A date part. `dayFirst` settles 03/04/2026. */
function dateOf(x, dayFirst) {
  let m = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(x);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(x))) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  if ((m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4}|\d{2})$/.exec(x))) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; const [d, mo] = dayFirst ? [+m[1], +m[2]] : [+m[2], +m[1]]; return mo > 12 || d > 31 ? null : Date.UTC(y, mo - 1, d); }
  if ((m = /^(\d{1,2})[- ]([a-z]{3})[a-z]*[- ,]+(\d{4})$/i.exec(x)) && MONTH[m[2].toLowerCase()]) return Date.UTC(+m[3], MONTH[m[2].toLowerCase()] - 1, +m[1]);
  if ((m = /^([a-z]{3})[a-z]* (\d{1,2}),? (\d{4})$/i.exec(x)) && MONTH[m[1].toLowerCase()]) return Date.UTC(+m[3], MONTH[m[1].toLowerCase()] - 1, +m[2]);
  return null;
}
/** One time cell (and maybe a clock cell beside it): milliseconds on the file's own clock. */
function timeOf(x, clock, dayFirst) {
  if (/^\d{9,10}(\.0+)?$/.test(x)) return +x * 1000;
  if (/^\d{12,13}$/.test(x)) return +x;
  if (/^\d{15,16}$/.test(x)) return Math.floor(+x / 1000);
  if (/^\d{18,19}$/.test(x)) return Math.floor(+x / 1e6);
  let rest = clock ?? "", day = x;
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)\s*(?:Z|UTC|[+-]\d{2}:?\d{2})?$/.exec(x) ?? /^(\S+)[ T,]+(\d{1,2}:\d{2}.*|\d{6})$/.exec(x) ?? /^(.+?\d{4}) +(\d{1,2}:\d{2}.*)$/.exec(x);
  if (m) { day = m[1]; rest = m[2]; }
  const d = dateOf(day.replace(/,$/, ""), dayFirst); if (d === null) return null;
  if (!rest) return d;
  const c = clockOf(rest.trim().replace(/\s*(Z|UTC|[+-]\d{2}:?\d{2})$/, "")); return c === null ? null : d + c;
}

/** The text of a price file as bars, oldest first. */
export function readPrices(text, { name = "", clock = null } = {}) {
  if (typeof text !== "string") fail("Give it the text of a CSV file.");
  if (/^PK\x03\x04/.test(text)) fail("This is an Excel file. Save it as CSV and open that.");
  const rows = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/).filter((r) => r.trim() !== "" && !/^\s*#/.test(r));
  if (rows.length < 2) fail("There are no prices in this file.");
  if (/^sep=/i.test(rows[0])) rows.shift();
  const count = (r, c) => r.split(c).length - 1, probe = rows[Math.min(rows.length - 1, 5)];
  const cut = count(probe, "\t") >= 4 ? "\t" : count(probe, ";") >= 4 ? ";" : count(probe, ",") >= 4 ? "," : count(probe, " ") >= 5 ? " " : fail("Each line needs a time, open, high, low and close. This file has no columns like that.");
  const notes = [];
  // where the headings are: the first of the first lines that names an open, a high and a low
  let top = -1;
  for (let i = 0; i < Math.min(rows.length, 30); i++) { const n = cells(rows[i], cut).map((x) => x.toLowerCase().replace(/[<>"]/g, "")); if (n.some((x) => /^(open|o)$|^open /.test(x)) && n.some((x) => /^(high|h)$|^high /.test(x))) { top = i; break; } }
  let at, first = top + 1, symbol = "";
  if (top >= 0) {
    const n = cells(rows[top], cut).map((x) => x.toLowerCase().replace(/[<>"]/g, "").trim()), find = (...re) => { for (const r of re) { const i = n.findIndex((x) => r.test(x)); if (i >= 0) return i; } return -1; };
    at = { t: find(/^(date ?time|timestamp|open ?time|gmt time|local time)$/, /^(date|datum)$/, /^time$/, /^date/, /time$/), o: find(/^open$/, /^o$/, /^open (?!time)/), h: find(/^high$/, /^h$/, /^high /), l: find(/^low$/, /^l$/, /^low /), c: find(/^close$/, /^c$/, /^last$/, /^close (?!time)/, /^price$/), k: -1 };
    if (at.t < 0 && n[0] === "") at.t = 0;
    if (/^(date|datum)$/.test(n[at.t] ?? "")) at.k = n.findIndex((x) => /^time$/.test(x));
    for (const [key, word] of [["t", "time"], ["o", "open"], ["h", "high"], ["l", "low"], ["c", "close"]]) if (at[key] < 0) fail(`There is no "${word}" column. The first line says: ${cells(rows[top], cut).slice(0, 10).join(", ")}.`);
  } else {
    const r = cells(rows[0], cut), two = clockOf(r[1] ?? "") !== null && dateOf(r[0], false) !== null; // MT4 and Sierra: date, time, prices. NinjaTrader: "20260102 093000;o;h;l;c;v"
    const p = two ? 2 : 1;
    if (r.length < p + 4) fail("There is no line with column names, and the first line isn't a time and four prices.");
    at = { t: 0, k: two ? 1 : -1, o: p, h: p + 1, l: p + 2, c: p + 3 }; first = 0;
    notes.push("This file has no column names. Read as: time, open, high, low, close.");
  }
  // 1.234,56 or 1,234.56: the file votes
  let comma = 0, dot = 0; const step = Math.max(1, Math.floor(rows.length / 400));
  for (let i = first; i < rows.length; i += step) { const x = cells(rows[i], cut)[at.c] ?? ""; if (/,\d{1,2}$|,\d{4,}$|\.\d{3},/.test(x)) comma++; else if (/\./.test(x)) dot++; else if (/^\d+,\d+$/.test(x)) comma += 0.1; }
  const eu = comma > dot, num = (x) => { if (x === undefined || x === "") return NaN; return +(eu ? x.replace(/\./g, "").replace(",", ".") : x.replace(/,/g, "")); };
  // 03/04/2026: a day above 12 in either place settles it, else the file's own order does
  let dayFirst = false; { let a = 0, b = 0; for (let i = first; i < rows.length; i += step) { const m = /^(\d{1,2})[-./](\d{1,2})[-./]\d{2,4}/.exec(cells(rows[i], cut)[at.t] ?? ""); if (m) { a = Math.max(a, +m[1]); b = Math.max(b, +m[2]); } } if (a) { dayFirst = a > 12 || (b <= 12 && rows[first].includes(".")); if (a <= 12 && b <= 12) notes.push(`Dates like ${cells(rows[first], cut)[at.t]} are read ${dayFirst ? "day" : "month"} first.`); } }
  const bars = []; let bad = 0, digits = 0, utc = false, zero = 0, other = 0, last = "", last0 = "";
  for (let i = first; i < rows.length; i++) {
    const r = cells(rows[i], cut), t = timeOf(r[at.t] ?? "", at.k >= 0 ? r[at.k] : null, dayFirst), o = num(r[at.o]), h = num(r[at.h]), l = num(r[at.l]), c = num(r[at.c]);
    if (t === null || !(o > 0 && h > 0 && l > 0 && c > 0)) { bad++; continue; }
    if (/^\d{9,}/.test(r[at.t]) && !/^\d{8}\s/.test(r[at.t])) utc = true;
    const zone = /\d(Z|UTC|[+-]\d{2}:?\d{2})$/.exec(r[at.t])?.[1]; if (zone) { if (/^(Z|UTC|[+-]00:?00)$/.test(zone)) zero++; else other++; last0 ||= zone; last = zone; }
    if (bars.length < 3000) { const q = (r[at.c].split(eu ? "," : ".")[1] ?? "").replace(/0+$/, "").length; if (q > digits) digits = q; }
    bars.push({ t, o, h: Math.max(h, o, c), l: Math.min(l, o, c), c });
    if (bars.length > MAX_BARS) fail(`More than ${MAX_BARS.toLocaleString("en-US")} bars. Export larger bars or fewer years.`);
  }
  if (bars.length < 2) fail("No line in this file could be read as a time and four prices.");
  if (bad > bars.length * 0.1) fail(`${bad.toLocaleString("en-US")} of ${(bad + bars.length).toLocaleString("en-US")} lines couldn't be read as a time and four prices. The first reads: ${rows[first].slice(0, 80)}`);
  if (bad) notes.push(`${bad.toLocaleString("en-US")} ${bad === 1 ? "line" : "lines"} without a readable time and prices left out.`);
  const newest = bars[0].t > bars.at(-1).t; if (newest) bars.reverse(); // newest line first: turn it round
  let mixed = false; for (let i = 1; i < bars.length; i++) if (bars[i].t < bars[i - 1].t) { mixed = true; break; }
  if (mixed) { bars.sort((a, b) => a.t - b.t); notes.push("The lines weren't in order of time. They are now."); }
  const one = [bars[0]]; let twice = 0; for (let i = 1; i < bars.length; i++) if (bars[i].t === one.at(-1).t) twice++; else one.push(bars[i]);
  if (twice) notes.push(`${twice.toLocaleString("en-US")} repeated ${twice === 1 ? "time" : "times"} left out.`);
  const gaps = new Map(); for (let i = 1; i < one.length; i++) { const g = Math.round((one[i].t - one[i - 1].t) / 60000); gaps.set(g, (gaps.get(g) ?? 0) + 1); }
  const [tf, times] = [...gaps.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!(tf > 0)) fail("The bars in this file are closer together than one minute, or have no clock. Export 1-minute bars or larger.");
  if (times < one.length * 0.5) fail("The bars in this file aren't evenly spaced in time. Tick, range and volume bars can't be lined up by the clock: export minutes, hours or days.");
  const z = other && !mixed ? /^([+-])(\d{2}):?(\d{2})$/.exec(newest ? last0 : last) : null, zone = z ? (z[1] === "-" ? -1 : 1) * (+z[2] * 60 + +z[3]) * 60000 : undefined; // how far the newest line's clock is from UTC
  const ninja = top < 0 && cut === ";" && /^\d{8} \d{6}$/.test(cells(rows[first], cut)[0]); // NinjaTrader's own export: UTC, and a bar has the time at which it ends
  digits = Math.min(8, digits);
  // the smallest step of the prices: 0.25 for ES. What all prices of a sample have in common
  let tick = 0; const E = 10 ** digits, hop = Math.max(1, Math.floor(one.length / 4000)); for (let i = 0; i < one.length && tick !== 1; i += hop) for (const x of [one[i].o, one[i].h, one[i].l, one[i].c]) { let a = Math.round(x * E), b = tick; while (a) [a, b] = [b % a, a]; tick = b; }
  return { bars: one, tf, name: name || symbol, clock: clock ?? (utc || (zero && !other) ? "UTC" : "the clock of the file"), ...(zone !== undefined && { zone }), ...(ninja && { stamp: "end", maybe: "UTC" }), digits, tick: Math.max(1, tick) / E, notes };
}
