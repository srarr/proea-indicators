// Draws the moving picture on the front page: assets/ghost-days-{light,dark}.svg. The same trade at three hours, 100 of the
// study's blind entries at each, over the day that is left, and how far 1 in 3 of them gets.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// And the small still picture of the exam: assets/ghost-days-exam-{light,dark}.svg, from study.json and rivals.json. And the page's own picture of its
// example, the same trade at every hour: assets/ghost-days-hours-{light,dark}.svg, from data/demo-hours.json.
//
//   node ghost-days/hero.mjs            writes all six (about 15 seconds)
//   node ghost-days/hero.mjs --check    fails when a file is not what the code gives
//
// Plain SVG and CSS keyframes, no script. With "reduce motion" on, it stands still on the whole day.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { DEMO } from "./build.mjs";
import { hoursCardOf, hoursSvg } from "./card.mjs";
import { unpack } from "./chain.mjs";
import { openFile } from "./desk.mjs";
import { grade, GRADE, line, moment } from "./ghost.mjs";
import { byHour, FROM, prices } from "./study.mjs";
import { hoursDays, hoursHead, hoursMoney, hourSays, reachWords } from "./words.mjs";

const HOURS = [2, 14, 21], STOP = 0.2, RATIO = 2, N = 100, DAY = 24, UTC = (h) => `${String(h).padStart(2, "0")}:00`;
const table = byHour(JSON.parse(readFileSync(new URL("study.json", import.meta.url), "utf8")), STOP, RATIO);
/** What came at each hour, in 100: [target first, stop first, neither]. From study.json, so the picture can't say another number. */
export const ODDS = HOURS.map((h) => table.find((x) => x.hour === h).happened.map((v) => Math.round(100 * v)));

/** How far 1 trade in 3 gets before its stop, in R, at each hour: from by-hour.json. */
export const REACH = HOURS.map((h) => JSON.parse(readFileSync(new URL("by-hour.json", import.meta.url), "utf8")).find((x) => x.hour === h).third.toFixed(1));

/** 100 of the study's own trades for each hour, as many of each ending as in 100 of all, evenly spread over the years. */
function pick() {
  const all = HOURS.map(() => []);
  for (const m of Object.keys(FROM)) {
    const S = line(prices(m)), from = Math.max(0, S.days.findIndex((t) => t >= Date.parse(FROM[m]))), at = HOURS.map((h) => (h * 60) / S.tf - 1);
    let g; for (g of grade(S, { most: S.n - from, at, compare: false }));
    for (const r of g.rows) if (GRADE.stops[r.i] === STOP && GRADE.ratios[r.r] === RATIO) all[at.indexOf(r.k)].push({ ...r, S });
  }
  return all.map((rows, q) => [0, 1, 2].flatMap((y) => { const a = rows.filter((r) => r.y === y), n = ODDS[q][y]; return Array.from({ length: n }, (_, i) => a[Math.floor(((i + 0.5) / n) * a.length)]); }));
}
/** One trade in R, up is the way it was taken: [hours of the day, R] from the entry to its end. */
function walk({ S, d, k, side, y }, gap) {
  const V = moment(S, { d, k, len: S.M - 1 - k }), R = STOP * V.usual, a = d * S.M + k, s = side ? -1 : 1, p0 = S.C[a], r = (v) => (s * (Math.exp(v) - Math.exp(p0))) / (R * Math.exp(p0)), h = (i) => ((k + 1 + i) * S.tf) / 60, out = [[h(0), 0]];
  for (let i = 1; i < S.M - k; i++) {
    const hi = Math.max(r(S.H[a + i]), r(S.L[a + i])), lo = Math.min(r(S.H[a + i]), r(S.L[a + i]));
    if (y === 0 && hi >= RATIO - 1e-9) return [...out, [h(i), RATIO]];
    if (y === 1 && lo <= -1 + 1e-9) return [...out, [h(i), -1]];
    if (i % gap === 0 || i === S.M - 1 - k) out.push([h(i), Math.max(-1, Math.min(RATIO, r(S.C[a + i])))]);
  }
  return out;
}

const LOOK = {
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d0d7de", target: "#0b78c8", stop: "#d9531e", stopInk: "#b8420f", none: "#7a828e", glow: 0.2, dim: [0.62, 0.5, 0.42] },
  dark: { bg: "#0d1117", ink: "#f2f5f8", soft: "#a3abb5", line: "#30363d", target: "#3aa8ff", stop: "#f26a2e", stopInk: "#f57f49", none: "#a3adba", glow: 0.3, dim: [0.8, 0.62, 0.42] },
};
const LOOP = 16, FULL = 4, RUN = 6.5; // seconds: the whole picture, then the day runs, then it stands

/** What the picture shows, in words. The READMEs carry the same sentence as its alt text. */
export function heroWords() {
  const all = (q) => `the target comes first ${ODDS[q][0]} times in 100, the stop ${ODDS[q][1]}, neither ${ODDS[q][2]}, and 1 trade in 3 gets as far as ${REACH[q]}R`;
  return `The clock eats your target. Late in the day the trade doesn't lose more, it runs out of time. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. 100 blind entries on real days are drawn for each. With 22 hours left, ${all(0)}. With 10 hours left, ${all(1)}. With 3 hours left, ${all(2)}. The textbook says 33 in 100 and 2R, at any hour.`;
}

export function hero(mode, trades) {
  const c = LOOK[mode], W = 880, H = 502, x0 = 126, x1 = 624, tops = [116, 235, 354], high = 96;
  const f = (v) => String(Math.round(v * 10) / 10), X = (h) => x0 + ((h - 1) / (DAY - 1)) * (x1 - x0), Y = (q, r) => tops[q] + ((RATIO - r) / (RATIO + 1)) * high;
  const t = (x, y, size, fill, words, more = "") => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}"${more}>${words}</text>`, bold = ' font-weight="750"', end = ' text-anchor="end"', mid = ' text-anchor="middle"';
  const pct = (sec) => `${Math.min(100, (100 * sec) / LOOP).toFixed(2)}%`, when = (h) => FULL + 0.4 + ((h - 1) / (DAY - 1)) * RUN;
  const path = (pts) => { let s = "", px = 0, py = 0; pts.forEach(([a, b], i) => { const x = Math.round(a * 10), z = Math.round(b * 10); s += i ? `l${(x - px) / 10} ${(z - py) / 10}` : `M${x / 10} ${z / 10}`; px = x; py = z; }); return s.replace(/ -/g, "-").replace(/(^|[^\d])0\./g, "$1."); };
  const css = [], out = [], over = [], wide = x1 - x0 + 8;
  css.push(`@keyframes s{0%,${pct(FULL - 0.001)}{transform:translateX(${f(wide)}px)}${pct(FULL)},${pct(FULL + 0.4)}{transform:translateX(0)}${pct(when(DAY))},100%{transform:translateX(${f(wide)}px)}}.s{animation:s ${LOOP}s infinite linear;transform:translateX(${f(wide)}px)}`);
  css.push(`@keyframes b{0%,${pct(FULL + 0.3)}{opacity:0}${pct(FULL + 0.4)},${pct(when(DAY))}{opacity:1}${pct(when(DAY) + 0.3)},100%{opacity:0}}.b{animation:b ${LOOP}s infinite linear;opacity:0}`);
  const show = (name, from, to, last) => css.push(`@keyframes ${name}{0%,${pct(FULL - 0.001)}{opacity:${last ? 1 : 0}}${pct(FULL)}{opacity:0}${pct(from - 0.001)}{opacity:0}${pct(from)}{opacity:1}${last ? "100%{opacity:1}" : `${pct(to - 0.001)}{opacity:1}${pct(to)},100%{opacity:0}`}}.${name}{animation:${name} ${LOOP}s infinite step-end;opacity:${last ? 1 : 0}}`);
  trades.forEach((rows, q) => {
    const yT = Y(q, RATIO), yS = Y(q, -1), a = X(HOURS[q]), gap = [6, 3, 1][q], lines = [[], [], []], hits = [];
    for (const r of rows) { const w = walk(r, gap); lines[r.y].push(path(w.map(([h, v]) => [X(h), Y(q, v)]))); if (r.y === 0) hits.push(w.at(-1)[0]); }
    hits.sort((m, n) => m - n);
    // the hours before the entry are empty: the trade isn't there yet
    out.push(`<path d="M${f(a)} ${f(yT)}H${x1}" stroke="${c.target}" stroke-width="1.6"/><path d="M${f(a)} ${f(yS)}H${x1}" stroke="${c.stop}" stroke-width="1.6"/>`);
    over.push(`<g fill="none" stroke-width="1.25" stroke-linejoin="round"><path d="${lines[2].join("")}" stroke="${c.none}" stroke-opacity="${c.dim[2]}"/><path d="${lines[1].join("")}" stroke="${c.stop}" stroke-opacity="${c.dim[1]}"/><path d="${lines[0].join("")}" stroke="${c.target}" stroke-width="1.7" stroke-opacity="${c.dim[0]}"/></g>`);
    over.push(`<g fill="${c.target}">${hits.map((h) => `<circle cx="${f(X(h))}" cy="${f(yT)}" r="7" fill-opacity="${c.glow}"/>`).join("")}${hits.map((h) => `<circle cx="${f(X(h))}" cy="${f(yT)}" r="2.7"/>`).join("")}</g>`);
    out.push(`<circle cx="${f(a)}" cy="${f(Y(q, 0))}" r="5.5" fill="${c.ink}"/>`);
    out.push(t(28, Y(q, 0) + 1, 24, c.ink, `${DAY - HOURS[q]} h left`, bold), t(28, Y(q, 0) + 20, 14, c.soft, `in at ${UTC(HOURS[q])}`));
    if (q) out.push(`<path d="M${x0} ${f(Y(q, 0))}H${f(a - 12)}" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="2 5"/>`);
    // the count climbs as they land
    const steps = [...new Set([0, 0.25, 0.5, 0.75, 1].map((p) => Math.round(p * hits.length)))];
    steps.forEach((n, i) => { const name = `n${q}${i}`, last = i === steps.length - 1, from = last ? when(hits.at(-1)) : i ? when(hits[n - 1]) : FULL + 0.4, to = last ? LOOP : when(hits[steps[i + 1] - 1]); show(name, from, last && to <= from ? LOOP : to, last); out.push(t(746, tops[q] + 54, 66, c.target, n, `${bold}${end} letter-spacing="-2.5" class="${name}"`)); });
    out.push(t(758, tops[q] + 30, 17, c.ink, "in 100", ' font-weight="700"'), t(758, tops[q] + 50, 14.5, c.soft, "reach 2R first"));
    // the other two, so that a small number isn't read as a loss: one bar of 100, cut where the three meet
    const bx = 664, bw = 188, by = tops[q] + 68, [hit, stopped, open] = ODDS[q], cut = (n) => (n / 100) * bw, parts = [[c.target, 0, hit], [c.none, hit, open], [c.stop, hit + open, stopped]];
    out.push(...parts.map(([fill, from, n], i) => `<rect x="${f(bx + cut(from) + (i ? 1 : 0))}" y="${f(by)}" width="${f(cut(n) - (i ? 1 : 0) - (i < 2 ? 1 : 0))}" height="9" fill="${fill}"${i === 1 ? ' fill-opacity=".55"' : ""}/>`));
    out.push(t(bx, by + 26, 14, c.soft, `neither <tspan font-weight="700" fill="${c.ink}">${open}</tspan>`), t(bx + bw, by + 26, 14, c.stopInk, `stop first <tspan font-weight="700">${stopped}</tspan>`, end));
  });
  css.push("@media (prefers-reduced-motion:reduce){*{animation:none!important}}");
  const say = heroWords();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${say}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
<title>${say}</title>
<style>${css.join("\n")}</style>
<defs><clipPath id="cs"><rect class="s" x="${x0 - wide}" y="0" width="${wide}" height="${H}"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="${c.bg}"/>
${t(28, 48, 38, c.ink, "The clock eats your target.", `${bold} letter-spacing="-0.9"`)}${t(W - 28, 47, 15, c.soft, "Ghost Days", `${end} font-weight="700"`)}
${t(28, 78, 16, c.soft, "Same 2R trade, entered blind on real days. Late in the day it doesn't lose more. It runs out of time.")}
${t(x1, tops[0] - 14, 13, c.soft, "flat at midnight UTC", mid)}
<path d="M${x1} ${tops[0] - 8}V${tops[2] + high + 8}" stroke="${c.ink}" stroke-width="2"/>
${out.join("\n")}
<g clip-path="url(#cs)">${over.join("\n")}</g>
<g class="s"><path class="b" d="M${x0} ${tops[0] - 8}V${tops[2] + high + 8}" stroke="${c.ink}" stroke-width="1.5" stroke-opacity=".6"/></g>
${t(X(HOURS[0]) + 6, tops[0] - 8, 14, c.target, "target, 2R", ' font-weight="700"')}${t(X(HOURS[0]) + 6, tops[0] + high + 17, 14, c.stopInk, `stop, 1R <tspan font-weight="400" fill="${c.soft}">= a fifth of a usual day</tspan>`, ' font-weight="700"')}
<path d="M28 ${H - 38}H${W - 28}" stroke="${c.line}"/>${t(28, H - 13, 17, c.ink, `How far 1 in 3 still gets: ${REACH.map((r, q) => `<tspan font-weight="750">${r}R</tspan> <tspan fill="${c.soft}">with ${DAY - HOURS[q]} h</tspan>`).join(", ")}. <tspan fill="${c.soft}">The textbook says 2R.</tspan>`, ' font-weight="600"')}
</svg>
`;
}

/** What the exam's picture shows, in words, and the alt text of the README. */
const EXAM = JSON.parse(readFileSync(new URL("study.json", import.meta.url), "utf8")), RIVALS = JSON.parse(readFileSync(new URL("rivals.json", import.meta.url), "utf8")), miss = (v) => (100 * Math.abs(v)).toFixed(1);
export const examWords = () => `The largest miss of the odds, in points of 100, on days no way had seen. ${Object.entries(EXAM).map(([m, r]) => `${m.toUpperCase()}: ghost days ${miss(r.worstMiss)}, a formula told how lively today is ${miss(RIVALS[m].worst.formula.is)}, shuffled candles ${miss(r.worstMissShuffled)}`).join(". ")}. The pass mark, written down first, was 3.`;

export function exam(mode) {
  const c = LOOK[mode], W = 880, H = 316, x0 = 196, one = 40, bh = 15, n = Object.values(EXAM).reduce((a, r) => a + r.forecasts, 0).toLocaleString("en-US"), bold = ' font-weight="700"', X = x0 + 3 * one;
  const t = (x, y, size, fill, words, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${more}>${words}</text>`;
  const ways = [["ghost days", c.target, 1, (m, r) => r.worstMiss], ["formula, told how lively today is", c.none, 1, (m) => Math.abs(RIVALS[m].worst.formula.is)], ["shuffled candles", c.none, 0.45, (m, r) => r.worstMissShuffled]];
  const bars = Object.entries(EXAM).map(([m, r], i) => { const y = 108 + i * 66; return `${t(28, y + 30, 17, c.ink, m.toUpperCase(), bold)}${t(74, y + 30, 14, c.soft, `${r.days.toLocaleString("en-US")} days`)}${ways.map(([way, fill, see, of], k) => { const v = 100 * of(m, r) * one, at = x0 + v, over = Math.abs(at - X) < 6 || (at < X && at + 46 > X); return `<rect x="${x0}" y="${y + k * (bh + 2)}" width="${v.toFixed(1)}" height="${bh}" fill="${fill}"${see < 1 ? ` fill-opacity="${see}"` : ""}/>${t(((over ? X : at) + 9).toFixed(1), y + k * (bh + 2) + 12.6, 15, k ? c.soft : c.ink, miss(of(m, r)), k ? "" : bold)}${i ? "" : k < 2 ? t(((over ? X : at) + 40).toFixed(1), y + k * (bh + 2) + 12.4, 14, c.soft, way) : t(x0 + 8, y + k * (bh + 2) + 12, 13, c.ink, way)}`; }).join("")}`; }).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${examWords()}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
<title>${examWords()}</title>
<rect width="${W}" height="${H}" fill="${c.bg}"/>
${t(28, 36, 25, c.ink, "Shuffled candles miss by up to 15 points. Ghosts by under 3.", `${' font-weight="750"'} letter-spacing="-0.4"`)}
${t(28, 60, 15, c.soft, `Largest miss of the odds, in points of 100. ${n} forecasts each, on days none had seen.`)}
${bars}
<path d="M${X} 98V${H - 12}" stroke="${c.ink}" stroke-width="1.5" stroke-dasharray="4 4"/>${t(X, 92, 13.5, c.ink, "pass mark, set before: 3", ' text-anchor="middle" font-weight="600"')}
</svg>
`;
}

/** The page's own picture of its example at every hour, and the alt text of ghost-days/README.md. */
const HOURS_OF = JSON.parse(readFileSync(new URL("data/demo-hours.json", import.meta.url), "utf8")), DEMO_S = () => openFile({ ...unpack(gunzipSync(readFileSync(new URL("data/demo.bin.gz", import.meta.url))), { join: DEMO.join }), name: DEMO.name });
export const hoursWords = () => { const n = (w) => { const x = HOURS_OF.times.find((y) => y.at === w); return `At ${w} the target came first ${hourSays(x).target} times in 100, and 1 in 3 got ${reachWords(x)} or further.`; }; return `${hoursHead(HOURS_OF)} The same trade on ETH entered at every hour of the day, over ${hoursDays(HOURS_OF)}, flat by midnight UTC. ${["02:00", "10:00", "14:00", "18:00", "21:00"].map(n).join(" ")} ${hoursMoney(HOURS_OF)}`; };
export const hours = (mode) => hoursSvg(hoursCardOf(DEMO_S(), HOURS_OF, { name: DEMO.name, home: "github.com/srarr/proea-indicators" }), { theme: mode });

if (process.argv[1]?.endsWith("hero.mjs")) {
  const check = process.argv.includes("--check"), trades = pick();
  let same = true;
  for (const [name, out] of ["light", "dark"].flatMap((mode) => [[`ghost-days-${mode}`, hero(mode, trades)], [`ghost-days-exam-${mode}`, exam(mode)], [`ghost-days-hours-${mode}`, hours(mode)]])) {
    const file = new URL(`../assets/${name}.svg`, import.meta.url);
    if (check) same &&= readFileSync(file, "utf8") === out; else { writeFileSync(file, out); console.log(`${name}.svg: ${Math.round(out.length / 1024)} KB`); }
  }
  if (check) { console.log(same ? "The six pictures are up to date." : "A picture is out of date: run node ghost-days/hero.mjs"); process.exitCode = same ? 0 : 1; }
}
