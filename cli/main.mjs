#!/usr/bin/env node
// One command for the Kill Sheet, Ghost Days and the overlap engine.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   npx github:srarr/proea-indicators                     plays the example in your terminal
//   npx github:srarr/proea-indicators example             the whole sheet on that example
//   npx github:srarr/proea-indicators trades.csv --tries 100
//   npx github:srarr/proea-indicators open                opens the page, from this computer
//   npx github:srarr/proea-indicators ghost-days          will price hit the target or the stop first? On our example
//   npx github:srarr/proea-indicators ghost-days open     the same example on its page, from this computer
//   npx github:srarr/proea-indicators ghost-days prices.csv --stop 20 --target 40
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
  ${me} ghost-days                   will price hit your target or your stop first? Our example, no file needed
  ${me} ghost-days open              the same example on its page: drag the lines
  ${me} ghost-days prices.csv --stop 20 --target 40   the same on your own chart's prices
  ${me} overlap rsi macd0 stoch      which indicators say the same thing (overlap --list for the names)
  ${me} mcp                          the same tools for Claude, Codex, Gemini and other agents, over stdio
  ${me} trades.csv --help            every option

It reads TradingView's List of trades (CSV or XLSX), MetaTrader's reports (HTML or XLSX), NinjaTrader, and any table with a profit column.
It also reads daily returns or an equity curve, a date and a number in each row. Add the prices of its market: --prices spy.csv
In TradingView, open the Strategy Report, the List of trades tab, and press Download. Your file stays on this computer.`;

/** Runs one of the repository's own scripts with the same arguments, screen and exit code. */
const run = (script, args) => {
  const child = spawn(process.execPath, [here(script), ...args], { stdio: "inherit", env: { ...process.env, KILL_SHEET_AS: script.includes("overlap") ? `${me} overlap` : me, GHOST_DAYS_AS: `${me} ghost-days` } });
  child.on("error", (e) => { console.error(e.message); process.exitCode = 1; });
  child.on("exit", (code, signal) => { process.exitCode = signal ? 1 : code; });
};

/** Opens a page of this package in the browser. It needs no network. */
const show = (file) => {
  const page = here(file), [opener, args] = { darwin: ["open", [page]], win32: ["cmd", ["/c", "start", "", page]] }[process.platform] ?? ["xdg-open", [page]];
  console.log(`The page: ${page}\nIt works offline. If no browser opens, open that file yourself.`);
  const child = spawn(opener, args, { stdio: "ignore", detached: true });
  child.on("error", () => {}); // no browser here: the path is on the screen
  child.unref();
};

const [first, ...rest] = process.argv.slice(2), asked = rest.some((a) => a === "-h" || a === "--help"), refuse = (words) => { console.error(words); process.exitCode = 1; };
const typed = [first, ...rest].map((a) => (/^$|[^\w@%+=:,.~\\/-]/.test(a ?? "x") ? `"${a}"` : a)).join(" ");
/** `open` at either end of a line for Ghost Days, and not as the value of an option before it. */
const opens = rest[0] === "open" || (rest.at(-1) === "open" && !["--html", "--card", "--name"].includes(rest.at(-2)));
if (["demo", "open"].includes(first) && asked) console.log(HELP);
else if (first === undefined || first === "demo") {
  process.stdout.on("error", (e) => { if (e.code !== "EPIPE") throw e; process.exit(0); }); // piped into head, which has read enough
  (await import("./demo.mjs")).play({ me });
}
else if (["help", "--help", "-h"].includes(first)) console.log(HELP);
else if (first === "--version" || first === "-v") console.log(JSON.parse(readFileSync(here("../package.json"), "utf8")).version);
else if (first === "overlap") run("../overlap/overlap.mjs", rest);
else if (first === "mcp") { const server = await import("../mcp/server.mjs"); if (asked) console.log(server.howTo(mcp)); else server.serve(process.stdin, process.stdout, mcp); }
else if (first === "open") show("../kill-sheet/kill-sheet.html");
else if (first === "ghost-days" && opens && !asked) {
  if (rest.length === 1) show("../ghost-days/ghost-days.html");
  else refuse(`${me} ghost-days open, with nothing else, shows our example on its page, and you move the lines there.\nFor your own prices press "Open your prices" on it. Or make a page of your own and open that file:\n  ${me} ghost-days prices.csv --stop 20 --target 40 --html my-page.html`);
}
else if (first === "ghost-days") run("../ghost-days/cli.mjs", rest);
else if (!asked && [first, ...rest].some((a) => a === "--stop" || a === "--target")) refuse(`--stop and --target belong to Ghost Days. Did you mean this?\n  ${me} ghost-days ${typed}`);
else run("../kill-sheet/cli.mjs", [first, ...rest]);
