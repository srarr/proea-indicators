// The sheet's words: money, odds and dates, and the lines people paste. Shared by the page, the card and the command line.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { LIMITS, decimals, symbolWords, vitals } from "./kill-sheet.mjs";

const SIGN = { USD: "$", EUR: "€", GBP: "£", JPY: "¥", INR: "₹", USDT: "$", USDC: "$" };
export const whole = (v) => Math.round(v).toLocaleString("en-US");
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
export const day = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** $41,804, −€2.15, 18.2K THB. `short` is for the ends of a chart. */
export function moneyWords(v, currency = null, plus = false, short = false) {
  const a = Math.abs(v), sign = v < 0 ? "−" : plus && v > 0 ? "+" : "", mark = SIGN[currency] ?? "";
  const digits = short && a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : short && a >= 1e4 ? `${(a / 1e3).toFixed(a >= 1e5 ? 0 : 1)}K` : a >= 50 || a === 0 ? whole(a) : a >= 0.095 ? a.toFixed(2) : String(Number(a.toPrecision(2)));
  return `${sign}${mark}${digits}${currency === "%" ? "%" : currency && !mark && !short ? ` ${currency}` : ""}`;
}

/** "1 time in 50", "9 times in 10", "almost every time". */
export function chanceWords(p) {
  if (p >= 0.995) return "almost every time";
  if (p >= 0.22) return `${Math.round(100 * p)} times in 100`;
  const n = 1 / p;
  return `1 time in ${n >= 1e6 ? "over a million" : n >= 100 ? Number(n.toPrecision(2)).toLocaleString("en-US") : Math.round(n)}`;
}

const n0 = (n) => (n > 10000 ? "more than 10,000" : n.toLocaleString("en-US"));
/** A share of the account as a percent, with at least so many decimals: 42.0%, 0.49%. The kill line is drawn on what this prints. */
export const shareWords = (v, least = 1) => `${(100 * v).toFixed(decimals(v, least))}%`;
/** A fall, or a distance behind the pace: money, or a share of the account. */
export const fallWords = (s, v) => (s.drawdown.share ? shareWords(v) : moneyWords(v, s.currency));
/** What a trade is worth: money, or a share of the account when the size follows it. */
export const paceWords = (s, v) => (s.compounding ? `${v < 0 ? "−" : ""}${shareWords(Math.abs(v), 2)} of the account` : moneyWords(v, s.currency));
/** The kill line of a strategy that is judged in money: "a fall of $5,500, less $60 for each trade it lasts". */
export const limitWords = (s, line) => `a fall of ${fallWords(s, line.line)}, less ${paceWords(s, line.climb)} for each trade it lasts`;
/**
 * The kill line as a rule that can be followed by hand, one trade or one month at a time. Money adds up, so a fall and what comes off it say it
 * all. An account that compounds doesn't: percent taken off a percent gives another line, which stops more than twice as many healthy
 * strategies (test.mjs counts both). What the line follows there is a mark that climbs, and the account's distance under it.
 */
export const ruleWords = (s, line, each = "trade") => (s.compounding ? `write down the account as a mark. After each ${each} raise the mark by ${shareWords(line.climb, 2)}, or to the account when that is higher. Then, if the account is more than ${shareWords(line.line)} under the mark, switch the strategy off` : `switch it off after ${limitWords(s, line)}`);
/** The same rule under its number, where that stands large. */
export const underWords = (s, line, each = "trade") => (s.compounding ? `under its mark, and switch it off. The mark starts at the account. After each ${each} it rises by ${shareWords(line.climb, 2)}, or to the account when that is higher.` : `fall, less ${paceWords(s, line.climb)} for each ${each} it lasts, and switch it off.`);
/** What that rule means for a slow one: "92 trades that add nothing cross it too". The line is tested over as many trades as the backtest had. */
export function slowWords(s, line, each = "trade") {
  const still = Math.ceil(line.raw.line / line.raw.climb), slow = line.raw.line - s.trades * line.raw.climb;
  return still <= s.trades ? `${plural(still, each)} that add nothing cross it too` : `a slow fall of ${s.compounding ? shareWords(Math.ceil(-1000 * Math.expm1(-slow)) / 1000) : fallWords(s, slow)} over ${plural(s.trades, each)} crosses it too`; // rounded up: a hair less would not
}
/** "2 times in 100": how often the line would catch this strategy with its edge gone, as whole times in a hundred. */
export const inHundred = (p) => { const n = Math.round(100 * p); return n < 1 ? "less than 1 time in 100" : `${n} ${n === 1 ? "time" : "times"} in 100`; };
const missed = (p) => (p < 0.005 ? "nearly every time" : p > 0.995 ? "hardly ever" : `the other ${100 - Math.round(100 * p)}`);
/** What to do when the line is worth little on this file, and what it can't know about one that wins often and loses big. */
export const adviceWords = (s, line) => `${line.catches.gone < 0.2 ? ` Don't count on it here: the backtest is too thin for a sharp line. Compare the average live trade with ${paceWords(s, line.pace)} too, and trade smaller.` : ""}${s.rare ? ` ${OFTEN}` : ""}`;
/** How often the line stopped healthy strategies that win often, with nothing hidden and with a loss of 100 wins hidden, from study.json. */
const OFTEN = "It wins often and loses big. The line stopped 2 to 9 in 100 healthy ones like that in our tests, and 43 in 100 when a loss as large as 100 wins was still to come. This file can't say which yours is.";
/** What the line is worth on this file, and what to do when that is little. */
export const catchWords = (s, line) => `If the edge were gone today, this line would catch it ${inHundred(line.catches.gone)} within the next ${plural(s.trades, "trade")}, and miss it ${missed(line.catches.gone)}.${adviceWords(s, line)}`;
/** The same with what it does to a strategy that still works beside it: the two sentences the page always shows. */
export const ratesWords = (s, line) => `Over the next ${plural(s.trades, "trade")} it stops a strategy that still works about 1 time in 20. If the edge were gone today, it would catch it ${inHundred(line.catches.gone)} and miss it ${missed(line.catches.gone)}.`;
/** And when the edge doesn't only end. */
export const turnedWords = (line) => `If the edge turned against you by as much, it would catch it ${inHundred(line.catches.turned)}.`;

/** "100 versions", "256 versions of 3 ideas". */
export const versionsWords = (tries, ideas = 1) => { const k = Math.min(tries, ideas); return `${plural(tries, "version")}${k > 1 ? ` of ${k.toLocaleString("en-US")} ideas` : ""}`; };
/** Why the state is what it is, in one sentence. `v` comes from vitals(). */
export function whyWords(s, v, { tries = 1, ideas = 1, cost = 0, best = 0, market = false } = {}) {
  // the wins and losses of the test that failed: a cost, or the market's move taken out, turns some of them around
  const n = v.test.why ? v.test : s, need = { trades: ["trades", s.trades, 30], losses: ["losing trades", n.losses, 5], wins: ["winning trades", n.wins, 5] }[v.test.why ?? s.luck.why];
  if (!s.alive) return "It made no profit.";
  if (v.why === "profit") return cost > 0 && best > 0 ? "With that cost and without those trades, nothing is left." : cost > 0 ? `At ${moneyWords(cost, s.currency, true)} a trade, nothing is left.` : best > 0 ? `Without its ${plural(best, "best trade", "best trades")}, nothing is left.` : "Nothing is left.";
  if (v.why === "untested" && (v.test.why ?? s.luck.why) === "size") return "The amounts are too large or too small to test.";
  const under = v.test.why === s.luck.why ? "" : cost > 0 && market ? " with that cost and without the market's own move" : cost > 0 ? " with that cost" : market ? " without the market's own move" : "";
  if (v.why === "untested") return need ? `Too few ${need[0]} to tell from luck: ${need[1]}${under}, and the test needs ${need[2]}.` : "Every trade is the same, so there is nothing to test.";
  if (v.by) return `${strictWords(s, v, { tries, ideas })}${best > 0 ? ` Without its ${plural(best, "best trade", "best trades")} it made ${moneyWords(v.net, s.currency)}.` : ""}`;
  const many = tries > 1 ? `With ${versionsWords(tries, ideas)}, luck` : "Luck alone";
  const luck = `${many} ${v.why === "luck" ? "usually does" : "does"} this well${v.why === "luck" ? ": " : " "}${chanceWords(v.chance)}${v.state === "alive" && s.rare ? ", if its big loss is already in the file" : ""}.`;
  return best > 0 ? `${luck} Without its ${plural(best, "best trade", "best trades")} it made ${moneyWords(v.net, s.currency)}.` : luck;
}
/** Why it is in doubt though its trades alone look good: the market did the work, or the trades ran together. */
export function strictWords(s, v, { tries = 1, ideas = 1 } = {}) {
  const luck = `${tries > 1 ? `with ${versionsWords(tries, ideas)} ` : ""}luck does this well`, run = s.stretches, days = run && run.long / 864e5, long = run && (days >= 1.5 ? `${Math.round(days)} days` : days >= 0.75 ? "a day" : `${plural(Math.max(1, Math.round(24 * days)), "hour")}`);
  // a buyer isn't helped by a fall: where the market ended lower and its average move was still up, as in large swings, the sentence says so
  const sides = s.base.list.reduce((t, q) => t + (q.dir ?? 0), 0) / s.trades, against = Math.abs(sides) > 0.4 && sides * s.market?.move < 0;
  if (v.by === "market") return `${s.market.move === null ? "Its markets moved its way." : against ? "On average its market moved its way." : `The market ${s.market.move > 0 ? "rose" : "fell"} ${Math.round(Math.abs(100 * s.market.move)).toLocaleString("en-US")}% in that time.`} Take that out, and ${luck} ${chanceWords(v.chance)}.`;
  return v.chance === null ? `Its trades run at the same time and come from only ${plural(run.count, "separate stretch", "separate stretches")} of ${long}. The test needs 30.` : `Its trades run at the same time, so they are not ${s.trades.toLocaleString("en-US")} separate tests. Counted in stretches of ${long}, ${luck} ${chanceWords(v.chance)}.`;
}
/** The step after the verdict. It never says to trade, and never to try one more version. */
export function nowWords(v) {
  const fresh = "Write the rule down and stop changing it. Then test it once on prices the search never saw: later years, or another market.";
  if (v.why === "profit") return "Leave it. If you change the rule, that is one more version: keep the count.";
  if (v.why === "luck") return `Don't trade it because of this file. ${fresh}`;
  if (v.why === "untested") return "Collect more trades first. This file can't answer the question.";
  if (v.by === "market") return "Compare it with holding the same market for the same time. The rule has to do better than that, and this file doesn't show that it does.";
  if (v.by) return "It needs more time, not more markets: trades that run together count as one test.";
  if (v.state === "doubt") return fresh;
  return "If you trade it, write the kill line down first, and start at a size at which you can take that loss.";
}
/** What to expect after the search, or null when one version was tried or nothing is left. `line` comes from lineOf(). */
export const expectWords = (s, line) => { const bare = (v) => paceWords(s, v).replace(" of the account", ""); return line && line.pace < 0.995 * line.was ? `Expect about ${paceWords(s, line.pace)} a trade, not ${bare(line.was)}. Give or take ${bare(line.give)}.` : null; };

/** For a strategy that wins often and loses big: the loss that isn't in the file. Null for any other. */
export const rareWords = (s) => (s.alive && s.rare ? `It wins often and loses big: one loss of ${moneyWords(s.rare.takes, s.currency)} would take the whole profit. The biggest so far is ${moneyWords(s.rare.biggest, s.currency)}.` : null);

/** What kills it, as short lines: what, and at what point. */
export function killLines(s) {
  if (!s.alive) return ["Dead on arrival: it made no profit"];
  const cash = (v) => moneyWords(v, s.currency), t = s.tries, { tries, ideas } = s.asked;
  const v = s.asked.by ? { by: s.asked.by, chance: s.asked.chance } : null, point = costPoint(s);
  return [
    v ? strictWords(s, v, { tries, ideas }).replace(/\.$/, "") : t ? `${t.ideas.dead > 10000 ? "More than 10,000 versions, however you count them" : `${plural(t.ideas.dead, "unrelated idea")}, or ${t.settings.dead > 10000 ? "" : "about "}${n0(t.settings.dead)} settings of one`}, and luck usually does as well` : whyWords(s, { why: "untested", test: s.luck }).replace(/\.$/, ""),
    point.luck ? `${cash(point.at)} more cost a trade, and luck does as well. At ${cash(s.cost.profit)} the profit is gone` : `${cash(point.at)} more cost a trade, and the profit is gone`,
    `Without its ${plural(s.best.count, "best trade", "best trades")} of ${s.trades.toLocaleString("en-US")}, it made nothing`,
    ...(s.rare ? [`One loss of ${cash(s.rare.takes)} that isn't in the file. The biggest in it is ${cash(s.rare.biggest)}`] : []),
  ];
}
/** The kill line in one sentence, or why there is none. */
export function lineWords(s, line = s.line) {
  if (!s.alive) return "No kill line: it made no profit, so there is nothing to keep running.";
  if (!line) return s.luck.p === null ? "No kill line: too few trades, wins or losses to draw one." : "No kill line: after this many versions no edge is left to hold it to. Don't start it.";
  return `Kill line: ${ruleWords(s, line)}. So ${slowWords(s, line)}. It holds for the next ${plural(s.trades, "trade")}.`;
}

/**
 * The stamp on the picture and in the copied text: the page's own word, and its colour. Live trades speak first when they
 * crossed the line, lag behind it, can't be judged yet or passed the watch line. A file whose versions nobody counted gets
 * no green ALIVE.
 */
export function stampOf(s, { counted = true, live = null } = {}) {
  const { tries, ideas } = s.asked, v = vitals(s, { tries, ideas }), open = live?.trades || live?.ask ? live : null, crossed = open?.crossed ?? null, waits = askWords(open), lags = !!open && !crossed && open.like !== null && open.like < LIMITS.pace;
  const held = !!open && !waits && open.room !== null, used = held && !crossed && !!open.warned, ask = !counted && v.state === "alive" && tries === 1, own = ask ? "ALIVE?" : { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state];
  return { v, open, crossed, waits, lags, held, used, ask, own, tone: crossed ? "dead" : (waits || lags || used || ask) && v.state !== "dead" ? "doubt" : v.state, word: crossed ? "CROSSED" : waits ? "LIVE?" : lags ? "LAGGING" : used ? `${usedUp(open)}% USED` : own };
}

/**
 * How much more each trade could cost, for the page and the picture alike: the point where the sheet says DEAD with the
 * search counted. `luck` says that luck catches up there, before the profit itself is gone. With one version the two are
 * one point, a hair apart when the wins and the losses differ in size.
 */
export function costPoint(s, dead = s.cost.dead, gone = s.cost.profit) {
  return { at: dead > 0 ? dead : gone, luck: dead > 0 && dead < 0.99 * gone && moneyWords(dead, s.currency) !== moneyWords(gone, s.currency) };
}

/** The backtest and the trades it had not been judged on, in one sentence. `lead` names those: "The next 68, never seen before". */
export const revealWords = (s, late) => `${plural(s.trades, "trade")}: ${moneyWords(s.net, s.currency, true)}. ${late.lead}: ${moneyWords(late.net, s.currency, true)}.`;

/** How long a text is where posts are counted: a minus sign, an ellipsis and most Asian scripts count twice. */
export const postLength = (words) => [...words].reduce((n, c) => n + (c.codePointAt(0) > 4351 ? 2 : 1), 0);
/** The start of a name that is too long for where it stands. */
export function clip(words, fits) { if (fits(words)) return words; const c = [...words]; do c.pop(); while (c.length > 1 && !fits(`${c.join("").trimEnd()}…`)); return `${c.join("").trimEnd()}…`; }
export const POST = 280 - 2 - 23; // a post, less an empty line and the link, which counts as 23 whatever its length
/** What people paste: the state, the odds, what to expect and what came after. It fits in one post with its link. */
export function shareText(s, { name = "", home = "", cost = 0, best = 0, market = 0, counted = true, live = null, reveal = null } = {}) {
  const { tries, ideas } = s.asked, q = stampOf(s, { counted, live }), { v, open } = q, net = moneyWords(s.net, s.currency, true);
  const after = q.crossed ? `It crossed the kill line at trade ${q.crossed.toLocaleString("en-US")}.` : q.lags ? `Results this bad come ${chanceWords(open.like).replace(/^1 time/, "about 1 time")} while it works.` : reveal ? null : q.waits ? "Not judged yet." : q.held ? `${usedUp(open)}% of the kill line is used up.` : null;
  const lines = [
    `${q.own}${{ "ALIVE": ": this file didn't kill it.", "ALIVE?": "" }[q.own] ?? "."} ${q.ask ? `Versions not counted. If this was the only one: luck does this well ${chanceWords(v.chance)}.` : whyWords(s, v, { tries, ideas })}`,
    s.alive && expectWords(s, s.line),
    reveal ? revealWords(s, reveal) : `${plural(s.trades, "trade")}, ${net}${market ? ", with the market's own move in it" : cost > 0 || best > 0 ? " as tested" : ""}.`,
    open && !reveal ? `Live: ${plural(open.trades, "trade")}, ${moneyWords(open.net, s.currency, true)}. ${after ?? ""}`.trim() : after,
  ].filter(Boolean), title = "Kill Sheet", room = () => POST - postLength([title, ...lines].filter(Boolean).join("\n"));
  // too long: the least needed words go first, and what went wrong since stays to the end
  for (const [what, less] of [[/ Give or take .*$/, ""], [/^(Live: .* )?Results this bad come (about .*) while it works\.$/, "$1Bad luck does this $2."], [/ of the account a trade/, " a trade"], [/(It crossed the kill line) at trade [\d,]+/, "$1"], [/ is already in the file/, " is in the file"], [/^Expect about .*/, ""]]) if (room() < 0) for (let i = 0; i < lines.length; i++) lines[i] = lines[i].replace(what, less);
  const left = room() - 2;
  return `${title}${name && left >= Math.min(8, postLength(name)) ? `: ${clip(name, (w) => postLength(w) <= left)}` : ""}\n${lines.filter(Boolean).join("\n")}${home ? `\n\n${home}` : ""}`;
}

const percent = (v) => `${v < 0.1 ? Number((100 * v).toPrecision(2)) : whole(100 * v)}%`;
const counted = (v) => Number(v.toPrecision(3)).toLocaleString("en-US");
/** What is missing before the live trades can be judged, in a few words, or null when nothing is. */
export const askWords = (live) => (live?.ask ? { symbol: "Say which market is this strategy's.", currency: "Give both files in one currency.", account: "Give the account when it went live.", size: live.shows !== null && !live.why ? "Confirm the live size." : "Give the live size.", whole: "Draw the sheet on whole positions." }[live.ask] : null);
/** The live size that the files read as: "17%", or "10% to 100%" when it changed on the way. */
export const readWords = (live) => (live.high > 1.1 * live.low ? `${percent(live.low)} to ${percent(live.high)}` : percent(live.shows ?? live.by));
/** Why the live size is a question, and what to answer. */
function sizeWords(live) {
  const about = percent(live.shows ?? 1), few = live.why === "few";
  const why = live.why === null ? `They read as ${readWords(live)} of the backtest's size. Is that what you trade?`
    : live.counts ? `The live file has about ${counted(live.counts[0])} a trade and the backtest ${counted(live.counts[1])}, and ${few ? "there are too few trades" : "there are no prices"} to tell what one of them is worth.`
    : { few: "There are too few trades to read their size from.", prices: "Their size can't be read without prices in both files.", markets: "The backtest trades several markets, so the files can't show their size.",
      mixed: "A few of them are far larger or smaller than the rest, as when the micro and the mini stand in one list, so no one size fits them. Give only the trades of one kind, and their size.",
      varies: `They look about ${about} as large as the backtest's. Its own sizes change too, so that can be your size or a different market.`,
      either: `By the number of units and by the money in them they read as ${percent(live.low)} and ${percent(live.high)} of the backtest's size, and the backtest kept both steady.` }[live.why];
  return `${why}${live.why === null || live.why === "mixed" ? "" : ` ${askWords(live)} 100% is the backtest's own.`}${live.why === "varies" ? " One size has to hold for the whole list: if yours grew, give only the trades since then." : ""}`;
}

/** How much of the kill line the live trades have used up, as whole percent. */
export const usedUp = (live) => Math.max(0, Math.min(99, Math.ceil(100 * (1 - live.room))));
/** The live trades in one short line, for the stamp. */
export const stampWords = (s, live) => `Live: ${plural(live.trades, "trade")}, ${moneyWords(live.net, s.currency, true)}. ${usedUp(live)}% of the kill line is used up.`;
/** Where the live trades stand. `live` comes from liveOf(), `line` is the line it was held to; `named` says which, when the screen shows another. */
export function liveWords(s, live, line = s.line, { named = false } = {}) {
  if (live.ask === "symbol") return `The live file holds ${symbolWords(live.symbols)}. ${askWords(live)} Until then nothing is judged.`;
  const late = live.late ? `The live file's clock is ${Number((Math.abs(live.late) / 60).toFixed(2))} ${Math.abs(live.late) === 60 ? "hour" : "hours"} ${live.late > 0 ? "ahead of" : "behind"} the backtest's. ` : "", both = `${late}${live.left ? `${live.left === 1 ? "1 of these trades is" : `${live.left.toLocaleString("en-US")} of these trades are`} already in the backtest, so ${live.left === 1 ? "it was" : "they were"} left out. ` : ""}${live.over ? `${live.over === 1 ? "1 of these trades" : `${live.over.toLocaleString("en-US")} of these trades`} closed before the backtest ends and ${live.over === 1 ? "isn't" : "aren't"} in it, so ${live.over === 1 ? "it counts" : "they count"} as live. For a fair line, cut the backtest at the day it went live. ` : ""}${live.undated ? `Without dates the sheet can't tell which trades are new, so all ${live.trades.toLocaleString("en-US")} are taken as live. ` : ""}`;
  if (!live.trades) return `${both}No trade is left. Give a file with trades that closed after the backtest.`;
  const sum = `${both}${plural(live.trades, "trade")} since`, made = moneyWords(live.net, s.currency, true);
  if (live.ask === "currency") return `${sum}, in ${live.currency}. The backtest is in ${s.currency}, so they can't be compared. ${askWords(live)}`;
  if (live.ask === "account") return `${sum}: ${made}. This strategy is judged by share of the account, and the live file doesn't say how large the account was. ${askWords(live)} Until then nothing is held to the kill line.`;
  if (live.ask === "whole") return `${sum}: ${made}. The backtest lists the parts of a position as trades of their own, and this file doesn't. ${askWords(live)}`;
  if (live.ask === "size") return `${sum}: ${made}, or ${paceWords(s, live.pace)} a trade. ${sizeWords(live)} Until you answer, nothing is held to the kill line.`;
  const sizes = live.high > 1.1 * live.low || percent(live.by) !== "100%" || live.from === "you" ? readWords({ ...live, shows: null }) : null;
  const head = `${sum}${sizes ? `, at ${sizes} of the backtest's size` : ""}: ${made}, or ${paceWords(s, live.pace)} a trade.${sizes && sizes !== "100%" ? ` At the full size that is ${paceWords(s, live.full)} a trade.` : ""}${live.shows ? ` The files show about ${percent(live.shows)} of the size, not ${percent(live.by)}. Check that first.` : ""}`;
  if (!live.line) return head;
  if (live.crossed) return `${head} It crossed the kill line at trade ${live.crossed.toLocaleString("en-US")}. Switch it off.${live.creeps ? ` It has hardly fallen, but it is too slow: the line asks for ${paceWords(s, line.climb)} a trade.` : ""}`;
  const more = live.trades > s.trades ? " It has now traded longer than its backtest: draw a new sheet with all the trades." : "";
  const like = live.like === null ? "" : live.full >= line.pace ? ` That is at or above the ${paceWords(s, line.pace)} to expect.` : ` Expect ${paceWords(s, line.pace)}. A strategy that still works, after a backtest like this one, does this badly ${chanceWords(live.like).replace(/^1 time/, "about 1 time")}.`;
  const rare = live.like !== null && live.like < 0.02 ? ` That is rare. Before the next trade, check the fills, the costs and the rules. It is one look, not a verdict: ${LOOKS}.` : "";
  return `${head}${like}${rare} It has used up ${usedUp(live)}% of the kill line${named ? ` as tested, ${fallWords(s, line.line)}` : ""}.${live.warned ? ` It passed the watch line at trade ${live.warned.toLocaleString("en-US")}: 1 healthy strategy in 5 gets there.` : ""}${more}`;
}
/** How often a healthy strategy shows a rare result at some look, from study.json. */
const LOOKS = "looked at after every trade, about 1 healthy strategy in 8 sees this at some point, and up to 1 in 4 when it wins often";
