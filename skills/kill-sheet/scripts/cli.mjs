#!/usr/bin/env node
// Kill Sheet on the command line.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/cli.mjs trades.xlsx --tries 100 [--ideas 1] [--live live.csv] [--html report.html] [--card card.svg]
//                                       [--json] [--capital 100000] [--size money|account] [--live-size 17%|read]
//                                       [--live-capital 10000] [--unseen] [--symbol ES] [--live-symbol ES]
//                                       [--tries-from optimizer.csv]
//   node kill-sheet/cli.mjs tried "RSI 14 over 50, stop 2 ATR" --idea rsi [--count 26]   writes one more version down
//   node kill-sheet/cli.mjs tries                                                      how many so far
//
// The file is TradingView's strategy report (.xlsx) or its List of trades (.csv), any table with a P&L column, or one
// number a line. --tries is every version you looked at, --ideas how many different ideas were among them. Nobody
// remembers that count, so "tried" keeps it in kill-sheet-tries.csv, in the folder you work in, and a run without --tries
// there uses it and says so. --tries-from counts the rows of another table, such as an optimizer's results. --live is a
// second file with the trades since it went live; --live-size is the share of the backtest's size you trade, asked for
// unless both files show the same one ("read" takes what they show), and --live-capital the account when it went live. --unseen judges only the trades that the file
// marks as out of sample. --symbol and --live-symbol take one market out of a file that holds several, and --live-symbol "*" takes them all. Node 20+, no dependencies, no network. The report opens from disk.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { html } from "./build.mjs";
import { cardSvg } from "./card.mjs";
import { killSheet, liveOf, vitals } from "./kill-sheet.mjs";
import { KillSheetError, only, readBytes, sample } from "./reader.mjs";
import { HEAD, TRIES_FILE, countTries, tryRow } from "./tries.mjs";
import { catchWords, expectWords, fallWords, killLines, lineWords, liveWords, moneyWords, plural, rareWords, versionsWords, whyWords } from "./words.mjs";

const ME = process.env.KILL_SHEET_AS ?? "node kill-sheet/cli.mjs"; // what the person typed to get here
const HELP = `Usage: ${ME} trades.csv --tries 100 [--ideas 1] [--live live.csv] [--html report.html] [--card card.svg] [--json] [--capital 100000] [--size money|account] [--live-size 17%|read] [--live-capital 10000] [--unseen] [--symbol ES] [--live-symbol ES] [--tries-from optimizer.csv]
       ${ME} tried "RSI 14 over 50, stop 2 ATR" --idea rsi [--count 26]   write one more version down in ${TRIES_FILE}
       ${ME} tries   how many so far`;
const args = process.argv.slice(2), files = [], opts = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--json" || a === "--help" || a === "--unseen") opts[a.slice(2)] = true;
  else if (["--tries", "--ideas", "--live", "--capital", "--size", "--html", "--card", "--live-size", "--live-capital", "--symbol", "--live-symbol", "--tries-from", "--idea", "--count"].includes(a)) { if (args[i + 1] === undefined || args[i + 1].startsWith("--")) fail(`${a} needs a value.`); opts[a.slice(2)] = args[++i]; } else if (a.startsWith("-")) fail(`Unknown option ${a}.`); else files.push(a);
}
function fail(words) { console.error(`${words}\n${HELP}`); process.exit(2); }
if (opts.help) { console.log(HELP); process.exit(0); }
const tally = (file) => { try { return countTries(readFileSync(file, "utf8")); } catch (e) { console.error(e.code === "ENOENT" ? `There is no file ${file}.` : `${file}: ${e.message}`); process.exit(1); } };
const soFar = (c) => `${versionsWords(c.tries, c.ideas)}`;
if (files[0] === "tried" || files[0] === "tries") {
  const file = opts["tries-from"] ?? TRIES_FILE;
  if (files[0] === "tried") {
    if (files.length !== 2) fail('Say what this version was, in quotes: tried "RSI 14 over 50, stop 2 ATR" --idea rsi');
    let row; try { row = tryRow({ version: files[1], idea: opts.idea, count: opts.count === undefined ? 1 : Number(opts.count) }, new Date()); } catch (e) { fail(e.message); }
    const old = existsSync(file) ? readFileSync(file, "utf8") : null;
    if (old !== null && old.trim() && old.replace(/^\uFEFF/, "").split(/\r?\n/)[0] !== HEAD) { console.error(`${file} is not a count that this tool made, so nothing was written to it.`); process.exit(1); }
    appendFileSync(file, `${old?.trim() ? (old.endsWith("\n") ? "" : "\n") : `${HEAD}\n`}${row}\n`);
  } else if (files.length > 1) fail("tries takes no file. Use --tries-from.");
  if (files[0] === "tries" && !existsSync(file)) { console.log(`No version written down yet. ${ME} tried "what it was" --idea "its idea" starts the count in ${file}.`); process.exit(0); }
  const c = tally(file);
  console.log(opts.json ? JSON.stringify(c, null, 2) : [`${soFar(c)} so far, in ${file}.`, ...(files[0] === "tries" && c.names.length > 1 ? c.names.slice(0, 20).map(([name, n]) => `  ${String(n).padStart(6)}  ${name || "(no idea named)"}`) : []), c.again && files[0] === "tries" ? `${plural(c.again, "repeat")} of the same version not counted again.` : null].filter(Boolean).join("\n"));
  process.exit(0);
}
if (opts.idea !== undefined || opts.count !== undefined) fail('--idea and --count belong to: tried "what this version was".');
if (files.length !== 1) fail("Give one file.");
// the count: typed, from a table, or from the file that "tried" keeps in this folder
const from = opts["tries-from"] ?? (opts.tries === undefined && !opts.unseen && existsSync(TRIES_FILE) ? TRIES_FILE : null);
if (opts["tries-from"] && opts.tries !== undefined) fail("Give --tries or --tries-from, not both.");
const written = from === null ? null : tally(from);
if (written && written.tries < 1) { console.error(`${from} holds no version.`); process.exit(1); }
if (written) { opts.tries = String(written.tries); opts.ideas ??= String(written.ideas); }
const [tries, ideas] = ["tries", "ideas"].map((k) => { const v = opts[k] === undefined ? 1 : Number(opts[k]); if (!(Number.isInteger(v) && v >= 1)) fail(`--${k} needs a whole number from 1.`); return v; });
const capital = opts.capital === undefined ? null : Number(opts.capital), size = opts.size ?? "auto";
if (capital !== null && !(capital > 0)) fail("--capital needs an amount above 0.");
if (!["auto", "money", "account"].includes(size)) fail("--size is money or account.");
const typed = opts["live-size"], share = typed === undefined ? null : typed === "read" ? typed : Number(typed.replace(/%$/, "")) / 100, account = opts["live-capital"] === undefined ? null : Number(opts["live-capital"]);
if (share !== null && share !== "read" && !(share > 0)) fail('--live-size needs a percentage above 0, such as 17%, or the word "read".');
if (share !== null && !/%$/.test(typed) && share <= 0.01) fail(`--live-size is a percentage. Did you mean ${Number((10000 * share).toPrecision(4))}%? Write it with the sign: --live-size ${Number((10000 * share).toPrecision(4))}%`);
if (share > 10) fail("--live-size is more than ten times the backtest's size. It is a percentage: 100% is the size of the backtest.");
if (account !== null && !(account > 0)) fail("--live-capital needs an amount above 0.");
if (ideas > tries) fail("--ideas can't be more than --tries.");

const open = async (f) => { try { return await readBytes(readFileSync(f)); } catch (e) { if (e instanceof KillSheetError || e.code) { console.error(e.code === "ENOENT" ? `There is no file ${f}.` : e.message); process.exit(1); } throw e; } };
const counted = opts.tries !== undefined || !!opts.unseen;
let set = await open(files[0]);
const market = (file, flag) => { const want = opts[flag]?.toUpperCase(), have = file.symbols?.map(([name]) => name) ?? []; if (want === "*" && flag === "live-symbol" && have.length) return want; if (want && !have.includes(want)) { console.error(`--${flag} ${opts[flag]}: ${have.length ? `the file holds ${have.slice(0, 20).join(", ")}` : "the file holds one market, or names none"}.`); process.exit(1); } return want ?? null; };
const symbol = market(set, "symbol");
if (symbol) set = only(set, symbol);
if (opts.unseen) { if (!set.unseen) { console.error("No trade in this file is marked as out of sample."); process.exit(1); } set = sample(set, false, capital); }
const after = opts.live ? await open(opts.live) : null, liveSymbol = after && (market(after, "live-symbol") ?? (symbol && after.symbols?.some(([name]) => name === symbol) ? symbol : null));
const draw = (whole) => { const s = killSheet(set, { tries, ideas, capital: opts.unseen ? null : capital, size, whole }); return [s, after && liveOf(s, after, s.line, { size: share, account, symbol: liveSymbol })]; };
let whole = false, [sheet, live] = draw(false); if (live?.ask === "whole") { whole = true; [sheet, live] = draw(true); } // the live file has whole positions, so the backtest is read that way too
const name = basename(files[0]).replace(/\.(csv|txt|tsv|xlsx)$/i, ""), v = vitals(sheet, { tries, ideas }), ask = !counted && v.state === "alive";

if (opts.html) writeFileSync(opts.html, html({ example: { name, set, after, whole, liveSize: share, liveCapital: account, liveSymbol, tries: counted ? tries : undefined, ideas, capital: opts.unseen ? null : capital, size, lede: `${tries > 1 ? `Made as the best of ${versionsWords(tries, ideas)}. ` : ""}Drag it until it dies.` } }, `Kill Sheet: ${name}`));
if (opts.card) writeFileSync(opts.card, cardSvg(sheet, { name, home: "github.com/srarr/proea-indicators", counted, live }));
if (opts.json) {
  const { x, base, best, market, luck, line, quiet, ...rest } = sheet;
  console.log(JSON.stringify({ state: v.state, counted, countedIn: from, why: whyWords(sheet, v, { tries, ideas }), chance: v.chance, expect: line && { trade: line.pace, backtest: line.was, unit: sheet.compounding ? "share of the account" : "money" }, ...rest, line: line && { line: line.line, watch: line.watch, climb: line.climb, usualFall: line.usual, passesTheBacktestsWorstFall: line.past, catches: line.catches }, luck, quiet, best: best && { count: best.count, share: best.share }, market: market && { gift: market.gift, rest: market.rest, move: market.move, held: market.held, p: market.test.p }, live: live && { ...live, floor: undefined, x: undefined } }, null, 2));
} else {
  const colour = process.stdout.isTTY && !process.env.NO_COLOR, paint = (code, words) => (colour ? `\x1b[${code}m${words}\x1b[0m` : words);
  const cash = (q, plus) => moneyWords(q, sheet.currency, plus);
  let run = 0; const curve = Array.from(sheet.x, (q) => (run += q)), lo = Math.min(0, ...curve), hi = Math.max(0, ...curve), wide = 60;
  const spark = Array.from({ length: wide }, (_, i) => "▁▂▃▄▅▆▇█"[Math.min(7, Math.floor(((curve[Math.floor((i * (curve.length - 1)) / (wide - 1))] - lo) / (hi - lo || 1)) * 8))]).join("");
  const expect = expectWords(sheet, sheet.line);
  console.log(["", `${paint("1", "KILL SHEET")}  ${name}`, `${plural(sheet.trades, "trade")}, ${cash(sheet.net, true)}`, "", paint("34", spark), "",
    ask ? `${paint("1;33", "NOT COUNTED")}  How many versions did you try? Say it with --tries 100. If this was the only one: ${whyWords(sheet, v).replace(/^L/, "l")}` : `${paint({ alive: "1;32", doubt: "1;33", dead: "1;31" }[v.state], { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state])}  ${whyWords(sheet, v, { tries, ideas })}`, expect ? paint("1", expect) : null, v.state === "alive" ? rareWords(sheet) : null, !counted && !ask && sheet.tries ? "Judged as your only version. If you tried more, say how many: --tries 100" : null,
    written ? `Counted in ${from}: ${soFar(written)}.` : null,
    set.unseen ? `${plural(set.unseen, "trade")} of ${set.trades.length.toLocaleString("en-US")} ${set.unseen === 1 ? "is" : "are"} marked as out of sample. Judge ${set.unseen === 1 ? "it" : "them"} alone, as one version: --unseen` : null, "",
    ...killLines(sheet).map((l) => `${paint("31", "✕")} ${l}`), "",
    lineWords(sheet), sheet.line ? catchWords(sheet, sheet.line) : null, sheet.line ? `Its worst fall in the backtest was ${fallWords(sheet, sheet.drawdown.backtest)}. A strategy that still works falls past that at least ${Math.round(100 * sheet.line.past)} times in 100.` : null,
    live ? `\n${paint("1", "LIVE")}  ${liveWords(sheet, live)}${live.ask && live.ask !== "currency" ? ` Here: ${{ symbol: `--live-symbol ${live.symbols?.[0][0]}, or --live-symbol "*" when all of them are`, account: "--live-capital 10000", size: live.why === "mixed" ? "--live-size 100% with such a list" : live.why === null ? `--live-size read if that is right, or your own, such as --live-size 50%` : "--live-size 100%, or your own, such as --live-size 50%" }[live.ask]}` : ""}${live.notes.length ? `\nAbout the live file: ${live.notes.join(" ")}` : ""}` : null,
    sheet.market && Math.abs(sheet.market.gift) > 0.03 * Math.abs(sheet.net) ? `${cash(sheet.market.gift, true)} of the result is the market's own move.` : null,
    sheet.warnings.length ? `\nAbout the file: ${sheet.warnings.join(" ")}${sheet.symbols ? ` To judge one of them: --symbol ${sheet.symbols[0][0]}` : ""}` : null, opts.html ? `\nReport: ${opts.html}` : null, opts.card ? `Picture: ${opts.card}` : null, ""].filter((l) => l !== null).join("\n"));
}
