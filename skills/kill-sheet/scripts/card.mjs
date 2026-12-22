// The picture people post: 1200 × 630, plain SVG text, light or dark.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { LIMITS, luckyMean, noEdge, vitals } from "./kill-sheet.mjs";
import { askWords, chanceWords, expectWords, moneyWords, plural, rareWords, stampWords, usedUp, versionsWords, whyWords } from "./words.mjs";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const LOOK = {
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d8dee4", you: "#257de0", luck: "#e8590c", dead: "#cf222e", doubt: "#9a6700", alive: "#1a7f37" },
  dark: { bg: "#0d1117", ink: "#efefef", soft: "#a3abb5", line: "#30363d", you: "#338ced", luck: "#e76624", dead: "#ff7b72", doubt: "#e3b341", alive: "#56d364" },
};
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** About how wide a text is, in pixels: enough to keep two of them apart without a browser. */
const wide = (words, size) => { let w = 0; for (const ch of String(words)) w += /[MWmw@%]/.test(ch) ? 0.88 : /[A-Z0-9$€£¥₹+−_#&]/.test(ch) ? 0.64 : /[ .,:;'|!iljtfr()]/.test(ch) ? 0.32 : 0.55; return w * size; };
const cut = (words, size, room) => { let t = String(words); if (wide(t, size) <= room) return t; while (t.length > 1 && wide(`${t}…`, size) > room) t = t.slice(0, -1); return `${t.trimEnd()}…`; };

/**
 * The sheet as a picture, as tested: `cost` and `best` say in words what else was dragged. The stamp is the one on the
 * page: a file whose versions nobody counted gets no green ALIVE, and neither does one whose live trades crossed the line,
 * lag behind it, or can't be judged yet.
 */
export function cardSvg(s, { name = "", home = "", dark = true, cost = 0, best = 0, market = 0, counted = true, live = null } = {}) {
  const c = LOOK[dark ? "dark" : "light"], out = [], W = 1200, H = 630, { tries, ideas, count } = s.asked, knobs = { tries, ideas };
  const text = (x, y, size, fill, words, more = "", room = Infinity) => { const w = wide(words, size) * (/font-weight="7|font-weight="8/.test(more) ? 1.06 : 1), fit = Math.min(size, (size * room) / w); out.push(`<text x="${x}" y="${y}" font-size="${Number(fit.toFixed(1))}" fill="${fill}"${more}>${esc(words)}</text>`); return Math.min(w, room); };
  const cash = (v, plus, small) => moneyWords(v, s.currency, plus, small), bold = ' font-weight="750"', v = vitals(s, knobs), crossed = live?.crossed ?? null, open = live?.trades || live?.ask ? live : null, waits = askWords(open), lags = open && !crossed && open.like !== null && open.like < LIMITS.pace, ask = !counted && v.state === "alive" && tries === 1, held = open && !waits && open.room !== null, used = held && !crossed && open.warned, tone = crossed ? "dead" : (waits || lags || used) && v.state !== "dead" ? "doubt" : ask ? "doubt" : v.state, state = crossed ? "CROSSED" : waits ? "LIVE?" : lags ? "LAGGING" : used ? `${usedUp(open)}% USED` : ask ? "ALIVE?" : { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state], w = state.length * 21 + 48;
  text(48, 62, 26, c.soft, cut(`KILL SHEET${name ? `  ·  ${name.replace(/\.(csv|txt|tsv|xlsx)$/i, "")}` : ""}`, 26, W - 48 - w - 48 - 40), ' font-weight="650" letter-spacing="0.5"');
  text(48, 124, 54, c.ink, `${plural(s.trades, "trade")}, ${cash(s.net, true)}`, bold, 590);
  const as = (q) => (s.compounding ? s.start * Math.expm1(q) : q), run = (x) => { let t = 0; return Array.from(x, (q) => (t += q)); }, mine = run(s.x).map(as);
  // luck's typical best after this search
  let luck = null;
  if (s.luck.p !== null) { const end = luckyMean(s.luck, count) * s.trades, own = noEdge(s.x, 84), lift = (end - own.at(-1)) / own.length; luck = Array.from(own, (q, i) => as(q + lift * (i + 1))); }
  const hi = Math.max(0, ...mine, ...(luck ?? [])), lo = Math.min(0, ...mine, ...(luck ?? [])), [x0, x1, y0, y1] = [48, 1010, 176, 400];
  const step = Math.max(1, Math.floor(s.trades / 700)), X = (i) => x0 + (i / s.trades) * (x1 - x0), Y = (q) => y0 + ((hi - q) / (hi - lo || 1)) * (y1 - y0);
  const line = (a) => { let d = `M${x0} ${Y(0).toFixed(1)}`; for (let i = 0; i < a.length; i += step) d += `L${X(i + 1).toFixed(1)} ${Y(a[i]).toFixed(1)}`; return `${d}L${x1} ${Y(a.at(-1)).toFixed(1)}`; };
  out.push(`<line x1="${x0}" x2="${x1}" y1="${Y(0)}" y2="${Y(0)}" stroke="${c.line}" stroke-width="2"/>`);
  if (luck) out.push(`<path d="${line(luck)}" fill="none" stroke="${c.luck}" stroke-width="3" stroke-linejoin="round"/>`);
  out.push(`<path d="${line(mine)}" fill="none" stroke="${c.you}" stroke-width="4" stroke-linejoin="round"/>`);
  let a = Y(mine.at(-1)) + 7, b = luck ? Y(luck.at(-1)) + 7 : null;
  if (luck && Math.abs(a - b) < 26) { const m = (a + b) / 2, up = a <= b ? -13 : 13; a = m + up; b = m - up; }
  text(x1 + 12, a, 21, c.ink, "this one", ' font-weight="700"');
  if (luck) text(x1 + 12, b, 21, c.soft, tries > 1 ? "luck's best" : "luck");
  out.push(`<rect x="${W - 48 - w}" y="34" width="${w}" height="58" rx="10" fill="none" stroke="${c[tone]}" stroke-width="4"/>`);
  text(W - 48 - w / 2, 75, 34, c[tone], state, ' font-weight="800" letter-spacing="2" text-anchor="middle"');
  text(W - 48, 122, 21, c.soft, v.chance !== null && s.alive ? `${ask ? "Versions not counted. As the only one, luck" : `${versionsWords(tries, ideas)}: luck`} does this well ${chanceWords(v.chance)}` : whyWords(s, v, knobs), ' text-anchor="end"', 490);
  const expect = crossed ? `At live trade ${crossed.toLocaleString("en-US")} it passed its kill line` : waits ? `The live trades aren't judged yet. ${waits}` : lags ? `Live trades this bad come ${chanceWords(open.like).replace(/^1 time/, "about 1 time")} while it works` : held && s.alive ? stampWords(s, open) : s.alive ? expectWords(s, s.line) ?? (v.state === "alive" ? rareWords(s)?.replace(/^.*?: o/, "O").replace(/\. The biggest.*/, "") : null) : null;
  if (expect) text(W - 48, 152, 23, c.ink, expect, ' text-anchor="end" font-weight="700"', 560);
  // what kills it, in three columns that never touch
  const big = (n) => (n > 10000 ? "10,000+" : n.toLocaleString("en-US"));
  const kills = !s.alive ? [["0", "versions: dead on arrival"]] : [s.tries ? [big(s.tries.ideas.dead), `ideas, or about ${big(s.tries.settings.dead)} settings`] : ["?", { trades: "too few trades to test", wins: "too few wins to test", losses: "too few losses to test" }[s.luck.why] ?? "nothing to test"], [cash(s.cost.profit, false, true), "more cost a trade"], [big(s.best.count), `best ${s.best.count === 1 ? "trade" : "trades"} of ${s.trades.toLocaleString("en-US")} missed`]];
  text(48, 458, 24, c.dead, s.alive ? "It dies at" : "There is no profit to kill", ' font-weight="700"');
  kills.forEach(([n, words], i) => { const x = 48 + i * 372; text(x, 524, 58, c.ink, n, bold, 340); text(x, 558, 23, c.soft, words, "", 345); });
  text(48, 606, 21, c.soft, home); text(W - 48, 606, 21, c.soft, cost > 0 || best > 0 || market ? `Shown as tested${market ? ", with the market's own move in it" : ""}.` : s.line ? `${live?.trades && !live.ask ? `Live: ${plural(live.trades, "trade")}, ${cash(live.net, true)}  ·  ` : ""}Kill line: a fall of ${s.drawdown.share ? `${(100 * s.line.line).toFixed(1)}%` : cash(s.line.line)}` : "No score. Just what kills it.", ' text-anchor="end"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}"><title>${esc(`Kill Sheet: ${name}`)}</title><rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join("")}</svg>`;
}
