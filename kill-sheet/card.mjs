// The picture people post: 1200 × 630, plain SVG text, light or dark.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { luckyMean, noEdge } from "./kill-sheet.mjs";
import { chanceWords, clip, costPoint, expectWords, moneyWords, plural, rareWords, stampOf, stampWords, usedUp, versionsWords, whyWords } from "./words.mjs";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const LOOK = {
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d8dee4", panel: "#f6f8fa", next: "#bf3989", you: "#257de0", luck: "#e8590c", dead: "#cf222e", doubt: "#9a6700", alive: "#1a7f37" },
  dark: { bg: "#0d1117", ink: "#efefef", soft: "#a3abb5", line: "#30363d", panel: "#161b22", next: "#db61a2", you: "#338ced", luck: "#e76624", dead: "#ff7b72", doubt: "#e3b341", alive: "#56d364" },
};
/** Text for the picture: what XML can't hold (half an emoji, a control character) would leave no picture at all. */
const esc = (t) => String(t).replace(/\p{Cs}|[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** About how wide a text is, in pixels: enough to keep two of them apart without a browser. A Chinese character is a square. */
const HAN = /[\u2e80-\u9fff\uf900-\ufaff\uff01-\uff60]/, wide = (words, size) => { let w = 0; for (const ch of String(words)) w += HAN.test(ch) ? 1 : /[MWmw@%]/.test(ch) ? 0.88 : /[A-Z0-9$€£¥₹+−_#&]/.test(ch) ? 0.64 : /[ .,:;'|!iljtfr()]/.test(ch) ? 0.32 : 0.55; return w * size; };
const cut = (words, size, room) => clip(String(words), (t) => wide(t, size) <= room);

/**
 * The sheet as a picture, as tested: `cost` and `best` say in words what else was dragged. The stamp is the one on the
 * page (stampOf). `reveal` is what the page has just shown: the trades that were kept back, from liveOf(), with `lead` and
 * `how` naming them. They stand behind a line in a colour of their own, and the headline says what they made, a gain as
 * plainly as a loss. Trades since it went live are drawn the same way. `say` puts the words into the language `lang`.
 * `curve` brings the words for a file that has no trades (curveCard in returns.mjs).
 */
export function cardSvg(s, { name = "", home = "", dark = true, cost = 0, best = 0, market = 0, counted = true, live = null, reveal = null, curve = null, say = (words) => words, lang = "en" } = {}) {
  const c = LOOK[dark ? "dark" : "light"], out = [], W = 1200, H = 630, { tries, ideas, count } = s.asked, knobs = { tries, ideas }, q = stampOf(s, { counted, live }), { v, open } = q, stamp = say(q.word), w = [...stamp].reduce((t, ch) => t + (HAN.test(ch) ? 36 : 21), 48);
  const text = (x, y, size, fill, english, more = "", room = Infinity) => { const words = say(english), w = wide(words, size) * (/font-weight="7|font-weight="8/.test(more) ? 1.06 : 1), fit = Math.min(size, (size * room) / w); out.push(`<text x="${x}" y="${y}" font-size="${Number(fit.toFixed(1))}" fill="${fill}"${more}>${esc(words)}</text>`); return Math.min(w, room); };
  const cash = (v, plus, small) => moneyWords(v, s.currency, plus, small), bold = ' font-weight="750"', end = ' text-anchor="end"';
  const late = reveal ?? (open && !open.ask && open.trades ? { ...open, lead: `The ${plural(open.trades, "trade")} since it went live`, how: "live" } : null);
  text(48, 62, 26, c.soft, cut(say(`KILL SHEET${name ? `  ·  ${name.replace(/\.(csv|txt|tsv|xlsx|html?)$/i, "")}` : ""}`), 26, W - 48 - w - 48 - 40), ' font-weight="650" letter-spacing="0.5"');
  const key = (x, y, fill) => out.push(`<rect x="${x}" y="${y}" width="34" height="7" rx="3.5" fill="${fill}"/>`);
  if (late) { key(48, 108, c.you); text(96, 126, 44, c.ink, `${plural(s.trades, "trade")}: ${cash(s.net, true)}.`, bold, 540); key(48, 164, c.next); text(96, 182, 44, c.ink, `${late.lead}: ${cash(late.net, true)}.`, bold, 1056); } else text(48, 124, 54, c.ink, curve?.head ?? `${plural(s.trades, "trade")}, ${cash(s.net, true)}`, bold, 590);
  const as = (q) => (s.compounding ? s.start * Math.expm1(q) : q), run = (x, from = 0) => { let t = from; return Array.from(x, (q) => (t += q)); }, own = run(s.x), mine = own.map(as), next = late && run(late.x, own.at(-1)).map(as);
  // luck's typical best after this search
  let luck = null;
  if (s.luck.p !== null) { const top = luckyMean(s.luck, count) * s.trades, own = noEdge(s.x, 84), lift = (top - own.at(-1)) / own.length; luck = Array.from(own, (q, i) => as(q + lift * (i + 1))); }
  const all = [...mine, ...(luck ?? []), ...(next ?? [])]; let hi = 0, lo = 0; for (const q of all) { if (q > hi) hi = q; if (q < lo) lo = q; }
  const [x0, x1, y0, y1] = late ? [48, 1010, 222, 444] : [48, 1010, 176, 400], n = s.trades + (next?.length ?? 0), at0 = mine.at(-1);
  const step = Math.max(1, Math.floor(n / 700)), X = (i) => x0 + (i / n) * (x1 - x0), Y = (q) => y0 + ((hi - q) / (hi - lo || 1)) * (y1 - y0), border = X(s.trades).toFixed(1);
  const line = (a, from = 0, start = 0) => { let d = `M${X(from).toFixed(1)} ${Y(start).toFixed(1)}`; for (let i = 0; i < a.length; i += step) d += `L${X(from + i + 1).toFixed(1)} ${Y(a[i]).toFixed(1)}`; return `${d}L${X(from + a.length).toFixed(1)} ${Y(a.at(-1)).toFixed(1)}`; };
  const draw = (d, stroke, width, more = "") => out.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"${more}/>`);
  if (late) out.push(`<rect x="${border}" y="${y0 - 8}" width="${(x1 - border).toFixed(1)}" height="${y1 - y0 + 16}" fill="${c.panel}"/>`);
  out.push(`<line x1="${x0}" x2="${late ? border : x1}" y1="${Y(0)}" y2="${Y(0)}" stroke="${c.line}" stroke-width="2"/>`);
  if (luck) draw(line(luck), c.luck, 3);
  if (late) { draw(`M${border} ${Y(at0).toFixed(1)}H${x1}`, c.soft, 2, ' stroke-dasharray="3 7"'); out.push(`<line x1="${border}" x2="${border}" y1="${y0 - 8}" y2="${y1 + 8}" stroke="${c.soft}" stroke-width="2"/>`); }
  draw(line(mine), c.you, 4);
  if (late) {
    draw(line(next, s.trades, at0), c.next, 4);
    const moved = next.at(-1) - at0, full = Math.abs(moved - late.net) > 0.01 * Math.abs(moved), y = Math.min(y1 + 4, Math.max(y0 + 22, Y(next.at(-1)) + 8)); // live trades at another size are drawn at the backtest's
    text(x1 + 14, y - 26, 19, c.soft, full ? "at full size" : "since then", "", 130); text(x1 + 14, y, 26, c.ink, cash(moved, true, true), bold, 130);
    const how = wide(say(late.how), 21); text(x1, y1 + 38, 21, c.soft, late.how, end); let x = x0;
    for (const [fill, words] of [[c.you, "this backtest"], luck ? [c.luck, tries > 1 ? `luck's usual best of ${versionsWords(tries, ideas)}` : "one strategy with no edge"] : null].filter(Boolean)) { if (x + 46 + wide(say(words), 21) > x1 - how - 24) break; key(x, y1 + 28, fill); x += 46 + text(x + 46, y1 + 38, 21, c.soft, words) + 30; }
  } else {
    let a = Y(at0) + 7, b = luck ? Y(luck.at(-1)) + 7 : null;
    if (luck && Math.abs(a - b) < 26) { const m = (a + b) / 2, up = a <= b ? -13 : 13; a = m + up; b = m - up; }
    text(x1 + 12, a, 21, c.ink, "this one", ' font-weight="700"');
    if (luck) text(x1 + 12, b, 21, c.soft, tries > 1 ? "luck's best" : "luck");
  }
  out.push(`<rect x="${W - 48 - w}" y="34" width="${w}" height="58" rx="10" fill="none" stroke="${c[q.tone]}" stroke-width="4"/>`);
  text(W - 48 - w / 2, 75, 34, c[q.tone], q.word, ' font-weight="800" letter-spacing="2" text-anchor="middle"');
  text(W - 48, 122, 21, c.soft, curve ? curve.why : v.chance !== null && s.alive ? `${q.ask ? "Versions not counted. As the only one, luck" : `${versionsWords(tries, ideas)}: luck`} does this well ${chanceWords(v.chance)}` : whyWords(s, v, knobs), end, 490);
  const hope = curve ? curve.expect : s.alive ? expectWords(s, s.line) ?? (v.state === "alive" ? rareWords(s)?.replace(/^.*?: o/, "O").replace(/\. The biggest.*/, "") : null) : null;
  const expect = q.crossed ? `At ${reveal ? "" : "live "}trade ${q.crossed.toLocaleString("en-US")} it passed its kill line` : q.waits ? `The live trades aren't judged yet. ${q.waits}` : q.lags ? `${reveal ? "Results" : "Live trades"} this bad come ${chanceWords(open.like).replace(/^1 time/, "about 1 time")} while it works` : q.held && s.alive ? (reveal && !q.used && hope ? hope : late ? `${usedUp(open)}% of the kill line is used up` : stampWords(s, open)) : hope;
  if (expect) text(late ? 48 : W - 48, late ? 526 : 152, 23, c.ink, expect, `${late ? "" : end} font-weight="700"`, late ? 1104 : 560);
  // what kills it, in three columns that never touch, or in one line under the trades that came after
  const big = (n) => (n > 10000 ? "10,000+" : n.toLocaleString("en-US")), more = curve ? null : costPoint(s), dies = curve ? curve.dies : s.alive ? "It dies at" : "There is no profit to kill";
  const kills = curve?.kills ?? (!s.alive ? [["0", "versions: dead on arrival"]] : [s.tries ? [big(s.tries.ideas.dead), `ideas, or ${s.tries.settings.dead > 10000 ? "over 10,000" : `about ${big(s.tries.settings.dead)}`} settings`] : ["?", { trades: "too few trades to test", wins: "too few wins to test", losses: "too few losses to test" }[s.luck.why] ?? "nothing to test"], [cash(more.at, false, true), more.luck || s.cost.dead > 0 ? "more cost a trade" : "more cost, and no profit"], [big(s.best.count), `best ${s.best.count === 1 ? "trade" : "trades"} of ${s.trades.toLocaleString("en-US")} missed`]]);
  if (late) { text(48, 562, 23, c.dead, dies, ' font-weight="700"'); if (s.alive) text(172, 562, 23, c.soft, kills.map((k) => k.join(" ")).join("  ·  ").replace("? too", "too"), "", 980); } else {
    text(48, 458, 24, c.dead, dies, ' font-weight="700"');
    kills.forEach(([n, words], i) => { const x = 48 + i * 372; text(x, 524, 58, c.ink, n, bold, 340); text(x, 558, 23, c.soft, words, "", 345); });
  }
  text(48, 606, 21, c.soft, home); text(W - 48, 606, 21, c.soft, cost > 0 || best > 0 || market ? `Shown as tested${market ? ", with the market's own move in it" : ""}.` : s.line ? `Kill line: a fall of ${s.drawdown.share ? `${(100 * s.line.line).toFixed(1)}%` : cash(s.line.line)}` : "No score. Just what kills it.", end);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"${lang === "en" ? "" : ` lang="${lang}"`} font-family="${lang === "en" ? FONT : FONT.replace("Arial", "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', Arial")}"><title>${esc(say(`Kill Sheet: ${name}`))}</title><rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join("")}</svg>`;
}
