// Checks the five agent skills and the plugin files. Run it before each release: node --test scripts/skills.test.mjs
// Node 20+, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { WARMUP, walk } from "../overlap/overlap.mjs";
import * as S from "../overlap/signals.mjs";
import { unpack } from "../ghost-days/chain.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const NAMES = ["duplicate-indicator-finder", "ghost-days", "kill-sheet", "pine-script-error-fix", "pine-script-repaint-check"];
const FINDER = "skills/duplicate-indicator-finder";
const ENGINE = ["matrix.json", "overlap.mjs", "signals.mjs"];
const DAYS = "skills/ghost-days";
const DAYS_FILES = ["app.mjs", "build.mjs", "card.mjs", "chain.mjs", "cli.mjs", "desk.mjs", "ghost.mjs", "picture.mjs", "prices.mjs", "words.mjs"];
const SHEET = "skills/kill-sheet";
const SHEET_FILES = ["app.mjs", "build.mjs", "card.mjs", "cli.mjs", "kill-sheet.mjs", "reader.mjs", "returns-page.mjs", "returns.mjs", "tries.mjs", "words.mjs", "zh.mjs"];
const skill = Object.fromEntries(NAMES.map((name) => [name, read(`skills/${name}/SKILL.md`)]));
const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
const market = JSON.parse(read(".claude-plugin/marketplace.json"));

test("five skills, each named like its folder, with a description an agent can load", () => {
  assert.deepEqual(readdirSync(join(ROOT, "skills")).sort(), NAMES);
  for (const name of NAMES) {
    const front = skill[name].match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    assert.equal(front.match(/^name: (.+)$/m)?.[1], name);
    const description = JSON.parse(front.match(/^description: (".*")$/m)?.[1] ?? '""');
    assert.ok(description.length > 100 && description.length <= 1024, `${name}: ${description.length} characters`);
    assert.match(description, /Use when/);
    assert.match(front, /^license: MIT$/m);
  }
});

test("the finder carries the engine byte for byte, so it works when only its folder is installed", () => {
  assert.deepEqual(readdirSync(join(ROOT, FINDER, "scripts")).sort(), ENGINE);
  for (const file of ENGINE)
    assert.ok(read(`overlap/${file}`) === read(`${FINDER}/scripts/${file}`), `Copy overlap/${file} to ${FINDER}/scripts/${file} again.`);
});

test("the kill sheet carries its engine too, and a copy of its folder alone answers the worked example", (t) => {
  assert.deepEqual(readdirSync(join(ROOT, SHEET, "scripts")).sort(), SHEET_FILES);
  for (const file of SHEET_FILES)
    assert.ok(read(`kill-sheet/${file}`) === read(`${SHEET}/scripts/${file}`), `Copy kill-sheet/${file} to ${SHEET}/scripts/${file} again.`);
  const folder = mkdtempSync(join(tmpdir(), "kill sheet skill "));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  cpSync(join(ROOT, SHEET), folder, { recursive: true });
  const said = execFileSync(process.execPath, [join(folder, "scripts/cli.mjs"), join(ROOT, "kill-sheet/example/aud-usd-best-of-100.csv"), "--tries", "100", "--live", join(ROOT, "kill-sheet/example/aud-usd-the-next-five-years.csv"), "--html", join(folder, "r.html")], { cwd: tmpdir(), encoding: "utf8" });
  assert.ok(said.includes(skill["kill-sheet"].match(/```text\n([\s\S]*?)```/)[1]));
  assert.ok(readFileSync(join(folder, "r.html"), "utf8").length > 50000);
  const { sheet } = JSON.parse(read("kill-sheet/study.json")).summary.line;
  assert.ok(skill["kill-sheet"].includes("about 1 in 20 in our tests") && Math.abs(1 / sheet.healthy - 20) < 2.5 && skill["kill-sheet"].includes(`misses\n  ${Math.round(100 * (1 - sheet.faded))}% of the edges that go away`));
});

test("ghost days carries its engine too, and a copy of its folder alone answers for the example's prices", (t) => {
  assert.deepEqual(readdirSync(join(ROOT, DAYS, "scripts")).sort(), [...DAYS_FILES, "data"].sort()); assert.deepEqual(readdirSync(join(ROOT, DAYS, "scripts/data")), ["demo.bin.gz"]);
  assert.ok(readFileSync(join(ROOT, "ghost-days/data/demo.bin.gz")).equals(readFileSync(join(ROOT, DAYS, "scripts/data/demo.bin.gz"))), `Copy ghost-days/data/demo.bin.gz to ${DAYS}/scripts/data/ again.`);
  for (const file of DAYS_FILES)
    assert.ok(read(`ghost-days/${file}`) === read(`${DAYS}/scripts/${file}`), `Copy ghost-days/${file} to ${DAYS}/scripts/${file} again.`);
  const folder = mkdtempSync(join(tmpdir(), "ghost days skill "));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  cpSync(join(ROOT, DAYS), folder, { recursive: true });
  const { bars } = unpack(gunzipSync(readFileSync(join(ROOT, "ghost-days/data/demo.bin.gz"))), { join: 3 });
  const csv = join(folder, "my prices.csv");
  writeFileSync(csv, ["time,open,high,low,close", ...bars.map((b) => [b.t / 1000, b.o, b.h, b.l, b.c].join(","))].join("\n"));
  const said = JSON.parse(execFileSync(process.execPath, [join(folder, "scripts/cli.mjs"), csv, "--at", "2026-12-18 14:00", "--stop", "23.4", "--target", "46.8", "--json"], { cwd: tmpdir(), encoding: "utf8" }));
  const odds = JSON.stringify(said).match(/"target":0\.\d+/)[0];
  assert.equal(Math.round(100 * Number(odds.split(":")[1])), 18); // the picture on the front page
  // with no file it answers for its own example: the same trade, the page's costs on it, and it says whose it is
  const alone = (...args) => execFileSync(process.execPath, [join(folder, "scripts/cli.mjs"), ...args], { cwd: tmpdir(), encoding: "utf8" }), own = JSON.parse(alone("--json", "--no-grade"));
  assert.equal(own.example, true); assert.equal(said.example, undefined); assert.deepEqual([own.now, own.price, own.stop, own.target, own.odds.target, own.odds.stop], [said.now, said.price, said.stop, said.target, said.odds.target, said.odds.stop]); assert.ok(Math.abs(own.odds.costR - 0.001 * own.price / (own.price - own.stop)) < 1e-9);
  assert.equal(said.odds.costR, 0); assert.equal(JSON.parse(alone("--json", "--no-grade", "--cost", "0")).odds.costR, 0);
  const end = new Date(bars.at(-1).t + 9e5).toISOString().slice(0, 16).replace("T", " "); assert.equal(JSON.parse(alone(csv, "--json", "--no-grade")).now, end); // a file of the reader's starts at its last bar, not at the example's moment
  assert.match(JSON.parse(alone("--json", "--no-grade", "--at", `${end.slice(0, 10)} 18:00`)).notes.join(), new RegExp(`^These prices end on ${+end.slice(8, 10)} [A-Z][a-z]{2} ${end.slice(0, 4)}, 00:00\\. The moment you typed is later`));
  const page = join(folder, "example.html"); assert.match(alone("--no-grade", "--html", page), /^Our example, not your prices[\s\S]*^Drag it yourself: +node "?.*cli\.mjs"? --html my-page\.html/m); assert.match(readFileSync(page, "utf8"), /"name":"ETH\/USD"[^{}]*"own":false/); // the page then speaks of the example, not of "your file"
});

test("the finder's table is the engine's 21 rules, word for word and in order", () => {
  const rows = [...skill[NAMES[0]].matchAll(/^\| `(\w+)` \| ([^|]+) \|/gm)].map(([, id, rule]) => [id, rule.trim()]);
  // The engine writes three equivalents inside its rule. The table has them in the next column.
  assert.deepEqual(rows, S.SIGNALS.map((s) => [s.id, s.rule.replace(/ \(the same as .*\)$/, "")]));
});

test("a copy of the finder's folder alone answers the worked example as the skill prints it", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "finder skill "));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  cpSync(join(ROOT, FINDER), folder, { recursive: true });
  const run = (...args) => execFileSync(process.execPath, [join(folder, "scripts/overlap.mjs"), ...args], { cwd: tmpdir(), encoding: "utf8" });
  const text = skill[NAMES[0]];
  const card = text.match(/```text\n([\s\S]*?)```/)[1];
  const example = text.match(/`overlap\.mjs ([a-z0-9 ]+)`:/)[1].split(" ");
  assert.ok(run(...example).startsWith(card));
  const command = text.match(/scripts\/overlap\.mjs" ([a-z0-9 ]+)\n/)[1].split(" ");
  assert.equal(run(...command).split("\n")[0], text.match(/for example "([^"]+)"/)[1]);
  assert.match(run(...example, "--add", "macd0"), /^If you add/m);
  assert.equal(run("--list").trim().split("\n").length, 21);
  assert.ok(run(...example).includes(text.match(/word for word: "([^"]+)"/)[1]));
  // The human's own file, 500 bars, the smallest the skill promises.
  const bars = walk(0);
  const csv = join(folder, "my bars.csv");
  const rows = bars.close.slice(0, WARMUP + 100).map((c, i) => [i + 1, bars.open[i], bars.high[i], bars.low[i], c].join(","));
  writeFileSync(csv, ["time,open,high,low,close", ...rows].join("\n"));
  assert.match(run(...example, "--csv", csv), /your file: 100 bars/);
});

test("a stand-in gives the same answer as its signal on 92% of bars or more, as the finder says", () => {
  assert.match(skill[NAMES[0]], /on 92% of bars or more/);
  const over = (a, b) => a.map((v, i) => (v > b[i] ? 1 : 0));
  const middle = (b, n) => { const low = S.lowest(b.low, n); return S.highest(b.high, n).map((v, i) => (v + low[i]) / 2); };
  const same = {};
  for (let chart = 0; chart < 100; chart++) {
    const b = Object.fromEntries(Object.entries(walk(chart)).map(([k, v]) => [k, Float64Array.from(v)]));
    const c = b.close;
    const typical = c.map((v, i) => (b.high[i] + b.low[i] + v) / 3);
    const own = S.answers(b);
    const count = (name, id, answers) => {
      const tally = (same[`${name} for ${id}`] ??= [0, 0]);
      for (let i = WARMUP; i < c.length; i++) { tally[0] += answers[i] === own[id][i] ? 1 : 0; tally[1]++; }
    };
    const emas = (fast, slow) => over(S.ema(c, fast), S.ema(c, slow));
    for (const n of [11, 17]) {
      count(`RSI ${n}`, "rsi", S.rsi(c, n).map((v) => (v > 50 ? 1 : 0)));
      count(`Stochastic ${n}`, "stoch", over(c, middle(b, n)));
      const { plus, minus } = S.dmi(b, n);
      count(`DI ${n}`, "di", over(plus, minus));
      count(`McGinley ${n}`, "mcginley", over(c, S.mcginley(c, n, 1)));
    }
    for (const n of [15, 25]) {
      count(`CCI ${n}`, "cci", over(typical, S.sma(typical, n)));
      count(`SMA ${n}`, "pctb", over(c, S.sma(c, n)));
      count(`EMA ${n}`, "ema20", over(c, S.ema(c, n)));
    }
    for (const n of [20, 32]) count(`Kijun ${n}`, "kijun", over(c, middle(b, n)));
    for (const n of [38, 62]) count(`EMA ${n}`, "ema50", over(c, S.ema(c, n)));
    for (const n of [150, 250]) count(`SMA ${n}`, "sma200", over(c, S.sma(c, n)));
    for (const [f, s] of [[7, 16], [7, 26], [11, 16], [11, 26]]) count(`EMA ${f} over ${s}`, "ema9x21", emas(f, s));
    for (const [f, s] of [[15, 38], [15, 62], [25, 38], [25, 62]]) count(`EMA ${f} over ${s}`, "ema20x50", emas(f, s));
    for (const [f, s] of [[9, 20], [9, 32], [15, 20], [15, 32]]) count(`MACD ${f}, ${s}`, "macd0", emas(f, s));
    count("SMA 50", "ema50", over(c, S.sma(c, 50)));
    count("EMA 200", "sma200", over(c, S.ema(c, 200)));
    for (const n of [7, 14]) count(`Supertrend 3, ${n}`, "supertrend", S.supertrendUp(b, 3, n));
  }
  for (const [name, [hits, bars]] of Object.entries(same)) assert.ok(hits / bars >= 0.92, `${name}: ${(100 * hits / bars).toFixed(1)}%`);
});

test("every proea.app link says it came from a skill, and nothing else rides along", () => {
  const texts = { ...skill, "plugin.json": JSON.stringify(plugin), "marketplace.json": JSON.stringify(market) };
  for (const [name, text] of Object.entries(texts)) {
    for (const link of text.match(/https:\/\/proea\.app[^\s)"'`,]*/g) ?? []) {
      if (link === "https://proea.app/api/mcp") continue;
      const url = new URL(link);
      assert.equal(`${url.searchParams.get("utm_source")} ${url.searchParams.get("utm_medium")} ${url.searchParams.get("utm_campaign")}`,
        "github skill proea_indicators", `${name}: ${link}`);
      assert.match(url.searchParams.get("utm_content") ?? "", /^[a-z0-9_-]{1,40}$/, `${name}: ${link}`);
      assert.equal([...url.searchParams].length, 4, `${name}: ${link}`);
    }
    assert.doesNotMatch(text, /github\.com\/[^\s)]*\/tree\/|\{\{/, name);
  }
  for (const name of NAMES) {
    assert.equal(skill[name].match(/https:\/\/github\.com\//g).length, 1, `${name}: one link back to this repository`);
    const file = skill[name].match(/github\.com\/srarr\/proea-indicators\/blob\/main\/([^)\s]+)/)[1];
    assert.ok(read(file).length > 0);
    assert.equal(skill[name].match(/^Paid, and only if the human asks/gm).length, 1, `${name}: one paid line`);
    assert.equal(skill[name].match(/\$\d+(\.\d+)? once/g).length, 1, `${name}: one price`);
  }
});

test("the plugin and its marketplace agree, and the plugin holds the server the skills name", () => {
  assert.equal(plugin.name, "proea-indicators");
  assert.equal(market.name, "proea-indicators");
  assert.deepEqual(market.plugins.map((p) => [p.name, p.source]), [["proea-indicators", "./"]]);
  assert.equal(market.plugins[0].description, plugin.description);
  assert.equal(market.description, plugin.description);
  assert.deepEqual(market.plugins[0].tags, plugin.keywords);
  for (const name of NAMES) assert.ok(plugin.description.includes(name));
  assert.deepEqual(plugin.mcpServers, { "kill-sheet": { command: "node", args: ["${CLAUDE_PLUGIN_ROOT}/mcp/server.mjs"] }, proea: { type: "http", url: "https://proea.app/api/mcp" } });
  assert.ok(read("mcp/server.mjs").length > 0);
});

test("the plugin's version is the newest one in CHANGELOG.md, or an installed copy never updates", () => {
  assert.equal(plugin.version, read("CHANGELOG.md").match(/^## \[(\d+\.\d+\.\d+)\]/m)[1]);
});
