// Checks the one-command package: what `npx github:srarr/proea-indicators` gives, run from an empty folder.
// Run it: node --test scripts/package.test.mjs. Node 20+ with npm, no network: npm packs the folder and unpacks it here.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { frames, play } from "../cli/demo.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), read = (f) => readFileSync(join(ROOT, f), "utf8");
const pack = JSON.parse(read("package.json"));
const EXAMPLE = join(ROOT, "kill-sheet/example/aud-usd-best-of-100.csv");

test("the package has no dependency and no script that runs at install", () => {
  for (const k of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) assert.equal(pack[k], undefined);
  assert.deepEqual(Object.keys(pack.scripts), ["test"]);
  assert.equal(pack.version, read("CHANGELOG.md").match(/^## \[(\d+\.\d+\.\d+)\]/m)[1]);
  for (const f of ["readme", "skills", "package"]) assert.ok(pack.scripts.test.includes(`scripts/${f}.test.mjs`));
});

test("the packed files alone run every command from an empty folder", (t) => {
  const box = mkdtempSync(join(tmpdir(), "kill sheet package ")), empty = mkdtempSync(join(tmpdir(), "empty "));
  t.after(() => [box, empty].forEach((f) => rmSync(f, { recursive: true, force: true })));
  // npm says where its own code is when it runs this; Windows can't start npm.cmd without a shell
  const at = process.env.npm_execpath, [npm, ...own] = at ? [process.execPath, at] : ["npm"];
  const [{ filename, size, files }] = JSON.parse(execFileSync(npm, [...own, "pack", "--json", "--pack-destination", box], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  t.diagnostic(`${files.length} files, ${Math.round(size / 1024)} KB packed`);
  assert.ok(size < 1200 * 1024, `${size}`); assert.ok(files.some((f) => f.path === "LICENSE-MIT")); // the licence that the packed code names
  execFileSync("tar", ["-xzf", filename], { cwd: box });
  const main = join(box, "package", pack.bin["kill-sheet"]), run = (...args) => spawnSync(process.execPath, [main, ...args], { cwd: empty, encoding: "utf8", env: { ...process.env, npm_command: "" } });
  const demo = run();
  assert.equal(demo.status, 0, demo.stderr);
  assert.match(demo.stdout, /made \$41,804 in ten years\.[\s\S]*IN DOUBT[\s\S]*−\$16,418 in 68 trades/);
  assert.match(run(EXAMPLE, "--tries", "100").stdout, /IN DOUBT {2}With 100 versions, luck does this well 1 time in 5\./);
  assert.match(run("overlap", "rsi", "macd0", "stoch").stdout, /^3 indicators, about 1\.7 votes/);
  assert.match(run("tried", "RSI 14", "--idea", "rsi").stdout, /^1 version so far/);
  assert.match(run("tries").stdout, /^1 version so far/);
  assert.equal(run("--version").stdout.trim(), pack.version);
  const lost = run("no-such-file.csv");
  assert.equal(lost.status, 1);
  assert.match(lost.stderr, /There is no file no-such-file\.csv/);
  for (const [args, words] of [[["-h"], /^Drag your backtest until it dies\./], [["demo", "-h"], /^Drag your/], [["open", "-h"], /^Drag your/], [["trades.csv", "-h"], /^Usage: kill-sheet trades\.csv --tries 100/], [["overlap", "-h"], /^Usage: kill-sheet overlap rsi/m], [["mcp", "-h"], /^ {2}claude mcp add kill-sheet -- kill-sheet mcp$/m], [["tried", "--help"], /^Usage: kill-sheet/]]) {
    const r = run(...args);
    assert.equal(r.status, 0, `${args.join(" ")}: ${r.stderr}`);
    assert.match(r.stdout, words, args.join(" "));
  }
  assert.match(run("example", "--max-loss", "5000").stdout, /^\nOur example, not your file: [\s\S]*With 100 versions[\s\S]*^SIZE {2}The most you can lose: \$5,000\.[\s\S]*^LIVE {2}68 trades since/m);
  // Ghost Days: with no file, its first words say whose prices these are. The numbers are those of the front page's first picture
  const front = read("README.md"), ghosts = run("ghost-days"), [, stop, target, neither] = /(\d+) in 100 at the stop first, (\d+) at the target first, (\d+) at neither/.exec(front);
  assert.equal(ghosts.status, 0, ghosts.stderr); assert.match(ghosts.stdout, /^Our example, not your prices: ETH\/USD/); assert.match(ghosts.stdout, /^LONG at 1,424\.0, 18 Dec 2026, 14:00 UTC\./m);
  assert.match(ghosts.stdout, new RegExp(`Target first +${target} in 100\\n +Stop first +${stop} in 100\\n +Neither +${neither} in 100`));
  const nearer = /^Pull the target in to 1R: +kill-sheet ghost-days (--target [\d.]+)$/m.exec(ghosts.stdout)[1].split(" "), said = Number(/from 2R to 1R, and it comes first (\d+) times in 100/.exec(front)[1]);
  assert.match(run("ghost-days", ...nearer, "--no-grade").stdout, new RegExp(`\\(1\\.0R\\)[\\s\\S]*Target first +${said} in 100`));
  assert.match(ghosts.stdout, /^Drag it yourself: +kill-sheet ghost-days open$/m); assert.ok(existsSync(join(box, "package/ghost-days/ghost-days.html")));
  for (const args of [["-h"], ["open", "-h"], ["example", "--help"]]) assert.match(run("ghost-days", ...args).stdout, /^Ghost Days: [\s\S]*^ {2}kill-sheet ghost-days prices\.csv --stop 20 --target 40$/m);
  const typo = run("ghost-days", "opne"); assert.equal(typo.status, 1); assert.match(typo.stderr, /^There is no opne here\. [\s\S]*^No file yet\? kill-sheet ghost-days alone shows our example\.$/m);
  const theirs = run("ghost-days", "--stop", "21500"); assert.equal(theirs.status, 1); assert.match(theirs.stderr, /This is our example, ETH\/USD\. For your own market, name your file first: kill-sheet ghost-days prices\.csv/); // somebody forgot the file
  for (const a of [["--price", "21480"], ["--name", "NQ"]]) assert.match(run("ghost-days", ...a).stderr, new RegExp(`^${a[0]} is for your own market\\. Name its file first: kill-sheet ghost-days prices\\.csv ${a[0]}`)); // else ETH's odds would carry another market's name
  // the two pages, with no browser to be found: the path is on the screen, and it is the right one
  const bare = (...args) => spawnSync(process.execPath, [main, ...args], { cwd: empty, encoding: "utf8", env: { PATH: "" } });
  if (process.platform !== "win32") for (const [args, page] of [[["open"], "kill-sheet/kill-sheet.html"], [["ghost-days", "open"], "ghost-days/ghost-days.html"]]) { const r = bare(...args); assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout.split("\n")[0], `The page: ${realpathSync(join(box, "package", page))}`); }
  // `open` beside a file or a line would drop them without a word, so it says what to type instead
  for (const args of [["open", "prices.csv", "--stop", "20"], ["prices.csv", "--stop", "20", "open"], ["--target", "23.4", "open"]]) { const r = bare("ghost-days", ...args); assert.equal(r.status, 1); assert.equal(r.stdout, ""); assert.match(r.stderr, /^ {2}kill-sheet ghost-days prices\.csv --stop 20 --target 40 --html my-page\.html$/m); }
  const strayed = run("my prices.csv", "--stop", "20", "--target", "40"); assert.equal(strayed.status, 1); assert.match(strayed.stderr, /^ {2}kill-sheet ghost-days "my prices\.csv" --stop 20 --target 40$/m);
  if (process.platform !== "win32") { const r = spawnSync("sh", ["-c", `"$0" "$1" | true`, process.execPath, main], { cwd: empty, encoding: "utf8" }); assert.equal(r.stderr, ""); } // a reader that has seen enough is no error
  // no packed file asks for one that was left out
  const asks = files.map((f) => f.path).filter((f) => f.endsWith(".mjs")).flatMap((f) => [...readFileSync(join(box, "package", f), "utf8").matchAll(/^import .* from "(\.[^"]+)";/gm)].map(([, to]) => [f, to])); assert.ok(asks.length > 25);
  for (const [f, to] of asks) assert.ok(existsSync(join(box, "package", dirname(f), to)), `${f} needs ${to}`);
  // daily returns with the market beside them, and the page they make
  const days = join(box, "days.csv"), page = join(box, "days.html"), r = (i) => ((i * 7919) % 97) / 5000 - 0.009; writeFileSync(days, `date,Strategy,Benchmark\n${Array.from({ length: 1500 }, (_, i) => `${new Date(Date.UTC(2015, 0, 1 + i)).toISOString().slice(0, 10)},${i % 3 ? r(i) : 0},${r(i)}`).join("\n")}\n`);
  assert.match(run(days, "--tries", "20", "--html", page).stdout, /^49 months, .*counted in months\.$/m); assert.match(readFileSync(page, "utf8"), /"bench":\{/);
  assert.match(run("overlap", "ema 20", "macd").stderr, /^"macd" can be one of these\.[\s\S]*^Usage: kill-sheet overlap rsi/m);
  assert.match(run("overlap", "rsi", "--csv", "none.csv").stderr, /^There is no file none\.csv\./);
  const list = spawnSync(process.execPath, [main, "mcp"], { cwd: empty, encoding: "utf8", input: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n' });
  assert.equal(JSON.parse(list.stdout).result.tools.length, 6);
  assert.deepEqual(readdirSync(empty), ["kill-sheet-tries.csv"]); // it leaves nothing else behind
});

test("what the terminal plays is what the front page says", () => {
  const { list, net, live } = frames(), readme = read("README.md"), first = list[0], last = list.at(-1);
  assert.equal(Math.round(net), 41804);
  assert.deepEqual([first.state, last.state, last.chance, last.expect, last.was], ["alive", "doubt", "1 time in 5", "$71", "$249"]);
  assert.ok(list.every((f, i) => i === 0 || (f.luck >= list[i - 1].luck && f.sheet.line.pace <= list[i - 1].sheet.line.pace)));
  assert.equal(Math.round(live.net), -16418);
  for (const said of ["$41,804", "$16,418", "about 1 time in 5"]) assert.ok(readme.includes(said), said);
});

test("started by npx, it names the command that npx runs, and mcp/README.md has the same lines", () => {
  const run = (...args) => execFileSync(process.execPath, [join(ROOT, "cli/main.mjs"), ...args], { encoding: "utf8", env: { ...process.env, npm_command: "exec" } });
  assert.match(run("-h"), /^ {2}npx github:srarr\/proea-indicators example/m);
  const lines = run("mcp", "-h").match(/^ {2}(claude|codex|gemini) .+$/gm).map((l) => l.trim()), page = read("mcp/README.md");
  assert.equal(lines.length, 3);
  for (const line of lines) assert.ok(line.includes(" npx -y github:srarr/proea-indicators mcp") && page.includes(`| \`${line}\` |`), line);
  assert.doesNotMatch([page, run("-h"), read("cli/main.mjs"), read("kill-sheet/cli.mjs")].join(), /npx (-y )?kill-sheet/); // that name is not ours on npm
});

test("the terminal plays about ten seconds, never wraps or scrolls, and keeps the reveal for the end", async () => {
  const colour = process.env.NO_COLOR;
  const film = async (more) => { const writes = [], moments = []; await play({ me: "npx github:srarr/proea-indicators", wait: (ms) => { moments.push(ms); }, out: { isTTY: true, columns: 80, rows: 24, getColorDepth: () => 8, write: (w) => writes.push(w), ...more } }); return { writes, moments, all: writes.join("") }; };
  const plain = (w) => w.replace(/\x1b\[[?\d;]*[a-zA-Z]/g, "");
  try {
    delete process.env.NO_COLOR;
    const { writes, moments, all } = await film(), drawn = writes.filter((w) => w.startsWith("\x1b[?2026h")).map(plain);
    assert.ok(moments.every((m, i) => i === 0 || m >= moments[i - 1]) && moments.at(-1) >= 9000 && moments.at(-1) <= 11000, `${moments.at(-1)} ms`);
    for (const w of drawn) { const lines = w.split("\n"); assert.equal(lines.length, drawn[0].split("\n").length); assert.ok(lines.length <= 24 && lines.every((l) => l.length <= 80), w); }
    assert.ok(!all.includes("\x1b[2J") && writes[0] === "\x1b[?25l" && writes.at(-1) === "\x1b[?25h"); // nothing is wiped, and the cursor comes back
    const shown = drawn.findIndex((w) => w.includes("−$16,418"));
    assert.ok(shown >= drawn.length - 2 && /IN DOUBT/.test(drawn[shown]) && /Now yours: +npx github/.test(drawn.at(-1)));
    assert.match(all, /\x1b\[38;5;202m/);
    assert.match((await film({ getColorDepth: () => 4 })).all, /\x1b\[33m/); // the same picture where there are 16 colours
    for (const still of [{ isTTY: false, columns: undefined }, { columns: 60 }, { rows: 15 }]) { const r = await film(still); assert.equal(r.writes.length, 1); assert.match(plain(r.all), /made \$41,804[\s\S]*IN DOUBT[\s\S]*−\$16,418[\s\S]*Now yours:/); }
    assert.ok((await film({ columns: 60 })).all.split("\n").filter((l) => /[▁-█]/.test(l)).every((l) => plain(l).length <= 60));
    assert.doesNotMatch((await film({ isTTY: false })).all, /\x1b/); // a pipe gets words
    process.env.NO_COLOR = "1";
    const mono = (await film()).all;
    assert.doesNotMatch(mono, /\x1b\[[\d;]*m/);
    assert.ok(mono.includes("▒")); // luck has a shade of its own
  } finally { if (colour === undefined) delete process.env.NO_COLOR; else process.env.NO_COLOR = colour; }
});
