// Checks the one-command package: what `npx github:srarr/proea-indicators` gives, run from an empty folder.
// Run it: node --test scripts/package.test.mjs. Node 20+ with npm, no network: npm packs the folder and unpacks it here.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { frames } from "../cli/demo.mjs";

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
  assert.ok(size < 400 * 1024);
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
