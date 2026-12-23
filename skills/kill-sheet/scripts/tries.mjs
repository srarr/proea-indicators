// The count of a search: one row for each version tried, so that nobody has to remember it.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/cli.mjs tried "RSI 14 over 50, stop 2 ATR" --idea rsi       one more version
//   node kill-sheet/cli.mjs tried "grid: RSI 5 to 30" --idea rsi --count 26     a run of an optimizer
//   node kill-sheet/cli.mjs tries                                               how many so far
//
// It is a CSV in the folder you work in, kill-sheet-tries.csv: time,idea,version,count. A script can add its own rows.
// Any table with one row for each version works too, such as an optimizer's results. No network, no Node imports here.
import { still } from "./reader.mjs";

export const TRIES_FILE = "kill-sheet-tries.csv";
export const HEAD = "time,idea,version,count";
// a spreadsheet that splits at semicolons would find a cell of its own behind one, and run it when it starts with =
const cell = (words) => { const w = String(words ?? "").replace(/[\r\n]+/g, " ").replace(/\s*[;\t]\s*/g, ", ").trim(); return /[",]/.test(w) || /^[=+\-@]/.test(w) ? `"${(/^[=+\-@]/.test(w) ? `'${w}` : w).replace(/"/g, '""')}"` : w; };

/** A number as people type it: 100000, 100,000 or $5,000. NaN for anything else. A count has no dot: 5.000 is five thousand to many people, and five to the rest. */
export function typedNumber(words, whole = false) {
  const w = String(words).trim().replace(/^[$€£]\s*/, ""), n = Number(/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(w) ? w.replace(/,/g, "") : w);
  return w === "" || !Number.isFinite(n) || (whole && /\./.test(w)) ? NaN : n;
}

/** One row of the file. `now` is a Date. */
export function tryRow({ version, idea = "", count = 1 }, now) {
  if (!String(version ?? "").trim()) throw new Error("Say what this version was, for example \"RSI 14 over 50, stop 2 ATR\".");
  if (!(Number.isInteger(count) && count >= 1)) throw new Error("The count is a whole number from 1.");
  return `${now.toISOString().slice(0, 19)}Z,${cell(idea)},${cell(version)},${count}`;
}

/** A CSV as rows of cells. The separator is the one that splits the first line most. */
function rowsOf(text) {
  const clean = still(text).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), top = clean.slice(0, clean.indexOf("\n") < 0 ? clean.length : clean.indexOf("\n"));
  const sep = [",", ";", "\t"].map((s) => [top.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1], rows = [];
  let row = [], word = "", quoted = false;
  for (let i = 0; i <= clean.length; i++) {
    const c = clean[i];
    if (quoted && c !== undefined) { if (c === '"' && clean[i + 1] === '"') { word += '"'; i++; } else if (c === '"') quoted = false; else word += c; }
    else if (c === '"' && word === "") quoted = true;
    else if (c === sep) { row.push(word.trim()); word = ""; }
    else if (c === "\n" || c === undefined) { row.push(word.trim()); if (row.some((x) => x !== "")) rows.push(row); row = []; word = ""; }
    else word += c;
  }
  return rows;
}

/**
 * How many versions of how many ideas a file holds: { tries, ideas, names, again, counted }. In our own file, or one
 * with only its columns idea, version and count and a date or a note, the same words under the same idea are one version,
 * however often it ran (`again` counts the repeats). In another table every
 * row below the header is a version, and one idea unless a column is named idea, strategy or family: its "count" can be
 * the number of trades, and its "version" the same on every row.
 */
export function countTries(text) {
  const rows = rowsOf(text);
  if (rows.length < 2) return { tries: 0, ideas: 0, names: [], again: 0, counted: "rows" };
  const head = rows[0].map((x) => x.toLowerCase()), at = (...names) => head.findIndex((h) => names.includes(h)), ours = HEAD.split(",").every((n) => head.includes(n)) || (["idea", "version", "count"].every((n) => head.includes(n)) && head.every((h) => /^(?:time|date|idea|version|count|notes?|comments?|)$/.test(h))), idea = at("idea", "strategy", "family"), version = ours ? at("version") : -1, count = ours ? at("count") : -1;
  const body = rows.slice(1).filter((r) => r.join("\n") !== rows[0].join("\n")), seen = new Map(), ideas = new Map();
  let again = 0;
  body.forEach((r, i) => {
    const name = idea >= 0 ? (r[idea] ?? "").toLowerCase() : "", key = version >= 0 ? `${name}\n${(r[version] ?? "").toLowerCase()}` : String(i), n = count >= 0 ? Number(r[count] || 1) : 1;
    if (!(Number.isInteger(n) && n >= 1)) throw new Error(`Row ${i + 2} has no whole number in the column count: ${String(r[count]).slice(0, 20)}.`);
    const before = seen.get(key);
    if (before !== undefined) { again++; if (n <= before) return; }
    seen.set(key, n);
    ideas.set(name, (ideas.get(name) ?? 0) + n - (before ?? 0));
  });
  return { tries: [...ideas.values()].reduce((a, b) => a + b, 0), ideas: ideas.size, names: [...ideas].sort((a, b) => b[1] - a[1]), again, counted: version >= 0 ? "versions" : "rows" };
}
