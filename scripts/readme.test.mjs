// Checks the links, the counts and the front page of this repository. Run it after any README change and before each
// release: node --test scripts/readme.test.mjs. Node 20+, no dependencies, no network: a link to another site is
// checked for its form only. overlap/test.mjs checks the overlap numbers.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
  const mql5 = read("mql5/README.md");
  for (const [, name] of read("mql5/SafePreTradeCheck.mqh").matchAll(/^\w+ (ProEA_\w+)\(/gm)) if (!mql5.includes(`| \`${name}(`)) wrong.push(`mql5/README.md has no row for ${name}`);
  assert.deepEqual(wrong, []);
});

const FORMS = ".github/ISSUE_TEMPLATE/";
const options = (form) => [...read(FORMS + form).matchAll(/^ +- "(.+)"$/gm)].map((m) => m[1]);

test("both issue forms list every script", () => {
  const squash = (words) => words.toLowerCase().replace(/[^a-z0-9]/g, ""), missing = [];
  for (const form of ["bug_report.yml", "script_request.yml"]) {
    for (const f of SCRIPTS) {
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

test("every link to an issue form opens one that exists", () => {
  const wrong = [];
  for (const f of FILES.filter((x) => /\.(md|yml|html|mjs)$/.test(x)))
    for (const [, form] of read(f).matchAll(/issues\/new\?template=([\w.-]+)/g)) if (!existsSync(join(ROOT, FORMS, form))) wrong.push(`${f}: ${form}`);
  assert.deepEqual(wrong, []);
});

test("the recipes, the security page and the roadmap name files that exist", () => {
  const wrong = [];
  for (const page of [".github/CONTRIBUTING.md", ".github/SECURITY.md", "ROADMAP.md"])
    for (const [path] of read(page).replace(/https?:\/\/[^\s)"]+|\]\([^)]*\)/g, "").matchAll(/(?:[\w.-]+\/)+[\w.-]+\.(?:mjs|md|yml|pine|mqh|html|json)\b/g))
      if (!existsSync(join(ROOT, path))) wrong.push(`${page}: ${path}`);
  assert.deepEqual(wrong, []);
  // What recipe 1 tells a reader to look for.
  const reader = read("kill-sheet/reader.mjs");
  for (const name of [/^const PNL = /m, /^const RANK = /m, /^export (?:async )?function parseTrades\(/m, /^ +const at = \{/m]) assert.match(reader, name);
  assert.match(read("kill-sheet/test.mjs"), /\bpnl = \(text\) =>/);
});

test("a good first job names its files and its proof, and the scripts without a picture are the ones that have none", () => {
  const jobs = read("ROADMAP.md").split("\n## Good first job")[1].split("\n## ")[0].split("\n### ").slice(1);
  assert.ok(jobs.length > 0);
  for (const job of jobs) for (const part of [/^- \*\*Files:\*\* .*`/m, /^- \*\*Done when:\*\*[^]*(?:`node |picture)/m]) assert.match(job, part);
  const said = [.../\*\*Still without one:\*\*([^]*?)\.\n/.exec(jobs.join("\n"))[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const none = SCRIPTS.filter((f) => !/<img |!\[/.test(read(pageOf(f)))).map((f) => basename(f, ".pine"));
  assert.deepEqual([...none.filter((f) => !said.includes(f)).map((f) => `${f} has no picture: add it to the list in ROADMAP.md`),
    ...said.filter((f) => !none.includes(f)).map((f) => `${f} has a picture now: take it out of the list in ROADMAP.md`)], []);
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
  assert.ok(README.includes(`The ${block.length} lines near the top of this page`));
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
