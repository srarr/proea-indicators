// The Kill Sheet's example on the front page, played in a terminal. Every number comes from the engine as it runs.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { judged, killSheet, liveOf, luckyMean, vitals } from "../kill-sheet/kill-sheet.mjs";
import { parseTrades } from "../kill-sheet/reader.mjs";
import { chanceWords, moneyWords, paceWords } from "../kill-sheet/words.mjs";

const read = (name) => parseTrades(readFileSync(new URL(`../kill-sheet/example/${name}.csv`, import.meta.url), "utf8"));
const sums = (x, from = 0) => { let t = from; return Array.from(x, (q) => (t += q)); };
const STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20, 25, 30, 35, 40, 50, 60, 70, 85, 100];

/** The example as plain data: what it made, what came after it, and what the sheet says at any number of versions. */
export function story() {
  const sheet = killSheet(read("aud-usd-best-of-100")), after = read("aud-usd-the-next-five-years");
  const step = (tries) => {
    const s = judged(sheet, { tries }), v = vitals(s, { tries });
    return { tries, sheet: s, state: v.state, chance: chanceWords(v.chance), expect: paceWords(s, s.line.pace), was: paceWords(s, s.line.was), luck: Math.max(0, luckyMean(s.luck, s.asked.count) * s.trades) };
  };
  return { step, net: sheet.net, trades: sheet.trades, curve: sums(sheet.x), after: sums(after.trades.map((t) => t.pnl), sheet.net), live: (last) => liveOf(last, after, last.line, {}) };
}
/** All of it at once, so that the test reads what the terminal shows. */
export function frames(steps = STEPS) {
  const s = story(), list = steps.map(s.step);
  return { list, net: s.net, trades: s.trades, curve: s.curve, after: s.after, live: s.live(list.at(-1).sheet) };
}

const BARS = " ▁▂▃▄▅▆▇█", LUCK = "▒";
/** How many columns the backtest gets. One stays empty between it and the years after it. */
const leftOf = (curve, after, wide) => Math.round(((wide - 1) * curve.length) / (curve.length + after.length));
/**
 * The chart as lines of cells: the backtest from the left, luck's best as a tide that rises over it, and the years after
 * it. `seen` and `later` are how much of each stands there yet, 0 to 1. Without a colour the tide has a shade of its own.
 */
export function chart({ curve, after }, { wide, high, luck = 0, seen = 1, later = 0, paint = null }) {
  const lo = Math.min(0, ...curve, ...after), hi = Math.max(...curve, ...after), left = leftOf(curve, after, wide), right = wide - left - 1;
  const pick = (x, i, n) => x[Math.round((i * (x.length - 1)) / (n - 1))], tall = (v) => Math.max(1, Math.round(((v - lo) / (hi - lo)) * high * 8));
  const columns = [...Array.from({ length: left }, (_, i) => (i < seen * left ? { up: tall(pick(curve, i, left)), tide: luck > 0 ? tall((luck * (i + 1)) / left) : 0, tone: "you" } : null)), null,
    ...Array.from({ length: right }, (_, i) => (i < later * right ? { up: tall(pick(after, i, right)), tide: 0, tone: "dead" } : null))];
  const cell = (c, floor) => {
    if (!c) return [" ", null];
    const [up, tide] = [c.up, c.tide].map((v) => Math.max(0, Math.min(8, v - 8 * floor)));
    if (!paint) return tide >= 4 ? [LUCK, "luck"] : [BARS[up], c.tone];
    return tide === 0 ? [BARS[up], c.tone] : [BARS[tide], up === 8 && tide < 8 ? "over" : "luck"];
  };
  return Array.from({ length: high }, (_, r) => {
    const cells = columns.map((c) => cell(c, high - 1 - r));
    if (!paint) return cells.map(([mark]) => mark).join("");
    let line = "";
    for (let i = 0; i < cells.length;) { let j = i; while (j < cells.length && cells[j][1] === cells[i][1]) j++; const run = cells.slice(i, j).map(([mark]) => mark).join(""); line += cells[i][1] ? paint(cells[i][1], run) : run; i = j; }
    return line;
  });
}

// colours that can be read on a white and on a black terminal; the second is for one with 16 of them
const TONES = { bold: ["1", "1"], soft: ["2", "2"], you: ["38;5;32", "34"], luck: ["38;5;202", "33"], over: ["38;5;202;48;5;32", "33;44"], dead: ["38;5;160", "31"], gone: ["1;38;5;160", "1;31"], alive: ["7;38;5;34", "7;32"], doubt: ["7;38;5;172", "7;33"], killed: ["7;38;5;160", "7;31"] };
const STATE = { alive: ["alive", "ALIVE"], doubt: ["doubt", "IN DOUBT"], dead: ["killed", "DEAD"] };

/** Plays it in about ten seconds, or prints the last picture alone where nothing can move. `wait` gets the moment, in ms from the start. */
export async function play({ me = "npx github:srarr/proea-indicators", out = process.stdout, quick = false, wait = null } = {}) {
  const depth = out.isTTY && !process.env.NO_COLOR ? out.getColorDepth?.() ?? 4 : 1, paint = (tone, words) => (depth > 1 && words.trim() ? `\x1b[${TONES[tone][depth >= 8 ? 0 : 1]}m${words}\x1b[0m` : words);
  // it moves only where a frame fits, so that nothing wraps and nothing scrolls
  const still = quick || !out.isTTY || process.env.TERM === "dumb" || out.columns < 80 || out.rows < 23, high = still ? 7 : Math.max(5, Math.min(8, out.rows - 18)), wide = Math.max(40, Math.min(76, (out.columns || 80) - 4));
  const cash = (v, plus) => moneyWords(v, "USD", plus), s = story(), first = s.step(1), left = leftOf(s.curve, s.after, wide);
  /** The whole screen at one moment. Every moment has the same number of lines. */
  const screen = ({ at = null, seen = 1, later = 0, search = true, asked = true, told = true, next = true }) => {
    const row = (name, words) => `  ${name.padEnd(22)}${words}`, on = (yes, words) => (yes ? words : ""), one = !at || at.tries === 1;
    return [`${paint("bold", `This backtest made ${cash(s.net)} in ten years.`)} ${s.trades} trades, real prices.`,
      "", ...chart(s, { wide, high, luck: one ? 0 : at.luck, seen, later, paint: depth > 1 ? paint : null }).map((l) => `  ${l}`),
      `  ${paint("soft", "ten years".padEnd(left + 1) + on(asked, "the next five years"))}`, "",
      on(search, "It is the best of 100 settings, so count them:"),
      on(at, row("Versions tried", paint("bold", String(at?.tries)))),
      on(at, row("Luck's best", `${paint("luck", (depth > 1 ? "█" : LUCK).repeat(2))} ${cash(at?.luck)} of the ${cash(s.net)}`)),
      on(at, row("Luck does this well", `${at?.chance}${one ? "" : `, not ${first.chance}`}`)),
      on(at, row("Expect a trade", `${at?.expect}${one ? "" : `, not ${at?.was}`}`)),
      on(at, `  ${at && (depth > 1 ? paint(STATE[at.state][0], ` ${STATE[at.state][1]} `) : STATE[at.state][1])}`), "",
      on(asked, `Then the five years it had never seen:${on(told && at, ` ${paint("gone", cash(s.live(at?.sheet ?? first.sheet).net, true))} in ${s.after.length} trades.`)}`),
      on(told, "One example. We chose it because it fools people."), "",
      on(next, `${paint("bold", "Now yours:")}  ${me} trades.csv --tries 100`), on(next, "            100 is every version you looked at, the ones you threw away too."), on(next, `${paint("bold", "Or drag it:")} ${me} open`)];
  };
  if (still) { out.write(`\n${screen({ at: s.step(100), later: 1 }).join("\n")}\n`); return; }
  const start = performance.now(), until = wait ?? ((ms) => new Promise((done) => setTimeout(done, Math.max(0, start + ms - performance.now()))));
  let drawn = 0;
  // one write for a frame, each line drawn over the old one and then cut: nothing is ever blank in between
  const draw = (moment) => { const lines = screen(moment); out.write(`\x1b[?2026h${drawn ? `\x1b[${drawn}A` : ""}${lines.map((l) => `${l}\x1b[K\n`).join("")}\x1b[?2026l`); drawn = lines.length; };
  const show = () => out.write("\x1b[?25h"), stop = () => { show(); process.exit(130); };
  process.once("SIGINT", stop);
  out.write("\x1b[?25l");
  try {
    const none = { search: false, asked: false, told: false, next: false };
    for (let i = 1; i <= 30; i++) { draw({ ...none, seen: i / 30 }); await until(40 * i); }
    draw({ ...none, at: first });
    await until(2800);
    for (const [i, tries] of STEPS.entries()) { draw({ ...none, at: i ? s.step(tries) : first, search: true }); await until(3700 + 160 * i); }
    const last = s.step(100), end = { at: last, told: false, next: false };
    await until(7600);
    draw(end);
    await until(8100);
    for (let i = 1; i < wide - left; i++) { draw({ ...end, later: i / (wide - left - 1) }); await until(8100 + 70 * i); }
    draw({ at: last, later: 1, next: false });
    await until(10300);
    draw({ at: last, later: 1 });
  } finally { show(); process.removeListener("SIGINT", stop); }
}
