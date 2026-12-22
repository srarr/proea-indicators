// Draws the moving picture on the front page from the example's real trades: assets/kill-sheet-{light,dark}.svg.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/hero.mjs            writes both
//   node kill-sheet/hero.mjs --check    fails when a file is not what the code gives
//
// Plain SVG and CSS keyframes, no script. With "reduce motion" on, it stands still on the last frame.
import { readFileSync, writeFileSync } from "node:fs";
import { killSheet, lineOf, liveOf, luckyMean, noEdge, vitals } from "./kill-sheet.mjs";
import { parseTrades } from "./reader.mjs";
import { chanceWords, moneyWords, paceWords } from "./words.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const s = killSheet(parseTrades(read("example/aud-usd-best-of-100.csv")), { tries: 100 }), later = parseTrades(read("example/aud-usd-the-next-five-years.csv")), after = later.trades.map((t) => t.pnl);
const LOOK = {
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d8dee4", you: "#257de0", luck: "#e8590c", dead: "#cf222e", doubt: "#9a6700", alive: "#1a7f37", deadbg: "#ffebe9" },
  dark: { bg: "#0d1117", ink: "#efefef", soft: "#a3abb5", line: "#30363d", you: "#338ced", luck: "#e76624", dead: "#ff7b72", doubt: "#e3b341", alive: "#56d364", deadbg: "#2a1215" },
};
const TRIES = [1, 2, 3, 4, 5, 6, 7, 9, 13, 18, 25, 35, 50, 70, 100], LOOP = 13, FROM = 1.3, EACH = 0.27, REVEAL = 7, OPEN = 2.4;

/** What the picture shows, in words. The READMEs carry the same sentence as its alt text. */
export function heroWords() {
  const lost = moneyWords(after.reduce((a, b) => a + b, 0), "USD"), v = vitals(s, { tries: 100 });
  return `A backtest of 168 trades on real prices that made ${moneyWords(s.net, "USD")}. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well ${chanceWords(v.chance)}, and what to expect falls from ${paceWords(s, s.line.was)} to ${paceWords(s, s.line.pace)} a trade. Then the next five years, never seen before: ${lost}.`;
}

export function hero(mode) {
  const c = LOOK[mode], W = 880, H = 500, x0 = 28, x1 = 768, y0 = 126, y1 = 372, n = s.trades, all = n + after.length;
  const run = (x) => { let t = 0; return Array.from(x, (v) => (t += v)); }, mine = run(s.x), end = mine.at(-1), next = run(after).map((v) => v + end), own = noEdge(s.x, 84);
  const now = TRIES.map((tries) => ({ tries, v: vitals(s, { tries }), pace: lineOf(s, { tries, paths: 50 }).pace }));
  const luck = now.map(({ v }) => { const lift = (luckyMean(s.luck, v.count) * n - own.at(-1)) / n; return Array.from(own, (q, i) => q + lift * (i + 1)); }), floor = Array.from(liveOf(s, later).floor, (v) => v + end);
  const flat = [0, ...mine, ...next, ...floor, ...luck.flat()], hi = Math.max(...flat), lo = Math.min(...flat), X = (i) => x0 + (i / all) * (x1 - x0), Y = (v) => y0 + ((hi - v) / (hi - lo)) * (y1 - y0);
  const f = (v) => String(Math.round(v * 10) / 10), line = (a, at = 0, start = 0) => `M${f(X(at))} ${f(Y(start))}${a.map((v, i) => `L${f(X(at + i + 1))} ${f(Y(v))}`).join("")}`;
  const t = (x, y, size, fill, words, more = "") => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}"${more}>${words}</text>`, bold = ' font-weight="750"', cut = X(n);
  const at = (sec) => `${(Math.min(100, (100 * sec) / LOOP)).toFixed(2)}%`, k0 = 250, k1 = 852, K = (k) => k0 + (Math.log10(k) / 3.35) * (k1 - k0), slider = 436;
  const css = [], frames = TRIES.map((k, i) => {
    const { v, pace } = now[i], on = i ? FROM + i * EACH : 0, off = i === TRIES.length - 1 ? LOOP : FROM + (i + 1) * EACH, word = { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }[v.state], w = word.length * 17 + 36;
    css.push(`@keyframes f${i}{${i ? `0%,${at(on - 0.001)}{opacity:0}` : ""}${at(on)}{opacity:1}${off < LOOP ? `${at(off - 0.001)}{opacity:1}${at(off)},100%{opacity:0}` : "100%{opacity:1}"}}.f${i}{animation:f${i} ${LOOP}s infinite step-end;opacity:${i === TRIES.length - 1 ? 1 : 0}}`);
    return `<g class="f${i}"><path d="${line(luck[i])}" fill="none" stroke="${c.luck}" stroke-width="2.5" stroke-linejoin="round"/>${t(x0 + 34, y0 + 46, 16, c.soft, k === 1 ? "no edge, one version" : `no edge, the usual best of ${k}`)}`
      + `<rect x="${W - 28 - w}" y="22" width="${w}" height="46" rx="8" fill="none" stroke="${c[v.state]}" stroke-width="3.5"/>${t(W - 28 - w / 2, 54.5, 27, c[v.state], word, ' font-weight="800" letter-spacing="1.5" text-anchor="middle"')}${t(W - 28, 90, 16, c.soft, `luck does this well ${chanceWords(v.chance)}`, ' text-anchor="end"')}${t(W - 28, 112, 17, c.ink, `expect ${paceWords(s, pace)} a trade`, ' text-anchor="end" font-weight="700"')}`
      + `<line x1="${k0}" x2="${f(K(k))}" y1="${slider}" y2="${slider}" stroke="${c.you}" stroke-width="7" stroke-linecap="round"/><circle cx="${f(K(k))}" cy="${slider}" r="11" fill="${c.you}"/>${t(28, slider + 9, 27, c.ink, k === 1 ? "1 version" : `${k} versions`, bold)}</g>`;
  });
  css.push(`@keyframes r{0%,${at(REVEAL)}{transform:translateX(0)}${at(REVEAL + OPEN)},100%{transform:translateX(${f(x1 - cut + 2)}px)}}.r{animation:r ${LOOP}s infinite linear;transform:translateX(${f(x1 - cut + 2)}px)}`,
    `@keyframes q{0%,${at(REVEAL)}{opacity:1}${at(REVEAL + 0.01)},100%{opacity:0}}.q{animation:q ${LOOP}s infinite step-end;opacity:0}`, `@keyframes e{0%,${at(REVEAL + OPEN)}{opacity:0}${at(REVEAL + OPEN + 0.01)},100%{opacity:1}}.e{animation:e ${LOOP}s infinite step-end;opacity:1}`,
    // it starts on the verdict, stands there for a moment, and then plays from the beginning
    `*{animation-delay:-${REVEAL + OPEN + 0.1}s!important}`, "@media (prefers-reduced-motion:reduce){*{animation:none!important}}");
  const { doubt, dead } = s.tries.settings, lost = moneyWords(next.at(-1) - end, "USD");
  const say = heroWords();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${say}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
<title>${say}</title>
<style>${css.join("\n")}</style>
<defs><clipPath id="c"><rect class="r" x="${f(cut - (x1 - cut) - 2)}" y="0" width="${f(x1 - cut + 2)}" height="${H}"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="${c.bg}"/>
${t(28, 57, 37, c.ink, `168 trades, ${moneyWords(s.net, "USD", true)}`, `${bold} letter-spacing="-0.7"`)}
${t(28, 84, 17, c.soft, "Real prices. The best of 100 settings, 1990 to 1999.")}
<rect x="${f(cut)}" y="${y0}" width="${f(x1 - cut)}" height="${y1 - y0}" fill="${c.deadbg}"/>
<line x1="${x0}" x2="${x1}" y1="${f(Y(0))}" y2="${f(Y(0))}" stroke="${c.line}" stroke-width="1.5"/>
<line x1="${f(cut)}" x2="${f(cut)}" y1="${y0}" y2="${y1}" stroke="${c.soft}" stroke-width="1.5"/>
${frames.join("\n")}
<path d="${line(mine)}" fill="none" stroke="${c.you}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M${x0} ${y0 + 16}h24" stroke="${c.you}" stroke-width="3.5"/>${t(x0 + 34, y0 + 21, 16, c.soft, "this backtest")}<path d="M${x0} ${y0 + 41}h24" stroke="${c.luck}" stroke-width="2.5"/>
<g clip-path="url(#c)"><path d="${line(next, n, end)}" fill="none" stroke="${c.you}" stroke-width="3.5" stroke-linejoin="round"/></g>
${t((cut + x1) / 2, (y0 + y1) / 2 + 18, 58, c.soft, "?", ' class="q" text-anchor="middle" font-weight="700"')}
${t((cut + x1) / 2, y1 + 20, 16, c.soft, "the next five years", ' text-anchor="middle"')}
<g class="e"><path d="${line(floor, n, end - s.line.line).replace(/^M[^L]+L/, "M")}" fill="none" stroke="${c.dead}" stroke-width="2.5" stroke-dasharray="7 5"/>${t(x1 + 8, Y(floor.at(-1)) + 5, 16, c.soft, "kill line")}${t(x1 + 8, Y(next.at(-1)) + 6, 19, c.dead, lost, bold)}</g>
<line x1="${k0}" x2="${k1}" y1="${slider}" y2="${slider}" stroke="${c.line}" stroke-width="7" stroke-linecap="round" style="mix-blend-mode:${mode === "dark" ? "lighten" : "darken"}"/>
${[[doubt, "doubt", c.doubt], [dead, "dead", c.dead]].map(([k, w, col]) => `<line x1="${f(K(k))}" x2="${f(K(k))}" y1="${slider + 13}" y2="${slider + 24}" stroke="${col}" stroke-width="3"/>${t(K(k), slider + 43, 17, col, `${w} at ${k.toLocaleString("en-US")}`, ' text-anchor="middle" font-weight="700"')}`).join("")}
${t(28, slider + 43, 16, c.soft, "How many did you try?")}
</svg>
`;
}

if (process.argv[1]?.endsWith("hero.mjs")) {
  const check = process.argv.includes("--check");
  let same = true;
  for (const mode of ["light", "dark"]) {
    const file = new URL(`../assets/kill-sheet-${mode}.svg`, import.meta.url), out = hero(mode);
    if (check) same &&= readFileSync(file, "utf8") === out; else { writeFileSync(file, out); console.log(`kill-sheet-${mode}.svg: ${Math.round(out.length / 1024)} KB`); }
  }
  if (check) { console.log(same ? "Both pictures are up to date." : "A picture is out of date: run node kill-sheet/hero.mjs"); process.exitCode = same ? 0 : 1; }
}
