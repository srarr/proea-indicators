// Checks the GitHub Action: what it writes, when it fails, and that nothing in a file's name or in a file can run or draw.
// Run it: node --test scripts/action.test.mjs. Node 20+, no dependencies, no network. It runs the action's own script on
// files in a temporary folder. .github/workflows/action.yml runs the whole action on GitHub's Linux, Windows and macOS.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), read = (f) => readFileSync(join(ROOT, f), "utf8"), WINDOWS = process.platform === "win32";
const EXAMPLE = join(ROOT, "kill-sheet/example/aud-usd-best-of-100.csv"), AFTER = join(ROOT, "kill-sheet/example/aud-usd-the-next-five-years.csv");
const YAML = read("action.yml"), RUN = YAML.split("      run: |\n")[1].replace(/^ {8}/gm, "");
const plain = (md) => md.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); // as a reader sees it
const box = mkdtempSync(join(tmpdir(), "kill sheet action "));
test.after(() => rmSync(box, { recursive: true, force: true }));
let runs = 0;
/** Runs the action in a folder of its own, which holds `files`: a path to copy, or the text. */
function act(files, inputs, { start = [process.execPath, join(ROOT, "scripts/action.mjs")], env = {} } = {}) {
  const at = join(box, `run ${++runs}`), work = join(at, "my repo"), temp = join(at, "temp"), to = (f) => join(at, f);
  for (const f of [work, temp]) mkdirSync(f, { recursive: true });
  for (const [name, from] of Object.entries(files)) { mkdirSync(dirname(join(work, name)), { recursive: true }); if (existsSync(from)) copyFileSync(from, join(work, name)); else writeFileSync(join(work, name), from); }
  const before = readdirSync(work, { recursive: true }).sort(), given = Object.fromEntries(Object.entries(inputs).map(([k, v]) => [`INPUT_${k}`, String(v)]));
  const r = spawnSync(start[0], start.slice(1), { cwd: work, encoding: "utf8", env: { ...process.env, RUNNER_TEMP: temp, GITHUB_STEP_SUMMARY: to("summary.md"), GITHUB_OUTPUT: to("output"), GITHUB_ACTION_PATH: ROOT, ...given, ...env } });
  assert.deepEqual(readdirSync(work, { recursive: true }).sort(), before, "it writes nothing into the checkout");
  const text = (f) => (existsSync(to(f)) ? readFileSync(to(f), "utf8") : ""), out = Object.fromEntries(text("output").split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  return { status: r.status, log: r.stdout, err: r.stderr, md: text("summary.md"), summary: plain(text("summary.md")), out, json: out.json ? JSON.parse(readFileSync(out.json, "utf8")) : null };
}

test("one file: the sheet says what the command line says, in the order of its questions", () => {
  const r = act({ "a list.csv": EXAMPLE }, { FILE: "a list.csv", TRIES: 100, MAX_LOSS: 10000, CARD: "true", REPORT: "true" }), cli = spawnSync(process.execPath, [join(ROOT, "kill-sheet/cli.mjs"), EXAMPLE, "--tries", "100", "--max-loss", "10000"], { encoding: "utf8" }).stdout;
  assert.deepEqual([r.status, r.err, r.out.state, r.json.state, r.json.files[0].file], [0, "", "doubt", "doubt", "a list.csv"]);
  const order = ["<details open>", "**IN DOUBT.** With 100 versions, luck does this well 1 time in 5.", "168 trades, +$41,804", "**What to expect from a trade now.** Expect about $71 a trade, not $249.", "**What kills it**", "**Kill line.** Switch it off after a fall of $49,620", "**Size.** The most you can lose: $10,000. Trade 18% of the size", "**What to do now.** Write the rule down", "**How this can be wrong**", "IN DOUBT means that this file can't tell", "It believes your count, 100 versions.", "If the edge were gone today", "It reads closed trades only."].map((w) => r.summary.indexOf(w));
  assert.ok(order.every((n, i) => n > (order[i - 1] ?? -1)), order.join());
  const same = cli.split("\n").filter((l) => /^(✕|Kill line|Expect|If the edge)/.test(l)).map((l) => l.replace(/^(✕ |Kill line: s)/, ""));
  assert.ok(same.length >= 6);
  for (const line of same) assert.ok(r.summary.includes(line), line);
  assert.deepEqual(readdirSync(r.out.folder).sort(), ["1-a-list.html", "1-a-list.svg", "kill-sheet.json"]);
  assert.ok(Buffer.byteLength(r.md) < 4000); // docs/action.md: about 3 KB
});

test("without a count it never says ALIVE, it asks, and fail-on: doubt stops it", () => {
  const files = { "a.csv": EXAMPLE, "b.csv": AFTER }, r = act({ "a.csv": EXAMPLE }, { FILE: "a.csv" });
  assert.deepEqual([r.status, r.out.state, r.json.files[0].state], [0, "not-counted", "not-counted"]);
  assert.match(r.summary, /\*\*NOT COUNTED\.\*\* How many versions did you try\? .*`tries: 100`.* If this was the only one: luck alone does this well 1 time in 50/);
  assert.match(r.summary, /\*\*Kill line, if this was the only version\.\*\*/);
  assert.doesNotMatch(r.summary + r.log + JSON.stringify(r.json), /"state":"alive"|ALIVE/);
  assert.match(act(files, { FILE: "b.csv" }).summary, /\*\*DEAD, NOT COUNTED\.\*\* It made no profit\. .*How many versions did you try/);
  for (const [gate, status] of [["never", 0], ["dead", 0], ["doubt", 1]]) assert.equal(act(files, { FILE: "a.csv", FAIL_ON: gate }).status, status, gate);
  assert.match(act({ ...files, "kill-sheet-tries.csv": "time,idea,version,count\nx,rsi,one,99\nx,ema,two,1\n" }, { FILE: "*.csv" }).summary, /^2 files\. Worst verdict: DEAD\.[^]*Counted in kill-sheet-tries\.csv: 100 versions of 2 ideas\./m);
});

test("several files: a pattern, each file once, the worst state, and a missing one turns the job red", () => {
  const files = { "x/a.csv": EXAMPLE, "x/deep/er/b.csv": AFTER, "x/notes.md": "no table", "[1] $&.csv": EXAMPLE };
  const r = act(files, { FILE: "x/**/*.csv\n\n x/a.csv \r\n[1] $&.csv", TRIES: 100 });
  assert.deepEqual([r.status, r.out.state, r.json.files.map((f) => [f.file, f.state])], [0, "dead", [["x/a.csv", "doubt"], ["x/deep/er/b.csv", "dead"], ["[1] $&.csv", "doubt"]]]);
  assert.equal(r.md.match(/^<details>$/gm).length, 3);
  assert.deepEqual(act(files, { FILE: "x/*", TRIES: 100 }).json.files.map((f) => f.file), ["x/a.csv"]);
  for (const [gate, status] of [["never", 0], ["dead", 1], ["doubt", 1]]) assert.equal(act(files, { FILE: "x/**", TRIES: 100, FAIL_ON: gate }).status, status, gate);
  assert.equal(act(files, { FILE: "x/a.csv", TRIES: 100, FAIL_ON: "dead" }).status, 0);
  const lost = act(files, { FILE: "gone.csv\nx/a.csv\nx\nx/notes.md\ny/*.csv\nexample", TRIES: 100 });
  assert.deepEqual([lost.status, lost.out.state], [1, "doubt"]);
  for (const said of ["There is no file gone.csv.", "x is a folder. Write x/*.csv", "x/notes.md is not opened: only .csv", "No table matches y/*.csv.", "There is no file example."]) assert.ok(lost.summary.includes(said) && lost.log.includes(said), said);
  assert.equal(lost.log.match(/^::error title=Kill Sheet::/gm).length, 5);
  assert.deepEqual([act(files, { FILE: "gone.csv" }).out.state, act(files, { FILE: "x/*.txt" }).json.state], ["", null]);
});

test("a wrong input is one sentence, and an unreadable file repeats none of its lines", () => {
  for (const [inputs, said] of [[{ FILE: " " }, /file is empty/], [{ TRIES: "0" }, /tries is a whole number from 1/], [{ TRIES: "1.5" }, /tries is a whole number/], [{ TRIES: "many" }, /There is no file many\. tries is/], [{ FAIL_ON: "alive" }, /fail-on is never, dead or doubt/], [{ CARD: "yes" }, /card is true or false/], [{ MAX_LOSS: "--html" }, /::a\.csv: max-loss needs a value/], [{ MAX_LOSS: "x" }, /::a\.csv: max-loss needs an amount/]]) {
    const r = act({ "a.csv": EXAMPLE }, { FILE: "a.csv", ...inputs });
    assert.deepEqual([r.status, r.err], [1, ""]);
    assert.match(r.log, said);
  }
  const r = act({ "a.csv": "password hunter2 is long enough\nand a second line\n" }, { FILE: "a.csv" });
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.log + r.md, /hunter2/);
  if (WINDOWS) return; // a link needs special rights there
  const secret = join(box, "credentials"), link = join(box, "link.csv");
  writeFileSync(secret, "1\n2\nhunter2\n"); symlinkSync(secret, link);
  assert.match(act({}, { FILE: link }).log, /::error title=Kill Sheet::.*link\.csv is not opened: only \.csv/);
});

test("a name or a symbol from a stranger is only text: it runs nothing, draws nothing and sends the runner no command", () => {
  const rows = Array.from({ length: 40 }, (_, i) => `${i % 2 ? "-,[x](https://evil.example)" : "-,<img src=x>"},${i % 3 ? 50 + i : -40 - i}`).join("\n");
  const names = ["a $(touch x).csv", "b `touch x`;touch x&.csv", "-html.csv", "[l](www.evil.example) ![p](x) @me #1 ~~s~~ __b__ ##[error]no.csv", ...(WINDOWS ? [] : ["<b>|**z**|\n::error::no.csv", "\"'\\.csv"])];
  const r = act({ ...Object.fromEntries(names.map((n) => [`odd/${n}`, EXAMPLE])), "s.csv": `<b>P&L</b>,Symbol,Profit [x](https://evil.example)\n${rows}\n` }, { FILE: "odd/*.csv\ns.csv", TRIES: 100, CARD: "true" }); // act() sees that no file x is there
  assert.deepEqual([r.status, r.json.files.length, r.json.files.filter((f) => f.error).length], [0, names.length + 1, 0]);
  assert.match(r.summary, /from the column Profit \[x\]\(https:\/\/evil\.example\)\.[^]*The file holds 20 <IMG and/);
  const theirs = r.md.replace(/^<details>$|^<\/details>$|<summary><b>[A-Z ]+<\/b> |<\/summary>$|^\*\*[\w ,]+\*\*$|^\*\*[\w ,]+\.\*\*|^- |^## Kill Sheet$|^7 files.*$|\[How it counts.*$/gm, "").replace(/&#\d+;/g, "");
  assert.doesNotMatch(theirs, /[<>[\]*_`~|\\&#@:/]/);
  assert.doesNotMatch(r.log, /^\s*::|##\[/m);
});

test("the summary stays under GitHub's limit, and says what it left out", () => {
  const long = `P&L note,Profit ${"<".repeat(3e5)}\n${Array.from({ length: 40 }, (_, i) => `-,${i % 3 ? 50 : -40 - i}`).join("\n")}\n`, r = act({ "a.csv": EXAMPLE, "b.csv": long, "c.csv": AFTER }, { FILE: "*.csv", TRIES: 100 });
  assert.ok(Buffer.byteLength(r.md) < 2 ** 20);
  assert.match(r.summary, /2 more sheets left out, because GitHub shows no more than 1 MiB/);
  assert.deepEqual([r.status, r.json.files.length], [0, 3]);
});

test("the step in action.yml starts the script, and an old Node gets a sentence", { skip: WINDOWS && "bash is another one on each Windows computer; the workflow action.yml runs it there" }, () => {
  const bash = (path) => act({ "a $(touch x).csv": EXAMPLE }, { FILE: "a $(touch x).csv", TRIES: 100 }, { start: ["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c", RUN], env: { PATH: path } }), old = join(box, "old");
  const r = bash(`${dirname(process.execPath)}${delimiter}${process.env.PATH}`);
  assert.deepEqual([r.status, r.out.state], [0, "doubt"], r.err);
  mkdirSync(old); writeFileSync(join(old, "node"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  const no = bash(`${old}${delimiter}${process.env.PATH}`);
  assert.deepEqual([no.status, no.log.trim()], [1, "::error title=Kill Sheet::This runner has no Node 20 or newer. Put actions/setup-node before this step."]);
});

test("action.yml, its page and its workflow agree, and no input is ever part of a command", () => {
  assert.doesNotMatch(RUN, /\$\{\{/);
  for (const line of YAML.split("\n")) { assert.ok(!line.includes("\t") && /^( {2})*\S|^$/.test(line), line); assert.doesNotMatch(/^\s+(?:description|author|name): (.*)$/.exec(line)?.[1] ?? "", /: | #|^["'&*!|>%@`{[]/, line); }
  const keys = (part) => [...YAML.split(`\n${part}:\n`)[1].split(/\n\S/)[0].matchAll(/^ {2}([\w-]+):$/gm)].map((m) => m[1]), page = read("docs/action.md");
  assert.deepEqual(keys("inputs"), [...YAML.matchAll(/\$\{\{ inputs\.([\w-]+) \}\}/g)].map((m) => m[1]));
  for (const k of keys("inputs")) assert.ok(YAML.includes(`INPUT_${k.toUpperCase().replace("-", "_")}: \${{ inputs.${k} }}`), k);
  assert.deepEqual([...page.matchAll(/^\| `([\w-]+)` \|/gm)].map((m) => m[1]), [...keys("inputs"), ...keys("outputs")]);
  assert.match(page.split("\n").slice(0, 4).join(" "), /In a public repository, everyone can read the summary/);
  const pins = (f) => [...read(f).matchAll(/uses: ([\w./-]+@.+)/g)].map((m) => m[1]), known = pins(".github/workflows/test.yml"), used = pins(".github/workflows/action.yml");
  assert.ok(used.length && used.every((u) => /@[0-9a-f]{40} # v/.test(u) && known.includes(u)), used.join());
  // the numbers in "How this can be wrong"
  const measured = read("kill-sheet/README.md").replace(/\s+/g, " ");
  for (const said of ["best of 100 was called ALIVE 5.2%", "| 100 settings, Bollinger reversion | 10 | 50 | 15.2 | 8.6 | 11.4% |", "ALIVE up to 25.7%", "| 100 | 16.1% | 54.5% |"]) assert.ok(measured.includes(said), said);
});
