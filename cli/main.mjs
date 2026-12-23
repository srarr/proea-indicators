#!/usr/bin/env node
// One command for the Kill Sheet and the overlap engine. Ghost Days has its own: node ghost-days/cli.mjs
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   npx github:srarr/proea-indicators                     plays the example in your terminal
//   npx github:srarr/proea-indicators example             the whole sheet on that example
//   npx github:srarr/proea-indicators trades.csv --tries 100
//   npx github:srarr/proea-indicators open                opens the page, from this computer
//   npx github:srarr/proea-indicators overlap rsi macd0   which indicators say the same thing
//   npx github:srarr/proea-indicators mcp                 the same tools for an AI agent, over stdio
//
// Node 20+, no dependencies. Nothing here makes a network call; npx itself downloads this repository once.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
// npx runs a copy in its cache, so the words on screen name the command that the person can type again
const viaNpx = process.env.npm_command === "exec" || /[\\/]_npx[\\/]/.test(fileURLToPath(import.meta.url));
const me = viaNpx ? "npx github:srarr/proea-indicators" : "kill-sheet";
const mcp = `${viaNpx ? "npx -y github:srarr/proea-indicators" : me} mcp`; // an app has nobody to say yes to npx
const HELP = `Drag your backtest until it dies.

  ${me}                              play the example
  ${me} example                      the whole sheet on that example
  ${me} trades.csv --tries 100       your list of trades, and how many versions you tried
  ${me} trades.csv --max-loss 5000   the size that fits the most you can lose
  ${me} tried "RSI 14, stop 2 ATR"   write a version down, so that you don't have to remember the count
  ${me} open                         the page with the slider, opened from this computer
  ${me} overlap rsi macd0 stoch      which indicators say the same thing (overlap --list for the names)
  ${me} mcp                          the same tools for Claude, Codex, Gemini and other agents, over stdio
  ${me} trades.csv --help            every option

It reads TradingView's List of trades (CSV or XLSX), MetaTrader's reports (HTML or XLSX), NinjaTrader, and any table with a profit column.
It also reads daily returns or an equity curve, a date and a number in each row. Add the prices of its market: --prices spy.csv
In TradingView, open the Strategy Report, the List of trades tab, and press Download. Your file stays on this computer.`;

/** Runs one of the repository's own scripts with the same arguments, screen and exit code. */
const run = (script, args) => {
  const child = spawn(process.execPath, [here(script), ...args], { stdio: "inherit", env: { ...process.env, KILL_SHEET_AS: script.includes("overlap") ? `${me} overlap` : me } });
  child.on("error", (e) => { console.error(e.message); process.exitCode = 1; });
  child.on("exit", (code, signal) => { process.exitCode = signal ? 1 : code; });
};

const [first, ...rest] = process.argv.slice(2), asked = rest.some((a) => a === "-h" || a === "--help");
if (["demo", "open"].includes(first) && asked) console.log(HELP);
else if (first === undefined || first === "demo") {
  process.stdout.on("error", (e) => { if (e.code !== "EPIPE") throw e; process.exit(0); }); // piped into head, which has read enough
  (await import("./demo.mjs")).play({ me });
}
else if (["help", "--help", "-h"].includes(first)) console.log(HELP);
else if (first === "--version" || first === "-v") console.log(JSON.parse(readFileSync(here("../package.json"), "utf8")).version);
else if (first === "overlap") run("../overlap/overlap.mjs", rest);
else if (first === "mcp") { const server = await import("../mcp/server.mjs"); if (asked) console.log(server.howTo(mcp)); else server.serve(process.stdin, process.stdout, mcp); }
else if (first === "open") {
  const page = here("../kill-sheet/kill-sheet.html"), [opener, args] = { darwin: ["open", [page]], win32: ["cmd", ["/c", "start", "", page]] }[process.platform] ?? ["xdg-open", [page]];
  console.log(`The page: ${page}\nIt works offline. If no browser opens, open that file yourself.`);
  const child = spawn(opener, args, { stdio: "ignore", detached: true });
  child.on("error", () => {}); // no browser here: the path is on the screen
  child.unref();
} else run("../kill-sheet/cli.mjs", [first, ...rest]);
