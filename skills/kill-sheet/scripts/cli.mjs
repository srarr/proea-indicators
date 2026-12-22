#!/usr/bin/env node
// Kill Sheet on the command line.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/cli.mjs trades.csv [--tries 100] [--html report.html] [--card card.svg] [--json] [--capital 100000]
//
// trades.csv is TradingView's "List of trades" export, any CSV with a P&L column, or one number a line. Node 20+, no
// dependencies, no network. The report is one file that opens from disk.
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { html } from "./build.mjs";
import { cardSvg } from "./card.mjs";
import { KillSheetError, killSheet, parseTrades, vitals } from "./kill-sheet.mjs";
import { chanceWords, killLines, moneyWords, plural } from "./words.mjs";

const HELP = "Usage: node kill-sheet/cli.mjs trades.csv [--tries 100] [--html report.html] [--card card.svg] [--json] [--capital 100000]";
const args = process.argv.slice(2), files = [], opts = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--json" || a === "--help") opts[a.slice(2)] = true;
  else if (["--tries", "--capital", "--html", "--card"].includes(a)) { if (args[i + 1] === undefined || args[i + 1].startsWith("--")) fail(`${a} needs a value.`); opts[a.slice(2)] = args[++i]; } else if (a.startsWith("-")) fail(`Unknown option ${a}.`); else files.push(a);
}
function fail(words) { console.error(`${words}\n${HELP}`); process.exit(2); }
if (opts.help) { console.log(HELP); process.exit(0); }
if (files.length !== 1) fail("Give one file.");
const tries = opts.tries === undefined ? 1 : Number(opts.tries), capital = opts.capital === undefined ? null : Number(opts.capital);
if (!(Number.isInteger(tries) && tries >= 1)) fail("--tries needs a whole number from 1.");
if (capital !== null && !(capital > 0)) fail("--capital needs an amount above 0.");

let text, sheet;
try { text = readFileSync(files[0], "utf8"); sheet = killSheet(parseTrades(text), { tries, capital }); } catch (e) { if (e instanceof KillSheetError || e.code) { console.error(e.message); process.exit(1); } throw e; }
const name = basename(files[0]).replace(/\.(csv|txt)$/i, ""), v = vitals(sheet, { tries });

if (opts.html) writeFileSync(opts.html, html({ example: { name, csv: text, tries, capital, lede: `${tries > 1 ? `Judged as the best of ${tries.toLocaleString("en-US")} tries. ` : ""}Drag it until it dies.` } }, `Kill Sheet: ${name}`));
if (opts.card) writeFileSync(opts.card, cardSvg(sheet, { name, tries, home: "github.com/srarr/proea-indicators" }));
if (opts.json) {
  const { x, base, best, market, luck, ...rest } = sheet;
  console.log(JSON.stringify({ ...rest, state: v.state, chance: v.chance, luck, best: best && { count: best.count, share: best.share }, market: market && { gift: market.gift, rest: market.rest, move: market.move, held: market.held, p: market.test.p } }, null, 2));
} else {
  const colour = process.stdout.isTTY && !process.env.NO_COLOR, paint = (code, words) => (colour ? `\x1b[${code}m${words}\x1b[0m` : words);
  const cash = (q, plus) => moneyWords(q, sheet.currency, plus), d = sheet.drawdown, fall = (q) => (d.share ? `${(100 * q).toFixed(1)}%` : cash(q));
  let run = 0; const curve = Array.from(sheet.x, (q) => (run += q)), lo = Math.min(0, ...curve), hi = Math.max(0, ...curve), wide = 60;
  const spark = Array.from({ length: wide }, (_, i) => "▁▂▃▄▅▆▇█"[Math.min(7, Math.floor(((curve[Math.floor((i * (curve.length - 1)) / (wide - 1))] - lo) / (hi - lo || 1)) * 8))]).join("");
  const chance = v.chance === null ? "Too few trades, wins or losses to tell from luck" : v.why === "profit" ? "Nothing is left" : `${tries > 1 ? `With ${tries.toLocaleString("en-US")} tries, luck` : "Luck alone"} does this well ${chanceWords(v.chance)}`;
  console.log(["", `${paint("1", "KILL SHEET")}  ${name}`, `${plural(sheet.trades, "trade")}, ${cash(sheet.net, true)}`, "", paint("34", spark), "",
    `${paint({ alive: "1;32", doubt: "1;33", dead: "1;31" }[v.state], { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state])}  ${chance}`, "",
    ...killLines(sheet).map((l) => `${paint("31", "✕")} ${l}`),
    d.line ? `${paint("31", "✕")} ${fall(d.line)} below its high: switch it off (the backtest's worst fall was ${fall(d.backtest)})` : null,
    sheet.market && Math.abs(sheet.market.gift) > 0.03 * Math.abs(sheet.net) ? `  ${cash(sheet.market.gift, true)} of the result is the market's own move` : null,
    ...sheet.warnings.map((w) => `  ${w}`), opts.html ? `\nReport: ${opts.html}` : null, opts.card ? `Picture: ${opts.card}` : null, ""].filter((l) => l !== null).join("\n"));
}
