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
  const digits = short && a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : short && a >= 1e4 ? `${(a / 1e3).toFixed(a >= 1e5 ? 0 : 1)}K` : a >= 100 || a === 0 ? whole(a) : a >= 1 ? a.toFixed(2) : String(Number(a.toPrecision(2)));
  return `${sign}${mark}${digits}${currency && !mark && !short ? ` ${currency}` : ""}`;
}

/** "1 time in 50", "9 times in 10", "almost every time". */
export function chanceWords(p) {
  if (p >= 0.995) return "almost every time";
  if (p >= 0.28) return `${Math.round(100 * p)} times in 100`;
  const n = 1 / p;
  return `1 time in ${n >= 1e6 ? "over a million" : n >= 100 ? Number(n.toPrecision(2)).toLocaleString("en-US") : Math.round(n)}`;
}

/** The kills as short lines: what, and at what point. */
export function killLines(s) {
  const cash = (v) => moneyWords(v, s.currency);
  if (!s.alive) return ["Dead on arrival: it made no profit"];
  const t = s.tries;
  return [
    t ? `${t.coin > 10000 ? "Over 10,000 tries" : plural(t.coin, "try", "tries")}, and luck usually does as well (in doubt ${t.evidence < 1 ? "from the first" : `after ${t.evidence > 10000 ? "10,000+" : t.evidence.toLocaleString("en-US")}`})` : "Too few trades or losses to tell from luck",
    `${cash(s.cost.profit)} more cost a trade, and the profit is gone${s.cost.evidence ? ` (in doubt from ${cash(s.cost.evidence)})` : ""}`,
    `${s.best.count} best ${s.best.count === 1 ? "trade makes" : "trades make"} all the profit, of ${s.trades.toLocaleString("en-US")}`,
  ];
}

export function shareText(s, { name = "", home = "", tries = 1 } = {}) {
  const fall = (v) => (s.drawdown.share ? `${(100 * v).toFixed(1)}%` : moneyWords(v, s.currency));
  return [
    `KILL SHEET${name ? `: ${name}` : ""}`,
    `${plural(s.trades, "trade")}, ${moneyWords(s.net, s.currency, true)}`,
    "", s.alive ? "It dies at:" : null, ...killLines(s).map((l) => `✕ ${l}`),
    s.luck.p !== null && s.alive ? `One try: luck does this well ${chanceWords(s.luck.p)}.${tries > 1 ? ` After ${tries.toLocaleString("en-US")} tries: ${chanceWords(-Math.expm1(tries * Math.log1p(-s.luck.p)))}.` : ""}` : null,
    s.drawdown.line ? `Switch it off ${fall(s.drawdown.line)} below its high (the backtest's worst was ${fall(s.drawdown.backtest)}).` : null,
    home ? `\n${home}` : null,
  ].filter((l) => l !== null).join("\n");
}
