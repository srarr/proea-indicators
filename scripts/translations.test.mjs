// The short front pages in docs/readme/ say the same numbers and the same commands as README.md, which other tests hold
// to the studies. Run: node --test scripts/translations.test.mjs. Node 20+, no dependencies, no network.
// After a change to README.md's first part (Ghost Days) or its Kill Sheet part, change every language with it: this test names the page and the number.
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
const code = (md) => [...md.matchAll(/`([^`\n]*(?:npx|claude mcp|(?:trades|prices)\.csv --(?:tries|stop))[^`\n]*)`/g)].map((m) => m[1]);
const blocks = (md) => [...md.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1].split("\n").map((l) => l.replace(/\s+#.*$/, "")).join("\n"));

test("README.md links to every language, and every language to the others", () => {
  assert.ok(PAGES.length >= 7);
  for (const f of PAGES) {
    assert.ok(README.includes(`](docs/readme/${f})`), `README.md has no link to ${f}`);
    const page = read(`docs/readme/${f}`); assert.ok(page.includes("[English](../../README.md)"), f);
    for (const other of PAGES.filter((o) => o !== f)) assert.ok(page.includes(`](${other})`), `${f} has no link to ${other}`);
  }
});

test("no paragraph is left in English", () => {
  // the words of a paragraph that a reader sees; a line with eight English words in a row is one that nobody translated
  const plain = /(?:\b(?:the|and|that|with|your|from|this|which|before|after|comes|first|every|not|more|than|for|you|are|is|it|of|to|in|on|a)\b\W+(?:\w+\W+){0,2}){5,}/i;
  assert.match(seen(README.split("\n").find((l) => l.startsWith("**The textbook says"))), plain);
  for (const f of PAGES) for (const line of read(`docs/readme/${f}`).split("\n")) if (!/^\s*<|^npx/.test(line)) assert.doesNotMatch(seen(line), plain, `${f}: ${line.slice(0, 80)}`);
});

test("each language has the numbers and the commands of README.md, and no others", () => {
  // the pictures' descriptions hold numbers too, and ghost-days/docs.test.mjs holds them to the study
  const alts = ["kill-sheet-light.svg", "ghost-days-drag-light.webp", "ghost-days-light.svg"].map((f) => new RegExp(`${f.replace(".", "\\.")}" width="100%" alt="([^"]+)"`).exec(README)[1]);
  const known = numbers(`${README} ${[...README.matchAll(/ alt="([^"]+)"/g)].map((m) => m[1]).join(" ")}`);
  const front = README.slice(0, README.indexOf("## Did an AI")), needed = ["33", "18", "10", "38", "24", "7", "64", "2.9", "0.9", "1.7", "15.1", "15.2", "10.6", "41,804", "249", "71", "16,418", "100", "168", "21", "61", "115", "3.95", "1.22", "0.24", ...["indicators", "strategies"].map((w) => new RegExp(`\\[(\\d+) ${w}\\]`).exec(README)[1])];
  for (const f of PAGES) {
    const page = read(`docs/readme/${f}`), own = numbers(page);
    assert.deepEqual([...own].filter((n) => !known.has(n)), [], `${f}: numbers that README.md doesn't have`);
    assert.deepEqual(needed.filter((n) => !own.has(n)), [], `${f}: numbers that are missing`);
    assert.deepEqual(code(page), code(front), `${f}: commands`); assert.deepEqual(blocks(page), blocks(README), `${f}: the commands to copy`);
    for (const alt of alts) assert.ok(page.includes(alt), `${f}: a picture's description: ${alt.slice(0, 40)}`);
    for (const to of ["tools/ghost-days?", "ghost-desk?", "tools/kill-sheet?"]) assert.ok(page.includes(`](https://proea.app/en/${to}`), `${f}: no link to ${to}`);
    for (const word of ["ALIVE", "IN DOUBT", "DEAD", "Kill it for me", "Download raw file"]) assert.ok(page.includes(word), `${f}: ${word}`);
  }
});
