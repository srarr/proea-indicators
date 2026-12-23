// Checks the local MCP server: both ways of the protocol, every tool, and what it must never do.
// Run it: node --test mcp/test.mjs. Node 20+, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGACY, MODERN, TOOLS, answer } from "./server.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), SERVER = join(ROOT, "mcp/server.mjs");
const BACKTEST = join(ROOT, "kill-sheet/example/aud-usd-best-of-100.csv"), LIVE = join(ROOT, "kill-sheet/example/aud-usd-the-next-five-years.csv");
const META = { "io.modelcontextprotocol/protocolVersion": MODERN[0], "io.modelcontextprotocol/clientCapabilities": {}, "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" } };
const folder = (t) => { const f = mkdtempSync(join(tmpdir(), "kill sheet mcp ")); t.after(() => rmSync(f, { recursive: true, force: true })); return f; };

/** Starts the server as an app does, sends the messages at once and gives the answers by id. */
const talk = (messages, cwd) => new Promise((done, fail) => {
  const child = spawn(process.execPath, [SERVER], { cwd, stdio: ["pipe", "pipe", "pipe"] });
  let out = "", err = "";
  child.stdout.on("data", (d) => (out += d)); child.stderr.on("data", (d) => (err += d)); child.on("error", fail);
  child.on("close", (code) => { const lines = out.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); done({ code, err, lines, by: Object.fromEntries(lines.map((l) => [l.id, l])) }); });
  child.stdin.end(`${messages.map((m) => (typeof m === "string" ? m : JSON.stringify({ jsonrpc: "2.0", ...m }))).join("\n")}\n`);
});
const use = (id, name, args = {}, more = {}) => ({ id, method: "tools/call", params: { name, arguments: args, ...more } });
const said = (message) => message.result.content[0].text;
/** Files as an uncompressed zip, which is what an .xlsx is. */
const zip = (files) => {
  const n = (bytes, v = 0) => { const b = Buffer.alloc(bytes); b.writeUIntLE(v, 0, bytes); return b; }, parts = [], list = [];
  let at = 0;
  for (const [name, words] of files) {
    const title = Buffer.from(name), body = Buffer.from(words), head = Buffer.concat([n(2, 20), n(2), n(2), n(4), n(4), n(4, body.length), n(4, body.length), n(2, title.length), n(2)]);
    const part = Buffer.concat([n(4, 0x04034b50), head, title, body]);
    parts.push(part); list.push(n(4, 0x02014b50), n(2, 20), head, n(6), n(4), n(4, at), title);
    at += part.length;
  }
  const names = Buffer.concat(list);
  return Buffer.concat([...parts, names, n(4, 0x06054b50), n(4), n(2, files.length), n(2, files.length), n(4, names.length), n(4, at), n(2)]);
};
/** One call, as { bad, words }. */
const ask = async (name, args) => { const { result } = await answer({ jsonrpc: "2.0", ...use(1, name, args) }); return { bad: result.isError, words: result.content[0].text }; };

/** A made-up list as TradingView writes it, whose size follows the account: 10,000 at the start, and each trade makes 1.8% or loses 2.4% of it. */
const grown = () => { let sum = 0; return ["Trade #,Type,Date and time,Signal,Price USD,Position size (qty),Net P&L USD,Net P&L %,Cumulative P&L USD,Cumulative P&L %", ...Array.from({ length: 160 }, (_, i) => { const m = i % 3 ? 0.018 : -0.024, qty = (1e4 + sum) / 100, p = 100 * qty * m, day = new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10); sum += p; return `${i + 1},Exit long,${day} 15:00,X,${100 * (1 + m)},${qty},${p.toFixed(4)},${(100 * m).toFixed(2)},${sum.toFixed(4)},${(sum / 100).toFixed(2)}\n${i + 1},Entry long,${day} 10:00,L,100,${qty},,,,`; })].join("\n"); };

test("an account that compounds gets the rule of a mark, in words and in the numbers", async () => {
  const { words } = await ask("kill_sheet", { trades: grown(), tries: 1 }), [, up, under] = /^Kill line: write down the account as a mark\. After each trade raise the mark by ([\d.]+)%, or to the account when that is higher\. Then, if the account is more than ([\d.]+)% under the mark, switch the strategy off\. /m.exec(words), { line } = JSON.parse((await ask("kill_sheet", { trades: grown(), tries: 1, json: true })).words); assert.doesNotMatch(words, /less [\d.]+%/);
  assert.equal(line.rule, `write down the account as a mark. After each trade raise the mark by ${up}%, or to the account when that is higher. Then, if the account is more than ${under}% under the mark, switch the strategy off`);
});

test("a client of the four older revisions shakes hands and gets the tools", async (t) => {
  for (const protocolVersion of LEGACY) {
    const r = await answer({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion, capabilities: {}, clientInfo: { name: "t", version: "1" } } });
    assert.equal(r.result.protocolVersion, protocolVersion);
    assert.equal(r.result.resultType, undefined);
  }
  const { by, code, err, lines } = await talk([{ id: 1, method: "initialize", params: { protocolVersion: "1999-01-01", capabilities: {} } }, { method: "notifications/initialized" }, { id: 2, method: "tools/list" }, { id: 3, method: "ping" }], folder(t));
  assert.equal(by[1].result.protocolVersion, LEGACY[0]);
  assert.deepEqual(by[2].result.tools.map((x) => x.name), TOOLS.map((x) => x.name));
  assert.deepEqual(by[3].result, {});
  assert.equal(lines.length, 3); // nothing for the notification
  assert.equal(code, 0); // it stops when the app closes the stream
  assert.equal(err, "");
});

test("a client of the 2026-07-28 revision needs no handshake", async () => {
  const send = (method, params) => answer({ jsonrpc: "2.0", id: "a", method, params });
  const d = (await send("server/discover", { _meta: META })).result;
  assert.equal(d.resultType, "complete");
  assert.ok(d.supportedVersions.includes(MODERN[0]) && d.ttlMs > 0 && d.cacheScope === "public" && d.capabilities.tools);
  assert.equal(d._meta["io.modelcontextprotocol/serverInfo"].name, "kill-sheet");
  const list = (await send("tools/list", { _meta: META })).result;
  assert.ok(list.resultType === "complete" && list.ttlMs > 0 && list.cacheScope === "public");
  const old = (await send("tools/list", { _meta: { ...META, "io.modelcontextprotocol/protocolVersion": "1900-01-01" } })).error;
  assert.equal(old.code, -32022);
  assert.ok(old.data.supported.includes(MODERN[0]) && old.data.requested === "1900-01-01");
  assert.equal((await send("server/discover", {})).error.code, -32602);
  assert.equal((await send("tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": MODERN[0] } })).error.code, -32602);
});

test("a sheet knows every version that was logged before it, also when an agent sends both at once", async (t) => {
  const { by } = await talk([use(1, "log_version", { version: "a grid", idea: "rsi", count: 5000 }), use(2, "kill_sheet", { file: BACKTEST }), use(3, "count_versions"), use(4, "log_version", { version: "one more", idea: "rsi" })], folder(t));
  assert.match(said(by[2]), /With 5,000 versions/); assert.match(said(by[3]), /^5,000 versions so far/); assert.match(said(by[4]), /^5,001 versions so far/);
});

test("a batch, as revision 2025-03-26 has it, gets its answers together", async (t) => {
  const { lines, code } = await talk([JSON.stringify([{ jsonrpc: "2.0", id: 1, method: "ping" }, { jsonrpc: "2.0", method: "notifications/initialized" }, { jsonrpc: "2.0", id: 2, method: "ping" }])], folder(t));
  assert.deepEqual(lines, [[{ jsonrpc: "2.0", id: 1, result: {} }, { jsonrpc: "2.0", id: 2, result: {} }]]); assert.equal(code, 0);
});

test("the count file that stands in the folder is no way to another file", { skip: process.platform === "win32" && "a link needs a right of its own on Windows" }, async (t) => {
  const f = folder(t), own = join(f, "work"), other = join(f, "secret"); mkdirSync(own); mkdirSync(other); writeFileSync(join(other, "id"), "a\nb\nc\n");
  symlinkSync(join(other, "id"), join(own, "kill-sheet-tries.csv"));
  const a = await talk([use(1, "count_versions"), use(2, "kill_sheet", { file: BACKTEST }), use(3, "kill_sheet", { file: BACKTEST, tries: 100 })], own);
  assert.match(said(a.by[1]), /is a link to a file that is not a table/); assert.ok(a.by[2].result.isError); assert.match(said(a.by[3]), /With 100 versions/);
  rmSync(join(own, "kill-sheet-tries.csv")); symlinkSync(join(other, "new.csv"), join(own, "kill-sheet-tries.csv"));
  const b = await talk([use(1, "log_version", { version: "x", idea: "y" })], own);
  assert.match(said(b.by[1]), /is a link that leads nowhere/); assert.deepEqual(readdirSync(other), ["id"]);
});

test("a broken message gets an error and the next one still gets its answer", async (t) => {
  const { lines, by } = await talk(["not json", "null", "[]", { id: 4, method: "resources/list" }, use(5, "no_such_tool"), use(6, "list_signals")], folder(t));
  assert.deepEqual(lines.filter((l) => l.id === null).map((l) => l.error.code).sort(), [-32600, -32600, -32700].sort());
  assert.equal(by[4].error.code, -32601);
  assert.equal(by[5].error.code, -32602);
  assert.equal(said(by[6]).split("\n").length, 21);
});

test("an app that goes away in the middle of an answer leaves no error behind", async (t) => {
  const child = spawn(process.execPath, [SERVER], { cwd: folder(t), stdio: ["pipe", "pipe", "pipe"] }), ping = '{"jsonrpc":"2.0","id":1,"method":"ping"}\n';
  let err = ""; child.stderr.on("data", (d) => (err += d)); child.stdin.on("error", () => {});
  child.stdin.write(ping);
  await new Promise((done) => child.stdout.once("data", done));
  child.stdout.destroy();
  const beat = setInterval(() => child.stdin.write(ping), 20), code = await new Promise((done) => child.on("exit", done));
  clearInterval(beat);
  assert.deepEqual([code, err], [0, ""]);
});

test("versions written down are the versions the sheet counts", async (t) => {
  const cwd = folder(t);
  const { by } = await talk([use(1, "log_version", { version: "grid: 99 settings", idea: "bands", count: 99 }), use(2, "log_version", { version: "--tries 5", idea: "bands" }), use(3, "log_version", { version: "grid: 99 settings", idea: "bands", count: 99 })], cwd);
  assert.match(said(by[2]), /^100 versions so far/);
  assert.match(said(by[3]), /^100 versions so far/); // the same words are the same version
  const next = await talk([use(4, "count_versions"), use(5, "kill_sheet", { file: BACKTEST }), use(6, "kill_sheet", { file: BACKTEST, tries: 1 }), use(7, "kill_sheet", { trades: readFileSync(BACKTEST, "utf8"), live_file: LIVE, json: true })], cwd);
  assert.match(said(next.by[4]), /^100 versions so far.*\n2 repeats|^100 versions so far.*\n1 repeat/);
  assert.match(said(next.by[5]), /IN DOUBT {2}With 100 versions, luck does this well 1 time in 5\./);
  assert.match(said(next.by[6]), /ALIVE/); // a count that was typed wins
  const j = JSON.parse(said(next.by[7]));
  assert.ok(j.state === "doubt" && j.live.trades === 68 && j.countedIn.endsWith("kill-sheet-tries.csv"));
});

test("the words are the command line's own", async () => {
  const words = execFileSync(process.execPath, [join(ROOT, "kill-sheet/cli.mjs"), BACKTEST, "--tries", "100", "--live", LIVE], { encoding: "utf8", cwd: tmpdir() }).trim();
  const { result } = await answer({ jsonrpc: "2.0", id: 1, ...use(1, "kill_sheet", { file: BACKTEST, tries: 100, live_file: LIVE }) });
  assert.equal(result.content[0].text, words);
  assert.equal(result.isError, false);
});

test("the report is written once and never over a file", async (t) => {
  const cwd = folder(t), page = join(cwd, "r.html"), picture = join(cwd, "r.svg"), args = { file: BACKTEST, tries: 100, page, picture };
  const first = await answer({ jsonrpc: "2.0", ...use(1, "kill_sheet_report", args) });
  assert.equal(first.result.isError, false);
  assert.ok(readFileSync(page, "utf8").length > 50000 && readFileSync(picture, "utf8").startsWith("<svg"));
  writeFileSync(page, "mine");
  for (const [bad, why] of [[args, /never overwrites/], [{ file: BACKTEST, page: join(cwd, "x.txt") }, /must end in \.html/], [{ file: BACKTEST, page: join(cwd, "none", "x.html") }, /no folder/], [{ file: BACKTEST }, /where to write/]]) {
    const { result } = await answer({ jsonrpc: "2.0", ...use(2, "kill_sheet_report", bad) });
    assert.ok(result.isError);
    assert.match(result.content[0].text, why);
  }
  assert.equal(readFileSync(page, "utf8"), "mine");
});

test("a wrong argument comes back as words an agent can act on", async (t) => {
  const cwd = folder(t);
  for (const [name, args, why] of [
    ["kill_sheet", {}, /either file, a path, or trades/], ["kill_sheet", { file: BACKTEST, tries: 0 }, /tries is not right/], ["kill_sheet", { file: BACKTEST, tries: "many" }, /tries is not right: it needs a whole number from 1, and it got "many"\./], ["kill_sheet", { file: BACKTEST, capital: "-5" }, /capital is not right: it needs a number above 0, and it got -5\./],
    ["kill_sheet", { file: BACKTEST, unseen: "maybe" }, /it needs true or false/], ["kill_sheet", { file: { path: "x" } }, /file is not right: it needs text/], ["kill_sheet", { file: BACKTEST, example: true }, /Give one list of trades/], ["kill_sheet", { file: BACKTEST, max_loss: "all" }, /--max-loss needs an amount above 0/],
    ["kill_sheet", { file: BACKTEST, verbose: true }, /has no argument verbose/], ["kill_sheet", { file: join(cwd, "none.csv") }, /There is no file/], ["kill_sheet", { file: BACKTEST, tries: 2, ideas: 5 }, /--ideas can't be more/],
    ["log_version", { version: "x" }, /needs idea/], ["duplicate_indicators", { signals: ["rsi", "--csv"] }, /not a signal's name/], ["duplicate_indicators", { signals: ["rsi", "foo"] }, /Unknown signal "foo"\.\nlist_signals gives the 21 names\.$/], ["duplicate_indicators", { signals: [] }, /it needs a list of 1 to 21 names/], ["duplicate_indicators", { signals: ["rsi", 5] }, /it needs a list/],
    ["duplicate_indicators", { signals: ["rsi", "macd"] }, /^"macd" can be one of these\.[\s\S]*\n {2}macd0 [\s\S]*\n {2}macdsig /], ["duplicate_indicators", { signals: ["rsi"], csv_file: join(cwd, "none.csv") }, /There is no file/],
  ]) {
    const { result } = await answer({ jsonrpc: "2.0", ...use(1, name, args) });
    assert.ok(result.isError, name);
    assert.match(result.content[0].text, why);
    assert.doesNotMatch(result.content[0].text, /Usage:/);
  }
  const other = join(cwd, "prices.csv"); writeFileSync(other, "a,b\n1,2\n");
  assert.ok((await answer({ jsonrpc: "2.0", ...use(1, "log_version", { version: "x", idea: "y", count_file: other }) })).result.isError);
  assert.equal(readFileSync(other, "utf8"), "a,b\n1,2\n");
});

test("an argument that came as another type is taken for what it means, and an empty one was left out", async (t) => {
  const plain = await ask("kill_sheet", { file: BACKTEST, tries: 100, max_loss: "5000" });
  assert.equal(plain.bad, false, plain.words);
  for (const args of [{ tries: "100", max_loss: 5000 }, { tries: "100", max_loss: "$5,000" }, { tries: " 100 ", max_loss: "5000", live_file: "", symbol: null, unseen: "false", json: "false" }]) assert.deepEqual(await ask("kill_sheet", { file: BACKTEST, ...args }), plain);
  assert.equal(JSON.parse((await ask("kill_sheet", { file: BACKTEST, tries: "2", json: "true" })).words).counted, true);
  assert.match((await ask("kill_sheet", { file: BACKTEST, tries: "1,000", capital: "$100,000" })).words, /With 1,000 versions/);
  assert.match((await ask("kill_sheet", { file: BACKTEST, tries: "5.000" })).words, /tries is not right: it needs a whole number from 1, and it got "5\.000"\./); // five, or five thousand?
  const stack = await ask("duplicate_indicators", { signals: ["rsi", "macd0", "ema20"] });
  assert.match(stack.words, /^3 indicators/);
  for (const signals of ["rsi, macd0, ema20", '["rsi","macd0","ema20"]']) assert.deepEqual(await ask("duplicate_indicators", { signals }), stack);
  assert.match((await ask("duplicate_indicators", { signals: "RSI(14), MACD(12, 26) above 0, EMA 20", add: "adx" })).words, /^3 indicators[\s\S]*Read as {10}EMA 20: Close above EMA\(20\)/);
  const count_file = join(folder(t), "count.csv");
  assert.match((await ask("log_version", { version: 14, idea: "rsi", count: "26", count_file })).words, /^26 versions so far/);
});

test("a person with no file sees the example, and a person with a limit gets a size", async (t) => {
  const cwd = folder(t);
  writeFileSync(join(cwd, "kill-sheet-tries.csv"), "time,idea,version,count\n2026-01-01T00:00:00Z,mine,mine,7\n");
  const { by } = await talk([use(1, "kill_sheet", { example: true }), use(2, "kill_sheet", { example: "true", max_loss: 5000 }), use(3, "kill_sheet", { file: BACKTEST, tries: 100, max_loss: "10000", json: true }), use(4, "kill_sheet_report", { example: true, page: join(cwd, "r.html") })], cwd);
  assert.match(said(by[1]), /^Our example, not your file: [\s\S]*IN DOUBT {2}With 100 versions, luck does this well 1 time in 5\.[\s\S]*−\$16,418/); // not the 7 versions of this folder
  assert.doesNotMatch(said(by[1]), /trades\.csv --tries/); // that line is for a keyboard
  assert.match(said(by[2]), /SIZE {2}The most you can lose: \$5,000\. What fits is \d+% of the size in this file/);
  assert.equal(Math.floor(100 * JSON.parse(said(by[3])).maxLoss.size), 18);
  assert.equal(by[4].result.isError, false);
  assert.match((await ask("kill_sheet", { file: join(cwd, "none.csv") })).words, /Call this with example: true\..*Download button/);
});

test("only tables are opened, and an error repeats nothing of a file that is not one", async (t) => {
  const cwd = folder(t), secret = "hunter2-swordfish", put = (name, words) => { writeFileSync(join(cwd, name), words); return join(cwd, name); };
  const only = /^\w+: only \.csv, \.tsv, \.txt, \.htm, \.html and \.xlsx files are opened\.$/;
  for (const [name, key, more] of [["kill_sheet", "file"], ["kill_sheet", "live_file", { file: BACKTEST }], ["kill_sheet", "tries_from", { file: BACKTEST }], ["kill_sheet_report", "file", { page: join(cwd, "p.html") }], ["duplicate_indicators", "csv_file", { signals: ["rsi"] }], ["log_version", "count_file", { version: "x", idea: "y" }], ["count_versions", "count_file"]])
    for (const file of [put("id_rsa", secret), put(".env", `KEY=${secret}`), put("notes.csv.bak", secret), join(cwd, "not there")]) { const r = await ask(name, { ...more, [key]: file }); assert.ok(r.bad); assert.match(r.words, only, `${name} ${key} ${file}`); }
  mkdirSync(join(cwd, "folder.csv")); assert.match((await ask("kill_sheet", { file: join(cwd, "folder.csv") })).words, /is a folder\. Give one file in it\./);
  try { symlinkSync(join(cwd, "id_rsa"), join(cwd, "link.csv")); assert.match((await ask("kill_sheet", { file: join(cwd, "link.csv") })).words, /is a link to a file that is not a table/); } catch (e) { if (e.code !== "EPERM") throw e; } // Windows asks for a right to make one
  if (process.platform !== "win32") { execFileSync("mkfifo", [join(cwd, "pipe.csv")]); assert.match((await ask("kill_sheet", { file: join(cwd, "pipe.csv") })).words, /is not a file that can be read to its end/); } // it would wait for ever
  // a table by its name only: one file for each way the reader words what it found
  const hidden = { "passwd.csv": `root:${secret}:0:0:root:/root:/bin/bash\ndaemon:x:1:1\n`, "env.txt": `KEY=${secret}\nOTHER=${secret}\n`, "wide.csv": `date,PnL\n2020-01-01,1,${secret}\n2020-01-02,1,${secret}\n`, "words.csv": `PnL\n${secret}\n${secret}\n`, "both.csv": `note,Profit,Loss\n${secret},5,6\n${secret},7,8\n`,
    "key.csv": `-----BEGIN KEY-----\n${secret}/${secret}\n`, "quote.csv": `PnL,note\n1,"${secret}\n`, "line.tsv": `${secret} profit and more words\nnothing\n`, "page.html": `<html><title>${secret}</title><body>${secret}</body></html>`,
    "book.xlsx": zip([["xl/workbook.xml", `<workbook><sheets><sheet name="${secret}" sheetId="1" r:id="r1"/></sheets></workbook>`], ["xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>'], ["xl/worksheets/sheet1.xml", `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${secret}</t></is></c></row></sheetData></worksheet>`]]) };
  for (const [name, words] of Object.entries(hidden)) for (const [tool, key, more] of [["kill_sheet", "file"], ["kill_sheet", "live_file", { file: BACKTEST }], ["duplicate_indicators", "csv_file", { signals: ["rsi", "stoch"] }]]) {
    const r = await ask(tool, { ...more, [key]: put(name, words) });
    assert.ok(r.bad, `${tool} ${name}: ${r.words}`);
    assert.doesNotMatch(r.words, /hunter2|swordfish|bash|\n\s+at /, `${tool} ${name}`);
    assert.ok(r.words.length > 20, name);
  }
  const count = put("count.csv", `time,idea,version,count\n,x,1,${secret}\n`);
  for (const r of [await ask("kill_sheet", { file: BACKTEST, tries_from: count }), await ask("count_versions", { count_file: count })]) { assert.ok(r.bad); assert.match(r.words, /Row 2 has no whole number in the column count\./); assert.doesNotMatch(r.words, /hunter2/); }
  assert.ok(!readdirSync(cwd).includes("p.html"));
});

test("daily returns are counted in months, and the prices of the market come in a file of their own", async (t) => {
  const cwd = folder(t), iso = (i) => new Date(Date.UTC(2012, 0, 1 + i)).toISOString().slice(0, 10), rows = Array.from({ length: 1500 }, (_, i) => 0.0008 + 0.012 * ((Math.sin(12.9898 * (i + 1)) * 43758.5453) % 1)); let p = 100;
  const returns = join(cwd, "returns.csv"), prices = join(cwd, "spy.csv"), ask = async (args) => { const { result } = await answer({ jsonrpc: "2.0", id: 1, ...use(1, "kill_sheet", args) }); return { bad: result.isError, words: result.content[0].text }; };
  writeFileSync(returns, `date,return\n${rows.map((v, i) => `${iso(i)},${Math.floor(i / 11) % 2 ? v : 0}`).join("\n")}\n`); writeFileSync(prices, `Date,Close\n2011-12-31,100\n${rows.map((v, i) => `${iso(i)},${(p *= 1 + v)}`).join("\n")}\n`);
  const bare = await ask({ file: returns, tries: 1 }); assert.equal(bare.bad, false); assert.match(bare.words, /counted in months/); assert.match(bare.words, /IN DOUBT .*Add the prices of the market it traded/); assert.match(bare.words, /The argument for them is prices\./);
  const full = JSON.parse((await ask({ file: returns, prices, tries: 1, json: true })).words); assert.equal(full.unit, "month"); assert.ok(full.market.explainsDays > 0.9 && full.market.p !== null); assert.doesNotMatch(JSON.stringify(full).replace(/first live trade|Don't trade/g, ""), /\btrades?\b/);
  assert.ok((await ask({ file: returns, prices: join(cwd, "no.csv") })).bad); assert.match((await ask({ file: BACKTEST, prices })).words, /^--prices belongs to a file of returns/);
});

test("the list of tools stays small, because every session pays for it", () => {
  assert.ok(JSON.stringify(TOOLS).length < 7000, `${JSON.stringify(TOOLS).length} characters`);
  // the report leaves the words to kill_sheet, and takes the same arguments
  const [sheet, report] = ["kill_sheet", "kill_sheet_report"].map((n) => Object.entries(TOOLS.find((x) => x.name === n).inputSchema.properties));
  for (const [k, { description, ...rest }] of sheet.filter(([k]) => k !== "json")) assert.deepEqual(Object.fromEntries(report)[k], rest, k);
});

test("the tools' schemas are strict and only the two that write say so", () => {
  for (const tool of TOOLS) {
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.annotations.openWorldHint, false);
    assert.equal(tool.annotations.readOnlyHint, !["log_version", "kill_sheet_report"].includes(tool.name));
    assert.ok(tool.description.length > 40 && tool.title);
  }
  const page = readFileSync(join(ROOT, "mcp/README.md"), "utf8");
  for (const tool of TOOLS) assert.ok(page.includes(`\`${tool.name}\``), `mcp/README.md does not name ${tool.name}`);
});

test("nothing the server runs can reach the network", () => {
  for (const f of ["mcp/server.mjs", "cli/main.mjs", "cli/demo.mjs", "overlap/overlap.mjs", "overlap/signals.mjs", ...["build", "card", "cli", "kill-sheet", "reader", "tries", "words", "zh"].map((n) => `kill-sheet/${n}.mjs`)]) {
    assert.ok(existsSync(join(ROOT, f)));
    assert.doesNotMatch(readFileSync(join(ROOT, f), "utf8"), /\bfetch\(|node:https?"|node:net"|node:dgram"|node:tls"|XMLHttpRequest|WebSocket\(/, f);
  }
});
