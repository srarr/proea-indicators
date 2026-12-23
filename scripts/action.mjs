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
import { asCurve } from "../kill-sheet/returns.mjs";
import { TRIES_FILE } from "../kill-sheet/tries.mjs";
import { catchWords, day, expectWords, killLines, lineWords, moneyWords, nowWords, paceWords, plural, versionsWords } from "../kill-sheet/words.mjs";

const CLI = fileURLToPath(new URL("../kill-sheet/cli.mjs", import.meta.url)), PAGE = "https://github.com/srarr/proea-indicators/blob/main/";
const STAMP = { alive: "ALIVE", "not-counted": "NOT COUNTED", doubt: "IN DOUBT", dead: "DEAD" }, WORSE = Object.keys(STAMP); // from the best to the worst
const FAILS = { never: [], dead: ["dead"], doubt: ["not-counted", "doubt", "dead"] }; // doubt stops on a missing count too: a gate that opens when nobody counts would be no gate
const TABLE = /\.(csv|tsv|txt|html?|xlsx)$/i, LIMIT = 1e6; // GitHub drops a summary of more than 1 MiB

/** One line without control characters: what may stand in the log. "##[" and a "::" at the start are commands there. */
const clean = (words) => String(words).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ").replace(/##\[/g, "## [").trim();
/** Text for the summary, in which every sign that Markdown or HTML knows is an entity, so it can only ever be read. GitHub still links an address whose @ is one, so a tag that shows nothing cuts it in two. */
const plain = (words) => clean(words).replace(/[!-&(-+\-.\/:-@[-`{-~]/g, (c) => `&#${c.charCodeAt()};${c === "@" ? "<wbr>" : ""}`);
const error = (words) => console.log(`::error title=Kill Sheet::${clean(words).replace(/%/g, "%25")}`);
const die = (words) => { error(words); process.exit(1); };
/** The engine's words name the options of the command line and the slider of the page. Here there are only lines of the workflow. A size is what fits, not an order to trade it. */
const asInput = (words) => words.replace(/--(max-loss|tries) (?=\d)/g, "$1: ").replace(/--(max-loss|tries)\b/g, "$1").replace(/\b(t)ake that off with the cost slider|\bDo that with the cost slider/, (_, t) => `${t ? "g" : "G"}ive a file with the net result`);
/** A path as Node reads it on each computer, and always the same one for the same file: ./a.csv is a.csv. */
const slashes = (p) => (process.platform === "win32" ? p.replaceAll("\\", "/") : p).replace(/^(?:\.\/+)+(?=.)/, "");
/** A path that no program can take for an option, or for one of the command line's own words, such as "example". */
const safe = (p) => (isAbsolute(p) ? p : `./${p}`);

/** One of a few words, or a sentence that names them. */
const input = (name) => (process.env[`INPUT_${name}`] ?? "").trim(), choice = (name, words, said) => { const w = input(name).toLowerCase() || words[0]; return words.includes(w) ? w : die(said); };
const tries = slashes(input("TRIES")), most = input("MAX_LOSS"), gate = FAILS[choice("FAIL_ON", Object.keys(FAILS), "fail-on is never, dead or doubt.")], [card, report] = ["card", "report"].map((k) => choice(k.toUpperCase(), ["false", "true"], `${k} is true or false.`) === "true");
if (/^[-+\d.,\s]+$/.test(tries) && !/^[1-9]\d{0,14}$/.test(tries)) die("tries is a whole number from 1 in digits only, such as 1000, or the CSV that counts them.");
const counts = /^\d+$/.test(tries) ? null : tries || (existsSync(TRIES_FILE) ? TRIES_FILE : null); // the CSV that counts them

/** The files that one line names. A path that is there is taken as it stands, so a name may hold any sign. In a pattern, * and ? stay inside a folder and ** goes through all of them. */
function files(line) {
  if (existsSync(line) || !/[*?]/.test(line)) return [line];
  const found = new Set(), step = (dir, [part, ...rest]) => {
    if (rest.length && !/[*?]/.test(part)) return step(`${dir}${part}/`, rest);
    let list = []; try { list = readdirSync(dir || ".", { withFileTypes: true }); } catch {}
    if (part === "**") { step(dir, rest); for (const e of list) if (e.isDirectory() && ![".git", "node_modules"].includes(e.name)) step(`${dir}${e.name}/`, [part, ...rest]); return; }
    const like = new RegExp(`^${part.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, "[^]*").replace(/\?/g, "[^]")}$`);
    for (const e of list) if (like.test(e.name)) { if (rest.length) { if (e.isDirectory()) step(`${dir}${e.name}/`, rest); } else if ((e.isFile() || e.isSymbolicLink()) && TABLE.test(e.name) && e.name !== TRIES_FILE && `${dir}${e.name}` !== counts) found.add(`${dir}${e.name}`); }
  };
  step("", line.replace(/(^|\/)\*\*$/, "$&/*").split("/"));
  return found.size ? [...found].sort() : [line];
}
/** Why a file is not opened, or null. A link in a pull request may lead anywhere on the runner, so the file at its end has to be a table too. */
function refuse(file) {
  let at; try { at = statSync(file, { throwIfNoEntry: false }); } catch (e) { return `${file} can't be read (${e.code}).`; }
  if (!at) return /[*?]/.test(file) ? `No table matches ${file}.` : `There is no file ${file}.${file.includes("\\") ? " Write the folders with /, as in exports/breakout.csv." : ""}`;
  if (at.isDirectory()) return `${file} is a folder. Write ${file.replace(/\/$/, "")}/*.csv to take every CSV in it.`;
  return TABLE.test(file) && TABLE.test(realpathSync(file)) ? null : `${file} is not opened: only .csv, .tsv, .txt, .htm, .html and .xlsx files are.`;
}

/** Whether a file holds returns, an equity, prices or a profit for each day, and not a list of trades. A curve needs its market's prices beside it and is counted in months: the command line and the page do that, and this sheet's words are for trades. */
async function curved(bytes) {
  let is = false; const ask = (q) => { try { is ||= !!asCurve(q)?.curve; } catch { is = true; } return null; };
  try { await readBytes(bytes, ask); } catch {} // what else is wrong with the file, the command line says
  return is;
}
const CURVE = "This looks like returns, a profit for each day, an equity curve or prices, not a list of closed trades, and the action judges only those. The page and the command line read returns and equity curves too.";

const folder = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), "kill-sheet-"));
async function judge(file, i) {
  const no = refuse(file);
  if (no) return { file, error: no };
  if (await curved(readFileSync(file))) return { file, error: CURVE };
  const to = (end) => join(folder, `${i + 1}-${basename(file).replace(TABLE, "").replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 60)}.${end}`), more = { ...(card ? { card: to("svg") } : {}), ...(report ? { report: to("html") } : {}) };
  const args = [CLI, safe(file), "--json", ...(counts ? ["--tries-from", safe(counts)] : tries ? ["--tries", tries] : []), ...(most ? ["--max-loss", most] : []), ...(card ? ["--card", more.card] : []), ...(report ? ["--html", more.report] : [])];
  // KILL_SHEET_AGENT: an error then repeats no line of the file
  const run = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 2 ** 27, env: { ...process.env, KILL_SHEET_AGENT: "1" } });
  if (run.status !== 0) return { file, error: !run.stderr || /\n\s+at /.test(run.stderr) ? "This could not be read. Is it a list of closed trades with a profit column?" : asInput(run.stderr.split("\n")[0]) };
  // `alive` in the engine's numbers means that it made a profit. Beside a state of DEAD that would only be read wrong
  const { alive, ...said } = JSON.parse(run.stdout), asked = { tries: said.asked.tries, ideas: said.asked.ideas };
  const s = killSheet(await readBytes(readFileSync(file), asCurve), asked), state = said.counted || said.state !== "alive" ? said.state : "not-counted";
  return { ...said, file, state, countedIn: counts, ...more, words: sheet(s, said, state, asked) };
}

/** What to expect from the next trade, beside what the backtest made on one. */
function expect(s, line, asked, counted) {
  const was = `The backtest made ${paceWords(s, s.compounding ? Math.expm1(s.luck.mean) : s.luck.mean)} a trade`;
  if (s.luck.p === null) return "No number. The file holds too little to say.";
  if (!counted) return `No number before the versions are counted. ${was}, and the more you tried, the less of it is left.`;
  if (!line) return `Nothing is left after ${versionsWords(asked.tries, asked.ideas)}. ${was}.`;
  return expectWords(s, line) ?? `About ${paceWords(s, line.pace)} a trade, as in the backtest: ${asked.tries > 1 ? "your search takes almost nothing off" : "one version leaves nothing to take off"}. Give or take ${paceWords(s, line.give)}.`;
}
/** What each verdict gets wrong, as kill-sheet/README.md measured it. */
const WRONG = {
  alive: "ALIVE means that this file didn't kill it, and nothing more. In our tests strategies with no edge at all still read ALIVE about 5 times in 100, up to 11 in 100 as the best of 100 settings, and up to 26 in 100 when they win often and lose big. When a file has no prices, holds options or has each stock only once, luck that only bought in a rising market read ALIVE about 36 times in 100, and up to 52 when it was nearly always in the market.",
  "not-counted": "Without the count this is no verdict. The more versions you tried, the more of this result is luck.",
  doubt: "IN DOUBT means that this file can't tell. Real edges end here, and lucky ones too.",
  dead: "DEAD means not proven. It doesn't mean worthless: in our tests a real edge, kept as the best of 100 unrelated versions, read DEAD more than half of the time.",
  loss: "DEAD means here that the file shows no profit. Other years can differ, but this file can't show it.",
};
const UNCOUNTED = "Say how many versions you tried, such as tries: 100.";
/** One sheet in Markdown, for a narrow screen: short paragraphs and lists, no table. */
function sheet(s, said, state, asked) {
  // `open`: nobody counted, and the count can still change this. It can't when the file shows no profit, or holds too little to test
  const v = vitals(s, asked), many = versionsWords(asked.tries, asked.ideas), open = !said.counted && s.tries, one = open ? ", if this was the only version" : "", [head, ...rule] = lineWords(s).split(": "), list = (all) => all.filter(Boolean).map((w) => `- ${plain(w)}`).join("\n");
  const ask = "How many versions did you try? Write it in the workflow, such as `tries: 100`, and count the ones you threw away too.", why = said.why, gift = s.market?.gift ?? 0, helped = Math.abs(gift) > 0.03 * Math.abs(s.net) ? ` ${moneyWords(gift, s.currency, true)} of the result is the market's own move.` : "";
  const about = list([...s.warnings.map(asInput), s.unseen ? `The file marks ${plural(s.unseen, "trade")} as out of sample. This sheet judges all of its trades together.` : null]);
  return [
    state === "not-counted" ? `**NOT COUNTED.** ${ask} If this was the only one: ${plain(why.replace(/^L/, "l"))}` : `**${STAMP[state]}${open ? ", NOT COUNTED" : ""}.** ${plain(why)}${open ? ` That is as your only version, and more versions make it worse. ${ask}` : ""}`,
    `${plain(`${plural(s.trades, "trade")}, ${moneyWords(s.net, s.currency, true)}${s.first && s.last ? `, ${day(s.first)} to ${day(s.last)}` : ""}.`)}${counts ? ` Counted in ${plain(counts)}: ${many}.` : ""}`,
    ...(s.alive ? [ // a file that shows no profit has nothing to expect, to kill or to size
      `**What to expect from a trade now.** ${plain(`${expect(s, s.line, asked, said.counted)}${helped}`)}`,
      `**What kills it**\n\n${list(killLines(s))}`,
      `**${head}${one}.** ${plain(rule.join(": ").replace(/^./, (c) => c.toUpperCase()))}`,
      said.maxLoss ? `**Size${one}.** ${plain(`The most you can lose: ${said.maxLoss.unit === "money" ? moneyWords(said.maxLoss.most, s.currency) : `${most} of the account`}. ${asInput(said.maxLoss.say)}`)}` : null,
    ] : []),
    `**What to do now.** ${plain(state === "not-counted" ? "Count the versions first. Until then, don't trade it because of this file." : nowWords(v))}`,
    about ? `**About the file**\n\n${about}` : null,
    `**How this can be wrong**\n\n${list([WRONG[s.alive ? state : "loss"], said.counted && s.tries ? `It believes your count, ${many}${asked.ideas > 1 ? ". If you tried more" : `${asked.tries > 1 ? " of one idea" : ""}. If you tried more, or other ideas too`}, it is worse than this.` : null, s.line ? catchWords(s, s.line) : null, "It reads closed trades only. A script that repaints or looks ahead, a loss that hasn't happened yet and a market that changes are not in the file."])}`,
  ].filter(Boolean).join("\n\n");
}

const named = [...new Set(input("FILE").split(/\r?\n/).map((l) => slashes(l.trim())).filter(Boolean).flatMap(files))];
if (!named.length) die("file is empty. Give the list of trades, such as file: exports/breakout.csv.");
const lost = counts && refuse(counts);
if (lost) die(`${lost.replace(/ Write .+\/\*\.csv .+/, "")} tries is a whole number from 1, or the CSV that counts them.`);
const all = [];
for (const [i, file] of named.entries()) {
  try { all.push(await judge(file, i)); } catch (e) { all.push({ file, error: `This could not be read (${e.code ?? e.name}).` }); }
  const r = all.at(-1);
  console.log(clean(`${r.error ? "NOT READ" : STAMP[r.state]}  ${file}  ${r.error ?? (r.state === "not-counted" ? UNCOUNTED : r.why)}`));
}
const worst = WORSE.findLast((k) => all.some((r) => r.state === k)) ?? "";
let page = `## Kill Sheet\n\n${all.length > 1 ? `${plural(all.length, "file")}.${worst ? ` Worst verdict: ${STAMP[worst]}.` : ""} Open one to read its sheet.\n\n` : ""}`, left = 0;
const foot = () => `${left ? `Left out, because GitHub shows no more than 1 MiB: ${plural(left, "sheet")}. The numbers are in the JSON file.\n\n` : ""}[How it counts, and where it stops](${PAGE}kill-sheet/README.md). This is a test of a file, not financial advice.\n`;
for (const { file, state, error: no, words } of all) {
  const part = `<details${all.length > 1 ? "" : " open"}>\n<summary><b>${no ? "NOT READ" : STAMP[state]}</b> ${plain(file)}</summary>\n\n${no ? plain(no) : words}\n\n</details>\n\n`;
  if (Buffer.byteLength(page) + Buffer.byteLength(part) > LIMIT) left++; else page += part;
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, page + foot()); else console.log(page + foot());
const json = join(folder, "kill-sheet.json");
writeFileSync(json, `${JSON.stringify({ state: worst || null, files: all.map(({ words, ...r }) => r) }, null, 2)}\n`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `state=${worst}\njson=${json}\nfolder=${folder}\n`);
for (const r of all) if (r.error) error(r.error.includes(r.file) ? r.error : `${r.file}: ${r.error}`); else if (gate.includes(r.state)) error(`${r.file}: ${STAMP[r.state]}. ${r.state === "not-counted" ? UNCOUNTED : r.why}`);
process.exitCode = all.some((r) => r.error || gate.includes(r.state)) ? 1 : 0;
