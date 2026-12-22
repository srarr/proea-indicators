#!/usr/bin/env node
// The GitHub Action: a Kill Sheet for each list of trades, written into the job summary. action.yml starts it.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// docs/action.md says how to use it. The inputs come as environment variables, so none is ever part of a command. The
// verdict is the command line's own (kill-sheet/cli.mjs --json) and the sentences are kill-sheet/words.mjs's. A name, a
// symbol or a column title can come from anybody's pull request, so all of them are written as plain text: no Markdown,
// no HTML, no link, no workflow command. Node 20+, no dependencies, no network, and nothing is written into the checkout.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { killSheet, vitals } from "../kill-sheet/kill-sheet.mjs";
import { readBytes } from "../kill-sheet/reader.mjs";
import { TRIES_FILE } from "../kill-sheet/tries.mjs";
import { catchWords, day, expectWords, killLines, lineWords, moneyWords, nowWords, paceWords, plural, versionsWords } from "../kill-sheet/words.mjs";

const CLI = fileURLToPath(new URL("../kill-sheet/cli.mjs", import.meta.url)), PAGE = "https://github.com/srarr/proea-indicators/blob/main/";
const STAMP = { alive: "ALIVE", "not-counted": "NOT COUNTED", doubt: "IN DOUBT", dead: "DEAD" }, WORSE = Object.keys(STAMP); // from the best to the worst
const FAILS = { never: [], dead: ["dead"], doubt: ["not-counted", "doubt", "dead"] }; // a gate that opens when nobody counts would be no gate
const TABLE = /\.(csv|tsv|txt|html?|xlsx)$/i, LIMIT = 1e6; // GitHub drops a summary of more than 1 MiB

/** One line without control characters: what may stand in the log. "##[" and a "::" at the start are commands there. */
const clean = (words) => String(words).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ").replace(/##\[/g, "## [").trim();
/** Text for the summary, in which every sign that Markdown or HTML knows is an entity, so it can only ever be read. */
const plain = (words) => clean(words).replace(/[!-&(-+\-.\/:-@[-`{-~]/g, (c) => `&#${c.charCodeAt()};`);
const error = (words) => console.log(`::error title=Kill Sheet::${clean(words).replace(/%/g, "%25")}`);
const die = (words) => { error(words); process.exit(1); };
/** The engine's words name the options of the command line. Here they are lines of the workflow. */
const asInput = (words) => words.replace(/--(max-loss|tries) (?=\d)/g, "$1: ").replace(/--(max-loss|tries)\b/g, "$1");
const slashes = (p) => (process.platform === "win32" ? p.replaceAll("\\", "/") : p);
/** A path that no program can take for an option, or for one of the command line's own words, such as "example". */
const safe = (p) => (isAbsolute(p) ? p : `./${p}`);

const input = (name) => (process.env[`INPUT_${name}`] ?? "").trim(), yes = (name, said) => ({ true: true, false: false, "": false })[input(name).toLowerCase()] ?? die(`${said} is true or false.`);
const tries = slashes(input("TRIES")), most = input("MAX_LOSS"), gate = FAILS[input("FAIL_ON").toLowerCase() || "never"], card = yes("CARD", "card"), report = yes("REPORT", "report");
if (!gate) die("fail-on is never, dead or doubt.");
if (/^[-+\d.,\s]+$/.test(tries) && !/^[1-9]\d{0,8}$/.test(tries)) die("tries is a whole number from 1, such as 100, or the CSV that counts them.");

/** The files that one line names. A path that is there is taken as it stands, so a name may hold any sign. In a pattern, * and ? stay inside a folder and ** goes through all of them. */
function files(line) {
  if (existsSync(line) || !/[*?]/.test(line)) return [line];
  const found = new Set(), step = (dir, [part, ...rest]) => {
    if (rest.length && !/[*?]/.test(part)) return step(`${dir}${part}/`, rest);
    let list = []; try { list = readdirSync(dir || ".", { withFileTypes: true }); } catch {}
    if (part === "**") { step(dir, rest); for (const e of list) if (e.isDirectory() && ![".git", "node_modules"].includes(e.name)) step(`${dir}${e.name}/`, [part, ...rest]); return; }
    const like = new RegExp(`^${part.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, "[^]*").replace(/\?/g, "[^]")}$`);
    for (const e of list) if (like.test(e.name)) { if (rest.length) { if (e.isDirectory()) step(`${dir}${e.name}/`, rest); } else if (e.isFile() && TABLE.test(e.name) && e.name !== TRIES_FILE && `${dir}${e.name}` !== tries) found.add(`${dir}${e.name}`); }
  };
  step("", line.replace(/(^|\/)\*\*$/, "$&/*").split("/"));
  return found.size ? [...found].sort() : [line];
}
/** Why a file is not opened, or null. A link in a pull request may lead anywhere on the runner, so the file at its end has to be a table too. */
function refuse(file, what = "") {
  const at = statSync(file, { throwIfNoEntry: false });
  if (!at) return /[*?]/.test(file) ? `No table matches ${file}.` : `There is no file ${file}.${what}`;
  if (at.isDirectory()) return `${file} is a folder. Write ${file.replace(/\/$/, "")}/*.csv to take every CSV in it.`;
  return TABLE.test(file) && TABLE.test(realpathSync(file)) ? null : `${file} is not opened: only .csv, .tsv, .txt, .htm, .html and .xlsx files are.`;
}

const folder = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), "kill-sheet-"));
async function judge(file, i) {
  const no = refuse(file);
  if (no) return { file, error: no };
  const to = (end) => join(folder, `${i + 1}-${basename(file).replace(TABLE, "").replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 60)}.${end}`), more = { ...(card ? { card: to("svg") } : {}), ...(report ? { report: to("html") } : {}) };
  const args = [CLI, safe(file), "--json", ...(tries ? (/^\d+$/.test(tries) ? ["--tries", tries] : ["--tries-from", safe(tries)]) : []), ...(most ? ["--max-loss", most] : []), ...(card ? ["--card", more.card] : []), ...(report ? ["--html", more.report] : [])];
  // KILL_SHEET_AGENT: an error then repeats no line of the file
  const run = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 2 ** 27, env: { ...process.env, KILL_SHEET_AGENT: "1" } });
  if (run.status !== 0) return { file, error: !run.stderr || /\n\s+at /.test(run.stderr) ? "This could not be read. Is it a list of closed trades with a profit column?" : asInput(run.stderr.split("\n")[0]) };
  const said = JSON.parse(run.stdout), asked = { tries: said.asked.tries, ideas: said.asked.ideas };
  const s = killSheet(await readBytes(readFileSync(file)), asked), state = said.counted || said.state !== "alive" ? said.state : "not-counted";
  return { ...said, file, state, ...more, words: sheet(s, said, state, asked) };
}

/** What to expect from the next trade, beside what the backtest made on one. */
function expect(s, line, asked) {
  if (!s.alive) return "Nothing. It made no profit.";
  if (!line) return s.luck.p === null ? "No number. The file holds too little to say." : `Nothing is left after ${versionsWords(asked.tries, asked.ideas)}. The backtest made ${paceWords(s, s.compounding ? Math.expm1(s.luck.mean) : s.luck.mean)} a trade.`;
  return expectWords(s, line) ?? `About ${paceWords(s, line.pace)} a trade, as in the backtest: one version leaves nothing to take off. Give or take ${paceWords(s, line.give)}.`;
}
/** What each verdict gets wrong, as kill-sheet/README.md measured it. */
const WRONG = {
  alive: "ALIVE means that this file didn't kill it, and nothing more. In our tests strategies with no edge at all still read ALIVE about 5 times in 100, up to 11 in 100 as the best of 100 settings, and up to 26 in 100 when they win often and lose big.",
  "not-counted": "Without the count this is no verdict. The more versions you tried, the more of this result is luck.",
  doubt: "IN DOUBT means that this file can't tell. Real edges end here, and lucky ones too.",
  dead: "DEAD means not proven. It doesn't mean worthless: in our tests a real edge, kept as the best of 100 unrelated versions, read DEAD more than half of the time.",
};
/** One sheet in Markdown, for a narrow screen: short paragraphs and lists, no table. */
function sheet(s, said, state, asked) {
  const v = vitals(s, asked), counted = said.counted, one = counted ? "" : ", if this was the only version", [head, ...rule] = lineWords(s).split(": "), list = (all) => all.map((w) => `- ${plain(w)}`).join("\n");
  const ask = "How many versions did you try? Write it in the workflow, such as `tries: 100`, and count the ones you threw away too.", why = said.why;
  return [
    counted ? `**${STAMP[state]}.** ${plain(why)}` : state === "not-counted" ? `**NOT COUNTED.** ${ask} If this was the only one: ${plain(why.replace(/^L/, "l"))}` : `**${STAMP[state]}, NOT COUNTED.** ${plain(why)} That is as your only version, and more versions make it worse. ${ask}`,
    `${plain(`${plural(s.trades, "trade")}, ${moneyWords(s.net, s.currency, true)}${s.first && s.last ? `, ${day(s.first)} to ${day(s.last)}` : ""}.`)}${said.countedIn ? ` Counted in ${plain(said.countedIn.replace(/^\.\//, ""))}: ${versionsWords(asked.tries, asked.ideas)}.` : ""}`,
    `**What to expect from a trade now${one}.** ${plain(expect(s, s.line, asked))}`,
    `**What kills it**\n\n${list(killLines(s))}`,
    `**${head}${one}.** ${plain(rule.join(": ").replace(/^./, (c) => c.toUpperCase()))}`,
    said.maxLoss ? `**Size${one}.** ${plain(`The most you can lose: ${said.maxLoss.unit === "money" ? moneyWords(said.maxLoss.most, s.currency) : `${most} of the account`}. ${asInput(said.maxLoss.say)}`)}` : null,
    `**What to do now.** ${plain(state === "not-counted" ? "Count the versions first. Until then, don't trade it because of this file." : nowWords(v))}`,
    s.warnings.length ? `**About the file**\n\n${list(s.warnings)}` : null,
    `**How this can be wrong**\n\n${list([WRONG[state], counted ? `It believes your count, ${versionsWords(asked.tries, asked.ideas)}. If you tried more, it is worse than this.` : null, s.line ? catchWords(s, s.line) : null, "It reads closed trades only. A script that repaints or looks ahead, a loss that hasn't happened yet and a market that changes are not in the file."].filter(Boolean))}`,
  ].filter(Boolean).join("\n\n");
}

const named = [...new Set(input("FILE").split(/\r?\n/).map((l) => slashes(l.trim())).filter(Boolean).flatMap(files))];
if (!named.length) die("file is empty. Give the list of trades, such as file: exports/breakout.csv.");
const lost = tries && !/^\d+$/.test(tries) ? refuse(tries, " tries is a whole number from 1, or the CSV that counts them.") : null;
if (lost) die(lost);
const all = [];
for (const [i, file] of named.entries()) {
  try { all.push(await judge(file, i)); } catch (e) { all.push({ file, error: `This could not be read (${e.code ?? e.name}).` }); }
  const r = all.at(-1);
  console.log(clean(`${r.error ? "NOT READ" : STAMP[r.state]}  ${file}  ${r.error ?? r.why}`));
}
const worst = WORSE.findLast((k) => all.some((r) => r.state === k)) ?? "";
let page = `## Kill Sheet\n\n${all.length > 1 ? `${plural(all.length, "file")}.${worst ? ` Worst verdict: ${STAMP[worst]}.` : ""} Open one to read its sheet.\n\n` : ""}`, left = 0;
const foot = () => `${left ? `${plural(left, "more sheet")} left out, because GitHub shows no more than 1 MiB. Their numbers are in the JSON file.\n\n` : ""}[How it counts, and where it stops](${PAGE}kill-sheet/README.md). This is a test of a file, not financial advice.\n`;
for (const { file, state, error: no, words } of all) {
  const part = `<details${all.length > 1 ? "" : " open"}>\n<summary><b>${no ? "NOT READ" : STAMP[state]}</b> ${plain(file)}</summary>\n\n${no ? plain(no) : words}\n\n</details>\n\n`;
  if (left || Buffer.byteLength(page) + Buffer.byteLength(part) > LIMIT) left++; else page += part;
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, page + foot()); else console.log(page + foot());
const json = join(folder, "kill-sheet.json");
writeFileSync(json, `${JSON.stringify({ state: worst || null, files: all.map(({ words, ...r }) => r) }, null, 2)}\n`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `state=${worst}\njson=${json}\nfolder=${folder}\n`);
for (const r of all) if (r.error) error(`${r.file}: ${r.error}`); else if (gate.includes(r.state)) error(`${r.file}: ${STAMP[r.state]}. ${r.state === "not-counted" ? "Say how many versions you tried, such as tries: 100." : r.why}`);
process.exitCode = all.some((r) => r.error || gate.includes(r.state)) ? 1 : 0;
