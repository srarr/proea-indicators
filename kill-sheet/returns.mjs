// Kill Sheet for daily returns and equity curves: the reader, the numbers and the words of a file without trades.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// A day is not a trade. Days in one position lean on each other, and an equity that moves only when a trade closes books weeks
// on one day. So everything here is counted in calendar months. Only the market is taken out by the file's own rows, because how
// much of it was held can change from week to week: curves.mjs measures what each step does to strategies that know nothing.
// No dependencies, no network, no Node imports: the page, the command line and the study run the same code.
//
//   import { readBytes } from "./reader.mjs";
//   import { asCurve, asPrices, curveSheet } from "./returns.mjs";
//   const curve = await readBytes(bytes, asCurve);          // a curve, or a list of trades when the file is one
//   const sheet = curveSheet(curve, { prices: await readBytes(more, asPrices), tries: 100 });
import { LIMITS, bestOf, killSheet, lineOf, luck, quantile, separate, vitals } from "./kill-sheet.mjs";
import { KillSheetError, cells, parseTrades, when } from "./reader.mjs";
import { POST, chanceWords, clip, day, inHundred, moneyWords, nowWords, paceWords, plural, postLength, ruleWords, shareWords, slowWords, stampOf, underWords, versionsWords, whole } from "./words.mjs";

/**
 * `window`: the rows in a stretch, in which the exposure is measured. `fit`: the share of the strategy's days that the prices
 * must explain, or they are another market's. `same`: above this share it is the market itself. `adds`: a strategy that holds
 * this many times more after it lost than after it gained can't be ALIVE. Set on other seeds than the ones in curves.json.
 */
export const CURVE = { window: 20, fit: 0.4, same: 0.98, adds: 1.5 };

const DAY = 864e5, { split, amount, tidy, rank } = cells, sum = (x) => { let s = 0; for (const v of x) s += v; return s; }, middle = (x) => quantile([...x].sort((a, b) => a - b), 0.5);
const fail = (words, more = {}) => { throw Object.assign(new KillSheetError(words), more); };

/* ---------- reading ---------- */

const EQUITY = /\b(?:equity|nav|net asset value|net liquidation|net worth|portfolio|account|balance|capital|wealth|growth|value|cum\w*)\b/, RETURN = /\b(?:returns?|rets?|pct change|perf(?:ormance)?)\b/, OWN = /\b(?:strateg(?:y|ies)|portfolio|system|algo\w*|bot|model)\b/;
/** In another language a name counts whole, with its unit at most: a strategy can be called Hochfrequenz, 沪深300增强 or 종가 베팅. `other` is what counts anywhere. */
const alone = (words, other) => new RegExp(`${other.source}|^(?:${words.source})(?=$|（| (?:in )?(?:.|[万亿萬億千百][元股手]|[前后後不]复权|eur|usd|chf|gbp)$)`);
const MARKET = alone(/(?:沪深 ?300|上证(?:综指|指数)?|中证 ?\d+|恒生指数|大盘|大盤|日経(?:平均|225)?(?:株価)?|코스피(?: ?200)?)(?:指数|收益率?|净值|涨跌幅|收盘价?)*/, /基准|基準|买入(?:并|後|后)?持有|ベンチマーク|벤치마크|бенчмарк|bench|\bmarket\b(?! (?:value|neutral|making|timing))|\basset\b(?! value)|buy ?(?:and|&|n)? ?(?:and )?hold|\bb ?& ?h\b|\bhodl\b|^(?:spy|spx|qqq|gspc|\^gspc|sp ?500|s&p ?500|btc|btcusdt?|btc-usd)(?: (?:returns?|rets?|close|price|index))?$/); /** Names that say only that it is the market. A ticker says that it is a price. */
const BESIDE = /bench|基准|基準|ベンチマーク|벤치마크|бенчмарк|\bmarket\b|hold|持有/, LOG = /\blog(?!in|istic| ?reg)|\bln\b/;
const PRICE = [/\badj\w* close\b|(?:复权|復權|调整|調整)[后後]?(?:收盘|收盤|收市|終値)/, alone(/(?:收盘|收盤|收市)(?:价格?|價格?|指数|指數)?|終値|종가|(?:schluss(?:kurs)?|cierre|fechamento|chiusura|cl[oô]ture|закрытие)(?: (?:adj|aju|agg|rett|ber|скор)[^ ]*)?/, /\bclos(?:e|ing)\b(?! (?:time|date|at)\b)/), /^(?:price|last|settle\w*|rate|zuletzt|zamkni[eę]cie|基準価額)(?=$|\b| )/];
/** The word for the day's high says that a table holds prices. */
const HIGH = alone(/最高(?:价格?|價格?)?|高値|고가|(?:tages)?hoch(?:kurs)?|h[oö]chst(?:kurs)?|m[aá]xim[oa]|massimo|plus haut|максимум/, /\bhigh\b(?! ?water)/);
/** Columns that stand beside a result and are none, and columns that only a list of trades has. */
const ASIDE = alone(/(?:开盘|開盤|最高|最低|[前昨]收[盘盤]?)(?:价格?|價格?|净值|淨值|权益|指数|指數)?|涨跌[幅额]?|漲跌[幅額]?|振幅|[换換]手率?|成交(?:量|额|額|金额|金額|笔数)?|始値|高値|安値|出来高|売買(?:高|代金)|시가(?:총액)?|고가|저가|거래(?:량|대금)|(?:最大|当前|当日|日|总|平均|目标|策略|组合)*(?:回撤|仓位|倉位|持仓)(?:率|幅度|比例|市值|数量|金额|成本)?|er[oö]ffnung(?:skurs)?|(?:tages)?(?:hoch|tief)(?:st)?(?:kurs)?|h[oö]chst(?:kurs)?|apertura|abertura|ouverture|открытие|m[aá]xim[oa]|m[ií]nim[oa]|massimo|plus (?:haut|bas)|максимум|минимум|volum[ei]n?|объ[её]м/, /draw ?down|under ?water|duration|\bdd\b|exposure|leverage|position|signal|turn ?over|sharpe|sortino|rolling|volatil|\bvol(?:ume)?\b|\bcash\b|holding|\bcount\b|\btrades?\b|\bfees?\b|commission|\bweight(?!ed)|\bload\b|high ?water|\bpeak\b|risk ?free|\brf\b|^(?:open|high|low|pre(?:v(?:ious)?)? ?close)\b/);
/** A profit in money, by its name or by the sign of a currency behind it, unless the name says percent anywhere. 0.1% is a cost and no unit. And the names that an account has. */
const MONEY = /\b(?:p ?& ?l|p\/l|pnl|profits?|gains?|loss|gewinn|verlust|g ?& ?v|ganancias?|beneficios?|lucro|résultat|прибыль)\b|(?:盈[亏虧]|[损損]益|손익)(?![率율률])|利润|利潤|利益/, CASH = /(?:^|[ (（])(?:[$€£¥₩]|[万萬]?[元円圓]|원)[)）]?$/, WORTH = /\bvalue\b|wert|\bvalor|资产|資産|자산|(?:净值|淨值)(?!增长|增長|收益|涨|漲)|기준가|权益|權益|余额|餘額|资金|資金|残高|評価額|잔고|잔액|평가|\bsaldo|\bverm[oö]gen\b|\bkapital\b|\bpatrimonio|^(?!.*\b(?:returns?|rets?|perf(?:ormance)?)\b).*\b(?:portfolio|account|fund|growth)\b/, EARNED = /\bnet\b(?! (?:\w+ )?(?:value|worth|equity|balance)\b)|\b(?:result|ergebnis|resultado)\b|收益|収益|수익/, PERCENT = /(?:^|[^\d ]) ?%|\b(?:pct|perc|per cent)/, ACCOUNT = /\b(?:equity|nav|net asset value|net liquidation|net worth|balance|capital|wealth)\b/;
/** Names of a running return, and of a return, that say so in any language. `df.pct_change()` holds fractions, whatever its name says. */
const RUNS = /\b[ck]um|累(?:计|計|积|積)(?!(?:单位|單位)?(?:净值|淨值)(?!增长|增長|收益|涨|漲))|누적|\bacumulad/, RATE = /收益率|报酬率|報酬率|リターン|수익률|rendite|\brendimiento|\brentabilidad|\bgrowth\b(?! of\b)|доходност/, EACH = /\b(?:dai|week|month)ly (?:(?:net|gross|fund|strategy|portfolio|benchmark|market|excess|log|simple) )*(?:returns?|rets?|growth)\b|\b(?:returns?|rets?)\W+(?:dai|week|month)ly\b(?! [a-z])|\b(?:tages|wochen|monats)(?:rendite|ertrag)|\b(?:diari[oa]|semanal|mensual)\b|(?:^|基准|基準)[日周週月](?:度|次|间|間)?(?:(?:净|淨)?(?:收益|回报|回報|报酬|報酬|涨|漲|リターン)|(?:净值|淨值)(?:增长|增長|收益|涨|漲))|每[日周週月](?:净|淨)?(?:收益|回报|回報|报酬|報酬|涨|漲)|(?:월간|일간|월별|일별) ?수익/, unitOf = (name) => PERCENT.test(name) && !/\bpct change\b/.test(name);
/** The names that a column of dates has. */
const WHEN = /\b(?:date|time|datetime|timestamp|day|week|month|period|fecha|data|datum)\b|日期|时间|時間|日付|날짜|дата/i;
const TRADES = /\b(?:side|type|direction|action|qty|quantity|contracts?|shares|lots?|entry|exit|open(?:ed)? (?:time|date|at)|clos(?:ed?|ing) (?:time|date|at)|symbol|ticket|order|trade (?:#|id|no|number))\b/;

/** A count of trades beside a profit, and a profit that says how long it took: such a row is a day or a month, not a trade. */
const TALLY = /^(?:#|no\.?|number|count|total)? ?(?:of )?(?:closed )?trades(?: count| closed| taken)?$|^trade count$/, SPAN = /\b(daily|day|weekly|week|monthly|month)(?:'?s)? (?:net |realized |total )?(?:p ?& ?l|pnl|p\/l|profit|gain|result)/;

const PLAIN = /^\s*[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?\s*%?\s*$/i, blank = (x) => x === null || x === undefined || /^\s*(?:-?nan|none|null|n\/a|-?inf)?\s*$/i.test(String(x));
/** Whether a column writes 0,0123 for 0.0123. A curve's 1.012 is never a thousand. */
const comma = (col, sep) => col.some((x) => typeof x === "string" && x.includes(",") && (x.includes(".") ? x.lastIndexOf(",") > x.lastIndexOf(".") : /,(?!\d{3}(?!\d))/.test(x) || (sep !== "," && /^\D*0,/.test(x))));
const number = (x, by) => (typeof x === "number" ? x : blank(x) ? null : !by && PLAIN.test(x) ? parseFloat(x) : by && /^\s*[-+]?\d+,?\d*e[-+]?\d+\s*$/i.test(x) ? parseFloat(x.replace(",", ".")) : amount(x, by));
/** The names of some columns, never cut inside one: what doesn't fit is counted. */
const listing = (cols, most = 200) => { const all = cols.map((c) => c.shown); let n = 0, size = 0; while (n < all.length && (n < 1 || size + all[n].length <= most)) size += all[n++].length + 2; return `${all.slice(0, n).join(", ")}${n < all.length ? ` and ${all.length - n} more` : ""}`; };
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** A cell's time. "2024-03", "03/2024", "Mar 2024", "Mar-24" and "2024年3月" are the last day of March: that is when the month's result was known. */
const time = (x, how) => {
  const m = /^\s*(?:(\d{4})(?:[-/]|年)(\d{1,2})月?|(\d{1,2})[-/](\d{4})|([a-z]{3,9})\.?[-/, ]*'?(\d{4}|\d{2}))\s*$/i.exec(x ?? ""), k = m && (m[5] ? MONTHS.findIndex((q) => q.startsWith(m[5].toLowerCase())) + 1 : +(m[2] ?? m[3])), y = m && +(m[1] ?? m[4] ?? m[6]);
  return m ? (k >= 1 && k <= 12 ? Date.UTC(y < 100 ? y + (y < 70 ? 2000 : 1900) : y, k, 0) : null) : when(typeof x === "string" ? x.replace(/^\s*(\d{4})年(\d{1,2})月(\d{1,2})日/, "$1-$2-$3") : x, how);
};
/** The same table with its months in a form that `time` reads, where a name settles what the numbers are: a Year beside a Month, and 201203 or 03.2012 in a column that is called a month or a date. */
function monthly(rows) {
  const h = rows.slice(0, 12).findIndex((r) => r.some((x) => WHEN.test(tidy(x)) || /^year$/.test(tidy(x)))); if (h < 0) return rows;
  const head = rows[h].map(tidy), y = head.indexOf("year"), m = head.indexOf("month"), body = rows.slice(h + 1).filter((r) => r.length > 1), all = (k, re) => k >= 0 && body.length > 4 && body.every((r) => re.test(String(r[k] ?? "").trim()));
  if (!head.includes("day") && all(y, /^(?:19|20)\d\d$/) && all(m, /^(?:0?[1-9]|1[0-2]|[a-z]{3,9})$/i)) return rows.map((r, i) => (i < h || r.length < 2 ? r : r.flatMap((x, k) => (k === m ? [] : k !== y ? [x] : i === h ? ["Month"] : /^\s*\d/.test(String(r[m])) ? [`${String(x).trim()}-${String(r[m]).trim()}`] : [`${String(r[m]).trim()} ${String(x).trim()}`]))));
  const at = head.findIndex((x) => x && !x.replace(WHEN, "").trim()), [six, dot] = [/^((?:19|20)\d\d)(0[1-9]|1[0-2])$/, /^(0?[1-9]|1[0-2])\.((?:19|20)\d\d)$/], put = all(at, six) ? (x) => x.replace(six, "$1-$2") : all(at, dot) ? (x) => x.replace(dot, "$2-$1") : null;
  return put ? rows.map((r, i) => (i <= h || r.length < 2 ? r : r.map((x, k) => (k === at ? put(String(x).trim()) : x)))) : rows;
}

/** A table with a date in each row and numbers beside it: { days, columns: [{ name, shown, v, signed }] }, oldest row first. Null for any other file. */
function dated(input) {
  let rows = input?.rows, sep = ",";
  if (typeof input === "string") {
    const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), top = text.split("\n").filter((l) => l.trim()).slice(0, 60);
    sep = [";", "\t", "|"].find((c) => top.filter((l) => l.includes(c)).length >= 0.8 * top.length) ?? ",";
    rows = split(text, sep, true);
  }
  if (!rows || rows.length < 5) return null;
  rows = monthly(rows);
  const isDay = (x) => (typeof x === "number" ? x > 20000 && x < 80000 : !PLAIN.test(x ?? "") || /^\s*(?:(?:19|20)\d{6}|1\d{9}(?:\d{3})?)\s*$/.test(x)) && [false, true, "year"].some((how) => time(x, how) !== null);
  // the first row with a date and a number; what stands above it are names, in one row or more (as some price downloads have)
  // A workbook's dates are plain numbers, and so is an account of $50,000: one of them is the date and the others are numbers
  const from = rows.slice(0, 12).findIndex((r) => { const k = r.findIndex(isDay); return k >= 0 && r.some((x, i) => i !== k && (typeof x === "number" || !isDay(x)) && (number(x, false) ?? number(x, true)) !== null); });
  if (from < 0) return null;
  // which one: written as a date, or called one and nothing else, or the one that goes one way from row to row. "Equity end of day" has a day in its name too, so that settles only a tie
  const like = rows[from].flatMap((x, i) => (isDay(x) ? [i] : [])), odd = (i) => { const name = rows.slice(0, from).map((r) => tidy(r[i])).find((x) => WHEN.test(x)); let up = 0, down = 0; for (let k = from + 1; k < rows.length; k++) if (rows[k][i] > rows[k - 1][i]) up++; else if (rows[k][i] < rows[k - 1][i]) down++; return (name && !name.replace(WHEN, "") ? 0 : 1e9) + 2 * (up || down ? Math.min(up, down) : 1e8) + (name ? 0 : 1); };
  const at = like.length < 2 || typeof rows[from][like[0]] !== "number" ? like[0] : like.find((i) => typeof rows[from][i] !== "number") ?? like.map((i) => [odd(i), i]).sort((a, b) => a[0] - b[0])[0][1];
  const width = rows[from].length, head = rows.slice(0, from).filter((r) => !isDay(r[at])), body = rows.slice(from).filter((r) => isDay(r[at]));
  if (body.length < 5 || body.length < 0.95 * (rows.length - from) - 2) return null;
  // the order of day and month that reads every date, and keeps them in order
  const read = [false, true, "year"].map((how) => body.map((r) => time(r[at], how))).filter((t) => t.every((x) => x !== null)).map((t) => { const up = t.filter((x, i) => i && x > t[i - 1]).length, down = t.filter((x, i) => i && x < t[i - 1]).length; return { t, off: Math.min(up, down), falls: down > up }; }).sort((a, b) => a.off - b.off)[0];
  if (!read) return null;
  const order = body.map((r, i) => [read.t[i], r]); if (read.falls) order.reverse();
  if (read.off) order.sort((a, b) => a[0] - b[0]);
  const names = Array.from({ length: width }, (_, i) => [...new Set(head.map((r) => String(r[i] ?? "").replace(/^\uFEFF/, "").trim()).filter(Boolean))]), columns = [];
  for (let i = 0; i < width; i++) {
    if (i === at) continue;
    const col = order.map(([, r]) => r[i]), by = comma(col, sep), v = col.map((x) => number(x, by)), full = col.filter((x) => !blank(x)).length, shown = names[i].join(" "), name = tidy(shown.replace(/[<>]/g, " "));
    if (!full || v.filter((x) => x !== null).length < 0.95 * full) { columns.push({ i, name, shown, v: null }); continue; }
    if (v.every((x, k) => x !== null && x === v[0] + k * (v[1] - v[0])) && Math.abs(v[1] - v[0]) === 1) continue; // the row numbers that pandas writes
    columns.push({ i, name, shown, v, signed: col.filter((x) => /%\s*$/.test(String(x))).length > full / 2, raw: col.some((x) => typeof x === "number") });
  }
  // two columns with one name, or with none, are told apart by their place in the file: "#3" is the third
  const same = columns.map((c) => columns.filter((d) => d.shown === c.shown).length > 1);
  columns.forEach((c, k) => { c.shown = same[k] ? `${c.shown} #${c.i + 1}`.trim() : c.shown || "without a name"; });
  const clocks = order.some(([t]) => t % DAY), days = order.map(([t]) => Math.floor(t / DAY)), twice = days.filter((d, i) => i && d === days[i - 1]).length;
  return { days, columns, dated: tidy(names[at].join(" ")), hours: clocks || columns.some((c) => /^time$/.test(c.name)), twice };
}

/** How the rows stand in time: the usual days between two of them, and how full the calendar is. */
function spacing(days) {
  const own = [...new Set(days)], gaps = own.slice(1).map((d, i) => d - own[i]), gap = middle(gaps), span = own.at(-1) - own[0], every = gap <= 1.5 ? "day" : gap <= 10 ? "week" : gap <= 45 ? "month" : null;
  // weeks and months come evenly. Rows that don't are more likely one for each trade
  const even = every === "day" || !gaps.length ? true : gaps.filter((d) => Math.abs(d - gap) <= 0.3 * gap).length >= 0.8 * gaps.length;
  return { gap, every, even, full: gap <= 1.5 ? own.length / (1 + (5 / 7) * span) : (own.length * gap) / Math.max(1, span) };
}
/** Whether the numbers are a level that moves a little from row to row, and not returns around zero. A price can be 0.00002; a column called returns can't be that small and a level. */
const level = (v, name = "", unit = false) => { const q = v.filter((x) => x !== null), least = RETURN.test(name) ? 0.05 : 0; return q.every((x) => x > least) && !((least || RATE.test(name)) && (unit || q[0] !== 1 || middle(q.slice(1).map((x, i) => Math.abs(x / q[i] - 1))) > 0.06) && q[0] < 20 && jumpy(q)) && middle(q.slice(1).map((x, i) => Math.abs(x / q[i] - 1))) < (least || q.every((x) => x > 0.05) ? 0.2 : 0.05); };

/** Whether the numbers jump about their middle, as returns do, and don't walk away, as an account does. `equity.pct_change()` is still called equity. */
const walks = (v) => { const q = v.filter((x) => x !== null), m = sum(q) / q.length; return sum(q.slice(1).map((x, i) => (x - q[i]) ** 2)) / sum(q.map((x) => (x - m) ** 2)); }, jumpy = (v) => walks(v) > 1;
/** Whether percent stays small, hardly moves and gains less than 0.2 a year: a fund's returns that follow a rate. No running return is that calm. */
const calm = (v, gap) => { const q = v.slice(1).map((x, i) => x - v[i]), one = Math.max(1, gap); return v.every((x) => x > 0 && x < 5) && Math.sqrt(sum(q.map((x) => x * x)) / Math.max(1, q.length)) < 0.02 * Math.sqrt(one) && v.at(-1) - v[0] < 0.2 * v.length * one / 365; };
/**
 * Whether percent under a name that says each row, such as Weekly Return, stays one size: never a loss, never far from the middle, and no walk away from where it began. Bots,
 * credit funds and money funds do that. A running return walks, the more the longer it is, and most begin near 0. What would make 160,000 times the money in a year isn't taken for returns of each row.
 */
const stays = (v, gap) => { const m = middle(v); return v.every((x) => x > 0 && x < 25 && x < 6 * m) && v[0] > 0.2 * m && m * 365 < 1200 * Math.max(1, gap) && walks(v) >= Math.min(0.15, 10 / v.length); };
/** How many shares one became, or the other way round, as a log. A move is taken for a split when it is this large within 5%: the day has a move of its own. */
const SPLITS = [1.5, 2, 3, 4, 5, 6, 7, 8, 10, 15, 20, 25, 50, 100].map(Math.log), round = (x) => Math.sign(x) * (SPLITS.find((k) => Math.abs(Math.abs(x) - k) < 0.05) ?? 0);
/**
 * The moves that no strategy and no market made: money put in or taken out, or a split. { found: [move, row], far }, the largest first.
 * `g` is the running log, `t` the days. A move has to stand out from the 30 rows on each side, because a wild market has wild weeks, and a split has a round ratio.
 */
function jumps(t, g, market) {
  const near = 3 * middle(t.slice(1).map((d, i) => d - t[i])) + 2, moves = g.slice(1).map((x, i) => (t[i + 1] - t[i] > near ? 0 : x - g[i])), usual = (x) => middle(x.filter((v) => v).map(Math.abs)) || 0, all = usual(moves), far = moves.map((x, i) => [x, i + 1]).filter(([x]) => Math.abs(x) > 6 * all);
  return { far, found: far.filter(([x, i]) => Math.abs(x) > Math.max(market ? 0.35 : 0.12, 15 * Math.max(all, usual(moves.slice(Math.max(0, i - 31), i + 30)))) && (!market || round(x))).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])) };
}
const moved = (x) => `${x > 0 ? "rose" : "fell"} ${whole(100 * Math.abs(Math.expm1(x)))}%`;
/** What they mean, in a sentence, or nothing. */
function leaps(t, g, every, market) {
  const { far, found: [[big, at] = [0, 0], ...more] } = jumps(t, g, market), pays = "If money was put in or taken out, every number here is wrong. Then give returns, or the equity without it.", says = `${moved(big)} in one ${every}`;
  if (big && market) return `On ${day(t[at] * DAY)} the market ${says}. ${more.length ? `${plural(more.length, "more day looks", "more days look")} like that. If those were splits, give prices that are adjusted for them.` : "If that was a split, give prices that are adjusted for it."}`;
  if (big) return `On ${day(t[at] * DAY)} the account ${says}, far more than it moves otherwise. ${pays}`;
  const rose = far.filter(([x]) => x > 0); return !market && rose.length >= 6 && rose.length > 0.9 * far.length && sum(rose.map(([x]) => x)) > 0.3 * Math.abs(g.at(-1) - g[0]) ? `On ${rose.length} days the account rose far more than it moves otherwise. ${pays}` : null;
}

/** The same prices with each move that looks like a split taken out, and what the day did beside it left in. Null when there is none. */
function mended(prices) {
  const { found } = jumps(prices.t, prices.g, true); if (!found.length) return null;
  const off = new Map(found.map(([x, i]) => [i, round(x)])); let run = 0;
  return { ...prices, g: prices.g.map((x, i) => x - (run += off.get(i) ?? 0)), splits: { count: found.length, day: prices.t[found[0][1]] * DAY, move: found[0][0], every: spacing(prices.t).gap <= 1.5 ? "day" : "row" } };
}

/**
 * Whether a running return is in percent and not in fractions. How large its moves are doesn't tell: they grow with the account. So it is read both ways, and
 * each reading says how much the account moved a day, in stretches of 20 moves without the largest one. The right reading has moves that stay alike, and near what
 * accounts do. 10% a day for a whole stretch is no fraction. The three numbers were set on made-up accounts. `unit`: the name says percent, which counts for much, and not for
 * everything, because some files write 0.05 under "Return %". `parts`: the moves alone say fractions, by a clear margin. When the name says percent, growth() asks then.
 * `above`: how much worse the numbers do as the account itself, or -Infinity when they can't be one, if no first row is +50% or more. `both`: the same without that guess.
 */
function readings(seen, gap, unit) {
  const day = Math.sqrt(Math.max(1, gap)), sizes = (one) => {
    const y = seen.slice(1).flatMap((x, i) => (x === seen[i] ? [] : [((x - seen[i]) / Math.max(one / 100 || 1e-9, one + seen[i])) ** 2])), out = [];
    for (let i = 0; i < y.length && (!i || i + 10 <= y.length); i += 20) { const w = y.slice(i, i + 20), top = w.length > 2 ? Math.max(...w) : 0; out.push(Math.max(1e-9, Math.sqrt((sum(w) - top) / (w.length - (top ? 1 : 0))) / day)); }
    return out;
  };
  const off = (all) => { const q = all.map((v) => Math.log(v / 0.005)), m = sum(q) / q.length; return sum(q.map((v) => (v - m) ** 2)) / q.length + 0.07 * m * m; }, one = sizes(1);
  const [percent, parts] = [off(sizes(100)), one.some((v) => v > 0.1) ? Infinity : off(one)], over = (q) => (seen.every((x) => x > 0) ? off(sizes(0)) - q : -Infinity);
  return { percent: percent < parts + (unit ? 1 : 0), parts: parts <= percent - 0.2, above: over(seen[0] < 0.5 ? Math.min(percent, parts) : percent), both: over(Math.min(percent, parts)) };
}
const usualOf = (list) => { const q = list.filter((x) => x !== 0); return Math.sqrt(sum(q.map((x) => x * x)) / Math.max(1, q.length)); };
/** The usual size of the first moves: later ones are as large as the account grew. */
const early = (seen) => seen.slice(1).map((x, i) => x - seen[i]).filter((x) => x).slice(0, 60), step = (seen) => Math.sqrt(sum(early(seen).map((x) => x * x)) / Math.max(1, early(seen).length));
/**
 * Whether numbers that move a little from row to row are a running return that never came back to 0 (true), or the account (false, and 0 when that has to be said). Null: ask.
 * No account begins below 0.5. From 20 on it is the account, but a name that says return (`back`) can begin in the middle of a run: ask, unless it is an index from 100, a whole
 * number or money. With % signs a name that says nothing (`mute`) is asked about from 50% on. In between the moves tell. When they don't, a first row near 1 or a whole number is the account when it is eight usual moves or more, because a running return
 * begins with one. A name that says nothing is a running return only when the account would have grown to five times its first row, and moves less steadily.
 */
function climbs(seen, gap, unit, named, back, signed, mute) {
  const a = seen[0], off = Math.abs(a - 100), index = off <= Math.min(10, 2 * step(seen)); if (unit) return a < 50 || (!index && (back ? signed || off > Math.min(60, 4 * step(seen)) || null : mute && a !== 100 && a < 1000 ? null : false)); if (a >= 20) return back && !index && a < 1000 && !Number.isInteger(a) ? null : false; if (named && a < 0.5) return true;
  const { above, both } = readings(seen, gap), near = a > 0.8 && a < 1.25, more = near || !back ? above : both; if (named || near) return Math.abs(more) >= 0.3 ? more > 0 : a === 1 || ((near || Number.isInteger(a)) && a > 8 * step(seen)) ? 0 : null;
  return a < 0.2 * Math.max(...seen) && above > 0.1;
}

/** The running growth (as a log) that a column holds, one number a day: { t, g }. Says in `notes` how it was read. */
function growth(table, col, { notes = [], capital = null, market = false, only = false } = {}) {
  const { days } = table, { gap } = spacing(days), v = [...col.v], keep = v.map((x) => x !== null), seen = v.filter((x) => x !== null), log = LOG.test(col.name), unit = col.signed || unitOf(col.name), runs = RUNS.test(col.name), rate = RETURN.test(col.name) || RATE.test(col.name), said = unit || runs || rate, price = market && !said && PRICE.some((re) => re.test(col.name)) && seen.every((x) => x > 0), back = !/\bindex\b|指数|指數/.test(col.name) && (rate || (runs && !ACCOUNT.test(col.name) && !WORTH.test(col.name))), even = back && !runs && calm(seen, gap), each = even && EACH.test(col.name) && (unit || seen[0] < 0.8), own = col.signed && !runs && EACH.test(col.name) && stays(seen, gap), shape = price || (!each && !own && level(seen, col.name, unit));
  const up = shape && !price && (said || (!EQUITY.test(col.name) && (!market || (!only && BESIDE.test(col.name) && seen[0] !== 1 && seen[0] < 2 * step(seen))))) && ((up) => (up && market && !said && gap > 3 ? null : up))(climbs(seen, gap, unit, said, back, col.signed, col.signed && !EQUITY.test(col.name) && !WORTH.test(col.name) && !/\bindex\b|指数|指數/.test(col.name))), flat = shape && !up, running = !flat && !each && !own && seen.length >= 60 && !EQUITY.test(col.name) && walks(seen) < 0.1 && Math.abs(seen[0]) < 0.2 * Math.max(...seen.map(Math.abs)), cum = up || running || runs, called = !market && !each && !own && EQUITY.test(col.name) && !(RETURN.test(col.name) && !cum) && !(seen.some((x) => x < 0) && jumpy(seen));
  const mine = market ? "Benchmark " : ""; // the name has to say still that it is the market
  if (even && unit && !each && (shape || running)) fail(`The column ${col.shown} holds small numbers that hardly move, like ${seen[0]}. If each is the return of its own row, call it ${mine}Monthly Return (%). If they run on from row to row, call it ${mine}Cumulative Return (%). If ${seen[0]} means ${seen[0]}%, write a % sign behind each number too.`);
  if (seen.length < 5) fail(`The column ${col.shown} has too few numbers.`);
  let g;
  // 0.08 a day under "Return (%)" is a calm fund's. At 0.04 the name and the size say two things, so the person has to. A workbook can show 0.04 as 4% there, and pandas keeps
  // fractions under "pct": those go by their size. A month of 0.3 is a bond fund's, because no strategy moves by 30% every month, and months without a loss that would make 8,000
  // times the money are percent under every name. With losses among them they can be a coin's. `steady`: rows that hardly differ, never lose and
  // would make 4 times the money in a year. Without a % in the name a bot can have done that, so up to 400 times the person is asked
  const low = !col.signed && !col.raw && unit && /%|percent|prozent/.test(col.name), percent = (list) => { const moves = list.filter((x) => x !== 0), usual = usualOf(list), bar = 0.12 * Math.sqrt(Math.max(1, gap)), from = low ? Math.min(0.5 * bar, 0.2) : bar, steady = each && usual * 365 > (unit ? 1.5 : 6) * Math.max(1, gap); return { money: usual / 100 > bar && !col.signed, is: col.signed || steady || usual > from || list.some((x) => x <= -1) || (usual > 0.4 * bar && list.every((x) => x >= 0) && sum(list.map((x) => Math.log1p(x))) > 9), steady, sure: col.signed || (!steady && (usual > 2.5 * bar || (!low && usual < 0.4 * bar))), torn: low && (even || usual > 0.125 * bar) && usual <= from && !steady, like: moves.find((x) => Math.abs(x) >= 0.5 * usual) ?? 0 }; };
  // A profit in money begins with one move. What begins at 20 of them (4 by the month) under a name that only ends in $ is the account. A name that adds up money, such as
  // 累计收益(元), stays a profit unless it is a value: the file can begin years after the account
  const first = cum || flat ? percent(early(seen)) : null, cash = CASH.test(col.name) && !ACCOUNT.test(col.name), profit = !market && first?.is && !unit && ((MONEY.test(col.name) && !RETURN.test(col.name)) || (cash && ((runs && (!WORTH.test(col.name) || EARNED.test(col.name))) || Math.abs(seen[0]) < Math.max(4, 20 / Math.sqrt(Math.max(1, gap))) * step(seen)))) && !ACCOUNT.test(col.name) && (cum || Math.abs(seen[0]) < 0.2 * Math.max(...seen.map(Math.abs)));
  if (up === null && unit) fail(`The column ${col.shown} begins at ${seen[0]}. That can be an account that began at 100, or a running return. If it is an account, call it ${mine}Equity. If it is a return of ${seen[0]}%, ${col.signed ? `call it ${mine}Cumulative Return` : "write a % sign behind each number"}.`);
  if (up === null && !profit) fail(`The column ${col.shown} begins at ${seen[0]}. That can be an account or a running return. If it is an account${seen[0] < 20 ? `, or ${seen[0]} times the start` : ""}, call it ${mine}Equity. If it is a return of ${seen[0]}%, write ${Math.abs(seen[0] - 100) > 60 ? "% in its name or" : "a % sign"} behind each number. If it is a fraction, multiply it by 100 and write a % sign behind each number.`);
  if (flat || profit || (called && !cum)) {
    let from = 0;
    if (profit || seen.some((x) => x <= 0)) {
      if (!profit && (Math.abs(seen[0]) > 0.02 * Math.max(...seen.map(Math.abs)) || (seen[0] > 0 && seen.every((x) => x >= 0)))) fail(`The column ${col.shown} falls to 0 or below, so the growth can't be read from it.`);
      if (!(capital > 0)) fail(profit ? `The column ${col.shown} looks like a running profit in money, and not like an account. If it is in percent, write a % sign behind each number. If it is the account itself, call it Equity. If not, add the account it started with to the number in every row, and call it Equity.` : `The column ${col.shown} starts at 0, so it is a running profit and not an account. Add the account it started with to the number in every row, and call it Equity.`, { needs: "capital" });
      if (profit && !MONEY.test(col.name) && Math.abs(seen[0] / capital - 1) < 0.1) fail(`The column ${col.shown} begins at ${seen[0]}, and you gave an account of ${whole(capital)}. If it is the account itself, call it Equity. If it is a profit, add the account it started with to the number in every row, and call it Equity.`);
      from = capital; notes.push(`${col.shown} was read as a running profit in money, on top of the account of ${whole(capital)} that you gave.`);
    }
    if (seen.some((x) => x + from <= 0)) fail("The losses are larger than the account given.");
    g = v.map((x) => (x === null ? null : Math.log(x + from)));
    if (!from && !log && !price && (up === 0 || (said && !market) || (cash && !market) || (!EQUITY.test(col.name) && seen[0] < 1000 && seen[0] !== 1 && seen[0] !== 100))) notes.push(`${col.shown} was read as an account: ${seen[0]} at the start and ${seen.at(-1)} at the end.`);
  } else if (cum) {
    const two = log ? null : readings(seen, gap, unit), by = col.signed || (two ? two.percent : percent(seen.slice(1).map((x, i) => x - seen[i])).is) ? 100 : 1;
    if (two?.parts && unit && !col.signed && (low || by === 100)) { const x = Number(seen.at(-1).toPrecision(4)); fail(`The column ${col.shown} ends at ${x}. By its name that is ${x}%, by its moves ${Number((100 * x).toPrecision(4))}%. If the name is right, write a % sign behind each number. If not, multiply the numbers by 100 and write a % sign behind each.`); }
    if (!log && seen.some((x) => x / by <= -1)) fail(`The column ${col.shown} falls below -100%.`);
    g = v.map((x) => (x === null ? null : log ? x / by : Math.log1p(x / by)));
    notes.push(`${col.shown} was read as a running ${log ? "log " : ""}return: ${seen.at(-1)} at the end is ${Number((100 * (log ? Math.expm1(seen.at(-1) / by) : seen.at(-1) / by)).toPrecision(4))}%.`);
  } else {
    const q = percent(seen), by = q.is ? 100 : 1;
    if (each && !unit && !q.is && usualOf(seen) * 365 > 1.5 * Math.max(1, gap)) { const x = Number(q.like.toPrecision(4)); fail(`The column ${col.shown} holds small numbers that hardly move, like ${x}. If ${x} means ${x}%, write a % sign behind each number. If it means ${Number((100 * x).toPrecision(4))}%, multiply the numbers by 100 and write a % sign behind each.`); }
    if (q.money) fail(`The column ${col.shown} has moves like ${q.like}. As returns that is too much, so it looks like money. Give the equity: a date and the account in each row.${walks(seen) < 0.5 ? ` If they are returns that run on from row to row, call it ${mine}Cumulative Return.` : ""}`, { money: true });
    if (!log && seen.some((x) => x / by <= -1)) fail(`The column ${col.shown} has a day that loses everything.`);
    // returns don't creep from row to row, a running return does. Asked only when the moves that this makes are large
    if (!(col.signed && EACH.test(col.name)) && !log && !even && (seen.length >= 60 ? walks(seen) < 0.1 : seen.length >= 24 && walks(seen) < 0.3) && sum(seen.map((x) => Math.abs(Math.log1p(x / by)))) > 6) fail(`The column ${col.shown} holds numbers that creep from row to row, as a running return does. If it is one, call it ${mine}Cumulative Return. If each is the return of its own row, ${col.signed ? `call it ${mine}Monthly Return` : "write a % sign behind each number"}.`);
    if (q.torn) { const x = Number(q.like.toPrecision(4)); fail(`The column ${col.shown} has moves like ${x}. By its name that is ${x}%, by its size ${Number((100 * x).toPrecision(4))}%. If the name is right, write a % sign behind each number. If not, multiply the numbers by 100 and write a % sign behind each.`); }
    if (!col.signed && q.like) notes.push(`${market ? "The market's returns" : log ? "Log returns" : "Returns"} like ${Number(q.like.toPrecision(4))} were read as ${Number((100 * q.like / by).toPrecision(4))}%.${q.sure ? "" : q.steady ? " If they are fractions, multiply them by 100 and write a % sign behind each." : " If that is wrong, write them with a % sign."}`);
    if (own && !each && !jumpy(seen)) notes.push(`${col.shown} was read as the return of each row. If the numbers run on from row to row, call it ${mine}Cumulative Return.`);
    // a row that is there twice counts once
    const copies = table.hours ? [] : days.flatMap((d, i) => (i && d === days[i - 1] && v[i] !== null && v[i] === v[i - 1] ? [i] : [])), empty = v.filter((x, i) => i && x === null).length; for (const i of copies) v[i] = null;
    if (copies.length) notes.push(`${plural(copies.length, "row is", "rows are")} there twice, and count${copies.length === 1 ? "s" : ""} once.`);
    if (empty) notes.push(`${plural(empty, "row has", "rows have")} no number, and count${empty === 1 ? "s" : ""} as 0.`);
    let run = 0; g = v.map((x) => (run += x === null ? 0 : log ? x / by : Math.log1p(x / by)));
  }
  if (capital > 0 && !market && !(profit || ((flat || (called && !cum)) && seen.some((x) => x <= 0)))) notes.push(`The account of ${whole(capital)} that you gave isn't used, because ${col.shown} is no profit in money.`);
  // one number a day: the last one. Hours tell nothing that months need
  const t = [], out = [];
  days.forEach((d, i) => { if (g[i] === null || !keep[i]) return; if (t.at(-1) === d) out[out.length - 1] = g[i]; else { t.push(d); out.push(g[i]); } });
  // a month that stands under its first day is known at its last
  if (gap > 20 && gap <= 45 && t.filter((d) => new Date(d * DAY).getUTCDate() === 1).length > 0.9 * t.length) t.forEach((d, i) => { const q = new Date(d * DAY); t[i] = Date.UTC(q.getUTCFullYear(), q.getUTCMonth() + 1, 0) / DAY; });
  const levels = flat || called || cum, zero = levels ? out[0] : 0;
  const leap = levels ? leaps(t, out, gap <= 1.5 ? "day" : "row", market) : null; if (leap) notes.push(leap); else if (levels && !market && !cum && seen[0] >= 1000) notes.push("Money put into the account or taken out counts as a gain or a loss.");
  return { t, g: out.map((x) => Number((x - zero).toFixed(8))), from: levels ? t[0] : t[0] - Math.max(1, Math.round(gap)), kind: levels ? "equity" : "returns" };
}

const NODATES = "Without dates the sheet can't tell days from trades. Give a table with a date and the equity in each row.";
/**
 * A strategy's returns or its equity, one row a day, a week or a month: { curve: true, t, g, from, kind, column, every,
 * bench, warnings }. `t` is in days, `g` the growth since the start, as a log. Null when the file is something else, such as
 * a list of trades. A file that holds several strategies is an error with their names in `columns`: `column` picks one.
 * It is handed to readBytes(), which asks it first.
 */
export function asCurve(input, { column = null, capital = null } = {}) {
  const table = dated(input);
  if (!table) {
    const [name, ...rest] = typeof input === "string" ? input.replace(/^\uFEFF/, "").split(/[\r\n]+/, 6) : [];
    if (name && /^["']?(?:equity|nav|portfolio|balance|account)[\w ]*["']?$/i.test(name.trim()) && rest.filter(Boolean).every((l) => PLAIN.test(l))) fail(`This is an equity curve, not a list of trades. ${NODATES}`);
    const says = tidy(name ?? ""); if (RETURN.test(says) && !/\btrades?\b/.test(says) && rest.filter(Boolean).length > 3 && rest.filter(Boolean).every((l) => PLAIN.test(l))) fail(`These are returns, not a list of trades. ${NODATES}`);
    const heads = name && /[,;\t|]/.test(name) ? name.split(/[,;\t|]/).map(tidy) : [], full = rest.filter((l) => l.trim());
    if (heads.length < 12 && full.length > 3 && heads.some((h) => RETURN.test(h) || EQUITY.test(h) || (h && !h.replace(WHEN, "").trim())) && !heads.some((h) => rank(h) < 90 || TRADES.test(h)) && full.every((l) => l.split(/[,;\t|]/).filter((x) => /\d/.test(x)).length > 1) && !listed(input)) fail(`${heads.some((h) => HIGH.test(h)) && heads.includes("low") ? "These look like a market's prices" : "This looks like returns or an equity"}, but no column has a date that can be read. Write it in one column, like 2024-03-31, or 2024-03 for a month.`);
    return typeof input === "string" ? undated(input) : null;
  }
  const { days, columns } = table, all = columns.filter((c) => c.v), { every, full, gap, even } = spacing(days), says = (c, re) => re.test(c.name), used = all.filter((c) => !says(c, ASIDE));
  const profit = columns.filter((c) => rank(c.name) < 90), named = used.filter((c) => !profit.includes(c) && !says(c, MARKET) && (says(c, EQUITY) || says(c, RETURN) || says(c, OWN)));
  // a profit column means trades, unless a full calendar of returns and equity stands beside it
  const calendar = every === "day" && full > 0.95 && !table.twice && days.length >= 60;
  if (profit.length && !(calendar && named.some((c) => says(c, EQUITY)) && named.some((c) => says(c, RETURN)))) {
    // a name of its market says nothing about the row, but a side, a size or an entry does: then it is a trade
    const daily = profit.find((c) => c.v), none = daily?.v.filter((x) => x === 0).length ?? 0, deal = TRADES.test(table.dated) || columns.some((c) => says(c, TRADES) && !/\bsymbol\b/.test(c.name)), row1 = !table.twice && even && full > 0.95 && days.length >= 24;
    const count = all.find((c) => TALLY.test(c.name) && c.v.some((x) => x > 1) && c.v.some((x, i) => i && x <= c.v[i - 1])), what = "Give the list of trades, or the equity: a date and the account in each row.";
    if (daily && !deal && count) fail(`This is a profit for each ${every ?? "row"}, not for each trade: the column ${count.shown} says how many trades each row holds. ${what}`);
    const span = calendar ? "day" : (SPAN.exec(daily?.name)?.[1] ?? /^(?:month|week)$/.exec(table.dated)?.[0])?.replace("daily", "day").replace(/ly$/, "");
    if (daily && !deal && span) fail(`This is a profit for each ${span}, not for each trade${none > 0.1 * days.length ? `: ${whole(none)} of ${whole(days.length)} ${span}s made exactly 0. A ${span} is not a trade` : calendar ? ": there is one row for each working day. A day is not a trade" : ""}. ${what}${calendar && none <= 0.1 * days.length ? " If it did make one trade every day, add a column with its side." : ""}`);
    if (daily && !deal && gap <= 3 && !table.twice && days.length >= 60) return doubted(input, `No two rows share a day. If a row is what a day made and not one trade, this test is worth nothing, because a day is not a trade. ${what}`);
    if (daily && !deal && row1 && every && every !== "day") return doubted(input, `There is exactly one row for each ${every}. If a row is what a ${every} made and not one trade, this test is worth nothing. ${what}`);
    return null;
  }
  if (columns.some((c) => says(c, TRADES)) || (!all.length)) return null;
  // a list of trades in a language that nobody here knows is told by its shape, and the reader of trades knows that shape.
  // Words beside the numbers, and no name that says returns or equity: that is no curve either
  if (!profit.length && listed(input)) return null;
  const prices = PRICE.map((re) => all.filter((c) => re.test(c.name) && !level0(c))).find((q) => q.length) ?? [], notes = [];
  if (!named.length && prices.length && (all.some((c) => HIGH.test(c.name)) || used.every((c) => prices.includes(c) || says(c, MARKET)))) fail("These are a market's prices, not a strategy's results. Give the strategy's returns or its equity first, and these as the prices of its market.");
  if (!named.length && used.length && used.every((c) => says(c, MARKET))) fail(`This file holds a market, not a strategy's results: ${listing(used, 100)}. Give the strategy's returns or its equity first, and this file as the prices of its market.`);
  if (!named.length && columns.some((c) => !c.v)) return null;
  if (table.twice && !table.hours) { if (table.twice > 0.01 * days.length) { if (named.some((c) => says(c, EQUITY))) fail("Several rows have the same date, so this looks like the equity after each trade. Give the list of trades: it says more. Or one row for each day."); if (named.length) fail("Several rows have the same date, so this isn't one return for each day. If each row is a trade, give the list of trades with its profit. Or give one row for each day."); return null; } }
  if (!every) fail(`There is only one row every ${whole(gap)} days. The sheet counts in months, so give a row for each day, week or month.`);
  // the strategy's own column: one that says so, then an equity, then returns
  const score = (c) => (says(c, OWN) ? -5 : 0) + (says(c, EQUITY) ? 0 : 1) + (/\bcum/.test(c.name) ? 0.6 : 0) + (/\bbalance\b/.test(c.name) ? 0.3 : 0) + (/gross/.test(c.name) ? 0.7 : 0), others = used.filter((c) => !says(c, MARKET) && !prices.includes(c) && !profit.includes(c));
  const best = [...named].sort((a, b) => score(a) - score(b)), pool = named.length ? best.filter((c) => score(c) === score(best[0])) : others, want = column === null ? null : tidy(column);
  const called = all.filter((c) => c.shown === column || c.name === want), pick = want !== null ? called.find((c) => c.shown === column) ?? (called.length === 1 ? called[0] : null) : pool.length === 1 ? pool[0] : null;
  if (want !== null && !pick) fail(`There is no column ${column}. The file has: ${listing(all)}.`);
  if (!pick) {
    // the names say high, low, cash or position, and nothing else is there: a strategy can be called Low Vol, so the person decides
    const left = all.filter((c) => c.name && !says(c, MARKET)); if (!pool.length && left.length && column === null) fail(`The file has only columns that usually stand beside a result: ${listing(left)}. If one of them is the strategy, pick it.`, { aside: true, columns: left.map((c) => c.shown) });
    if (!pool.length) return null; fail(`The file holds ${pool.length} strategies: ${listing(pool)}. Pick one. If you chose it after you saw them all, count all ${pool.length} as versions.`, { columns: pool.map((c) => c.shown) }); }
  let own; try { own = growth(table, pick, { notes, capital }); } catch (e) { if (e.money && !named.length) return null; throw e; } // without a name it can be anything
  if (want !== null && pool.length > 1) notes.push(`The file holds ${pool.length} strategies. If you chose this one after you saw them all, count all ${pool.length} as versions.`);
  // its market in the same table: a benchmark, a price, or the plain returns beside the strategy's own
  const beside = used.find((c) => c !== pick && says(c, MARKET)) ?? prices[0] ?? (says(pick, OWN) && !says(pick, EQUITY) ? used.find((c) => c !== pick && /^(?:daily )?returns?$/.test(c.name)) : null) ?? null;
  const bench = beside ? { ...growth(table, beside, { notes, market: true }), column: beside.shown } : null;
  if (all.length > 1 || !pick.name) notes.unshift(`The strategy was read from the column ${pick.shown}${bench ? `, and its market from ${bench.column}` : ""}.`);
  if (full < 0.6 || !even) notes.push("The rows are not evenly spaced. If each one is a trade, or the account after one, give the list of trades instead: it says more.");
  return { curve: true, source: own.kind, column: pick.shown, rows: days.length, every, ...own, bench, warnings: notes };
}
const listed = (input) => { try { return parseTrades(input).trades.length > 0; } catch { return false; } };
/** A column that is called a price and holds returns around zero, as some download tools write it. */
const level0 = (c) => !level(c.v, c.name);
/** The list of trades that the other reader finds, with a warning more. */
const doubted = (input, words) => { const set = parseTrades(input); return { ...set, warnings: [...set.warnings, words] }; };
/** Numbers without dates: an account moves a little from row to row, and of a result for each day many are exactly 0. A trade does neither. */
function undated(text) {
  const v = text.replace(/^\uFEFF/, "").trim().split(/\s*\n\s*/).map((l) => (PLAIN.test(l) ? parseFloat(l) : null)); if (v[0] === null) v.shift(); if (v.length < 60 || v.some((x) => x === null)) return null;
  if (v.every((x) => x > 0) && middle(v.slice(1).map((x, i) => Math.abs(x / v[i] - 1))) < 0.05 && walks(v) < 0.1) fail(`These ${whole(v.length)} numbers move a little from row to row, as an account does. This is an equity curve, not a list of trades. ${NODATES}`);
  if (v.length < 100) return null; const none = v.filter((x) => x === 0).length, small = v.every((x) => Math.abs(x) < 1);
  if (none >= (small ? 0.2 : 0.4) * v.length) fail(`${whole(none)} of these ${whole(v.length)} numbers are exactly 0. That looks like a result for each day, not for each trade. ${NODATES}`);
  return small && middle(v.map(Math.abs)) < 0.05 && listed(text) ? doubted(text, `The numbers are as small as returns for each day. If a row is a day and not a trade, this test is worth nothing. ${NODATES}`) : null;
}

/** The prices of the market it traded: any table with a date and a close. A benchmark's returns will do. */
export function asPrices(input) {
  const table = dated(input);
  if (!table) fail("The price file can't be read. It needs a date and a price in each row.");
  if (table.columns.some((c) => rank(c.name) < 90)) fail("The price file looks like a list of trades. It needs a date and a price in each row.");
  const all = table.columns.filter((c) => c.v && !ASIDE.test(c.name)), notes = [], bare = all.every((c) => !c.name) && all.length > 3, bars = bare && all[1].v.every((x, i) => all[2].v[i] <= Math.min(all[0].v[i], all[3].v[i]) && x >= Math.max(all[0].v[i], all[3].v[i]));
  const pool = bars ? [all[3]] : PRICE.map((re) => all.filter((c) => re.test(c.name))).find((q) => q.length) ?? all; // open, high, low and close without their names, as exchanges store them
  if (!pool.length || (bare && !bars)) fail(`The price file has ${pool.length ? "several columns without a name" : "no column with prices"}. It needs a date and a close in each row.`);
  if (pool.length > 1) fail(`The price file holds several markets: ${listing(pool, 160)}. Give a file with one.`);
  return { ...growth(table, pool[0], { notes, market: true, only: true }), column: pool[0].shown, warnings: notes };
}

/* ---------- months ---------- */

/** The growth at the end of a day: the last one known by then. Null before the first. */
function known({ t, g }) { let k = 0; return (d) => { while (k > 0 && t[k] > d) k--; while (k + 1 < t.length && t[k + 1] <= d) k++; return t[k] <= d ? g[k] : null; }; }

/**
 * The curve in calendar months: { end, r } each, the last day that was read and what the month returned. A first or last month
 * with less than half of its rows counts with its neighbour. A month without a row is a month in which nothing happened.
 */
export function monthsOf(curve) {
  const month = (d) => { const q = new Date(d * DAY); return 12 * q.getUTCFullYear() + q.getUTCMonth(); }, rows = new Map(), at = known(curve), out = [];
  for (const d of curve.t) if (d > curve.from || curve.kind === "returns") { const m = month(d), q = rows.get(m); if (q) { q.end = d; q.n++; } else rows.set(m, { end: d, n: 1 }); }
  const own = [...rows.keys()], usual = middle([...rows.values()].map((q) => q.n)), ends = []; let empty = 0;
  for (let m = own[0]; m <= own.at(-1); m++) { const q = rows.get(m); if (!q) empty++; ends.push(q ?? { end: Date.UTC(Math.floor(m / 12), (m % 12) + 1, 0) / DAY, n: usual }); }
  if (ends.length > 2 && ends[0].n < usual / 2) ends.shift();
  if (ends.length > 2 && ends.at(-1).n < usual / 2) ends.splice(-2, 1);
  let was = 0;
  for (const { end } of ends) { const g = at(end) ?? was; out.push({ end, r: Math.expm1(g - was) }); was = g; }
  return { months: out, empty };
}

const mean = (x) => sum(x) / Math.max(1, x.length), square = (x) => mean(x.map((v) => v * v));
/** The slope of `y` on `x`, and how much of the spread of `y` stays beside it. */
function slope(y, x) { const my = mean(y), mx = mean(x); let xy = 0, xx = 0, yy = 0; for (let i = 0; i < y.length; i++) { xy += (y[i] - my) * (x[i] - mx); xx += (x[i] - mx) ** 2; yy += (y[i] - my) ** 2; } const b = xx > 0 ? xy / xx : 0; return { b, all: yy, left: yy - b * xy }; }
/** The share of the spread of `y` that `b` times `x` explains. */
const alike = (y, x, b) => { const rest = y.map((v, i) => v - b * x[i]), [mr, my] = [mean(rest), mean(y)]; return 1 - square(rest.map((v) => v - mr)) / (square(y.map((v) => v - my)) || 1); };

/**
 * What the rows of the file say about how the market was held, `r` against its `m`: days for most files.
 * `fit`: the share of its moves that these prices explain, whatever it held. In each stretch of 20 rows its returns are set against
 * the market's, or all its moves are compared by size alone, for one that turns around every day. Near 0 for another market's
 * prices, and for an equity that only moves when a trade closes. The market's row may be the one before or after (`at`): a clock
 * can be a day off.
 * `held`: its average exposure, the mean of those stretches. Not one slope through everything: wild months weigh most in that, so
 * one that holds more while the market is calm would look as if it held little, and the market's rise would pass for skill. Inside
 * a stretch the wild days weigh most in the same way, so one that steps aside on days that are known to be wild, a weekday or the
 * days of news, is measured a second way: its return over the market's, day by day, each day alike. The larger of the two counts. One that
 * goes short on those days can look short in the first way and long in the second: then the one that the market paid counts.
 * `still`: what it made in a row in which the market didn't move. One that only gets in and out of this market makes nothing then,
 * when a row is a day: within a week it can get in and out and be paid for that. So this is another market, interest, dividends or insurance that it sold. The quiet rows say it best: each one is weighed by how
 * much the market's own move blurs it.
 * `adds`: how much it holds after 20 rows that lost, over what it holds after 20 that gained. 1 for a steady size.
 */
export function holding(r, m) {
  const W = CURVE.window, n = r.length, rest = Float64Array.from(r), after = [0, 0, 0, 0];
  const sizes = [0, -1, 1].map((k) => { const y = [], x = []; for (let i = 0; i < n; i++) if (r[i] && m[i + k] !== undefined) { y.push(Math.abs(r[i])); x.push(Math.abs(m[i + k])); } const q = slope(y, x); return { k, share: y.length >= 20 && q.b > 0 ? 1 - q.left / (q.all || 1) : 0 }; }).sort((a, b) => b.share - a.share);
  const at = Float64Array.from({ length: n }, (_, i) => m[i + sizes[0].k] ?? 0); let left = 0, all = 0, rows = 0, parts = 0, slopes = 0, looked = 0, run = 0, each = 0, seen = 0;
  for (let i = 0; i + W <= n; i += W) {
    looked++; const y = r.slice(i, i + W); if (y.every((v) => v === y[0])) continue;
    const q = slope(y, at.slice(i, i + W)); left += q.left; all += q.all; rows += W; parts++; slopes += q.b;
    for (let j = i; j < i + W; j++) rest[j] -= q.b * at[j];
  }
  const local = parts && all > 0 ? 1 - left / (rows - 2 * parts) / (all / (rows - parts)) : 0, moves = at.map(Math.abs).sort(), quiet = quantile(moves, 0.1), usual = quantile(moves, 0.3);
  const own = square(rest.filter((_, i) => Math.abs(at[i]) <= quiet)), blur = Math.max(0, square(rest) - own) / (square(at) || 1), least = Math.max(own, 1e-3 * blur * square(at), 1e-16), weigh = at.map((v) => 1 / (least + blur * v * v));
  // one wild ratio can't stand for the others: more than five times the middle of the days it was in counts as five times that, and never less than 5
  const ratios = Array.from(r, (v, i) => v / at[i]).filter((_, i) => Math.abs(at[i]) > usual), most = 5 * Math.max(1, middle(ratios.filter((v) => v).map(Math.abs)) || 0); let size = 0;
  for (const v of ratios) { const q = Math.max(-most, Math.min(most, v)); each += q; size += Math.abs(q); seen++; }
  const part = looked ? slopes / looked : 0, row = seen ? each / seen : 0, idle = 0.05 * Math.min(1, seen ? size / seen : 0); // a day with next to nothing in the market, beside what it holds on average
  for (let i = 0; i < n; i++) { if (i >= W && Math.abs(at[i]) > usual && Math.abs(r[i]) > idle * Math.abs(at[i])) { const j = run < 0 ? 0 : 2; after[j] += Math.abs(r[i]); after[j + 1] += Math.abs(at[i]); } run += r[i] - (r[i - W] ?? 0); }
  return { at, fit: Math.max(0, local, sizes[0].share), held: (row * part > 0 ? Math.abs(row) > Math.abs(part) : (row - part) * sum(at) > 0) ? row : part, still: sum(weigh.map((v, i) => v * rest[i])) / sum(weigh), adds: after.every((v) => v > 0) ? after[0] / after[1] / (after[2] / after[3]) : 1 };
}

/**
 * The market beside the curve: its months, how well it explains the days, and what is left without it. Its exposure times the
 * market's month comes off each month, and so does what it made while the market stood still. What is left has to pass the luck
 * test twice, by months and by the file's own rows: a strategy that doubles up looks calmer by the month than it is.
 * `short`: what is left can't be tested, because it hardly ever loses, or hardly ever wins. That is no p of 1, and no pass.
 */
function beside(curve, prices, months) {
  const at = known(prices), ends = months.map((q) => q.end), last = ends.at(-1), gap = spacing(prices.t).gap, say = (d) => day(d * DAY), inside = prices.t.filter((d) => d >= curve.from && d <= last);
  if (prices.t[0] > ends[0] || prices.t.at(-1) < last - Math.max(6, 1.5 * gap)) fail(`The prices run from ${say(prices.t[0])} to ${say(prices.t.at(-1))}, and the strategy from ${say(curve.from)} to ${say(last)}. Give prices for all of that time.`);
  const hole = inside.findIndex((d, i) => i && d - inside[i - 1] > 45); if (hole > 0) fail(`The prices have a hole from ${say(inside[hole - 1])} to ${say(inside[hole])}. Give prices for all of that time.`);
  const start = at(curve.from) ?? 0; let was = start; const m = ends.map((d) => { const g = at(d) ?? was, v = Math.expm1(g - was); was = g; return v; });
  // row by row, on the rows of the file that has fewer
  const own = curve.t.filter((d) => d >= curve.from), grid = inside.length < own.length ? inside : own, mine = known(curve), steps = (f) => Float64Array.from(grid.slice(1), (d, i) => Math.expm1((f(d) ?? 0) - (f(grid[i]) ?? 0)));
  const r = Float64Array.from(months, (q) => q.r), rs = steps(mine), every = spacing(grid).every ?? "month", { at: near, fit, held, still, adds } = holding(rs, steps((d) => at(d) ?? start)), each = rs.length / m.length, extra = Math.max(0, still) * each;
  const same = alike(rs, near, held) > CURVE.same || alike(r, Float64Array.from(m), held) > CURVE.same;
  const test = (off) => {
    const all = [[r, m, off, "month"], [rs, near, off / each, every]].map(([x, y, o, unit]) => ({ ...luck(x.map((v, i) => v - held * y[i] - o)), unit })), p = Math.max(...all.map((q) => q.p ?? (q.mean > 0 && (q.why === "losses" || q.why === "wins") ? 0 : 1)));
    return { p, short: p < LIMITS.level ? all.find((q) => q.p === null) ?? null : null };
  };
  const plain = same ? { p: 1, short: null } : test(0), taken = plain.p < LIMITS.level ? extra : 0, { p, short } = taken ? test(taken) : plain, help = held * sum(m), made = sum(r);
  return { column: prices.column, every, move: Math.expm1(was - start), beta: held, left: (made - help) / m.length - taken, still: extra, taken, adds: every === "day" ? adds : 1, elsewhere: plain.p < LIMITS.level && p >= LIMITS.level, splits: prices.splits ?? null, share: made > 0 ? help / made : null, fit, same, p: short ? null : p, short, months: Float64Array.from(m) };
}

/**
 * Prices with a split left in them hide most of what the market made, and a real crash can have the round ratio of a split. So a
 * market with such a day is taken out both ways, as the prices stand and with the split taken out of them, and the harder one counts.
 */
function besides(curve, prices, months) {
  const own = beside(curve, prices, months), fixed = mended(prices); if (!fixed) return own;
  const other = beside(curve, fixed, months), hard = (q) => q.p ?? LIMITS.level, fit = Math.max(own.fit, other.fit);
  return { ...(hard(other) > hard(own) ? other : own), fit };
}

/* ---------- the sheet ---------- */

/**
 * The Kill Sheet of a curve: the engine's own sheet with a month in the place of a trade (`unit`), in shares of the account.
 * ALIVE needs two passes, the luck test on the months as they stand and the same test without the market's own move. `strict`
 * is the second one. Without prices, with another market's prices, with a result in fewer than 30 months or with one row a month it
 * can't be passed. In rows of a month, what good timing made and what another market, interest or insurance paid look the same.
 */
export function curveSheet(curve, { prices = curve.bench, tries = 1, ideas = 1, paths = LIMITS.paths, seed, line } = {}) {
  const { months, empty } = monthsOf(curve), warnings = [...curve.warnings, ...(prices && prices !== curve.bench ? prices.warnings ?? [] : [])];
  if (months.some((q) => q.r <= -0.99)) fail("The account loses 99% in one month, so there is nothing to test.");
  let e = 100; const trades = months.map(({ end, r }) => { const pnl = e * r; e += pnl; return { pnl, exit: end * DAY, entry: null }; });
  const market = prices ? besides(curve, prices, months) : null, busy = months.filter((q) => Math.abs(q.r) > 1e-9).length;
  if (empty) warnings.push(`${plural(empty, "month has", "months have")} no row, and count${empty === 1 ? "s" : ""} as ${empty === 1 ? "a month" : "months"} in which nothing happened.`);
  if (market && !/adj|复权|復權|调整|調整/i.test(market.column) && prices !== curve.bench) warnings.push("If the backtest counts dividends or interest, give prices that count them too, such as an adjusted close.");
  const strict = busy < LIMITS.minTrades ? { by: "few", p: null } : curve.every === "month" || market?.every === "month" ? { by: "rows", p: null } : !market ? { by: "prices", p: null } : market.fit < CURVE.fit && !market.same ? { by: "another", p: null } : market.adds > CURVE.adds ? { by: "adds", p: null } : { by: market.short ? "clean" : market.elsewhere ? "still" : market.splits ? "split" : "market", p: market.p };
  const base = killSheet({ source: curve.source, currency: "%", warnings: [], capital: 100, start: 100, trades }, { size: "account", line: null });
  let high = 0, deep = 0; for (const g of curve.g) { high = Math.max(high, g); deep = Math.max(deep, high - g); }
  const sheet = { ...base, unit: "month", busy, prices: market, strict, warnings, rare: null, first: curve.from * DAY, last: curve.t.at(-1) * DAY, daily: -Math.expm1(-deep), every: curve.every, column: curve.column, rows: curve.rows };
  return curveJudged(sheet, { tries, ideas, line: line === undefined ? lineOf(sheet, { tries, ideas, paths, seed }) : line });
}
/** The sheet with other versions counted, as judged() does it for trades. What more cost would do isn't in it: a month has no price for its trades. */
export function curveJudged(sheet, { tries = 1, ideas = 1, line = null } = {}) {
  const { chance, by } = vitals(sheet, { tries, ideas }), at = sheet.quiet.trades;
  return { ...sheet, line, cost: null, best: null, asked: { tries, ideas, count: separate(tries, ideas), chance, by }, quiet: { ...sheet.quiet, usual: line ? line.still.filter((v) => v >= at).length / line.still.length : null } };
}

/* ---------- the words ---------- */

const many = (s) => plural(s.trades, "month"), fell = shareWords;
/** +84%, −12.5%, +1,240%: what the whole curve made. */
export const curveNet = (s) => moneyWords(s.net, "%", true);
/** "120 months, +84%". */
export const curveHead = (s) => `${many(s)}, ${curveNet(s)}`;
/** How often luck does this well: the harder of the two tests when both were made. */
const odds = (v) => (v.by && v.chance !== null ? v.chance : v.worst === null || v.test.p === null ? v.test.p === null ? null : bestOf(v.test.p, v.count) : bestOf(v.worst, v.count));

const ASK = "Add the prices of the market it traded, a date and a close in each row, and the sheet takes the market's own move out.";
/** Why the state is what it is. `v` comes from vitals(). */
export function curveWhy(s, v, { tries = 1, ideas = 1 } = {}) {
  const need = { trades: ["months", s.trades, 30], losses: ["losing months", s.losses, 5], wins: ["winning months", s.wins, 5] }[v.test.why], q = s.prices, who = tries > 1 ? `With ${versionsWords(tries, ideas)}, luck` : "Luck alone", luck = `luck does this well`;
  if (!s.alive) return "It made no profit.";
  if (v.why === "untested") return need ? `Too few ${need[0]} to tell from luck: ${need[1]}, and the test needs ${need[2]}.` : "Every month is the same, so there is nothing to test.";
  if (v.why === "luck") return `${who} usually does this well: ${chanceWords(v.chance)}.`;
  if (v.by === "few") return `Only ${s.busy} of its ${many(s)} have a result, and the test needs 30.`;
  if (v.by === "rows") return `${s.every === "month" ? "The file has" : "The prices have"} one row a month. In months, good timing looks the same as interest, another market or insurance that it sold. So luck and skill can't be told apart here.`;
  if (v.by === "prices") return `${who} does this well ${chanceWords(odds(v))}, but a market that rose looks just like this. ${ASK}`;
  if (v.by === "another") return `These prices explain ${Math.round(100 * q.fit)}% of its ${q.every}s, and it takes ${Math.round(100 * CURVE.fit)}%. So they are another market's, or it held several, or the account doesn't move with the price each day.`;
  if (v.by === "adds") return `It holds ${q.adds.toFixed(1)} times as much after it lost as after it gained. That can look like skill for years, until one loss is too many. So luck can't be ruled out here.`;
  if (v.by === "clean") return `Without the market's own move, only ${q.short[q.short.why]} of its ${plural(q.short.n, q.short.unit)} ${q.short.why === "losses" ? "lost" : "gained"}, and the test needs 5. So luck can't be ruled out here.`;
  if (v.by === "split") return `On ${day(q.splits.day)} the market ${moved(q.splits.move)} in one ${q.splits.every}, as in a split. ${q.splits.count > 1 ? `${plural(q.splits.count - 1, "more day looks", "more days look")} like that. If those were splits` : "If it was one"}, the market ${moved(Math.log1p(q.move))} in that time. Take that out, and ${tries > 1 ? `with ${versionsWords(tries, ideas)} ` : ""}${luck} ${chanceWords(v.chance)}.`;
  if (v.by === "still") return `In ${q.every}s in which its market stood still, it still made ${paceWords(s, q.still)} a month. So something else paid it too${q.every === "day" ? "" : `, or it got in and out within the ${q.every}`}. Without that and the market's own move, ${tries > 1 ? `with ${versionsWords(tries, ideas)} ` : ""}${luck} ${chanceWords(v.chance)}.`;
  if (v.by === "market") return `The market ${q.move > 0 ? "rose" : "fell"} ${whole(Math.abs(100 * q.move))}% in that time${q.same ? ", and this is the market itself." : `. Take that out, and ${tries > 1 ? `with ${versionsWords(tries, ideas)} ` : ""}${luck} ${chanceWords(v.chance)}.`}`;
  return `${who} does this well ${chanceWords(odds(v))}${q ? ", with the market's own move taken out" : ""}.`;
}
/** The step after the verdict. */
export function curveNow(v, every = "day") {
  if (v.by === "prices") return ASK;
  if (v.by === "rows") return every === "month" ? "Give a row for each day, and the prices of its market for each day too." : "Give prices for each day.";
  if (v.by === "another") return "Give the prices of the market it traded. If it held several, make one column of what holding all of them would have returned. If it trades within the day, give the list of trades: it says more.";
  if (v.by === "adds") return "Run it again with a steady size. If it only works when it adds to a loss, the size made this result and not the rule. Options that it sold do the same.";
  if (v.by === "clean") return "So few are rare. First look for a script that looks ahead, or for fills it couldn't have got. If neither is there, give a longer history.";
  if (v.by === "split") return "Give prices that are adjusted for splits. If the market really moved like that, the sheet can't tell it from a split and stays careful.";
  if (v.by === "still") return `Another market that it held, interest, dividends or insurance that it sold can do that. Give one column of what holding all of its markets would have returned, with dividends and interest in it.${every === "day" ? "" : ` It may also have got in and out inside the ${every}: give a row for each day.`} If it picks between markets, this file can't show whether that is skill.`;
  if (v.by === "few" || v.why === "untested") return "It needs a longer history. This file can't answer the question.";
  return nowWords(v);
}
/** How the strategy moved with its market, in one sentence, or null without prices. */
export function curveMarket(s) {
  const q = s.prices; if (!q || s.strict.by === "another") return null;
  if (q.same) return "It moved like the market itself in every month";
  const held = `it moved like ${Math.abs(q.beta).toFixed(2)} of the market${q.beta < 0 ? ", turned around" : ""}`;
  return q.share === null || q.share < 0.03 ? `None of it is the market's own move: ${held}` : `The market's own move made ${q.share > 1 ? "more than all" : `${Math.round(100 * q.share)}%`} of it: ${held}`;
}
/** What to expect after the search, or null when one version was tried or nothing is left. */
export const curveExpect = (s, line = s.line) => (line && line.pace < 0.995 * line.was ? `Expect about ${paceWords(s, line.pace)} a month, not ${paceWords(s, line.was)}. Give or take ${paceWords(s, line.give)}.` : null);
/** The kill line as a rule that can be followed by hand, and what it means for a slow one. */
export const curveRule = (s, line) => ruleWords(s, line, "month");
export const curveSlow = (s, line) => slowWords(s, line, "month");
export function curveLine(s, line = s.line) {
  if (!s.alive) return "No kill line: it made no profit, so there is nothing to keep running.";
  if (!line) return s.luck.p === null ? "No kill line: too few months, wins or losses to draw one." : "No kill line: after this many versions no edge is left to hold it to. Don't start it.";
  return `Kill line: ${curveRule(s, line)}. So ${curveSlow(s, line)}. Look when a month has ended. It holds for the next ${many(s)}.`;
}
const missed = (p) => (p < 0.005 ? "nearly every time" : p > 0.995 ? "hardly ever" : `the other ${100 - Math.round(100 * p)}`);
/** What the line is worth on this file, and what to do when that is little. */
export const curveCatch = (s, line) => `If the edge were gone today, this line would catch it ${inHundred(line.catches.gone)} within the next ${many(s)}, and miss it ${missed(line.catches.gone)}.${line.catches.gone < 0.2 ? ` Don't count on it here: the history is too thin for a sharp line. Compare the average live month with ${paceWords(s, line.pace)} too, and use a smaller size.` : ""}`;
/** The same with what it does to a strategy that still works beside it (`stopped` in curves.json): what the page always shows. */
export const curveRates = (s, line) => `In our tests it stopped 2 to 5 in 100 strategies that still worked, over as many months again. If the edge were gone today, over the next ${many(s)}, it would catch it ${inHundred(line.catches.gone)} and miss it ${missed(line.catches.gone)}.`;
/** The worst fall as the line sees it, and as the account felt it. */
export const curveFall = (s) => `Its worst fall was ${fell(s.drawdown.backtest)} from month end to month end${s.every !== "month" && s.daily > s.drawdown.backtest + 0.0005 ? `, and ${fell(s.daily)} from ${s.every} to ${s.every}` : ""}.`;

const n0 = (n) => (n > 10000 ? "more than 10,000" : n.toLocaleString("en-US"));
/** The versions that kill it: "35 unrelated ideas, or about 1,186 settings of one, and luck usually does as well". */
export const curveVersions = ({ ideas, settings }) => (ideas.dead > 10000 ? "More than 10,000 versions, however you count them, and luck usually does as well" : `${plural(ideas.dead, "unrelated idea")}, or ${settings.dead > 10000 ? "" : "about "}${n0(settings.dead)} settings of one, and luck usually does as well`);
/** What kills it, as the page shows it: a number and what it means. */
export function curveKills(s) {
  const q = s.prices, t = s.tries, n1 = (n) => (n > 10000 ? "10,000+" : n.toLocaleString("en-US")), own = q && s.strict.by !== "another";
  return [
    !t ? ["?", curveWhy(s, { why: "untested", test: s.luck })] : [n1(t.ideas.dead), `unrelated ${t.ideas.dead === 1 ? "idea" : "ideas"}, or ${t.settings.dead > 10000 ? "over 10,000" : `about ${n1(t.settings.dead)}`} settings of one, and luck usually does as well.`],
    !own ? ["?", q ? "The market's own share of it. These prices don't explain its days." : "The market's own share of it. Add its prices and see."] : [q.same ? "100%" : q.share === null || q.share < 0.03 ? "0%" : q.share > 1 ? "100%+" : `${Math.round(100 * q.share)}%`, `of it is the market's own move${q.same ? "" : `: it moved like ${Math.abs(q.beta).toFixed(2)} of the market${q.beta < 0 ? ", turned around" : ""}`}.`],
    s.line ? [fell(s.line.line), underWords(s, s.line, "month")] : ["No line", s.luck.p === null ? "Too few months, wins or losses to draw one." : "No edge is left to hold it to. Don't start it."],
  ];
}
/** What a curve can't say, and a list of trades can. */
export const CURVELESS = "How much more a trade can cost, and what the best trades carried, isn't in this file. The list of trades has it.";

/** The reason in a few words, where the sentence is too long. */
const brief = (s, v) => ({ prices: "The market's prices weren't given", another: "The prices given are another market's", rows: "One row a month is too coarse to tell", adds: "It holds more after it lost", still: "It also made money while its market stood still", clean: `Without the market, too few ${s.prices?.short?.why} to test`, split: "The market's prices look like a split", few: `Only ${s.busy} months with a result` }[v.by] ?? null);
/** What the picture says instead of the words for trades. */
export function curveCard(s, { counted = true } = {}) {
  const { tries, ideas } = s.asked, { v, ask } = stampOf(s, { counted }), q = s.prices, big = (n) => (n > 10000 ? "10,000+" : n.toLocaleString("en-US")), chance = odds(v);
  const why = brief(s, v);
  return {
    head: curveHead(s), expect: curveExpect(s), dies: s.alive ? "What stands against it" : "There is no profit to kill",
    why: !s.alive || v.why === "untested" ? curveWhy(s, v, { tries, ideas }) : why ?? `${ask ? "Versions not counted. As the only one, luck" : `${versionsWords(tries, ideas)}${v.by === "market" || (v.state === "alive" && q) ? ", market taken out" : ""}: luck`} does this well ${chanceWords(chance)}`,
    kills: !s.alive ? [["0", "versions: dead on arrival"]] : [s.tries ? [big(s.tries.ideas.dead), `ideas, or ${s.tries.settings.dead > 10000 ? "over 10,000" : `about ${big(s.tries.settings.dead)}`} settings`] : ["?", "too little to test"], q && s.strict.by !== "another" ? [q.share === null || q.share < 0.03 ? "0%" : q.share > 1 ? "100%+" : `${Math.round(100 * q.share)}%`, "is the market's own move"] : ["?", "is the market's own move"], s.line ? [fell(s.line.line), "fall, and switch it off"] : ["No line", "to hold it to"]],
  };
}
/** What people paste, in one post. */
export function curveShare(s, { name = "", home = "", counted = true } = {}) {
  const { tries, ideas } = s.asked, { v, own, ask } = stampOf(s, { counted }), why = v.by === "prices" ? `The market's prices weren't given, so its own move is still in it.` : ask ? `Versions not counted. If this was the only one: luck does this well ${chanceWords(odds(v))}.` : curveWhy(s, v, { tries, ideas });
  const lines = [`${own}${{ "ALIVE": ": this file didn't kill it.", "ALIVE?": "" }[own] ?? "."} ${why}`, curveExpect(s), `${curveHead(s)}.`], say = () => lines.filter(Boolean).join("\n");
  if (postLength(say()) > POST - 11 && !ask && s.alive && brief(s, v)) lines[0] = `${own}. ${brief(s, v)}.`;
  for (const less of [/ Give or take .*$/, /^.*$/]) if (lines[1] && postLength(say()) > POST - 11) lines[1] = lines[1].replace(less, ""); // still too long: the band goes first, then what to expect
  const body = say(), left = POST - postLength(`Kill Sheet: \n${body}`);
  return `Kill Sheet${name && left >= Math.min(8, postLength(name)) ? `: ${clip(name, (w) => postLength(w) <= left)}` : ""}\n${body}${home ? `\n\n${home}` : ""}`;
}
/** Every number, for --json: nothing in it is called a trade. */
export function curveJson(s, { counted = true } = {}) {
  const { tries, ideas, count } = s.asked, v = vitals(s, { tries, ideas }), l = s.line, q = s.prices, { trades: at, ...quiet } = s.quiet;
  return {
    state: v.state, counted, why: curveWhy(s, v, { tries, ideas }), next: counted ? curveNow(v, s.every) : null, chance: odds(v), unit: "month", units: s.trades, withResult: s.busy, winners: s.wins, losers: s.losses,
    file: { holds: s.source, column: s.column, rows: s.rows, every: s.every, first: s.first, last: s.last }, result: s.net / 100, asked: { tries, ideas, count }, tries: s.tries,
    expect: l && { month: l.pace, backtest: l.was, giveOrTake: l.give, unit: "share of the account" }, worstFall: { monthEnds: s.drawdown.backtest, asRead: s.daily },
    line: l && { rule: curveRule(s, l), line: l.line, watch: l.watch, climb: l.climb, usualFall: l.usual, passesTheBacktestsWorstFall: l.past, catches: l.catches, months: s.trades },
    luck: { ...s.luck, why: s.luck.why === "trades" ? "months" : s.luck.why }, market: q && { column: q.column, move: q.move, exposure: q.beta, share: q.share, whileItStoodStill: q.every === "month" ? null : q.still, afterALoss: q.every === "day" ? q.adds : null, leftAMonth: q.left, explainsDays: q.fit, p: s.strict.p }, quiet: { months: at, ...quiet }, need: s.need && { months: s.need }, warnings: s.warnings,
  };
}
