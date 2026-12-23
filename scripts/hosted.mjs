// Asks the Kill Sheet's page on proea.app, which the front page links to, and the file in this repository, the same three questions.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node scripts/hosted.mjs            proea.app: exit 1 when an answer differs, 2 when the page didn't open
//   node scripts/hosted.mjs <address>  another copy of the page
//
// The site has its own copy of kill-sheet/. When that copy is older, people get old numbers from our own link: run this
// before a release, and again when the site has the new files. It needs Playwright with Chromium and the network, so it is
// in no test and no workflow. All three lists are made up here. The page gets nothing else and sends nothing out.
import { createRequire } from "node:module";
import { CASES, trades } from "../kill-sheet/markets.mjs";
import { killSheet, random, vitals } from "../kill-sheet/kill-sheet.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const at = process.argv[2] ?? "https://proea.app/en/tools/kill-sheet", host = new URL(at).host, file = new URL("../kill-sheet/kill-sheet.html", import.meta.url).href;

const HEADS = {
  English: ["Trade #,Type,Date and time,Signal,Price USD,Size (qty),Net PnL USD,Net PnL %,Cumulative PnL USD,Cumulative PnL %", "Entry long", "Exit long"],
  Chinese: ["交易 #,类型,日期和时间,信号,价格 USD,仓位大小（数量）,净损益 USD,净损益 %,累计P&L USD,累计P&L %", "多头进场", "多头出场"],
};
/** A list as TradingView writes it: two rows for each trade, the way out first, and the running total beside the profit. */
function csv(list, [head, entry, exit]) {
  const day = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " "), n2 = (v) => v.toFixed(2);
  let sum = 0;
  return [head, ...list.flatMap((t, i) => { sum += t.pnl; const rest = `${t.qty.toFixed(4)},${n2(t.pnl)},${n2((100 * t.pnl) / (t.qty * t.in))},${n2(sum)},${n2(sum / 100)}`; return [`${i + 1},${exit},${day(t.exit)},x,${n2(t.out)},${rest}`, `${i + 1},${entry},${day(t.entry)},x,${n2(t.in)},${rest}`]; })].join("\n");
}
/** A coin that bought on a rising market, and that the luck test alone would pass: the first one found. */
const lucky = (() => { for (let seed = 1; ; seed++) { const set = trades(CASES.stocks, random(seed)), s = killSheet(set, { paths: 20, size: "money" }); if (s.alive && s.luck.p < 0.02 && vitals(s).state === "doubt") return set.trades; } })();
const { trades: edge } = trades(CASES.edgeSeldom, random(5));
const ASKED = { "a coin on a rising market": csv(lucky, HEADS.English), "the same list in Chinese": csv(lucky, HEADS.Chinese), "a real edge on a flat market": csv(edge, HEADS.English) };

const browser = await chromium.launch(), plain = (words) => words.replace(/[\u2060\s]+/g, " ").trim();
async function answers(address) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.route("**/*", (route) => {
    const q = route.request(), to = new URL(q.url());
    if (to.protocol === "file:" || to.protocol === "data:" || to.protocol === "blob:") return route.continue();
    if (to.host !== host || q.method() !== "GET") return route.abort(); // it reads the page, and nothing leaves
    return route.continue({ headers: { ...q.headers(), "x-proea-own": "hosted.mjs" } });
  });
  let robot = false; // the site's host sometimes asks a script to prove that it is a person: then wait, and never go around it
  page.on("response", (r) => { if (r.headers()["x-vercel-mitigated"]) robot = true; });
  await page.goto(address, { waitUntil: "domcontentloaded", timeout: 45000 });
  const box = page.locator(".ks input[type=file]").first(), said = {};
  await box.waitFor({ state: "attached", timeout: 45000 }).catch(() => { throw new Error(robot ? `${host} took this script for a robot, which it is. Try again in a minute.` : `The tool didn't start at ${address}. Open the page yourself.`); });
  for (const [name, text] of Object.entries(ASKED)) {
    await box.setInputFiles({ name: `${name}.csv`, mimeType: "text/csv", buffer: Buffer.from(text) });
    await page.waitForFunction((was) => document.querySelector(".ks-name")?.textContent.includes(was), name, { timeout: 20000 }).catch(() => {});
    const tries = page.locator("#ks-tries-n"); // no box when the file has too few trades, or no profit
    if (await tries.isVisible()) { await tries.fill("1"); await tries.dispatchEvent("change"); }
    await page.waitForTimeout(1500);
    const open = plain(await page.locator(".ks-name").first().textContent()).includes(name);
    said[name] = { sheet: open ? plain(await page.locator(".ks-big").first().textContent()) : "the file didn't open", state: plain(await page.locator(".ks-state b").first().textContent()) };
  }
  await page.close();
  return said;
}
try {
  const [ours, theirs] = [await answers(file), await answers(at)];
  let wrong = 0;
  for (const name of Object.keys(ASKED)) for (const what of ["sheet", "state"]) {
    const same = ours[name][what] === theirs[name][what]; if (!same) wrong++;
    console.log(`${same ? "same" : "DIFFERENT"}  ${name}: ${ours[name][what]}${same ? "" : `\n           ${host}: ${theirs[name][what]}`}`);
  }
  console.log(wrong ? `\n${host} gives other answers than this repository. Update its copy before you send anybody there.` : `\n${host} gives the same answers as kill-sheet/kill-sheet.html.`);
  process.exitCode = wrong ? 1 : 0;
} catch (e) { console.error(e.message.split("\n")[0]); process.exitCode = 2; } finally { await browser.close(); }
