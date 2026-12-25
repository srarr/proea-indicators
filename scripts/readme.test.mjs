// Checks the links, the counts and the front page of this repository. Run it after any README change and before each
// release: node --test scripts/readme.test.mjs. Node 20+, no dependencies, no network: a link to another site is
// checked for its form only. overlap/test.mjs checks the overlap numbers.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const walk = (dir) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name).replaceAll("\\", "/"); // Windows
    if (e.isDirectory()) return [".git", "node_modules"].includes(e.name) ? [] : walk(path);
    return [path];
  });
const FILES = walk(".");
const PAGES = FILES.filter((f) => f.endsWith(".md"));
const README = read("README.md"), PAID = read("docs/free-or-paid.md");

/** A page without its fenced code, where a link is only text. */
const prose = (md) => md.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, "");
/** Every link target of a page: [text](target), [ref]: target, href, src and srcset. */
const targets = (md) => {
  const text = prose(md);
  return [
    ...[...text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/^\[[^\]]+\]:\s+(\S+)/gm)].map((m) => m[1]),
    ...[...text.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)].map((m) => m[1]),
  ];
};
/** The anchors GitHub makes from a page's headings. */
const anchors = (md) => {
  const seen = new Map();
  return new Set(
    [...prose(md).matchAll(/^#{1,6} +(.+?) *#*$/gm)].map(([, heading]) => {
      const words = heading.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/[`*]/g, "");
      const slug = words.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, "").replace(/ /g, "-");
      const n = seen.get(slug) ?? 0;
      seen.set(slug, n + 1);
      return n ? `${slug}-${n}` : slug;
    }),
  );
};
const OWN = "https://github.com/srarr/proea-indicators/blob/main/";

test("every link to a file or a heading of this repository resolves", (t) => {
  const broken = [];
  let checked = 0;
  for (const page of PAGES) {
    for (const target of targets(read(page))) {
      const own = target.startsWith(OWN);
      if (!own && /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      checked++;
      const [path, anchor] = decodeURI(own ? target.slice(OWN.length) : target).split("#");
      const file = path ? normalize(own ? path : join(dirname(page), path)) : page;
      if (file.startsWith("..") || !existsSync(join(ROOT, file))) broken.push(`${page}: ${target}`);
      else if (anchor && !(file.endsWith(".md") && anchors(read(file)).has(anchor))) broken.push(`${page}: no heading for ${target}`);
    }
  }
  t.diagnostic(`${checked} links in ${PAGES.length} pages`);
  assert.ok(checked > 200);
  assert.deepEqual(broken, []);
});

test("links to this repository use /blob/main/, and every proea.app link says where it came from", () => {
  const wrong = [];
  for (const page of PAGES) {
    const text = read(page);
    if (/github\.com\/srarr\/[^/\s]+\/tree\//.test(text)) wrong.push(`${page}: a /tree/ link`);
    for (const target of targets(text).filter((x) => /^https?:\/\/(www\.)?proea\.app/.test(x))) {
      const url = new URL(target);
      const medium = page === "README.md" ? "readme" : page.startsWith("skills") ? "skill" : "docs";
      const q = url.searchParams;
      if (q.get("utm_source") !== "github" || q.get("utm_medium") !== medium || q.get("utm_campaign") !== "proea_indicators"
        || !/^[a-z0-9_-]{1,40}$/.test(q.get("utm_content") ?? "")
        || [...q.keys()].some((k) => !["utm_source", "utm_medium", "utm_campaign", "utm_content", "preset"].includes(k))) wrong.push(`${page}: ${target}`);
    }
  }
  assert.deepEqual(wrong, []);
});

/** The page of a script: its folder's README.md, or for a script without a folder the .md beside it. */
const pageOf = (f) => (/^[^/]+\/[^/]+$/.test(f) ? f.replace(/\.pine$/, ".md") : `${dirname(f)}/README.md`);
const SCRIPTS = FILES.filter((f) => f.endsWith(".pine"));

test("script counts match the folders", () => {
  const indicators = SCRIPTS.filter((f) => f.startsWith("indicators")), strategies = SCRIPTS.filter((f) => f.startsWith("strategies"));
  const mit = indicators.filter((f) => f.endsWith("-mit.pine"));
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const [n, m, s] = [indicators.length, indicators.length - mit.length, strategies.length], cap = (w) => w[0].toUpperCase() + w.slice(1);
  const SAID = {
    "README.md": [`${n} indicators by [ProEA]`, `${m} under MPL-2.0, ${mit.length} complete desks under MIT`, `[${n} indicators](#indicators)`, `[${s} strategies](#strategies)`,
      `badge/indicators-${n}-`, `badge/strategies-${s}-`, `alt="${n} indicators"`, `alt="${s} strategies"`, `the ${words[s]} strategies`],
    "docs/free-or-paid.md": [`${n} indicators and ${s} strategies`],
    "AGENTS.md": [`${n} indicators (${m} under MPL-2.0, ${mit.length} complete desks under MIT), ${words[s]} MIT strategies`, `Every Pine script (${SCRIPTS.length} files)`],
    "strategies/README.md": [`${cap(words[s])} Pine Script v6 strategies`],
    "strategies/bot-stack/README.md": [`${n} indicators with their Pine v6 source`],
  };
  // All of them at once: whoever adds a script reads here every place that still has the old number.
  const stale = Object.entries(SAID).flatMap(([page, all]) => { const text = read(page).replace(/\s+/g, " "); return all.filter((said) => !text.includes(said)).map((said) => `${page} should say: ${said}`); });
  // A count in words stands in more than one sentence of a page. "six more" is all but the one that says it.
  for (const page of Object.keys(SAID))
    for (const [said, word, more] of read(page).replace(/\s+/g, " ").matchAll(/\b(five|six|seven|eight|nine|ten|eleven|twelve)( more)?(?: (?:free|MIT|Pine Script v6))* strategies\b/gi))
      if (word.toLowerCase() !== words[more ? s - 1 : s]) stale.push(`${page} says "${said}": the word is ${words[more ? s - 1 : s]} now`);
  // The title may say any of these numbers, or none. A number it says is the folders' own.
  const title = README.split("\n").find((l) => l.startsWith("# ")), count = { indicators: n, strategies: s, scripts: SCRIPTS.length };
  for (const [, number, of] of title.matchAll(/(\d+) (?:[\w-]+ )*?(indicators|strategies|scripts)\b/gi))
    if (Number(number) !== count[of.toLowerCase()]) stale.push(`README.md's title should say: ${count[of.toLowerCase()]} ${of}, not ${number}`);
  assert.deepEqual(stale, []);
});

test("every script has a page, and a row on the front page and in the strategies index", () => {
  const index = read("strategies/README.md"), wrong = [];
  for (const f of SCRIPTS) {
    // The row of a script without a folder may open its page or its source.
    const rows = [...new Set([pageOf(f), pageOf(f).endsWith("/README.md") ? pageOf(f) : f])];
    if (!existsSync(join(ROOT, pageOf(f)))) wrong.push(`${pageOf(f)} is missing`);
    else if (!read(pageOf(f)).includes(`](${basename(f)})`)) wrong.push(`${pageOf(f)} doesn't link ${basename(f)}`);
    if (!rows.some((r) => new RegExp(`^\\| \\*\\*\\[[^\\]]+\\]\\(${r.replace(/[.]/g, "\\.")}\\)\\*\\*`, "m").test(README))) wrong.push(`README.md has no row for ${f}`);
    if (f.startsWith("strategies") && !rows.some((r) => index.includes(`](${r.slice("strategies/".length)})`))) wrong.push(`strategies/README.md has no row for ${f}`);
  }
  assert.deepEqual(wrong, []);
});

test("the page of a script without a folder has the settings, the defaults and the alerts of its code", () => {
  const wrong = [], alone = SCRIPTS.filter((f) => !pageOf(f).endsWith("/README.md"));
  assert.ok(alone.length >= 3);
  for (const f of alone) {
    const code = read(f), text = read(pageOf(f)), flat = text.replace(/\s+/g, " ");
    const inputs = [...code.matchAll(/= input(?:\.\w+)?\(("[^"]*"|[^,]+), "([^"]*)"/g)].map(([, value, name]) => [name.trim(), value.replace(/^"|"$/g, "")]);
    const word = (v) => ({ true: "on", false: "off", "": "blank" })[v] ?? v;
    const rows = text.split("## Settings")[1].split("\n## ")[0].split("\n").filter((l) => l.startsWith("| ")).slice(1).map((l) => l.split("|").slice(1, 3).map((x) => x.trim()));
    for (const [name, value] of rows) if (!inputs.some(([n, v]) => n === name && word(v) === value)) wrong.push(`${pageOf(f)}: no setting "${name}" with the default ${value}`);
    const all = /The script has (\d+) settings in all/.exec(flat)?.[1] ?? rows.length;
    if (Number(all) !== inputs.length) wrong.push(`${pageOf(f)} says ${all} settings, the code has ${inputs.length}`);
    for (const [, name] of code.matchAll(/^\s*alertcondition\([^"]*"([^"]+)"/gm)) if (!flat.includes(name)) wrong.push(`${pageOf(f)} doesn't name the alert ${name}`);
  }
  assert.deepEqual(wrong, []);
});

test("the MQL5 page has a row for each function, with its arguments in order, and names no other", () => {
  const page = read("mql5/README.md");
  const real = [...read("mql5/SafePreTradeCheck.mqh").matchAll(/^\w+ (ProEA_\w+)\(([^)]*)\)/gm)].map(([, name, list]) => `${name}(${list.split(",").map((x) => x.trim().replace(/^.*[\s&]/, "")).join(", ")})`);
  assert.ok(real.length >= 6);
  assert.deepEqual([...page.matchAll(/^\| `(ProEA_[^`]+)` \|/gm)].map((m) => m[1]).sort(), real.sort());
  assert.deepEqual([...page.matchAll(/ProEA_\w+/g)].map((m) => m[0]).filter((name) => !real.some((f) => f.startsWith(`${name}(`))), []);
});

const FORMS = ".github/ISSUE_TEMPLATE/";
const options = (form) => [...read(FORMS + form).matchAll(/^ +- "(.+)"$/gm)].map((m) => m[1]);

test("the issue forms list every script they are for", () => {
  const squash = (words) => words.toLowerCase().replace(/[^a-z0-9]/g, ""), missing = [];
  for (const form of ["bug_report.yml", "script_request.yml", "strategy_webhook.yml"]) {
    for (const f of SCRIPTS.filter((x) => form !== "strategy_webhook.yml" || x.startsWith("strategies"))) {
      // indicators/etf-levels/etf-levels.pine is "ETF Levels on Futures": every word of the file's name is in its option.
      const words = f.split("/").at(-1).replace(/(-mit)?\.pine$/, "").split("-");
      const found = options(form).some((o) => o.endsWith("(strategy)") === f.startsWith("strategies") && words.every((w) => squash(o).includes(w)));
      if (!found) missing.push(`${form} has no option for ${f}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("the bug form names every other part too, and asks for a candle only where there is a chart", () => {
  // Folders that are no part of their own: the scripts have an option each, and nobody runs the rest.
  const NOT = new Set(["indicators", "strategies", "scripts", "assets"]);
  const parts = [...new Set(FILES.map((f) => f.split("/")).filter((p) => p.length > 1 && !p[0].startsWith(".") && !NOT.has(p[0])).map((p) => p[0]))];
  assert.ok(parts.length >= 8);
  assert.deepEqual(parts.filter((p) => !options("bug_report.yml").some((o) => o.endsWith(`(${p}/)`))), []);
  const fields = (form) => new Map(read(FORMS + form).split(/^  - type: /m).slice(1).map((b) => [/^    id: (\S+)/m.exec(b)?.[1], b]));
  const bug = fields("bug_report.yml"), file = fields("kill_sheet_file.yml"), must = (b) => /^      required: true/m.test(b);
  assert.ok(must(bug.get("script")) && must(bug.get("what")));
  for (const id of ["symbol", "timeframe", "when"]) assert.ok(!must(bug.get(id)) && bug.get(id).includes("only for a script on a chart"), id);
  for (const id of ["platform", "header", "rows", "right"]) assert.ok(must(file.get(id)), id);
  assert.match(read(`${FORMS}kill_sheet_file.yml`), /Don't attach your file\.[^]*your name, your account number and your real trades/);
});

test("every link to an issue form opens one that exists, and so does every link from a form to a page", () => {
  const wrong = [];
  for (const f of FILES.filter((x) => /\.(md|yml|html|mjs)$/.test(x)))
    for (const [, form] of read(f).matchAll(/issues\/new\?template=([\w.-]+)/g)) if (!existsSync(join(ROOT, FORMS, form))) wrong.push(`${f}: ${form}`);
  // and the other way: a form that sends somebody to a page of ours
  for (const f of FILES.filter((x) => x.startsWith(FORMS)))
    for (const [, path, anchor] of read(f).matchAll(/blob\/main\/([^)#\s]+)#?([^)\s]*)/g)) if (!existsSync(join(ROOT, path)) || (anchor && !anchors(read(path)).has(anchor))) wrong.push(`${f}: ${path}#${anchor}`);
  // An empty issue is switched off, so "open an issue" has to name the form.
  if (/^blank_issues_enabled: false/m.test(read(`${FORMS}config.yml`))) for (const page of ["ROADMAP.md", ".github/CONTRIBUTING.md"]) if (/proea-indicators\/issues\)|\/issues\/new\)/.test(read(page))) wrong.push(`${page} links to the issues without a form`);
  assert.deepEqual(wrong, []);
});

test("the recipes, the security page and the roadmap name files that exist", () => {
  const wrong = [];
  for (const page of [".github/CONTRIBUTING.md", ".github/SECURITY.md", "ROADMAP.md"])
    for (const [path] of read(page).replace(/https?:\/\/[^\s)"]+|\]\([^)]*\)/g, "").matchAll(/(?:[\w.-]+\/)+[\w.-]+\.(?:mjs|md|yml|pine|mqh|html|json)\b/g))
      if (!existsSync(join(ROOT, path))) wrong.push(`${page}: ${path}`);
  assert.deepEqual(wrong, []);
});

test("recipe 1 does what it says: its example fails today, and passes after the one change it names", async () => {
  const page = read(".github/CONTRIBUTING.md"), reader = read("kill-sheet/reader.mjs");
  const text = JSON.parse(/const text = (".*");/.exec(page)[1]), say = JSON.parse(/assert\.deepEqual\(pnl\(text\), (\[.*?\])\);/.exec(page)[1]);
  const word = /at the end of `PNL`, before its closing slash: `([^`]+)`/.exec(page)[1];
  const { parseTrades } = await import("../kill-sheet/reader.mjs");
  assert.throws(() => parseTrades(text), /No profit and loss column found/, "the reader knows the example of recipe 1 now, so the recipe needs another one");
  const taught = reader.replace(/^const PNL = \/(?:\\.|[^/\\])+/m, (pnl) => pnl + word);
  assert.notEqual(taught, reader);
  const set = (await import(`data:text/javascript,${encodeURIComponent(taught)}`)).parseTrades(text);
  assert.deepEqual(set.trades.map((t) => t.pnl), say);
  assert.deepEqual(set.warnings, []);
  assert.ok(set.trades.every((t) => t.exit !== null));
  // The other names it sends a reader to.
  for (const name of [/^const RANK = /m, /^export (?:async )?function parseTrades\(/m, /^ +const at = \{/m, /^ +const OUT = \[.*\], IN = \[/m]) assert.match(reader, name);
  const own = read("kill-sheet/test.mjs");
  assert.match(own, /\bpnl = \(text\) =>/);
  assert.match(own, /\bwarned = \(text\) =>/);
});

test("SECURITY.md says what the MCP server opens and what its errors repeat, and the server does that", async () => {
  const { call } = await import("../mcp/server.mjs"), says = read(".github/SECURITY.md").replace(/\s+/g, " "), folder = mkdtempSync(join(tmpdir(), "security page "));
  try {
    const answer = async (name) => { writeFileSync(join(folder, name), "my own words;and a number\n1;2\n"); return (await call("kill_sheet", { file: join(folder, name) })).content[0].text; };
    assert.equal(says.includes("It opens whatever file your agent names"), !/only .*\.csv/.test(await answer("notes.pem")), "SECURITY.md and the server disagree on which files are opened");
    assert.equal(says.includes("an error can quote the first row"), (await answer("notes.csv")).includes("my own words"), "SECURITY.md and the server disagree on what an error repeats");
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test("a good first job names its files and its proof, and the scripts without a picture are the ones that have none", () => {
  const jobs = read("ROADMAP.md").split("\n## Good first job")[1].split("\n## ")[0].split("\n### ").slice(1);
  assert.ok(jobs.length > 0);
  for (const job of jobs) for (const part of [/^- \*\*Files:\*\* .*`/m, /^- \*\*Done when:\*\*[^]*(?:`node |picture)/m]) assert.match(job, part);
  const said = [.../\*\*Still without one:\*\*([^]*?)\.\n/.exec(jobs.join("\n"))[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const none = SCRIPTS.filter((f) => !/<img |!\[/.test(read(pageOf(f)))).map((f) => basename(f, ".pine"));
  assert.deepEqual([...none.filter((f) => !said.includes(f)).map((f) => `${f} has no picture: add it to the list in ROADMAP.md`),
    ...said.filter((f) => !none.includes(f)).map((f) => `${f} has a picture now: take it out of the list in ROADMAP.md`)], []);
  // Each page that says nobody has seen its script is in the job that asks for it, and no other.
  const look = jobs.find((j) => j.startsWith("Look at one of our scripts")) ?? "", pages = [...look.matchAll(/`((?:indicators|strategies)\/[^`]+\.md)`/g)].map((m) => m[1]);
  assert.deepEqual(pages.sort(), SCRIPTS.map(pageOf).filter((f) => /\bnot yet (?:seen|looked at)\b[^.]*\blive chart\b/.test(read(f).replace(/\s*\n>? ?/g, " "))).sort());
});

test("every percentage in the roadmap is one that the Kill Sheet's page measured", () => {
  const measured = read("kill-sheet/README.md"), said = read("ROADMAP.md").match(/\d+(?:\.\d+)?%/g);
  assert.ok(said.length >= 4);
  assert.deepEqual(said.filter((x) => !new RegExp(`(?<![\\d.])${x.replace(".", "\\.")}`).test(measured)), []);
});

test("line counts of the free scripts in docs/free-or-paid.md are the files' own", () => {
  const start = PAID.indexOf("| Free script (lines) |");
  const rows = PAID.slice(start, PAID.indexOf("</details>", start)).split("\n").filter((l) => /^\| [^|]+ \([\d,]+\) \|/.test(l));
  assert.ok(rows.length >= 13);
  const lines = new Map(FILES.filter((f) => /^indicators\/.+\/.+\.pine$/.test(f)).map((f) => [read(f).split("\n").length - 1, f]));
  for (const row of rows) {
    const [, name, count] = /^\| (.+?) \(([\d,]+)\) \|/.exec(row);
    assert.ok(lines.has(Number(count.replace(",", ""))), `${name}: no script has ${count} lines`);
  }
});

test("alert counts on the front page are the scripts' own", () => {
  const rows = [...README.matchAll(/^\| \*\*\[[^\]]+\]\((indicators\/[^)]+)\)\*\*.*$/gm)];
  assert.ok(rows.length >= 19);
  for (const [row, target] of rows) {
    const file = SCRIPTS.find((f) => f === target || pageOf(f) === target);
    const alerts = (read(file).match(/^\s*alertcondition\(/gm) ?? []).length;
    const said = Number(/\b(\d+) alerts?\b/.exec(row)?.[1] ?? 0);
    // The ICT Levels Desk row only points at the row of ICT Killzones.
    if (said || !row.includes("the rules of ICT Killzones above")) assert.equal(said, alerts, file);
  }
});

test("the Federal Reserve bars agree with the walks as closely as overlap/README.md says", () => {
  const { stacks } = JSON.parse(read("overlap/matrix.json"));
  assert.match(read("overlap/README.md").replace(/\s+/g, " "), /every score of the Fed bars is within 0\.2 votes of the walks/);
  for (const s of stacks) assert.ok(Math.abs(s.votes - s.fed.votes) < 0.2, s.label);
});

test("the front page's code is the proof script, line for line", () => {
  const block = /```pine\n([\s\S]*?)\n```/.exec(README)[1].split("\n");
  const file = read("indicators/rsi-50-is-ema-27/rsi-50-is-ema-27.pine").trimEnd().split("\n");
  assert.deepEqual(block, [file[0], ...file.slice(file.findIndex((l) => l.startsWith("indicator(")))]);
  assert.ok(README.includes(`The ${block.length} lines further up this page`));
});

test("the front page opens with Ghost Days, the Kill Sheet comes second, and every language keeps that order", () => {
  const parts = (md) => [...prose(md).matchAll(/^##? +(.+)$/gm)].map((m) => m[1]);
  assert.match(README, /^# Ghost Days: /);
  for (const f of ["README.md", ...PAGES.filter((p) => p.startsWith("docs/readme/"))]) {
    const all = parts(read(f)), kill = all.findIndex((h) => h.startsWith("Kill Sheet"));
    assert.ok(all[0].startsWith("Ghost Days"), f); assert.ok(kill > 0, f);
    assert.equal(all.slice(1, kill).filter((h) => /AI|TradingView|repo/i.test(h)).length, 0, `${f}: something stands between the two`);
    // who came for the other tool finds it from the first screen
    const first = read(f).split(/^## /m)[0]; assert.match(first, /\[Kill Sheet\]\(#kill-sheet[^)]+\)/, f);
  }
});

test("one command stands right under the first picture, in every language, and it is one that the command has", () => {
  for (const f of ["README.md", ...PAGES.filter((p) => p.startsWith("docs/readme/"))]) {
    const under = read(f).split("</p>")[1], command = /^[^#]*?```bash\n(.+)\n```\n/.exec(under)?.[1]; // one line, so that GitHub's copy button gives something that runs
    assert.equal(command, "npx github:srarr/proea-indicators ghost-days", f); assert.ok(under.indexOf("```bash") < 400, `${f}: something stands between the picture and the command`);
  }
  assert.match(read("cli/main.mjs"), /first === "ghost-days"/);
});

test("the front page is no shop window: five links to our own site at most", () => {
  assert.deepEqual(targets(README).filter((x) => /^https?:\/\/(www\.)?proea\.app/.test(x)).slice(5), [], "put it on docs/guides.md, or on the page of the script it belongs to");
});

test("no price of ours stands above the pictures, and one line asks for a star", () => {
  const gallery = README.lastIndexOf('width="49%"');
  assert.ok(gallery > 0);
  // The Kill Sheet's example is money too: trades in dollars, none of them a price.
  assert.doesNotMatch(README.slice(0, gallery), /\$\d+(?:\.\d+)? once|\$(?:29|39|49|149)\b(?![,.]\d)|Complete Suite|Pine Pro Library/);
  assert.equal(README.match(/\ba star\b|⭐/gi).length, 1);
});

test("the risk line stands beside every mention of MTR", () => {
  const RISK = "Risk: High. Modelled max drawdown 73%, not live results.";
  for (const page of [README, PAID]) {
    const blocks = page.split(/\n(?:\n|(?=<details>))/);
    // The table's cell names the product; its risk line is the paragraph right under the table.
    blocks.forEach((b, i) => {
      if (/\bMTR\b/.test(prose(b))) assert.ok(b.includes(RISK) || blocks[i + 1]?.includes(`MTR FullSystemEA, the MT5 EA in the Complete Suite: ${RISK}`), b.slice(0, 120));
    });
    assert.equal(page.split(RISK).length - 1, 1);
  }
});

test("every program file says that it is MIT, and both licence files are there", () => {
  assert.deepEqual(FILES.filter((f) => f.endsWith(".mjs") && !/^\/\/ SPDX-License-Identifier: MIT$/m.test(read(f))), []);
  assert.match(read("LICENSE-MIT"), /MIT License/); assert.match(read("LICENSE"), /Mozilla Public License/);
});
