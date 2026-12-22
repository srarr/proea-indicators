// The sheet's words: money, odds and dates, and the lines people paste. Shared by the page, the card and the command line.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
const SIGN = { USD: "$", EUR: "€", GBP: "£", JPY: "¥", INR: "₹", USDT: "$", USDC: "$" };
export const whole = (v) => Math.round(v).toLocaleString("en-US");
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
export const day = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** $41,804, −€2.15, 18.2K THB. `short` is for the ends of a chart. */
export function moneyWords(v, currency = null, plus = false, short = false) {
  const a = Math.abs(v), sign = v < 0 ? "−" : plus && v > 0 ? "+" : "", mark = SIGN[currency] ?? "";
  const digits = short && a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : short && a >= 1e4 ? `${(a / 1e3).toFixed(a >= 1e5 ? 0 : 1)}K` : a >= 50 || a === 0 ? whole(a) : a >= 1 ? a.toFixed(2) : String(Number(a.toPrecision(2)));
  return `${sign}${mark}${digits}${currency && !mark && !short ? ` ${currency}` : ""}`;
}

/** "1 time in 50", "9 times in 10", "almost every time". */
export function chanceWords(p) {
  if (p >= 0.995) return "almost every time";
  if (p >= 0.22) return `${Math.round(100 * p)} times in 100`;
  const n = 1 / p;
  return `1 time in ${n >= 1e6 ? "over a million" : n >= 100 ? Number(n.toPrecision(2)).toLocaleString("en-US") : Math.round(n)}`;
}

const n0 = (n) => (n > 10000 ? "over 10,000" : n.toLocaleString("en-US"));
/** A fall, or a distance behind the pace: money, or a share of the account. */
export const fallWords = (s, v) => (s.drawdown.share ? `${(100 * v).toFixed(1)}%` : moneyWords(v, s.currency));
/** What a trade is worth: money, or a share of the account when the size follows it. */
export const paceWords = (s, v) => (s.compounding ? `${v < 0 ? "−" : ""}${Math.abs(100 * v).toFixed(Math.abs(v) < 0.001 ? 3 : 2)}% of the account` : moneyWords(v, s.currency));
/** The kill line as a fall: "$50,389, less $35.51 for each trade it lasts". */
export const limitWords = (s, line) => `${fallWords(s, line.line)}, less ${paceWords(s, line.climb)} for each trade it lasts`;
/** "2 times in 100": how often the line would catch this strategy with its edge gone, as whole times in a hundred. */
export const inHundred = (p) => { const n = Math.round(100 * p); return n < 1 ? "less than 1 time in 100" : `${n} ${n === 1 ? "time" : "times"} in 100`; };
/** What the line is worth on this file, and what to do when that is little. */
export const catchWords = (s, line) => `If the edge were gone today, this line would catch it ${inHundred(line.catches.gone)} within the next ${plural(s.trades, "trade")}.${line.catches.gone < 0.2 ? " Don't count on it here: the backtest is too thin for a sharp line. Go by the pace, or trade smaller." : ""}`;

/** "100 versions", "256 versions of 3 ideas". */
export const versionsWords = (tries, ideas = 1) => { const k = Math.min(tries, ideas); return `${plural(tries, "version")}${k > 1 ? ` of ${k.toLocaleString("en-US")} ideas` : ""}`; };
/** Why the state is what it is, in one sentence. `v` comes from vitals(). */
export function whyWords(s, v, { tries = 1, ideas = 1, cost = 0, best = 0 } = {}) {
  const need = { trades: ["trades", s.trades, 30], losses: ["losing trades", s.losses, 5], wins: ["winning trades", s.wins, 5] }[v.test.why ?? s.luck.why];
  if (!s.alive) return "It made no profit.";
  if (v.why === "profit") return cost > 0 && best > 0 ? "With that cost and without those trades, nothing is left." : cost > 0 ? `At ${moneyWords(cost, s.currency, true)} a trade, nothing is left.` : best > 0 ? `Without its ${plural(best, "best trade", "best trades")}, nothing is left.` : "Nothing is left.";
  if (v.why === "untested") return need ? `Too few ${need[0]} to tell from luck: ${need[1]}, and the test needs ${need[2]}.` : "Every trade is the same, so there is nothing to test.";
  const many = tries > 1 ? `With ${versionsWords(tries, ideas)}, luck` : "Luck alone";
  const luck = `${many} ${v.why === "luck" ? "usually does" : "does"} this well${v.why === "luck" ? ": " : " "}${chanceWords(v.chance)}.`;
  return best > 0 ? `${luck} Without its ${plural(best, "best trade", "best trades")} it made ${moneyWords(v.net, s.currency)}.` : luck;
}
/** What to expect after the search, or null when one version was tried or nothing is left. `line` comes from lineOf(). */
export const expectWords = (s, line) => (line && line.pace < 0.995 * line.was ? `Expect about ${paceWords(s, line.pace)} a trade, not ${paceWords(s, line.was)}. Give or take ${paceWords(s, line.give)}.` : null);

/** What kills it, as short lines: what, and at what point. */
export function killLines(s) {
  if (!s.alive) return ["Dead on arrival: it made no profit"];
  const cash = (v) => moneyWords(v, s.currency), t = s.tries, { tries, ideas } = s.asked;
  return [
    t ? `${n0(t.ideas.dead)} unrelated ideas, or about ${n0(t.settings.dead)} settings of one, and luck usually does as well` : whyWords(s, { why: "untested", test: s.luck }).replace(/\.$/, ""),
    `${cash(s.cost.profit)} more cost a trade, and the profit is gone${tries > 1 && s.cost.dead > 0 ? ` (after your ${versionsWords(tries, ideas)}, luck catches it at ${cash(s.cost.dead)})` : ""}`,
    `Without its ${plural(s.best.count, "best trade", "best trades")} of ${s.trades.toLocaleString("en-US")}, it made nothing`,
  ];
}
/** The kill line in one sentence, or why there is none. */
export function lineWords(s, line = s.line) {
  if (!s.alive) return "No kill line: it made no profit, so there is nothing to keep running.";
  if (!line) return s.luck.p === null ? "No kill line: too few trades, wins or losses to draw one." : "No kill line: after this many versions no edge is left to hold it to. Don't start it.";
  return `Kill line: switch it off after a fall of ${limitWords(s, line)}. It holds for the next ${plural(s.trades, "trade")}.`;
}

export function shareText(s, { name = "", home = "", cost = 0, best = 0, market = 0 } = {}) {
  const { tries, ideas, chance } = s.asked, changed = [cost > 0 ? `${moneyWords(cost, s.currency, true)} a trade` : null, best > 0 ? `without its ${plural(best, "best trade", "best trades")}` : null, market ? "market" : null].filter(Boolean).join(" and ");
  return [
    `KILL SHEET${name ? `: ${name}` : ""}`,
    `${plural(s.trades, "trade")}, ${moneyWords(s.net, s.currency, true)}${changed ? " as tested" : ""}${market ? `, with the market's own move (${moneyWords(market, s.currency, true)}) in it` : ""}`, "",
    s.luck.p !== null && s.alive ? `One version: luck does this well ${chanceWords(s.luck.p)}.${tries > 1 ? ` After ${versionsWords(tries, ideas)}: ${chanceWords(chance)}.` : ""}` : null,
    s.alive && expectWords(s, s.line), s.alive ? "\nIt dies at:" : null, ...killLines(s).map((l) => `✕ ${l}`),
    s.alive ? `\n${lineWords(s)}${s.line ? ` ${catchWords(s, s.line)}` : ""}` : null,
    home ? `\n${home}` : null,
  ].filter(Boolean).join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Where the live trades stand. `live` comes from liveOf(), `line` is the line it was held to. */
export function liveWords(s, live, line = s.line) {
  const both = live.left ? `${live.left === 1 ? "1 of these trades is" : `${live.left.toLocaleString("en-US")} of these trades are`} already in the backtest, so ${live.left === 1 ? "it was" : "they were"} left out. ` : "";
  if (!live.trades) return `${both}No trade is left. Give a file with trades that closed after the backtest.`;
  const head = `${both}${plural(live.trades, "trade")} since: ${moneyWords(live.net, s.currency, true)}, or ${paceWords(s, live.pace)} a trade.`;
  if (!live.line) return head;
  if (live.crossed) return `${head} It crossed the kill line at trade ${live.crossed.toLocaleString("en-US")}. Switch it off.`;
  const more = live.trades > s.trades ? " It has now traded longer than its backtest: draw a new sheet with all the trades." : "";
  const like = live.like === null ? "" : live.like >= 0.5 ? ` That is at or above the ${paceWords(s, line.pace)} to expect.` : ` A strategy that still makes ${paceWords(s, line.pace)} a trade does this badly ${chanceWords(live.like).replace(/^1 time/, "about 1 time")}.`;
  const stop = live.like !== null && live.like < 0.02 ? " That is rarer than 1 time in 50. Stop, and find out why before you go on." : "";
  return `${head}${like}${stop} It has used up ${Math.min(100, Math.ceil(100 * (1 - live.room)))}% of the kill line.${live.warned ? ` It passed the watch line at trade ${live.warned.toLocaleString("en-US")}: 1 healthy strategy in 5 gets there.` : ""}${more}`;
}
