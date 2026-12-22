// Draws the moving picture on the front page: assets/ghost-days-{light,dark}.svg. The same trade at three hours, 100 real
// trades of the study at each, over the day that is left.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/hero.mjs            writes both (about 15 seconds)
//   node ghost-days/hero.mjs --check    fails when a file is not what the code gives
//
// Plain SVG and CSS keyframes, no script. With "reduce motion" on, it stands still on the whole day.
import { readFileSync, writeFileSync } from "node:fs";
import { grade, GRADE, line, moment } from "./ghost.mjs";
import { byHour, FROM, prices } from "./study.mjs";

const HOURS = [2, 14, 21], STOP = 0.2, RATIO = 2, N = 100, DAY = 24, UTC = (h) => `${String(h).padStart(2, "0")}:00`;
const table = byHour(JSON.parse(readFileSync(new URL("study.json", import.meta.url), "utf8")), STOP, RATIO);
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
  light: { bg: "#ffffff", ink: "#191919", soft: "#57606a", line: "#d0d7de", target: "#0b78c8", stop: "#d9531e", stopInk: "#b8420f", none: "#7a828e", glow: 0.2, dim: [0.62, 0.3, 0.42] },
  dark: { bg: "#0d1117", ink: "#f2f5f8", soft: "#a3abb5", line: "#30363d", target: "#3aa8ff", stop: "#f26a2e", stopInk: "#f57f49", none: "#a3adba", glow: 0.3, dim: [0.8, 0.36, 0.42] },
};
const LOOP = 16, FULL = 4, RUN = 6.5; // seconds: the whole picture, then the day runs, then it stands

/** What the picture shows, in words. The READMEs carry the same sentence as its alt text. */
export function heroWords() {
  const [a, b, c] = ODDS, all = (o) => `the target comes first ${o[0]} times in 100, the stop ${o[1]}, neither ${o[2]}`;
  return `The same trade entered at three hours of the day: a stop a fifth of a usual day's range away, a target of 2R, flat when the day ends. 100 real trades are drawn for each hour. Entered at 02:00 UTC, ${all(a)}. At 14:00, ${all(b)}. At 21:00, ${all(c)}. The textbook says 33 at any hour.`;
}

export function hero(mode, trades) {
  const c = LOOK[mode], W = 880, H = 490, x0 = 118, x1 = 640, tops = [112, 232, 352], high = 96;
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
    over.push(`<g fill="none" stroke-width="1.15" stroke-linejoin="round"><path d="${lines[2].join("")}" stroke="${c.none}" stroke-opacity="${c.dim[2]}"/><path d="${lines[1].join("")}" stroke="${c.stop}" stroke-opacity="${c.dim[1]}"/><path d="${lines[0].join("")}" stroke="${c.target}" stroke-width="1.5" stroke-opacity="${c.dim[0]}"/></g>`);
    over.push(`<g fill="${c.target}">${hits.map((h) => `<circle cx="${f(X(h))}" cy="${f(yT)}" r="7" fill-opacity="${c.glow}"/>`).join("")}${hits.map((h) => `<circle cx="${f(X(h))}" cy="${f(yT)}" r="2.7"/>`).join("")}</g>`);
    out.push(`<circle cx="${f(a)}" cy="${f(Y(q, 0))}" r="5.5" fill="${c.ink}"/>`);
    out.push(t(28, Y(q, 0) + 1, 24, c.ink, UTC(HOURS[q]), bold), t(28, Y(q, 0) + 20, 14, c.soft, q ? "you enter" : "UTC, you enter"));
    if (q) out.push(`<path d="M${x0} ${f(Y(q, 0))}H${f(a - 12)}" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="2 5"/>`);
    // the count climbs as they land
    const steps = [...new Set([0, 0.25, 0.5, 0.75, 1].map((p) => Math.round(p * hits.length)))];
    steps.forEach((n, i) => { const name = `n${q}${i}`, last = i === steps.length - 1, from = last ? when(hits.at(-1)) : i ? when(hits[n - 1]) : FULL + 0.4, to = last ? LOOP : when(hits[steps[i + 1] - 1]); show(name, from, last && to <= from ? LOOP : to, last); out.push(t(746, tops[q] + 54, 66, c.target, n, `${bold}${end} letter-spacing="-2.5" class="${name}"`)); });
    out.push(t(758, tops[q] + 30, 17, c.ink, "in 100", ' font-weight="700"'), t(758, tops[q] + 51, 16, c.soft, "target first"));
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
${t(28, 48, 38, c.ink, "Same 2R trade. Only the hour changes.", `${bold} letter-spacing="-0.9"`)}${t(W - 28, 47, 15, c.soft, "Ghost Days", `${end} font-weight="700"`)}
${t(28, 78, 16, c.soft, "Stop: a fifth of a usual day's range. Target: 2R. Flat when the day ends. Every line is a real trade.")}
<path d="M${x1} ${tops[0] - 8}V${tops[2] + high + 8}" stroke="${c.ink}" stroke-width="2"/>
${out.join("\n")}
<g clip-path="url(#cs)">${over.join("\n")}</g>
<g class="s"><path class="b" d="M${x0} ${tops[0] - 8}V${tops[2] + high + 8}" stroke="${c.ink}" stroke-width="1.5" stroke-opacity=".6"/></g>
${t(X(HOURS[0]) + 6, tops[0] - 8, 14, c.target, "target, 2R", ' font-weight="700"')}${t(X(HOURS[0]) + 6, tops[0] + high + 17, 14, c.stopInk, "stop, 1R", ' font-weight="700"')}
${t(x1, H - 14, 15, c.ink, "the day ends", `${end} font-weight="700"`)}${t(664, H - 14, 15, c.soft, "the textbook: 33 at any hour")}
</svg>
`;
}

if (process.argv[1]?.endsWith("hero.mjs")) {
  const check = process.argv.includes("--check"), trades = pick();
  let same = true;
  for (const mode of ["light", "dark"]) {
    const file = new URL(`../assets/ghost-days-${mode}.svg`, import.meta.url), out = hero(mode, trades);
    if (check) same &&= readFileSync(file, "utf8") === out; else { writeFileSync(file, out); console.log(`ghost-days-${mode}.svg: ${Math.round(out.length / 1024)} KB`); }
  }
  if (check) { console.log(same ? "Both pictures are up to date." : "A picture is out of date: run node ghost-days/hero.mjs"); process.exitCode = same ? 0 : 1; }
}
