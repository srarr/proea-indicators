#!/usr/bin/env node
// The Kill Sheet and the overlap engine as tools for an AI agent, over stdio.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   npx -y github:srarr/proea-indicators mcp       how an agent's app starts it
//   node mcp/server.mjs                            the same from a clone
//
// Node 20+, no dependencies, no key, no account. It makes no network call and answers as often as you ask. It
// reads the files it is given, and writes two kinds: the count of versions, and a report where you ask for one.
// It speaks MCP 2026-07-28 (no handshake) and the four revisions before it (initialize).
import { execFile } from "node:child_process";
import { accessSync, constants, existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { typedNumber } from "../kill-sheet/tries.mjs";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const VERSION = JSON.parse(readFileSync(here("../package.json"), "utf8")).version;
const INFO = { name: "kill-sheet", title: "Kill Sheet", version: VERSION };
export const MODERN = ["2026-07-28"], LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const COUNT = "kill-sheet-tries.csv";

const INSTRUCTIONS = `Checks a trading backtest for luck, on this computer. When you search for a strategy, call log_version for every version you test, the ones you drop too, before you look at its result. Before you show a winner, call kill_sheet on its list of trades: it uses that count. ALIVE means that this file didn't kill the backtest. It never means that the strategy works, so never call one proven, safe or profitable from this. For a stack of indicators, duplicate_indicators says which ones give the same answer. That measures overlap, not edge.`;

const text = (description) => ({ type: "string", description }), whole = (description) => ({ type: "integer", minimum: 1, description }), amount = (description) => ({ type: "number", exclusiveMinimum: 0, description });
const TRADES = {
  file: text("Path of the list of trades: TradingView's List of trades (CSV or XLSX), a MetaTrader report (HTML or XLSX), a NinjaTrader export, or any table with a profit column and one row for each closed trade. Daily returns or an equity curve work too: a date and a number in each row."),
  prices: text("Only for returns or an equity curve: the prices of the market it traded, a date and a close in each row, by the day. Without them, or with one row a month, it is never ALIVE."),
  trades: text("Instead of a file: the CSV as text, or one profit a line."),
  example: { type: "boolean", description: "Instead of a file: true shows our own example, for a human who has no file yet." },
  tries: whole("Every version that was looked at before this one was kept, the dropped ones too. An optimizer's run counts as every combination it ran. Leave it out when nobody knows: the answer then says NOT COUNTED."),
  ideas: whole("How many different ideas those versions came from. A new number in the same rule is a version, another reason to enter or another market is an idea. When you wrote the rules yourself, every rule is an idea."),
  tries_from: text("Instead of tries: a CSV with one row for each version, such as an optimizer's results."),
  max_loss: text('The most the human can lose, to get the size that fits it: money, such as "5000", or a share of the account, such as "20%", when the size grows with it.'),
  live_file: text("Trades since it went live, to hold to the kill line."),
  live_size: text('The share of the backtest\'s size that is traded live, such as "17%". Ask the human. "read" takes what the files show, only after they agreed.'),
  live_capital: amount("The account when it went live, when the size grows with the account."),
  capital: amount("The account the backtest started with, when the file doesn't say it and the size grows with it."),
  symbol: text("Only this market, when the file holds several."),
  live_symbol: text("Only this market of the live file."),
  unseen: { type: "boolean", description: "Judge only the trades that the file marks as out of sample." },
};
// said once, in kill_sheet: every session pays for each word of this list
const AGAIN = Object.fromEntries(Object.entries(TRADES).map(([k, { description, ...rest }]) => [k, rest]));
const LOCAL = { readOnlyHint: true, openWorldHint: false }, WRITES = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

export const TOOLS = [
  { name: "kill_sheet", title: "What kills this backtest", annotations: LOCAL,
    description: "What it takes to kill a backtest, from its list of trades: how often luck does as well after a search of that size, what to expect from a trade now, how many versions, how much more cost and how many missed winners kill it, and the fall at which to switch it off. Use it before you call any backtest good, after an optimization, and when someone asks if a result is overfit or lucky. Uses the count from log_version when tries is left out.",
    inputSchema: { type: "object", properties: { ...TRADES, json: { type: "boolean", description: "Every number as JSON instead of the words." } }, additionalProperties: false } },
  { name: "kill_sheet_report", title: "Write the report", annotations: WRITES,
    description: "Writes the same result as one page that opens from disk, with the slider to drag, and as a picture to share. It never overwrites a file. The other arguments are those of kill_sheet.",
    inputSchema: { type: "object", properties: { ...AGAIN, page: text("Where to write the page, ending in .html."), picture: text("Where to write the picture, ending in .svg.") }, additionalProperties: false } },
  { name: "log_version", title: "Write a tried version down", annotations: WRITES,
    description: `Writes one more tried version down, so that the count is right when a winner is judged. Call it for every version you test, before you see its result, and once with count for a grid or an optimizer's run. The same words under the same idea count once. The file is ${COUNT} in the folder this server runs in, a plain CSV.`,
    inputSchema: { type: "object", properties: { version: text('What this version was, such as "RSI 14 over 50, stop 2 ATR".'), idea: text('The idea it belongs to, such as "rsi pullback". The same word for every setting of one rule.'), count: { type: "integer", minimum: 1, description: "How many versions this line stands for: 26 for a grid of 26 settings." }, count_file: text("Another file for the count. A new search on another strategy needs its own.") }, required: ["version", "idea"], additionalProperties: false } },
  { name: "count_versions", title: "How many versions so far", annotations: LOCAL,
    description: "How many versions of how many ideas were written down so far, by idea.",
    inputSchema: { type: "object", properties: { count_file: text("Another file for the count.") }, additionalProperties: false } },
  { name: "duplicate_indicators", title: "Which indicators say the same", annotations: LOCAL,
    description: "Which indicators in a stack give the same answer, how many separate votes the stack holds, which one to drop first, and what one more would do. Measured on seeded random walks, or on the human's own bars with csv_file. Overlap, not edge: a coin flip adds votes too.",
    inputSchema: { type: "object", properties: { signals: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 21, description: "Names from list_signals or plain ones, such as rsi, macd0, stochastic, ema 20." }, add: text("One more signal to try on top."), csv_file: text("Own bars with time, open, high, low and close.") }, required: ["signals"], additionalProperties: false } },
  { name: "list_signals", title: "The 21 signals", annotations: LOCAL, description: "The names and the exact rules of the 21 yes/no signals that duplicate_indicators knows.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
];

/* ---------- running a tool ---------- */

class Refused extends Error {}
const run = (script, args) => new Promise((done) => {
  execFile(process.execPath, [here(script), ...args], { maxBuffer: 2 ** 26, timeout: 120000, env: { ...process.env, NO_COLOR: "1", KILL_SHEET_AS: "kill-sheet", KILL_SHEET_AGENT: "1" } }, (error, out, err) => {
    // the usage lines are for a person at a keyboard, and a stack trace is for nobody here
    if (error) done({ words: /\n\s+at /.test(err) ? "This could not be read. Is it a list of closed trades with a profit column?" : err.split("\nUsage:")[0].trim() || "It took too long, so it was stopped.", bad: true }); else done({ words: out.trim(), bad: false });
  });
});
/** Every path is made whole, so that none can be read as an option. */
const path = (p) => resolve(String(p).replace(/^~(?=$|[\\/])/, homedir()));
const TABLES = [".csv", ".tsv", ".txt", ".htm", ".html", ".xlsx"];
/** A file to read. An agent may be told to open anything, so only tables are opened: the name says so, and so does the file a link leads to. `fresh` is for one that may not be there yet. */
function table(p, k, fresh = false) {
  const f = path(p), odd = (name) => !TABLES.includes(extname(name).toLowerCase());
  if (odd(f)) throw new Refused(`${k}: only ${TABLES.slice(0, -1).join(", ")} and ${TABLES.at(-1)} files are opened.`);
  let real; try { real = realpathSync(f); } catch { if (lstatSync(f, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Refused(`${k}: ${f} is a link that leads nowhere.`); if (fresh) return f; throw new Refused(`There is no file ${f}.${k === "file" ? " No list yet? Call this with example: true. In TradingView, the Strategy Report's List of trades tab has a Download button." : ""}`); }
  if (odd(real)) throw new Refused(`${k}: ${f} is a link to a file that is not a table.`);
  const what = statSync(real);
  if (what.isDirectory()) throw new Refused(`${k}: ${f} is a folder. Give one file in it.`);
  if (!what.isFile()) throw new Refused(`${k}: ${f} is not a file that can be read to its end.`);
  return f;
}
// Windows says yes to that question for a folder it protects, so there it is tried
const writable = (folder) => { try { if (process.platform === "win32") rmSync(mkdtempSync(join(folder, ".kill-sheet-")), { recursive: true }); else accessSync(folder, constants.W_OK); return true; } catch { return false; } };
/** The count stands in the folder the server runs in. A desktop app may start it in one that can't be written. */
const countFile = (p) => table(p ?? join(dirname(process.cwd()) !== process.cwd() && writable(process.cwd()) ? process.cwd() : homedir(), COUNT), "count_file", true);

/** What an argument has to be, in words. */
const wants = (p) => ({ string: "text", boolean: "true or false", integer: `a whole number from ${p.minimum}`, number: "a number above 0", array: `a list of ${p.minItems} to ${p.maxItems} names` })[p.type];
/** The argument as its type, when it came as another one: "100", "$5,000", 5000 for text, "rsi, macd0" or a list written as text. */
function meant(v, { type }) {
  if (type === "string") return typeof v === "number" ? String(v) : v;
  if (typeof v !== "string") return v;
  const w = v.trim();
  if (type === "boolean") return { true: true, false: false }[w.toLowerCase()] ?? v;
  if (type !== "array") { const n = typedNumber(w, type === "integer"); return Number.isNaN(n) ? v : n; }
  try { return JSON.parse(w); } catch { return w.split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean); }
}
/** The arguments, checked against the tool's own schema, so that the words an agent gets back say what to change. An empty one was left out. */
function check(tool, sent) {
  const { properties, required = [] } = tool.inputSchema, given = {};
  for (const [k, v] of Object.entries(sent)) {
    if (!Object.hasOwn(properties, k)) throw new Refused(`${tool.name} has no argument ${k.slice(0, 40)}. It takes: ${Object.keys(properties).join(", ") || "none"}.`);
    if (v !== null && v !== "") given[k] = meant(v, properties[k]);
  }
  for (const k of required) if (given[k] === undefined) throw new Refused(`${tool.name} needs ${k}: ${properties[k].description}`);
  for (const [k, v] of Object.entries(given)) {
    const p = properties[k], right = { string: typeof v === "string" && v.trim() !== "", boolean: typeof v === "boolean", integer: Number.isSafeInteger(v), number: Number.isFinite(v), array: Array.isArray(v) && v.every((x) => typeof x === "string" && x.trim() !== "") }[p.type];
    if (!right || v < p.minimum || v <= p.exclusiveMinimum || (p.minItems && v.length < p.minItems) || (p.maxItems && v.length > p.maxItems)) throw new Refused(`${k} is not right: it needs ${wants(p)}, and it got ${(JSON.stringify(v) ?? "nothing").slice(0, 40)}. ${(TRADES[k] ?? p).description ?? ""}`.trim());
  }
  return given;
}

async function sheet(a, more = []) {
  if ([a.file !== undefined, a.trades !== undefined, a.example === true].filter(Boolean).length !== 1) throw new Refused("Give one list of trades: either file, a path, or trades, the text itself, or example: true for ours.");
  if (a.tries !== undefined && a.tries_from !== undefined) throw new Refused("Give tries or tries_from, not both.");
  let folder = null, file = a.example ? "example" : a.file === undefined ? null : table(a.file, "file");
  const live = a.live_file === undefined ? null : table(a.live_file, "live_file"), from = a.tries_from === undefined ? null : table(a.tries_from, "tries_from");
  if (file === null) { folder = mkdtempSync(join(tmpdir(), "kill-sheet-")); file = join(folder, "trades.csv"); writeFileSync(file, a.trades); }
  const prices = a.prices === undefined ? null : table(a.prices, "prices"), args = [file, ...more], counted = from === null && a.tries === undefined && !a.unseen && !a.example ? countFile() : null;
  const add = (flag, v) => { if (v !== undefined) args.push(flag, String(v)); };
  add("--tries", a.tries); add("--ideas", a.ideas); add("--capital", a.capital); add("--symbol", a.symbol); add("--live-symbol", a.live_symbol); add("--live-size", a.live_size); add("--live-capital", a.live_capital); add("--max-loss", a.max_loss); add("--live", live ?? undefined); add("--prices", prices ?? undefined);
  if (a.unseen) args.push("--unseen");
  if (from !== null) args.push("--tries-from", from); else if (counted !== null && existsSync(counted)) args.push("--tries-from", counted);
  try { return await run("../kill-sheet/cli.mjs", args); } finally { if (folder) rmSync(folder, { recursive: true, force: true }); }
}

const DO = {
  kill_sheet: (a) => sheet(a, a.json ? ["--json"] : []),
  kill_sheet_report: async (a) => {
    if (a.page === undefined && a.picture === undefined) throw new Refused("Say where to write it: page ends in .html, picture ends in .svg.");
    const more = [];
    for (const [k, flag, end] of [["page", "--html", ".html"], ["picture", "--card", ".svg"]]) {
      if (a[k] === undefined) continue;
      const to = path(a[k]);
      if (!to.toLowerCase().endsWith(end)) throw new Refused(`${k} must end in ${end}.`);
      if (existsSync(to)) throw new Refused(`${to} exists. This tool never overwrites a file: choose another name.`);
      if (!existsSync(dirname(to))) throw new Refused(`There is no folder ${dirname(to)}.`);
      more.push(flag, to);
    }
    return sheet(a, more);
  },
  log_version: (a) => run("../kill-sheet/cli.mjs", ["tried", ` ${a.version}`, "--idea", ` ${a.idea}`, "--count", String(a.count ?? 1), "--tries-from", countFile(a.count_file)]),
  count_versions: (a) => run("../kill-sheet/cli.mjs", ["tries", "--tries-from", countFile(a.count_file)]),
  duplicate_indicators: async (a) => {
    const odd = [...a.signals, a.add ?? "rsi"].find((s) => /^\s*-/.test(s));
    if (odd !== undefined) throw new Refused(`${odd.slice(0, 40)} is not a signal's name. list_signals gives the 21 names.`);
    const { words, bad } = await run("../overlap/overlap.mjs", [...a.signals, ...(a.add ? ["--add", a.add] : []), ...(a.csv_file ? ["--csv", table(a.csv_file, "csv_file")] : [])]);
    return { words: /^Unknown signal/.test(words) ? `${words}\nlist_signals gives the 21 names.` : words, bad };
  },
  list_signals: () => run("../overlap/overlap.mjs", ["--list"]),
};

export async function call(name, given = {}) {
  const tool = TOOLS.find((t) => t.name === name);
  try {
    const { words, bad } = await DO[name](check(tool, given));
    return { content: [{ type: "text", text: words }], isError: bad };
  } catch (e) {
    return { content: [{ type: "text", text: e.message }], isError: true };
  }
}

/* ---------- the protocol ---------- */

const META = "io.modelcontextprotocol/";
class Rpc extends Error { constructor(code, message, data) { super(message); Object.assign(this, { code, data }); } }
const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/** One JSON-RPC message in, its answer out; null for a notification. */
export async function answer(message) {
  const id = isObject(message) && ["string", "number"].includes(typeof message.id) ? message.id : null;
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") return isObject(message) && ("result" in message || "error" in message) ? null : { jsonrpc: "2.0", id, error: { code: -32600, message: "Not a JSON-RPC 2.0 request" } };
  if (message.id === undefined) return null;
  try {
    const params = message.params ?? {}, meta = isObject(params) ? params._meta : null, asked = isObject(meta) ? meta[`${META}protocolVersion`] : undefined, modern = asked !== undefined || message.method === "server/discover";
    if (!isObject(params)) throw new Rpc(-32602, "params must be an object");
    if (modern) {
      if (typeof asked !== "string") throw new Rpc(-32602, `Missing _meta["${META}protocolVersion"]`);
      if (![...MODERN, ...LEGACY].includes(asked)) throw new Rpc(-32022, "Unsupported protocol version", { supported: [...MODERN, ...LEGACY], requested: asked });
      if (!isObject(meta[`${META}clientCapabilities`])) throw new Rpc(-32602, `Missing _meta["${META}clientCapabilities"]`);
    }
    const lasting = modern ? { ttlMs: 3600000, cacheScope: "public" } : {};
    const result = await (async () => {
      switch (message.method) {
        case "server/discover": return { supportedVersions: [...MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: INSTRUCTIONS, ...lasting };
        case "initialize": return { protocolVersion: LEGACY.includes(params.protocolVersion) ? params.protocolVersion : LEGACY[0], capabilities: { tools: {} }, serverInfo: INFO, instructions: INSTRUCTIONS };
        case "ping": return {};
        case "tools/list": return { tools: TOOLS, ...lasting };
        case "tools/call": {
          if (!TOOLS.some((t) => t.name === params.name)) throw new Rpc(-32602, `Unknown tool: ${String(params.name).slice(0, 80)}`);
          if (params.arguments !== undefined && !isObject(params.arguments)) throw new Rpc(-32602, "arguments must be an object");
          return call(params.name, params.arguments);
        }
        default: throw new Rpc(-32601, `Method not found: ${message.method.slice(0, 80)}`);
      }
    })();
    return { jsonrpc: "2.0", id: message.id, result: modern ? { resultType: "complete", ...result, _meta: { [`${META}serverInfo`]: INFO } } : result };
  } catch (e) {
    if (!(e instanceof Rpc)) return { jsonrpc: "2.0", id: message.id, error: { code: -32603, message: e.message } };
    return { jsonrpc: "2.0", id: message.id, error: { code: e.code, message: e.message, ...(e.data ? { data: e.data } : {}) } };
  }
}

/** What a person who starts it by hand needs: the line that adds it to their agent. */
export const howTo = (command = `node "${fileURLToPath(import.meta.url)}"`) => `This is an MCP server: your AI agent's app starts it and talks to it. Add it once:

  claude mcp add kill-sheet -- ${command}
  codex mcp add kill-sheet -- ${command}
  gemini mcp add kill-sheet ${command}

Other apps: https://github.com/srarr/proea-indicators/blob/main/mcp/README.md`;

/** Reads one message a line and writes one answer a line, until the other side closes. */
export function serve(input = process.stdin, output = process.stdout, command = undefined) {
  if (input.isTTY) console.error(`${howTo(command)}\n\nIt is running now and waits for an app. Ctrl+C stops it.`);
  output.on("error", (e) => { if (e.code === "EPIPE") process.exit(0); throw e; }); // the app is gone, so nobody is left to answer
  const cancelled = new Set();
  let last = Promise.resolve(); // what reads or writes the count file goes in the order it came, so a sheet knows every version logged before it
  createInterface({ input, crlfDelay: Infinity }).on("line", (line) => {
    if (!line.trim()) return;
    let message;
    try { message = JSON.parse(line); } catch { output.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`); return; }
    // a batch is part of revision 2025-03-26: its answers come back together
    if (Array.isArray(message) && message.length) { last = last.then(async () => { const all = []; for (const m of message) { const said = await answer(m); if (said) all.push(said); } if (all.length) output.write(`${JSON.stringify(all)}\n`); }); return; }
    if (message?.method === "notifications/cancelled") { cancelled.add(message.params?.requestId); return; }
    const reply = async () => { const said = await answer(message); if (said && !cancelled.delete(message?.id)) output.write(`${JSON.stringify(said)}\n`); };
    if (["log_version", "kill_sheet", "kill_sheet_report", "count_versions"].includes(message?.params?.name)) last = last.then(reply); else reply();
  });
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { if (process.argv.slice(2).some((a) => a === "-h" || a === "--help")) console.log(howTo()); else serve(); }
