#!/usr/bin/env node
// Kill Sheet on the command line.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/cli.mjs trades.xlsx --tries 100 [--ideas 1] [--live live.csv] [--html report.html] [--card card.svg]
//                                       [--json] [--capital 100000] [--size money|account] [--live-size 17%|read]
//                                       [--live-capital 10000] [--unseen] [--symbol ES] [--live-symbol ES]
//                                       [--tries-from optimizer.csv] [--max-loss 5000]
//   node kill-sheet/cli.mjs equity.csv --prices spy.csv [--column "RSI"] [--tries 100] [--max-loss 20%]
//                                                                                      daily returns or an equity curve
//   node kill-sheet/cli.mjs example                                                    our example, when you have no file yet
//   node kill-sheet/cli.mjs tried "RSI 14 over 50, stop 2 ATR" --idea rsi [--count 26]   writes one more version down
//   node kill-sheet/cli.mjs tries                                                      how many so far
//
// The file is TradingView's strategy report (.xlsx) or its List of trades (.csv), any table with a P&L column, or one
// number a line. --tries is every version you looked at, --ideas how many different ideas were among them. Nobody
// remembers that count, so "tried" keeps it in kill-sheet-tries.csv, in the folder you work in, and a run without --tries
// there uses it and says so. --tries-from counts the rows of another table, such as an optimizer's results. --live is a
// second file with the trades since it went live; --live-size is the share of the backtest's size you trade, asked for
// unless both files show the same one ("read" takes what they show), and --live-capital the account when it went live. --unseen judges only the trades that the file
// marks as out of sample. --max-loss turns the most you can lose into a size: money, or a share of the account such as 20% when the size
// grows with it. --symbol and --live-symbol take one market out of a file that holds several, and --live-symbol "*" takes them all. Node 20+ (20.12 for .xlsx), no dependencies, no network. The report opens from disk.
import { appendFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { html } from "./build.mjs";
import { cardSvg } from "./card.mjs";
import { killSheet, liveOf, sizeFor, vitals } from "./kill-sheet.mjs";
import { KillSheetError, only, readBytes, sample, still } from "./reader.mjs";
import { asCurve, asPrices, curveCard, curveCatch, curveExpect, curveFall, curveHead, curveJson, curveLine, curveMarket, curveNow, curveSheet, curveVersions, curveWhy } from "./returns.mjs";
import { HEAD, TRIES_FILE, countTries, tryRow, typedNumber } from "./tries.mjs";
import { catchWords, expectWords, fallWords, killLines, lineWords, liveWords, moneyWords, nowWords, paceWords, plural, rareWords, ruleWords, versionsWords, whyWords } from "./words.mjs";

/** A command as it can be typed again: "node kill-sheet/cli.mjs", or the path of the copy that a skill installed. */
const typedAs = (file, folder = process.cwd()) => { const short = /^[\\/]/.test(file.slice(folder.length)) && file.startsWith(folder) ? file.slice(folder.length + 1) : file; return `node ${/[^\w@%+=:,.~\\/-]/.test(short) ? `"${short}"` : short}`; };
const ME = process.env.KILL_SHEET_AS ?? typedAs(process.argv[1]); // what the person typed to get here
const EXAMPLE = ["./example/", "../example/"].map((f) => fileURLToPath(new URL(`${f}aud-usd-best-of-100.csv`, import.meta.url))).find((f) => existsSync(f)); // here, or beside a skill's scripts
const EXPORT = "In TradingView, open the Strategy Report, the List of trades tab, and press Download.";
const HELP = `Usage: ${ME} trades.csv --tries 100
       ${ME} example    our own example, when you have no file yet

The file is TradingView's List of trades (CSV or XLSX), a MetaTrader 4 or 5 report (HTML or XLSX), a NinjaTrader export,
any table with a profit column, or one profit a line. ${EXPORT}
It also reads what a Python backtest saves: a date and a return, or a date and the equity, in each row. That is counted in
months, and it is never ALIVE without the prices of the market it traded.

How many you tried
  --tries 100              every version you looked at, the ones you threw away too
  --ideas 3                how many different ideas were among them
  --tries-from table.csv   count the rows of a table instead, such as an optimizer's results
  --unseen                 only the trades that the file marks as out of sample
How much to trade
  --max-loss 5000          the size that fits the most you can lose. Write 20% when the size grows with the account
  --capital 100000         the account the backtest started with, when the file doesn't say
  --size money|account     judge it in money, or in shares of the account
A file of returns, or an equity curve
  --prices spy.csv         the market it traded: a date and a close in each row
  --column "RSI"           which strategy, when the file holds several
Once it is live
  --live live.csv          the trades since then, held to the kill line
  --live-size 17%          the share of the backtest's size you trade. "read" takes what the files show
  --live-capital 10000     the account when it went live
Files with several markets
  --symbol ES              only this market. --live-symbol ES does the same for the live file
What to write
  --html report.html       the page with the slider, with your trades in it
  --card card.svg          a picture to share
  --json                   every number

${ME} tried "RSI 14 over 50, stop 2 ATR" --idea rsi [--count 26]    writes one more version down in ${TRIES_FILE}
${ME} tries    how many so far`;
const args = process.argv.slice(2), files = [], opts = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-h") opts.help = true; else if (a === "--json" || a === "--help" || a === "--unseen") opts[a.slice(2)] = true;
  else if (["--tries", "--ideas", "--live", "--capital", "--size", "--html", "--card", "--live-size", "--live-capital", "--symbol", "--live-symbol", "--tries-from", "--max-loss", "--prices", "--column", "--idea", "--count"].includes(a)) { if (args[i + 1] === undefined || args[i + 1].startsWith("--")) fail(`${a} needs a value.`); opts[a.slice(2)] = args[++i]; } else if (a.startsWith("-")) fail(`Unknown option ${a}.`); else if (a !== "") files.push(a);
}
function fail(words) { console.error(`${words}\nUsage: ${ME} trades.csv --tries 100    (--help shows every option)`); process.exit(2); }
const stop = (words) => { console.error(words); process.exit(1); };
/** The end of a command that said all it has to say. A pipe takes 64 KB at a time, so it waits until the last of it is out. */
const done = async () => { await new Promise((out) => process.stdout.write("", out)); process.exit(0); };
if (opts.help) { console.log(HELP); process.exit(0); }
/** Why a file can't be opened, in a sentence. */
const closed = (e, f) => ({ ENOENT: `There is no file ${f}.`, ENOTDIR: `There is no file ${f}.`, EACCES: `${f} can't be opened: you have no permission to read it.`, EPERM: `${f} can't be opened: you have no permission to read it.` }[e.code] ?? `${f} can't be read (${e.code}).`);
const bytesOf = (f) => {
  if (statSync(f, { throwIfNoEntry: false })?.isDirectory()) { let inside; try { inside = readdirSync(f).find((n) => /^[^.~].*\.(csv|xlsx)$/i.test(n) && n !== TRIES_FILE); } catch {} stop(`${f} is a folder. Give one file${inside ? `, such as ${join(f, inside)}` : " in it"}.`); }
  try { return readFileSync(f); } catch (e) { stop(`${closed(e, f)}${e.code === "ENOENT" && f === files[0] ? ` No list yet? ${ME} example shows the sheet on ours. ${EXPORT}` : ""}`); }
};
/** A word of the file inside a command to type: in quotes where it has a space, and not at all where a shell would read more than a name in it. */
const quoted = (word, instead) => (/^[\p{L}\p{N}_ .@%+=:,\/#()&'-]+$/u.test(word) ? `"${word}"` : instead), typable = (word, instead) => (/^[\p{L}\p{N}_.@%+=:,\/-]+$/u.test(word) ? word : quoted(word, instead));
const AGENT = Boolean(process.env.KILL_SHEET_AGENT); // mcp/server.mjs runs this for an agent
/** For an agent, an error repeats no line of the file: it may be a file that nobody meant to show. The reader quotes after a colon, so that goes, and a line that is still there takes the whole sentence with it. */
function own(words, bytes) {
  if (!AGENT) return words;
  const [kept, quoted] = words.split(/: /), said = quoted === undefined ? words : /[.?!] /.test(kept) ? kept.replace(/(?<=[.?!]) [^.?!]*$/, "") : `${kept}.`, bare = (t) => t.replace(/[^\p{L}\p{N}\n]+/gu, "");
  return ["utf8", "latin1"].some((code) => bare(bytes.toString(code).replace(/\r/g, "\n")).split("\n").some((l) => l.length > 9 && bare(said).includes(l.slice(0, 24)))) ? "This file can't be read as a table with a profit column." : said;
}
/** Writes a file, or says in a sentence why it can't. For an agent never over one that is there. */
const save = (file, words, write = (f, w) => writeFileSync(f, w, { flag: AGENT ? "wx" : "w" })) => { try { write(file, words); } catch (e) { stop(e.code === "ENOENT" ? `There is no folder ${dirname(file)}.` : `${file} can't be written${e.code === "EISDIR" ? ": it is a folder" : e.code === "EEXIST" ? ": it exists" : ` (${e.code})`}.`); } };
const tally = (file) => {
  const bytes = bytesOf(file), text = bytes.toString("utf8");
  if (/^(?:PK|\s*<)/.test(text) || text.includes("\0")) stop(`${file} is no plain CSV, so its rows can't be counted. Save it as CSV (UTF-8) first.`);
  try { return countTries(text); } catch (e) { stop(`${file}: ${own(e.message, bytes)}`); }
};
const soFar = (c) => `${versionsWords(c.tries, c.ideas)}`;
if (files[0] === "tried" || files[0] === "tries") {
  const odd = Object.keys(opts).find((k) => !["tries-from", "json", ...(files[0] === "tried" ? ["idea", "count"] : [])].includes(k));
  if (odd) fail(odd === "tries" ? "--tries belongs to a list of trades. Here it is --count: how many versions this line stands for." : `--${odd} doesn't belong to ${files[0]}.`);
  const file = opts["tries-from"] ?? TRIES_FILE;
  if (files[0] === "tried") {
    if (files.length !== 2) fail('Say what this version was, in quotes: tried "RSI 14 over 50, stop 2 ATR" --idea rsi');
    let row; try { row = tryRow({ version: files[1], idea: opts.idea, count: opts.count === undefined ? 1 : typedNumber(opts.count, true) }, new Date()); } catch (e) { fail(e.message); }
    const old = existsSync(file) ? bytesOf(file).toString("utf8") : null;
    if (old !== null && old.trim() && old.replace(/^\uFEFF/, "").split(/\r?\n/)[0] !== HEAD) stop(`${file} is not a count that this tool made, so nothing was written to it.`);
    save(file, `${old?.trim() ? (old.endsWith("\n") ? "" : "\n") : `${HEAD}\n`}${row}\n`, appendFileSync);
  } else if (files.length > 1) fail("tries takes no file. Use --tries-from.");
  if (files[0] === "tries" && !existsSync(file)) { console.log(`No version written down yet. ${AGENT ? "log_version" : `${ME} tried "what it was" --idea "its idea"`} starts the count in ${file}.`); process.exit(0); }
  const c = tally(file);
  console.log(opts.json ? JSON.stringify(c, null, 2) : [`${soFar(c)} so far, in ${file}.`, ...(files[0] === "tries" && c.names.length > 1 ? c.names.slice(0, 20).map(([name, n]) => `  ${String(n).padStart(6)}  ${name || "(no idea named)"}`) : []), c.again && files[0] === "tries" ? `${plural(c.again, "repeat")} of the same version not counted again.` : null].filter(Boolean).join("\n"));
  await done();
}
if (opts.idea !== undefined || opts.count !== undefined) fail('--idea and --count belong to: tried "what this version was".');
if (!args.length) {
  console.error(`Give one file: your list of trades.

  ${ME} trades.csv --tries 100    100 is every version you looked at, the ones you threw away too
  ${ME} example                   no list yet? This shows the sheet on ours

${EXPORT}
${ME} --help shows every option.`);
  process.exit(2);
}
if (files.length !== 1) fail(files.length && existsSync(files.join(" ")) ? `A name with spaces needs quotes: "${files.join(" ")}"` : "Give one file.");
// our own example: the best of 100 settings, and what came after it
const example = files[0] === "example";
if (example) { if (!EXAMPLE) stop("The example is not in this copy. Take the whole folder."); files[0] = EXAMPLE; if (opts["tries-from"] === undefined) opts.tries ??= "100"; }
const five = example && opts.live === undefined; // a live file of their own takes the place of those five years
if (five) opts.live = join(dirname(EXAMPLE), "aud-usd-the-next-five-years.csv");
for (const [k, end, why] of [["card", /\.svg$/i, 'an SVG picture, so its name must end in .svg. For a PNG, use --html report.html, open it and press "Save the picture"'], ["html", /\.html?$/i, "a web page, so its name must end in .html"]]) if (opts[k] !== undefined && !end.test(opts[k])) fail(`--${k} writes ${why}.`);
// the count: typed, from a table, or from the file that "tried" keeps in this folder
const from = opts["tries-from"] ?? (opts.tries === undefined && !opts.unseen && existsSync(TRIES_FILE) ? TRIES_FILE : null);
if (opts["tries-from"] && opts.tries !== undefined) fail("Give --tries or --tries-from, not both.");
const written = from === null ? null : tally(from);
if (written && written.tries < 1) stop(`${from} holds no version.`);
if (written) { opts.tries = String(written.tries); opts.ideas ??= String(written.ideas); }
const [tries, ideas] = ["tries", "ideas"].map((k) => { const v = opts[k] === undefined ? 1 : typedNumber(opts[k], true); if (!(Number.isInteger(v) && v >= 1)) fail(`--${k} needs a whole number from 1.`); return v; });
const capital = opts.capital === undefined ? null : typedNumber(opts.capital), size = opts.size ?? "auto";
if (capital !== null && !(capital > 0)) fail("--capital needs an amount above 0.");
if (!["auto", "money", "account"].includes(size)) fail("--size is money or account.");
const typed = opts["live-size"], share = typed === undefined ? null : typed === "read" ? typed : Number(typed.replace(/%$/, "")) / 100, account = opts["live-capital"] === undefined ? null : typedNumber(opts["live-capital"]);
if (share !== null && share !== "read" && !(share > 0)) fail('--live-size needs a percentage above 0, such as 17%, or the word "read".');
if (share !== null && !/%$/.test(typed) && share <= 0.01) fail(`--live-size is a percentage. Did you mean ${Number((10000 * share).toPrecision(4))}%? Write it with the sign: --live-size ${Number((10000 * share).toPrecision(4))}%`);
if (share > 10) fail("--live-size is more than ten times the backtest's size. It is a percentage: 100% is the size of the backtest.");
if (account !== null && !(account > 0)) fail("--live-capital needs an amount above 0.");
const lone = opts.live === undefined && ["live-size", "live-capital", "live-symbol"].find((k) => opts[k] !== undefined);
if (lone) fail(`--${lone} belongs to --live live.csv, the trades since it went live.`);
if (ideas > tries) fail("--ideas can't be more than --tries.");
const most = opts["max-loss"] === undefined ? null : typedNumber(opts["max-loss"].replace(/%$/, "")), ofAccount = most !== null && /%$/.test(opts["max-loss"]);
if (most !== null && !(most > 0 && !(ofAccount && most >= 100))) fail("--max-loss needs an amount above 0, such as 5000, or a share of the account below 100%, such as 20%.");

const open = async (f, other) => { const bytes = bytesOf(f); try { return await readBytes(bytes, other); } catch (e) { if (e.columns) stop(AGENT ? (e.aside ? `The names of the columns with numbers (${e.columns.length}) say that they stand beside a result. If one of them is the strategy, call it Return or Equity.` : e.columns.length > 1 ? `The file holds ${e.columns.length} strategies. Give a file with a date and one of them.` : "The name of the only column with numbers says that it stands beside a result. If it is the strategy, call it Return or Equity.") : `${e.message} Here: --column ${quoted(e.columns[0], "and its name")}`); if (e instanceof KillSheetError) stop(`${own(e.message, bytes)}${e.needs === "capital" && other !== asPrices ? ` Or give it ${AGENT ? "as capital." : "here: --capital 10000"}` : ""}`); throw e; } };
const counted = opts.tries !== undefined || !!opts.unseen;
let set = await open(files[0], (q) => asCurve(q, { column: opts.column ?? null, capital }));
if (set.curve) await months(set);
if (opts.prices) fail("--prices belongs to a file of returns or an equity curve. This one is a list of trades, and the sheet finds the market in their own prices.");
if (opts.column) fail("--column belongs to a file of returns or an equity curve. This one is a list of trades.");
const market = (file, flag) => { const want = opts[flag]?.toUpperCase(), have = file.symbols?.map(([name]) => name) ?? []; if (want === "*" && flag === "live-symbol" && have.length) return want; if (want && !have.includes(want)) stop(`--${flag} ${opts[flag]}: ${have.length ? `the file holds ${have.slice(0, 20).join(", ")}` : "the file holds one market, or names none"}.`); return want ?? null; };
const symbol = market(set, "symbol");
if (symbol) set = only(set, symbol);
if (opts.unseen) { if (!set.unseen) stop("No trade in this file is marked as out of sample."); set = sample(set, false, capital); }
const after = opts.live ? await open(opts.live) : null, liveSymbol = after && (market(after, "live-symbol") ?? (symbol && after.symbols?.some(([name]) => name === symbol) ? symbol : null));
const draw = (whole) => { const s = killSheet(set, { tries, ideas, capital: opts.unseen ? null : capital, size, whole }); return [s, after && liveOf(s, after, s.line, { size: share, account, symbol: liveSymbol })]; };
let whole = false, [sheet, live] = draw(false); if (live?.ask === "whole") { whole = true; [sheet, live] = draw(true); } // the live file has whole positions, so the backtest is read that way too
const name = still(basename(files[0]).replace(/\.(csv|txt|tsv|xlsx|html?)$/i, "")), v = vitals(sheet, { tries, ideas }), ask = !counted && v.state === "alive";
/** The most you can lose, turned into a size: the sum, the number and the words of the page. */
const fit = most === null ? null : (() => {
  const line = sheet.line, unit = ofAccount ? "share of the account" : "money", told = { most: ofAccount ? most / 100 : most, unit, size: null, trade: null };
  if (!line) return { ...told, say: "No size keeps it there, because there is no kill line to stop at." };
  if (ofAccount !== sheet.compounding) return { ...told, say: sheet.compounding ? "The size here grows with the account, so give the most you can lose as a share of it, such as --max-loss 20%." : "The size here doesn't grow with the account, so give the most you can lose in money, such as --max-loss 5000." };
  const f = sizeFor(sheet, line, told.most);
  return { ...told, size: f, trade: f * line.pace, say: `${f >= 1 ? "The size in this file already fits." : `What fits is ${f < 0.01 ? "less than 1%" : `${Math.floor(100 * f)}%`} of the size in this file. Expect about ${paceWords(sheet, f * line.pace)} a trade. That leaves room for the trade that crosses the line, as large as the biggest loss so far. A larger one costs more.`}${counted ? "" : " That holds if this was your only version. If you tried more, count them first, and expect less."}` };
})();

if (opts.html) save(opts.html, html({ example: { name, set, after, most: most !== null && ofAccount === sheet.compounding ? most : undefined, whole, liveSize: share, liveCapital: account, liveSymbol, tries: counted ? tries : undefined, ideas, capital: opts.unseen ? null : capital, size, lede: `${tries > 1 ? `Made as the best of ${versionsWords(tries, ideas)}. ` : ""}Drag it until it dies.` } }, `Kill Sheet: ${name}`));
if (opts.card) save(opts.card, cardSvg(sheet, { name, home: "github.com/srarr/proea-indicators", counted, live }));
if (opts.json) {
  const { x, base, best, market, luck, line, quiet, ...rest } = sheet;
  console.log(JSON.stringify({ ...(example ? { example: true } : {}), state: v.state, counted, countedIn: from, why: whyWords(sheet, v, { tries, ideas }), next: counted ? nowWords(v) : null, chance: v.chance, expect: line && { trade: line.pace, backtest: line.was, unit: sheet.compounding ? "share of the account" : "money" }, ...rest, line: line && { rule: ruleWords(sheet, line), line: line.line, watch: line.watch, climb: line.climb, usualFall: line.usual, passesTheBacktestsWorstFall: line.past, catches: line.catches }, ...(fit ? { maxLoss: fit } : {}), luck, quiet, best: best && { count: best.count, share: best.share }, market: market && { gift: market.gift, rest: market.rest, move: market.move, held: market.held, trades: market.seen, p: market.test.p }, live: live && { ...live, floor: undefined, x: undefined } }, null, 2));
} else {
  const colour = process.stdout.isTTY && !process.env.NO_COLOR, paint = (code, words) => (colour ? `\x1b[${code}m${words}\x1b[0m` : words);
  const cash = (q, plus) => moneyWords(q, sheet.currency, plus);
  let run = 0; const curve = Array.from(sheet.x, (q) => (run += q)), lo = Math.min(0, ...curve), hi = Math.max(0, ...curve), wide = 60;
  const spark = Array.from({ length: wide }, (_, i) => "▁▂▃▄▅▆▇█"[Math.min(7, Math.floor(((curve[Math.floor((i * (curve.length - 1)) / (wide - 1))] - lo) / (hi - lo || 1)) * 8))]).join("");
  const expect = expectWords(sheet, sheet.line);
  console.log(["", example ? `Our example, not your file: the best of 100 settings on ten years of AUD/USD${five ? ", then the five years after them" : ""}.\nReal prices. We chose it because it fools people.\n` : null, `${paint("1", "KILL SHEET")}  ${name}`, `${plural(sheet.trades, "trade")}, ${cash(sheet.net, true)}`, "", paint("34", spark), "",
    ask ? `${paint("1;33", "NOT COUNTED")}  How many versions did you try? Say it with --tries 100. If this was the only one: ${whyWords(sheet, v).replace(/^L/, "l")}` : `${paint({ alive: "1;32", doubt: "1;33", dead: "1;31" }[v.state], { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state])}  ${whyWords(sheet, v, { tries, ideas })}`, expect ? paint("1", expect) : null, v.state === "alive" ? rareWords(sheet) : null, !counted && !ask && sheet.tries ? "Judged as your only version. If you tried more, say how many: --tries 100" : null,
    written ? `Counted in ${from}: ${soFar(written)}.` : null,
    set.unseen ? `${plural(set.unseen, "trade")} of ${set.trades.length.toLocaleString("en-US")} ${set.unseen === 1 ? "is" : "are"} marked as out of sample. Judge ${set.unseen === 1 ? "it" : "them"} alone, as one version: --unseen` : null, "",
    ...killLines(sheet).map((l) => `${paint("31", "✕")} ${l}`), "",
    lineWords(sheet), sheet.line ? catchWords(sheet, sheet.line) : null, sheet.line ? `Its worst fall in the backtest was ${fallWords(sheet, sheet.drawdown.backtest)}. A strategy that still works falls past that at least ${Math.round(100 * sheet.line.past)} times in 100.` : null,
    fit ? `\n${paint("1", "SIZE")}  The most you can lose: ${ofAccount ? `${most}% of the account` : cash(most)}. ${fit.say}` : null,
    live ? `\n${paint("1", "LIVE")}  ${liveWords(sheet, live)}${live.ask && live.ask !== "currency" ? ` Here: ${{ symbol: `--live-symbol ${typable(live.symbols?.[0][0], "and its name")}, or --live-symbol "*" when all of them are`, account: "--live-capital 10000", size: live.why === "mixed" ? "--live-size 100% with such a list" : live.why === null ? `--live-size read if that is right, or your own, such as --live-size 50%` : "--live-size 100%, or your own, such as --live-size 50%" }[live.ask]}` : ""}${live.notes.length ? `\nAbout the live file: ${live.notes.join(" ")}` : ""}` : null,
    sheet.market && Math.abs(sheet.market.gift) > 0.03 * Math.abs(sheet.net) ? `${cash(sheet.market.gift, true)} of the result is the market's own move.` : null,
    ask || live ? null : `\n${paint("1", "WHAT NOW")}  ${nowWords(v)}`,
    sheet.warnings.length ? `\nAbout the file: ${sheet.warnings.join(" ")}${sheet.symbols ? ` To judge one of them: --symbol ${typable(sheet.symbols[0][0], "and its name")}` : ""}` : null, opts.html ? `\nReport: ${opts.html}` : null, opts.card ? `Picture: ${opts.card}` : null, example && !AGENT ? `\nNow yours: ${ME} trades.csv --tries 100` : null, ""].filter((l) => l !== null).join("\n"));
}

/** A file of returns or an equity curve: the same report, counted in months, and then the command is done. */
async function months(curve) {
  const none = ["live", "live-size", "live-capital", "live-symbol", "symbol", "unseen"].find((k) => opts[k] !== undefined);
  if (none) fail(`--${none} needs a list of trades, and this file holds ${curve.source === "equity" ? "an equity curve" : "returns"}.${none === "live" ? " Hold the live account to the kill line at each month's end." : ""}`);
  if (size === "money") fail("--size money needs a list of trades. Returns are shares of the account.");
  if (most !== null && !ofAccount) fail("--max-loss is a share of the account here, such as --max-loss 20%.");
  const prices = opts.prices ? await open(opts.prices, asPrices) : curve.bench; let s;
  try { s = curveSheet(curve, { prices, tries, ideas }); } catch (e) { if (e instanceof KillSheetError) stop(e.message); throw e; }
  const name = still(`${basename(files[0]).replace(/\.(csv|txt|tsv|xlsx|html?)$/i, "")}${opts.column ? `, ${curve.column}` : ""}`), v = vitals(s, { tries, ideas }), ask = !counted && v.state === "alive", line = s.line, f = most === null ? null : sizeFor(s, line, most / 100);
  const fit = most === null ? null : f === null ? "No size keeps it there, because there is no kill line to stop at." : `${f >= 1 ? "The size in this file already fits." : `What fits is ${f < 0.01 ? "less than 1%" : `${Math.floor(100 * f)}%`} of the size in this file. Expect about ${paceWords(s, f * line.pace)} a month. That leaves room for the month that crosses the line, as bad as the worst so far. A worse one costs more.`}${counted ? "" : " That holds if this was your only version. If you tried more, count them first, and expect less."}`;
  if (opts.html) save(opts.html, html({ example: { name, ...(opts.prices ? { set: { ...curve, bench: null }, prices: { ...prices, file: basename(opts.prices) } } : { set: curve }), most: most ?? undefined, tries: counted ? tries : undefined, ideas } }, `Kill Sheet: ${name}`));
  if (opts.card) save(opts.card, cardSvg(s, { name, home: "github.com/srarr/proea-indicators", counted, curve: curveCard(s, { counted }) }));
  if (opts.json) console.log(JSON.stringify({ countedIn: from, ...curveJson(s, { counted }), ...(most === null ? {} : { maxLoss: { most: most / 100, unit: "share of the account", size: f, month: f === null ? null : f * line.pace, say: fit } }) }, null, 2));
  else {
    const colour = process.stdout.isTTY && !process.env.NO_COLOR, paint = (code, words) => (colour ? `\x1b[${code}m${words}\x1b[0m` : words), expect = curveExpect(s), n = Math.min(60, curve.g.length), top = Math.max(0, ...curve.g), low = Math.min(0, ...curve.g), moved = curveMarket(s);
    console.log(["", `${paint("1", "KILL SHEET")}  ${name}`, `${curveHead(s)}. ${curve.source === "equity" ? "An equity curve" : "Returns"}, one row a ${curve.every}, counted in months.`, "", paint("34", Array.from({ length: n }, (_, i) => "▁▂▃▄▅▆▇█"[Math.min(7, Math.floor(((curve.g[Math.floor((i * (curve.g.length - 1)) / (n - 1))] - low) / (top - low || 1)) * 8))]).join("")), "",
      ask ? `${paint("1;33", "NOT COUNTED")}  How many versions did you try? Say it with --tries 100. If this was the only one: ${curveWhy(s, v).replace(/^L/, "l")}` : `${paint({ alive: "1;32", doubt: "1;33", dead: "1;31" }[v.state], { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state])}  ${curveWhy(s, v, { tries, ideas })}`, expect ? paint("1", expect) : null, !counted && !ask && s.tries ? "Judged as your only version. If you tried more, say how many: --tries 100" : null,
      written ? `Counted in ${from}: ${soFar(written)}.` : null, v.by !== "prices" ? null : AGENT ? "The argument for them is prices." : "Here: --prices spy.csv", "",
      ...(s.alive ? [s.tries ? curveVersions(s.tries) : "Too little here to say what kills it", moved].filter(Boolean) : ["Dead on arrival: it made no profit"]).map((l) => `${paint("31", "✕")} ${l}`), "",
      curveLine(s), line ? curveCatch(s, line) : null, s.alive ? curveFall(s) : null, fit ? `\n${paint("1", "SIZE")}  The most you can lose: ${most}% of the account. ${fit}` : null,
      ask || v.by === "prices" ? null : `\n${paint("1", "WHAT NOW")}  ${curveNow(v, curve.every)}`, s.warnings.length ? `\nAbout the file: ${s.warnings.join(" ")}` : null, opts.html ? `\nReport: ${opts.html}` : null, opts.card ? `Picture: ${opts.card}` : null, ""].filter((l) => l !== null).join("\n"));
  }
  await done();
}
