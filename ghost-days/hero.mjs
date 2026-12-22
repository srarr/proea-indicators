// Draws the moving picture on the front page: assets/ghost-days-{light,dark}.svg. The same trade at three hours, 100 of the
// study's blind entries, a long and a short every day at each, over the day that is left.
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

const HOURS = [2, 14, 21], STOP = 0.2, RATIO = 2, N = 100, DAY = 24;
const table = byHour(JSON.parse(readFileSync(new URL("study.json", import.meta.url), "utf8")), STOP, RATIO);
const LEAST = (100 * Math.floor(Math.min(...Object.values(JSON.parse(readFileSync(new URL("study.json", import.meta.url), "utf8"))).map((r) => r.days)) / 100)).toLocaleString("en-US");
const RESULT = JSON.parse(readFileSync(new URL("by-hour.json", import.meta.url), "utf8"));
/** What the average trade of each hour came to before costs, in R. Without it a small number of targets reads as a loss. */
export const MEAN = HOURS.map((h) => `${Math.abs(RESULT.find((x) => x.hour === h).R).toFixed(1)}R`);
/** What came at each hour, in 100: [target first, stop first, neither]. From study.json, so the picture can't say another number. */
export const ODDS = HOURS.map((h) => table.find((x) => x.hour === h).happened.map((v) => Math.round(100 * v)));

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
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d0d7de", target: "#0b78c8", stop: "#d9531e", stopInk: "#b8420f", none: "#7a828e", glow: 0.2, dim: [0.6, 0.6, 0.42] },
  dark: { bg: "#0d1117", ink: "#f2f5f8", soft: "#a3abb5", line: "#30363d", target: "#3aa8ff", stop: "#f26a2e", stopInk: "#f57f49", none: "#a3adba", glow: 0.3, dim: [0.72, 0.72, 0.42] },
};
const LOOP = 16, FULL = 4, RUN = 6.5; // seconds: the whole picture, then the day runs, then it stands

/** What the picture shows, in words. The READMEs carry the same sentence as its alt text. */
export function heroWords() {
  const all = (q) => `the target comes first ${ODDS[q][0]} times in 100, the stop ${ODDS[q][1]}, neither ${ODDS[q][2]}`;
  return `3 hours left? 2R comes first ${ODDS[2][0]} times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over ${LEAST} real days of each, 100 of them drawn for each hour. With 22 hours left, ${all(0)}. With 10 hours left, ${all(1)}. With 3 hours left, ${all(2)}. Before costs the average trade came to ${MEAN[0]} at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.`;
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
  trades.forEach((rows, q) => {
    const yT = Y(q, RATIO), yS = Y(q, -1), a = X(HOURS[q]), gap = [6, 3, 1][q], lines = [[], [], []], hits = [];
    for (const r of rows) { const w = walk(r, gap); lines[r.y].push(path(w.map(([h, v]) => [X(h), Y(q, v)]))); if (r.y === 0) hits.push(w.at(-1)[0]); }
    hits.sort((m, n) => m - n);
    // the hours before the entry are empty: the trade isn't there yet
    out.push(`<path d="M${f(a)} ${f(yT)}H${x1}" stroke="${c.target}" stroke-width="1.6"/><path d="M${f(a)} ${f(yS)}H${x1}" stroke="${c.stop}" stroke-width="1.6"/>`);
    over.push(`<g fill="none" stroke-width="1.35" stroke-linejoin="round"><path d="${lines[2].join("")}" stroke="${c.none}" stroke-opacity="${c.dim[2]}"/><path d="${lines[1].join("")}" stroke="${c.stop}" stroke-opacity="${c.dim[1]}"/><path d="${lines[0].join("")}" stroke="${c.target}" stroke-opacity="${c.dim[0]}"/></g>`);
    over.push(`<g fill="${c.target}">${hits.map((h) => `<circle cx="${f(X(h))}" cy="${f(yT)}" r="7" fill-opacity="${c.glow}"/>`).join("")}${hits.map((h) => `<circle cx="${f(X(h))}" cy="${f(yT)}" r="2.7"/>`).join("")}</g>`);
    out.push(`<circle cx="${f(a)}" cy="${f(Y(q, 0))}" r="5.5" fill="${c.ink}"/>`);
    out.push(t(28, Y(q, 0) + 1, 24, c.ink, `${DAY - HOURS[q]} h left`, bold), t(28, Y(q, 0) + 21, 14.5, c.soft, "of the day"), t(28, Y(q, 0) + 41, 14.5, c.soft, `average <tspan font-weight="700" fill="${c.ink}">${MEAN[q]}</tspan>`));
    if (q) out.push(`<path d="M${x0} ${f(Y(q, 0))}H${f(a - 12)}" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="2 5"/>`);
    // the number stands still while the lines run: a picture taken halfway must not show a wrong one
    out.push(t(746, tops[q] + 54, 66, c.target, hits.length, `${bold}${end} letter-spacing="-2.5"`));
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
${t(28, 48, 33, c.ink, `3 hours left? 2R comes first ${ODDS[2][0]} times in 100, not 33.`, `${bold} letter-spacing="-0.7"`)}
${t(28, 78, 16.5, c.ink, `Blind entries: a long and a short every day. <tspan font-weight="400" fill="${c.soft}">ETH, BTC and ARB, over ${LEAST} real days of each.</tspan>`, ' font-weight="650"')}
${t(x1, tops[0] - 14, 13, c.soft, "day over, flat", mid)}
<path d="M${x1} ${tops[0] - 8}V${tops[2] + high + 8}" stroke="${c.ink}" stroke-width="2"/>
${out.join("\n")}
<g clip-path="url(#cs)">${over.join("\n")}</g>
<g class="s"><path class="b" d="M${x0} ${tops[0] - 8}V${tops[2] + high + 8}" stroke="${c.ink}" stroke-width="1.5" stroke-opacity=".6"/></g>
${t(X(HOURS[0]) + 6, tops[0] - 8, 14, c.target, "target, 2R", ' font-weight="700"')}${t(X(HOURS[0]) + 6, tops[0] + high + 17, 14, c.stopInk, `stop, 1R <tspan font-weight="400" fill="${c.soft}">= a fifth of a usual day</tspan>`, ' font-weight="700"')}
<path d="M28 ${H - 38}H${W - 28}" stroke="${c.line}"/>${t(28, H - 13, 17, c.ink, `The clock eats your target. <tspan fill="${c.soft}">The textbook says 33 at any hour. It forgets that the day ends.</tspan>`, ' font-weight="600"')}
</svg>
`;
}

/** What the exam's picture shows, in words, and the alt text of the README. */
const EXAM = JSON.parse(readFileSync(new URL("study.json", import.meta.url), "utf8")), RIVALS = JSON.parse(readFileSync(new URL("rivals.json", import.meta.url), "utf8")), miss = (v) => (100 * Math.abs(v)).toFixed(1);
export const examWords = () => `The largest miss of the odds, in points of 100, on days no way had seen. ${Object.entries(EXAM).map(([m, r]) => `${m.toUpperCase()}: ghost days ${miss(r.worstMiss)}, a formula told how lively today is ${miss(RIVALS[m].worst.formula.is)}, shuffled candles ${miss(r.worstMissShuffled)}`).join(". ")}. The pass mark, written down first, was 3.`;

export function exam(mode) {
  const c = LOOK[mode], W = 880, H = 316, x0 = 196, one = 40, bh = 15, bold = ' font-weight="700"', X = x0 + 3 * one;
  const t = (x, y, size, fill, words, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${more}>${words}</text>`;
  const ways = [["ghost days", c.target, 1, (m, r) => r.worstMiss], ["formula, told how lively today is", c.none, 1, (m) => Math.abs(RIVALS[m].worst.formula.is)], ["shuffled candles", c.none, 0.45, (m, r) => r.worstMissShuffled]];
  const bars = Object.entries(EXAM).map(([m, r], i) => { const y = 108 + i * 66; return `${t(28, y + 30, 17, c.ink, m.toUpperCase(), bold)}${t(74, y + 30, 14, c.soft, `${r.days.toLocaleString("en-US")} days`)}${ways.map(([way, fill, see, of], k) => { const v = 100 * of(m, r) * one, at = x0 + v, close = at < X && at + 46 > X, over = Math.abs(at - X) < 6 || close, inside = k || mode === "dark" ? "#0d1117" : "#ffffff"; return `<rect x="${x0}" y="${y + k * (bh + 2)}" width="${v.toFixed(1)}" height="${bh}" fill="${fill}"${see < 1 ? ` fill-opacity="${see}"` : ""}/>${close ? t((at - 5).toFixed(1), y + k * (bh + 2) + 12.6, 14, inside, miss(of(m, r)), ` text-anchor="end"${k ? ' font-weight="600"' : bold}`) : t(((over ? X : at) + 9).toFixed(1), y + k * (bh + 2) + 12.6, 15, k ? c.soft : c.ink, miss(of(m, r)), k ? "" : bold)}${i ? "" : k < 2 ? t(((over ? X : at) + (close ? 9 : 40)).toFixed(1), y + k * (bh + 2) + 12.4, 14, c.soft, way) : t(x0 + 8, y + k * (bh + 2) + 12, 13, c.ink, way)}`; }).join("")}`; }).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${examWords()}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif">
<title>${examWords()}</title>
<rect width="${W}" height="${H}" fill="${c.bg}"/>
${t(28, 36, 20.5, c.ink, exam.head, `${' font-weight="750"'} letter-spacing="-0.3"`)}
${t(28, 60, 15, c.soft, `Largest miss of the odds, in points of 100, on days none of the three had seen.`)}
${bars}
<path d="M${X} 98V${H - 12}" stroke="${c.ink}" stroke-width="1.5" stroke-dasharray="4 4"/>${t(X, 92, 13.5, c.ink, "pass mark, set before: 3", ' text-anchor="middle" font-weight="600"')}
</svg>
`;
}

/** The largest miss of the three markets, for each way, in points. */
export const WORST = Object.fromEntries(Object.entries({ ghosts: (m, r) => r.worstMiss, formula: (m) => RIVALS[m].worst.formula.is, shuffled: (m, r) => r.worstMissShuffled }).map(([k, of]) => [k, miss(Math.max(...Object.entries(EXAM).map(([m, r]) => Math.abs(of(m, r)))))]));
exam.head = `Ghosts and a good formula stay close. Shuffled candles miss by up to ${WORST.shuffled} points.`;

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
