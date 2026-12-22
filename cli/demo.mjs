// The example of the front page, played in a terminal. Every number comes from the engine as it runs.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { killSheet, liveOf, luckyMean, vitals } from "../kill-sheet/kill-sheet.mjs";
import { parseTrades } from "../kill-sheet/reader.mjs";
import { chanceWords, moneyWords, paceWords } from "../kill-sheet/words.mjs";

const read = (name) => parseTrades(readFileSync(new URL(`../kill-sheet/example/${name}.csv`, import.meta.url), "utf8"));
const WIDE = 60, BARS = "▁▂▃▄▅▆▇█";
/** Running totals as one row of blocks, `wide` characters, on the scale from `lo` to `hi`. */
const row = (totals, wide, lo, hi) => Array.from({ length: wide }, (_, i) => BARS[Math.max(0, Math.min(7, Math.floor(((totals[Math.round((i * (totals.length - 1)) / (wide - 1))] - lo) / (hi - lo || 1)) * 8)))]).join("");
const sums = (x, from = 0) => { let t = from; return Array.from(x, (q) => (t += q)); };

/** The frames as plain data, so that the test reads what the terminal shows. */
export function frames(steps = [1, 2, 3, 5, 8, 13, 20, 35, 60, 100]) {
  const set = read("aud-usd-best-of-100"), after = read("aud-usd-the-next-five-years");
  const list = steps.map((tries) => {
    const sheet = killSheet(set, { tries }), v = vitals(sheet, { tries });
    return { tries, sheet, state: v.state, chance: chanceWords(v.chance), expect: paceWords(sheet, sheet.line.pace), was: paceWords(sheet, sheet.line.was), luck: Math.max(0, luckyMean(sheet.luck, sheet.asked.count) * sheet.trades) };
  });
  const last = list.at(-1).sheet;
  return { list, net: last.net, trades: last.trades, curve: sums(last.x), live: liveOf(last, after, last.line, {}), after: sums(after.trades.map((t) => t.pnl), last.net) };
}

export async function play({ me = "npx github:srarr/proea-indicators", out = process.stdout, quick = !out.isTTY } = {}) {
  const colour = out.isTTY && !process.env.NO_COLOR, paint = (code, words) => (colour ? `\x1b[${code}m${words}\x1b[0m` : words);
  const wait = (ms) => (quick ? null : new Promise((done) => setTimeout(done, ms))), say = (words = "") => out.write(`${words}\n`);
  const { list, net, trades, curve, live, after } = frames(), hi = Math.max(...curve), low = Math.min(0, ...after);
  const cash = (v, plus) => moneyWords(v, "USD", plus), stamp = { alive: ["1;32", "ALIVE"], doubt: ["1;33", "IN DOUBT"], dead: ["1;31", "DEAD"] };
  say(`\n${paint("1", `This backtest made ${cash(net)} in ten years.`)} ${trades} trades, real prices.\n`);
  say(`  ${paint("34", row(curve, WIDE, Math.min(0, ...curve), hi))}\n`);
  await wait(1600);
  say("It is the best of 100 settings. Count them:\n");
  const draw = ({ tries, state, chance, expect, was, luck }) => {
    const full = Math.round((WIDE * tries) / 100), mark = Math.min(WIDE - 1, Math.round((WIDE * luck) / net));
    return [`  versions tried   ${paint("33", "█".repeat(Math.max(1, Math.round(full * 0.6))))}${"░".repeat(36 - Math.max(1, Math.round(full * 0.6)))}  ${tries}`,
      `  luck's best      ${paint("33", "▬".repeat(Math.max(1, Math.round(mark * 0.6))))}${" ".repeat(36 - Math.max(1, Math.round(mark * 0.6)))}  ${cash(luck)} of ${cash(net)}`,
      `  luck does as well   ${chance}`, `  expect a trade      ${expect}${tries > 1 ? `, not ${was}` : ""}`, "", `  ${paint(stamp[state][0], stamp[state][1])}`];
  };
  const shown = quick ? [list[0], list.at(-1)] : list;
  for (const [i, frame] of shown.entries()) {
    const lines = draw(frame);
    if (!quick && i) out.write(`\x1b[${lines.length}A`);
    for (const l of lines) out.write(`${quick ? "" : "\x1b[2K"}${l}\n`);
    if (quick && i < shown.length - 1) say();
    await wait(i ? 420 : 1500);
  }
  await wait(1300);
  say("\nThen the next five years, which it had never seen:\n");
  const wideAfter = Math.round((WIDE * after.length) / curve.length);
  say(`  ${paint("34", row(curve, WIDE, low, hi))}${paint("31", row(after, wideAfter, low, hi))}\n`);
  say(`  ${paint("1;31", `${cash(live.net, true)}`)} in ${live.trades} trades. One example, and we chose it because it fools people.\n`);
  await wait(900);
  say(`${paint("1", "Now yours:")}  ${me} trades.csv --tries 100\n            100 is every version you looked at, the ones you threw away too.\n${paint("1", "Or drag it:")} ${me} open\n`);
}
