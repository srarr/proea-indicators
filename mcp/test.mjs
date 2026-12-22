// Checks the local MCP server: both ways of the protocol, every tool, and what it must never do.
// Run it: node --test mcp/test.mjs. Node 20+, no dependencies, no network.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

test("a broken message gets an error and the next one still gets its answer", async (t) => {
  const { lines, by } = await talk(["not json", "[]", { id: 4, method: "resources/list" }, use(5, "no_such_tool"), use(6, "list_signals")], folder(t));
  assert.deepEqual(lines.filter((l) => l.id === null).map((l) => l.error.code).sort(), [-32600, -32700].sort());
  assert.equal(by[4].error.code, -32601);
  assert.equal(by[5].error.code, -32602);
  assert.equal(said(by[6]).split("\n").length, 21);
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
    ["kill_sheet", {}, /either file, a path, or trades/], ["kill_sheet", { file: BACKTEST, tries: 0 }, /tries is not right/], ["kill_sheet", { file: BACKTEST, tries: "100" }, /tries is not right/],
    ["kill_sheet", { file: BACKTEST, verbose: true }, /has no argument verbose/], ["kill_sheet", { file: join(cwd, "none.csv") }, /There is no file/], ["kill_sheet", { file: BACKTEST, tries: 2, ideas: 5 }, /--ideas can't be more/],
    ["log_version", { version: "x" }, /needs idea/], ["duplicate_indicators", { signals: ["rsi", "--csv"] }, /not a signal's name/], ["duplicate_indicators", { signals: ["rsi", "foo"] }, /Unknown signal/],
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
  for (const f of ["mcp/server.mjs", "cli/main.mjs", "cli/demo.mjs", "overlap/overlap.mjs", "overlap/signals.mjs", ...["build", "card", "cli", "kill-sheet", "reader", "tries", "words"].map((n) => `kill-sheet/${n}.mjs`)]) {
    assert.ok(existsSync(join(ROOT, f)));
    assert.doesNotMatch(readFileSync(join(ROOT, f), "utf8"), /\bfetch\(|node:https?"|node:net"|node:dgram"|node:tls"|XMLHttpRequest|WebSocket\(/, f);
  }
});
