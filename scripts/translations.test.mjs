// The short front pages in docs/readme/ say the same numbers and the same commands as README.md, which other tests hold
// to the studies. Run: node --test scripts/translations.test.mjs. Node 20+, no dependencies, no network.
// After a change to README.md's Kill Sheet part, change every language with it: this test names the page and the number.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const ROOT = new URL("../", import.meta.url), read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const README = read("README.md"), PAGES = readdirSync(new URL("docs/readme/", ROOT)).filter((f) => f.endsWith(".md"));
/** What a reader sees: no link targets, no alt text, no code. */
const seen = (md) => md.replace(/```[\s\S]*?```/g, " ").replace(/<[^>]+>/g, " ").replace(/\]\([^)]*\)/g, "] ").replace(/`[^`]*`/g, " ");
const numbers = (md) => new Set(seen(md).match(/\d[\d,]*(?:\.\d+)?/g)?.map((n) => n.replace(/,$/, "")) ?? []);
const code = (md) => [...md.matchAll(/`([^`\n]*(?:npx|claude mcp|trades\.csv --tries)[^`\n]*)`/g)].map((m) => m[1]);
const block = (md) => /```bash\n([\s\S]*?)```/.exec(md)[1].split("\n").map((l) => l.replace(/\s+#.*$/, "")).join("\n");

test("README.md links to every language, and every language to the others", () => {
  assert.ok(PAGES.length >= 7);
  for (const f of PAGES) {
    assert.ok(README.includes(`](docs/readme/${f})`), `README.md has no link to ${f}`);
    const page = read(`docs/readme/${f}`); assert.ok(page.includes("[English](../../README.md)"), f);
    for (const other of PAGES.filter((o) => o !== f)) assert.ok(page.includes(`](${other})`), `${f} has no link to ${other}`);
  }
});

test("each language has the numbers and the commands of README.md, and no others", () => {
  const known = numbers(README), alt = /kill-sheet-light\.svg" width="100%" alt="([^"]+)"/.exec(README)[1];
  const front = README.slice(0, README.indexOf("## Did an AI")), needed = ["41,804", "249", "71", "16,418", "100", "168", "21", "61", "115", "3.95", "1.22", "0.24", ...["indicators", "strategies"].map((w) => new RegExp(`\\[(\\d+) ${w}\\]`).exec(README)[1])];
  for (const f of PAGES) {
    const page = read(`docs/readme/${f}`), own = numbers(page);
    assert.deepEqual([...own].filter((n) => !known.has(n)), [], `${f}: numbers that README.md doesn't have`);
    assert.deepEqual(needed.filter((n) => !own.has(n)), [], `${f}: numbers that are missing`);
    assert.deepEqual(code(page), code(front), `${f}: commands`); assert.equal(block(page), block(README), `${f}: the count`);
    assert.ok(page.includes(alt), `${f}: the picture's description`);
    for (const word of ["ALIVE", "IN DOUBT", "DEAD", "Kill it for me", "Download raw file"]) assert.ok(page.includes(word), `${f}: ${word}`);
  }
});
