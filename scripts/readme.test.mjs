// Checks the links, the counts and the front page of this repository. Run it after any README change and before each
// release: node --test scripts/readme.test.mjs. Node 20+, no dependencies, no network: a link to another site is
// checked for its form only. overlap/test.mjs checks the overlap numbers.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const walk = (dir) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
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

test("script counts match the folders", () => {
  const scripts = FILES.filter((f) => f.endsWith(".pine"));
  const indicators = scripts.filter((f) => f.startsWith("indicators"));
  const strategies = scripts.filter((f) => f.startsWith("strategies"));
  const mit = indicators.filter((f) => f.endsWith("-mit.pine"));
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const [n, m, s] = [indicators.length, indicators.length - mit.length, strategies.length];
  for (const said of [`${n} indicators by [ProEA]`, `${m} under MPL-2.0, ${mit.length} complete desks under MIT`, `[${n} indicators](#indicators)`, `[${s} strategies](#strategies)`,
    `badge/indicators-${n}-`, `badge/strategies-${s}-`, `the ${words[s]} strategies`]) assert.ok(README.includes(said), `README.md should say: ${said}`);
  assert.ok(PAID.includes(`${n} indicators and ${s} strategies`));
  const agents = read("AGENTS.md").replace(/\s+/g, " ");
  for (const said of [`${n} indicators (${m} under MPL-2.0, ${mit.length} complete desks under MIT), ${words[s]} MIT strategies`, `Every Pine script (${scripts.length} files)`])
    assert.ok(agents.includes(said), `AGENTS.md should say: ${said}`);
  assert.match(read("strategies/README.md"), new RegExp(`^${words[s][0].toUpperCase()}${words[s].slice(1)} Pine Script v6 strategies`, "m"));
  // Every script has its row, on the front page and in the strategies index.
  const page = (f) => (statSync(join(ROOT, dirname(f), "README.md"), { throwIfNoEntry: false }) && dirname(f).includes("/") ? `${dirname(f)}/README.md` : f);
  for (const f of scripts) assert.ok(README.includes(`| **[`) && README.includes(`](${page(f)})**`), `README.md has no row for ${f}`);
  for (const f of strategies) assert.ok(read("strategies/README.md").includes(`](${relative("strategies", page(f))})`), `strategies/README.md has no row for ${f}`);
});

test("both issue forms list every script", () => {
  const squash = (words) => words.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const form of ["bug_report.yml", "script_request.yml"]) {
    const options = [...read(`.github/ISSUE_TEMPLATE/${form}`).matchAll(/^ +- "(.+)"$/gm)].map((m) => m[1]);
    for (const f of FILES.filter((x) => x.endsWith(".pine"))) {
      // indicators/etf-levels/etf-levels.pine is "ETF Levels on Futures": every word of the file's name is in its option.
      const words = f.split("/").at(-1).replace(/(-mit)?\.pine$/, "").split("-");
      const found = options.some((o) => o.endsWith("(strategy)") === f.startsWith("strategies") && words.every((w) => squash(o).includes(w)));
      assert.ok(found, `${form} has no option for ${f}`);
    }
  }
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
    const file = target.endsWith(".pine") ? target : `${dirname(target)}/${dirname(target).split("/")[1]}.pine`;
    const alerts = (read(file).match(/^\s*alertcondition\(/gm) ?? []).length;
    const said = Number(/\b(\d+) alerts/.exec(row)?.[1] ?? 0);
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
