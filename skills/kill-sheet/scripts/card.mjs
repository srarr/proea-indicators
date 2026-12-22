// The picture people post: 1200 × 630, plain SVG text, light or dark.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { luckyMean, noEdge, vitals } from "./kill-sheet.mjs";
import { chanceWords, moneyWords, plural } from "./words.mjs";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const LOOK = {
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d8dee4", you: "#257de0", luck: "#f47230", dead: "#cf222e", doubt: "#9a6700", alive: "#1a7f37" },
  dark: { bg: "#0d1117", ink: "#efefef", soft: "#a3abb5", line: "#30363d", you: "#338ced", luck: "#e76624", dead: "#ff7b72", doubt: "#e3b341", alive: "#56d364" },
};
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function cardSvg(s, { name = "", home = "", dark = true, tries = 1 } = {}) {
  const c = LOOK[dark ? "dark" : "light"], cash = (v, plus) => moneyWords(v, s.currency, plus), out = [], W = 1200, H = 630;
  const text = (x, y, size, fill, words, more = "") => out.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${more}>${esc(words)}</text>`);
  const bold = ' font-weight="750"', v = vitals(s, { tries }), state = { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state], title = name.length > 44 ? `${name.slice(0, 43)}…` : name;
  text(48, 62, 26, c.soft, `KILL SHEET${title ? `  ·  ${title}` : ""}`, ' font-weight="650" letter-spacing="0.5"');
  text(48, 124, 54, c.ink, `${plural(s.trades, "trade")}, ${cash(s.net, true)}`, bold);
  // the curve, and luck's typical best of this many tries
  const as = (q) => (s.compounding ? s.capital * Math.expm1(q) : q), run = (x) => { let t = 0; return Array.from(x, (q) => (t += q)); }, mine = run(s.x).map(as);
  let luck = null;
  if (s.luck.p !== null) { const end = luckyMean(s.luck, tries) * s.trades, own = noEdge(s.x, 84), lift = (end - own.at(-1)) / own.length; luck = Array.from(own, (q, i) => as(q + lift * (i + 1))); }
  const all = [0, ...mine, ...(luck ?? [])], hi = Math.max(...all), lo = Math.min(...all), [x0, x1, y0, y1] = [48, 1010, 158, 400];
  const step = Math.max(1, Math.floor(s.trades / 700)), X = (i) => x0 + (i / s.trades) * (x1 - x0), Y = (q) => y0 + ((hi - q) / (hi - lo || 1)) * (y1 - y0);
  const line = (a) => { let d = `M${x0} ${Y(0).toFixed(1)}`; for (let i = 0; i < a.length; i += step) d += `L${X(i + 1).toFixed(1)} ${Y(a[i]).toFixed(1)}`; return `${d}L${x1} ${Y(a.at(-1)).toFixed(1)}`; };
  out.push(`<line x1="${x0}" x2="${x1}" y1="${Y(0)}" y2="${Y(0)}" stroke="${c.line}" stroke-width="2"/>`);
  if (luck) out.push(`<path d="${line(luck)}" fill="none" stroke="${c.luck}" stroke-width="3" stroke-linejoin="round"/>`);
  out.push(`<path d="${line(mine)}" fill="none" stroke="${c.you}" stroke-width="4" stroke-linejoin="round"/>`);
  let a = Y(mine.at(-1)) + 7, b = luck ? Y(luck.at(-1)) + 7 : null;
  if (luck && Math.abs(a - b) < 26) { const m = (a + b) / 2, up = a <= b ? -13 : 13; a = m + up; b = m - up; }
  text(x1 + 12, a, 21, c.ink, "this one", ' font-weight="700"');
  if (luck) text(x1 + 12, b, 21, c.soft, tries > 1 ? `luck, ${tries.toLocaleString("en-US")} tries` : "luck");
  // the state, top right
  const w = state.length * 21 + 48;
  out.push(`<rect x="${W - 48 - w}" y="34" width="${w}" height="58" rx="10" fill="none" stroke="${c[v.state]}" stroke-width="4"/>`);
  text(W - 48 - w / 2, 75, 34, c[v.state], state, ' font-weight="800" letter-spacing="2" text-anchor="middle"');
  if (v.chance !== null && v.why !== "profit") text(W - 48, 120, 21, c.soft, `${tries > 1 ? `${tries.toLocaleString("en-US")} tries: luck` : "Luck alone"} does this well ${chanceWords(v.chance)}`, ' text-anchor="end"');
  // what kills it
  const kills = s.alive ? [[s.tries === null ? "?" : s.tries.coin > 10000 ? "10,000+" : s.tries.coin.toLocaleString("en-US"), s.tries === null ? "tries: too few trades to test" : s.tries.coin === 1 ? "try, and luck does as well" : "tries, and luck does as well"], [cash(s.cost.profit), "more cost a trade"], [String(s.best.count), `best trades of ${s.trades.toLocaleString("en-US")} missed`]] : [["0", "tries: dead on arrival"]];
  text(48, 458, 24, c.dead, s.alive ? "It dies at" : "There is no profit to kill", ' font-weight="700"');
  kills.forEach(([n, words], i) => { const x = 48 + i * 372; text(x, 524, 58, c.ink, n, bold); text(x, 558, 23, c.soft, words); });
  text(48, 606, 21, c.soft, home); text(W - 48, 606, 21, c.soft, "No score. Just what kills it.", ' text-anchor="end"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${FONT}"><title>${esc(`Kill Sheet: ${title}`)}</title><rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join("")}</svg>`;
}
