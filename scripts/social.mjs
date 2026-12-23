// Draws assets/social-preview.png, the picture a link to this repository shows when it is shared (1280 by 640).
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node scripts/social.mjs        needs Playwright with Chromium; the numbers come from the example's real trades
//
// GitHub shows it once it is uploaded under Settings, General, Social preview.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { killSheet, vitals } from "../kill-sheet/kill-sheet.mjs";
import { parseTrades } from "../kill-sheet/reader.mjs";
import { chanceWords, moneyWords } from "../kill-sheet/words.mjs";

const read = (f) => parseTrades(readFileSync(new URL(`../kill-sheet/example/${f}`, import.meta.url), "utf8"));
const s = killSheet(read("aud-usd-best-of-100.csv"), { tries: 100 }), after = read("aud-usd-the-next-five-years.csv").trades.map((t) => t.pnl);
const run = (x, from = 0) => { let t = from; return Array.from(x, (v) => (t += v)); }, mine = run(s.x), end = mine.at(-1), next = run(after, end), lost = next.at(-1) - end;
const W = 1280, H = 640, x0 = 64, x1 = 1216, y0 = 210, y1 = 500, all = mine.length + next.length, hi = Math.max(...mine, ...next), lo = Math.min(0, ...mine, ...next);
const X = (i) => x0 + (i / all) * (x1 - x0), Y = (v) => y0 + ((hi - v) / (hi - lo)) * (y1 - y0), path = (a, at, from) => `M${X(at).toFixed(1)} ${Y(from).toFixed(1)}${a.map((v, i) => `L${X(at + i + 1).toFixed(1)} ${Y(v).toFixed(1)}`).join("")}`;
const text = (x, y, size, fill, words, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${more}>${words}</text>`, bold = ' font-weight="800" letter-spacing="-1.5"', cut = X(mine.length);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"><rect width="${W}" height="${H}" fill="#0d1117"/>
${text(x0, 118, 76, "#f5f5f5", "Was your backtest skill or luck?", bold)}
<rect x="${cut}" y="${y0 - 40}" width="${x1 - cut}" height="${y1 - y0 + 62}" rx="10" fill="#2a1215"/>
<path d="${path(mine, 0, 0)}" fill="none" stroke="#338ced" stroke-width="6" stroke-linejoin="round"/><path d="${path(next, mine.length, end)}" fill="none" stroke="#ff7b72" stroke-width="6" stroke-linejoin="round"/>
${text(x0, 222, 64, "#58a6ff", moneyWords(s.net, "USD", true), bold)}${text(x0, 262, 31, "#c3cad2", "ten years, the best of 100 settings")}
${text(cut + 24, y1 - 26, 64, "#ff7b72", moneyWords(lost, "USD"), bold)}${text(cut + 24, y1 + 8, 28, "#e6c9c7", "the next five years")}
${text(x0, 584, 33, "#f5f5f5", `After 100 tries, luck does this well ${chanceWords(vitals(s, { tries: 100 }).chance)}.`, ' font-weight="650"')}${text(x1, 584, 31, "#c3cad2", "Kill Sheet, free on GitHub", ' text-anchor="end"')}</svg>`;
const { chromium } = createRequire(import.meta.url)("playwright"), browser = await chromium.launch();
try { const p = await browser.newPage({ viewport: { width: W, height: H } }); await p.setContent(`<body style="margin:0">${svg}</body>`); await p.screenshot({ path: fileURLToPath(new URL("../assets/social-preview.png", import.meta.url)) }); } finally { await browser.close(); }
console.log("assets/social-preview.png");
