// The pictures people post: 1200 × 675, plain SVG, light or dark. With `animate` the ghosts run once and then stand still.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   cardSvg(cardOf(V, T, { side, stop, target, name, home, grade }), { theme: "dark", animate: true })
//   hoursSvg(hoursCardOf(S, H, { name, home }), { theme: "dark" })   // H is what byHour() in desk.mjs gives
//
// No script, no font from elsewhere. Under reduced motion the picture stands still from the start.
import { after, ghost } from "./ghost.mjs";
import { barWords, bothShort, cameHeadline, clockName, endName, give, gradeCard, headline, hourSays, hoursDays, hoursEnd, hoursGiveTarget, hoursHead, hoursMoney, hoursSpan, hoursTrade, hourUnit, meanWords, momentWords, oddsOf, oddsWords, plural, priceWords, ratioWords, reachWords, rWords, textbook, whenWords } from "./words.mjs";
import { FONT, LOOK, allOut, anyLate, axisEnd, pileShape, typical } from "./picture.mjs";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// How wide each letter is, in hundredths of the size: Arial's own numbers, plain and bold. A card is read in whatever font a
// computer has, so every line that could run off is given its width (textLength) and a wider font is pressed into it.
const table = (list) => { const w = {}; for (const q of list) { const i = q.indexOf(":"); for (const ch of q.slice(i + 1)) w[ch] = +q.slice(0, i); } return w; };
const PLAIN = table(["19:'", "22:ijl’", "26:|", "28: !,./:;I[\\]ft", "33:()-`r{}·", '35:"', "39:*", "47:^", "50:Jcksvxyz", "55:÷±", "56:#$0123456789?L_abdeghnopqu€£¥", "58:+<=>~−×", "61:FTZ", "67:&ABEKPSVXY", "72:CDHNRUw", "78:GOQ", "83:Mm", "89:%", "94:W", "100:…", "102:@"]);
const BOLD = table(["24:'", "28: ,./I\\ijl|’", "33:!()-:;[]`ft·", "39:*r{}", '47:"', "50:z", "55:÷±", "56:#$0123456789J_aceksvxy€£¥", "58:+<=>^~−×", "61:?FLTZbdghnopqu", "67:EPSVXY", "72:&ABCDHKNRU", "78:GOQw", "83:M", "89:%m", "94:W", "98:@", "100:…"]);
/** How wide words are, in pixels, without a browser. Letters the tables don't know count as wide ones. */
const wide = (words, size, w = 0) => { const t = w >= 600 ? BOLD : PLAIN; let n = 0; for (const ch of String(words)) n += t[ch] ?? (ch > "⺀" ? 100 : 62); return (n / 100) * size; };
const known = (words) => [...String(words)].every((ch) => PLAIN[ch]);
const cut = (words, size, room, w = 0) => { let t = String(words); if (wide(t, size, w) <= room) return t; while (t.length > 1 && wide(`${t}…`, size, w) > room) t = t.slice(0, -1); return `${t.trimEnd()}…`; };
/** Words on one line, or on two of about the same length when one is too narrow. */
const wrap = (words, size, room) => { const all = String(words).split(" "); if (wide(words, size) <= room) return [String(words)]; let best = [all], gap = Infinity; for (let i = 1; i < all.length; i++) { const z = [all.slice(0, i), all.slice(i)], w = Math.max(...z.map((a) => wide(a.join(" "), size))); if (w < gap) { gap = w; best = z; } } return best.map((a) => a.join(" ")); };
const n1 = (v) => String(Math.round(v * 10) / 10);
const face = FONT.replace(/"/g, "'");
/** One line of words. With `room` it gets smaller until it fits, and stays inside in any font. */
const line = (x, y, size, fill, words, { a = "", w = 0, room = 0 } = {}) => {
  const s = room ? Math.min(size, (size * room) / (wide(words, size, w) || 1)) : size, n = wide(words, s, w), hold = room && n > 120 && known(words) ? ` textLength="${n1(n)}" lengthAdjust="spacingAndGlyphs"` : "";
  return `<text x="${n1(x)}" y="${n1(y)}" font-size="${n1(s)}" fill="${fill}"${w ? ` font-weight="${w}"` : ""}${a ? ` text-anchor="${a}"` : ""}${hold}>${esc(words)}</text>`;
};

/** Everything the card shows, as plain data. stop and target are prices; `at` is what race() says when the real day is on show. */
export function cardOf(V, T, { side = "long", stop, target, name = "", home = "", grade = null, until = false, at = null, ghosts = 150 } = {}) {
  const { S, len, past } = V, a = V.d * S.M + V.k, candles = [], g = S.digits, e = Math.exp, paths = [], real = at?.bar ? at : null, axis = axisEnd(V, T, real);
  for (let j = Math.max(0, a - 29); j <= a; j++) candles.push(S.real[j] ? [e(S.O[j]), e(S.H[j]), e(S.L[j]), e(S.C[j])] : null);
  // single ghosts as lines: some of every part of the past, and about eight typical ones that stay light
  const hop = Math.max(1, Math.ceil(axis / 36)), n = Math.min(ghosts, 2 * past.length), low = Math.min(stop, target), high = Math.max(stop, target), light = new Set(typical(V, T, 8)), ids = new Set(); for (let i = 0; i < n; i++) ids.add(2 * Math.floor(((i + 0.5) * past.length) / n) + (i % 2)); for (const id of light) ids.add(id);
  for (const id of ids) {
    const o = T.outs[id], c = ghost(V, id >> 1, !!(id & 1)).c, hit = Math.abs(o), land = o && hit - 0.5 <= axis, end = land ? hit - 0.5 : axis, pts = []; for (let b = hop; b < end; b += hop) pts.push([b, clamp(c[b - 1], low, high)]);
    pts.push([end, land ? (o > 0 ? target : stop) : clamp(c[axis - 1], low, high)]); paths.push({ o, pts, lit: light.has(id) });
  }
  const close = []; for (let q = 0; q < past.length; q++) for (const f of [0, 1]) if (!T.outs[2 * q + f]) close.push([e(V.p0 + (S.C[past[q] * S.M + V.k + len] - S.C[past[q] * S.M + V.k]) * V.by[q] * (f ? -1 : 1)), f]);
  const zone = clockName(S);
  return {
    name, home, bars: barWords(S.tf), moment: `${momentWords(V)}${zone ? ` ${zone}` : ""}`, now: `${whenWords(V, 0)}${zone ? ` ${zone}` : ""}`, side, price: V.price, stop, target, digits: g, ratio: T.ratio, odds: oddsOf(T), counts: { target: T.counts.target, stop: T.counts.stop, neither: T.counts.neither }, textbook: textbook(T), outs: Array.from(T.outs), len, axis, out: axis < len && allOut(T, axis) ? whenWords(V, allOut(T, axis), { day: false }) : "", both: bothShort(T, " lines"), late: axis < len && anyLate(T, axis), edge: whenWords(V, axis, { day: false }), candles, paths, close, end: endName(V, { until }),
    head: real ? cameHeadline(T, V, at) : headline(T), at: real, real: real ? after(V).slice(0, axis).map((b) => [b.o, b.h, b.l, b.c]) : null,
    range: `${plural(T.days, S.whole ? "past start" : "real past day")}, each also upside down`, give: `give or take ${give(T)} in 100.`, what: S.whole ? "Each ghost is a real stretch of past bars, replayed from this close." : "Each ghost is a real past day, replayed from this minute.",
    mean: meanWords(T), grade: grade?.enough ? gradeCard(grade) : "",
  };
}

const TOP = 164, BOTTOM = 542, LEFT = 48, NOW = 206, CLOSE = 818, EDGE = 1152, ROOM = EDGE - LEFT, RUN = 3.6, EASE = 1.4;

export function cardSvg(q, { theme = "dark", animate = false } = {}) {
  const c = LOOK[theme === "light" ? "light" : "dark"], dark = theme !== "light", out = [], W = 1200, H = 675, ink = { stop: c.stop, target: c.target, none: c.faint, long: c.faint }, px = (v) => priceWords(v, q.digits);
  const text = (...a) => out.push(line(...a));
  // the words on top
  const rest = `${q.bars} bars · ${q.moment}`; text(LEFT, 52, 23, c.soft, `Ghost Days · ${q.name ? `${cut(q.name, 23, ROOM - wide(`Ghost Days · , ${rest}`, 23, 600), 600)}, ` : ""}${rest}`, { w: 600, room: ROOM });
  // one question, and the three big numbers beside the lines are the answer. Once the real day is known, that is the news
  const row = (list, y, size) => { const all = list.map(([w]) => w).join(""), s = Math.min(size, (size * ROOM) / wide(all, size, 700)); out.push(`<text x="${LEFT}" y="${y}" font-size="${n1(s)}" font-weight="700" textLength="${n1(wide(all, s, 700))}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${list.map(([w, k]) => `<tspan fill="${k}">${esc(w)}</tspan>`).join("")}</text>`); };
  if (q.at) { const parts = q.head.map(([w, k]) => [w, k ? ink[k] : c.ink]), at = parts.findIndex(([w]) => /\. (Ghosts|No ghost)/.test(w)); if (at >= 0) { const [w, k] = parts[at], i = w.search(/\. (Ghosts|No ghost)/) + 1; row([...parts.slice(0, at), [w.slice(0, i), k]], 102, 45); text(LEFT, 141, 25, c.soft, w.slice(i + 1), { w: 600, room: ROOM }); } else row(parts, 102, 43); } else { row([["Your entry knows nothing. What comes first?", c.ink]], 102, 45); text(LEFT, 141, 25, c.soft, q.what, { w: 600, room: ROOM }); }
  // the picture: time runs to bar `axis`; what lands later stands in a column of its own, behind the break
  const len = q.len, end = q.axis, late = !!q.late, short = q.side === "short", XE = late ? CLOSE - 72 : CLOSE, XL = late ? CLOSE - 58 : CLOSE, bw = (XE - NOW) / end, up = Math.max(q.stop, q.target), lo = Math.min(q.stop, q.target), room = 92, shape = pileShape(q.outs, len, bw, { room: [room, room], big: 11, least: 5.4, bin: 9.5, end, late: CLOSE - XL - 6 }), tall = shape.tall.map((m) => m + 20), [padUp, padDown] = short ? [tall[1], tall[0]] : tall;
  const cw = clamp(bw, 7, 14), span = up - lo, all0 = q.candles.slice(-Math.floor((NOW - LEFT) / cw)), fits = all0.length - 1 - all0.findLastIndex((b, i) => b && i < all0.length - 3 && (Math.max(b[0], b[3]) > up + span * 0.3 || Math.min(b[0], b[3]) < lo - span * 0.3)), seen = all0.slice(-fits); let hi = up, low = lo; const far = (up - lo) * (q.real ? 0.9 : 0.4);
  const ext = [...seen, ...(q.real ?? [])].filter(Boolean), dh = Math.min(up + far, ext.reduce((m, b) => Math.max(m, b[1]), up)), dl = Math.max(lo - far, ext.reduce((m, b) => Math.min(m, b[2]), lo)); for (let i = 0; i < 40; i++) { const s = (hi - low) / (BOTTOM - TOP); hi = Math.max(hi, up + padUp * s, dh); low = Math.min(low, lo - padDown * s, dl); }
  const X = (i) => NOW + i * bw, Y = (p) => TOP + ((hi - p) / (hi - low)) * (BOTTOM - TOP), y1 = Y(up), y2 = Y(lo), main = late ? RUN * 0.88 : RUN, when = (bar) => (bar <= end || !late ? (bar / end) ** (1 / EASE) * main : main + ((RUN - main) * (bar - end)) / (len - end)).toFixed(2), run = (bar, what = "g") => (animate ? ` class="${what}" style="animation-delay:${when(bar)}s"` : "");
  out.push(`<clipPath id="f"><rect x="0" y="${TOP - 6}" width="${W}" height="${BOTTOM - TOP + 6}"/></clipPath>${animate ? `<clipPath id="s"><rect class="s" x="${NOW}" y="${TOP}" width="${n1(XE - NOW)}" height="${BOTTOM - TOP}"/></clipPath>` : ""}`);
  // what goes on above or below the picture leaves it softly
  const over = (a) => [a.some((b) => b && b[1] > hi), a.some((b) => b && b[2] < low)], soft = (x, w, [top, bottom]) => { if (top) out.push(`<rect x="${x}" y="${TOP - 6}" width="${w}" height="24" fill="url(#t)"/>`); if (bottom) out.push(`<rect x="${x}" y="${BOTTOM - 20}" width="${w}" height="20" fill="url(#b)"/>`); };
  if ([...over(seen), ...over(q.real ?? [])].some(Boolean)) out.push(["t", "b"].map((k) => `<linearGradient id="${k}" x1="0" x2="0" y1="${k === "t" ? 0 : 1}" y2="${k === "t" ? 1 : 0}"><stop stop-color="${c.bg}"/><stop offset="1" stop-color="${c.bg}" stop-opacity="0"/></linearGradient>`).join(""));
  out.push(`<path d="M${NOW} ${n1(y1)}H${XE}V${n1(y2)}H${NOW}z${late ? `M${XL} ${n1(y1)}H${CLOSE}V${n1(y2)}H${XL}z` : ""}" fill="${c.panel}"/><path d="M${NOW} ${TOP}V${BOTTOM}M${CLOSE} ${TOP}V${BOTTOM}M${NOW - 4 - seen.length * cw} ${BOTTOM}H${XE}${late ? `M${XL} ${BOTTOM}H${CLOSE}` : ""}" stroke="${c.line}"/>${late || (end < len && !q.out) ? `<path d="M${(late ? XE : CLOSE - 5) + 2} ${BOTTOM + 6}l5 -12M${(late ? XE : CLOSE - 5) + 7} ${BOTTOM + 6}l5 -12" stroke="${c.faint}" stroke-width="1.5"/>` : ""}`);
  const candle = (x, w, [o, h, l, k], al) => { const u = k >= o, edge = dark ? (u ? c.up : c.down) : c.ink, t = Math.min(Y(o), Y(k)), b = Math.max(1.4, Math.abs(Y(o) - Y(k))); return `<path d="M${n1(x)} ${n1(Y(h))}V${n1(Y(l))}" stroke="${edge}" stroke-width="1.5"${al}/><rect x="${n1(x - w / 2)}" y="${n1(t)}" width="${n1(w)}" height="${n1(b)}" fill="${u ? c.up : c.down}"${dark ? "" : ` stroke="${c.ink}"`}${al}/>`; };
  out.push(`<g clip-path="url(#f)">${seen.map((b, i) => (b ? candle(NOW - (seen.length - i - 0.5) * cw, cw * 0.62, b, "") : "")).join("")}</g>`); soft(LEFT - 4, NOW - LEFT + 3, over(seen));
  // the paths: each colour alone, faint; the typical ones are light
  const tone = (o) => (o > 0 ? c.target : o < 0 ? c.stop : c.none), d = (p) => { let x = NOW, y = Y(q.price), s = `M${n1(x)} ${n1(y)}`; for (const [b, v] of p.pts) { const u = X(b), w = Y(v); s += `l${n1(u - x)} ${n1(w - y)}`; x += Math.round((u - x) * 10) / 10; y += Math.round((w - y) * 10) / 10; } return s; };
  const drawn = q.paths.slice().sort((a, b) => a.lit - b.lit || Math.sign(b.o) - Math.sign(a.o)), calm = q.real ? 0.5 : 1; out.push(`<g fill="none" stroke-linejoin="round" stroke-width="1.3"${calm < 1 ? ` opacity="${calm}"` : ""}${animate ? ' clip-path="url(#s)"' : ""}>`);
  if (animate) out.push(...drawn.map((p) => `<path d="${d(p)}" stroke="${tone(p.o)}" opacity="${p.lit ? 0.95 : p.o ? 0.46 : 0.26}"${p.lit ? ' stroke-width="2.4"' : ""}${run(p.pts.at(-1)[0], "p")}/>`)); else for (const lit of [false, true]) for (const k of [-1, 0, 1]) { const list = drawn.filter((p) => p.lit === lit && Math.sign(p.o) === k); if (list.length) out.push(`<path d="${list.map(d).join("")}" stroke="${tone(k)}" opacity="${lit ? 0.95 : k ? 0.48 : 0.28}"${lit ? ' stroke-width="2.4"' : ""}/>`); } out.push("</g>");
  // the piles: one path for each bin, colour and kind. Bin -1 is the column behind the break
  const dir = short ? [1, -1] : [-1, 1], base = [Y(q.target), Y(q.stop)], cnt = [new Map(), new Map()], groups = new Map(), binOf = (o) => (Math.abs(o) - 0.5 > end ? -1 : Math.min(shape.bins - 1, Math.floor((Math.abs(o) - 1) / shape.per))), all = (k, b) => (b < 0 ? shape.more[k] : shape.n[k][b]), mid = (b) => (b < 0 ? (XL + CLOSE) / 2 : X(b * shape.per) + Math.min(shape.w, XE - X(b * shape.per)) / 2), cols = (b) => (b < 0 ? shape.lcols : shape.cols), size = (b) => (b < 0 ? shape.lp : shape.p);
  for (const f of [0, 1]) for (let g = f; g < q.outs.length; g += 2) { const o = q.outs[g]; if (!o) continue; const k = o > 0 ? 0 : 1, b = binOf(o), n = cnt[k].get(b) ?? 0; cnt[k].set(b, n + 1); const key = `${k}/${f}/${b}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(n); }
  const dot = shape.dots ? shape.p - 1.5 : 0; out.push(`<g opacity="${q.real ? 0.55 : 1}"${shape.dots ? ' stroke-linecap="round"' : ""}>`);
  for (const [key, ns] of groups) {
    const [k, f, b] = key.split("/").map(Number), col = k ? c.stop : c.target, at = run(b < 0 ? (end + len) / 2 : Math.min(end, (b + 1) * shape.per - 0.5)), m = cols(b), w = size(b), x0 = mid(b);
    if (shape.dots) { const p = ns.map((n) => { const r = Math.floor(n / m), full = m > 3 ? Math.min(m, all(k, b) - r * m) : m; return `M${n1(x0 + w * ((n % m) + 0.5 - full / 2))} ${n1(base[k] + dir[k] * (6 + shape.p * (r + 0.5)))}h.01`; }).join(""); out.push(`<g${at}><path d="${p}" stroke="${col}" stroke-width="${n1(dot)}"/>${f ? `<path d="${p}" stroke="${c.bg}" stroke-width="${n1(dot * 0.5)}"/>` : ""}</g>`); } else { const a = base[k] + dir[k] * (4 + shape.h * ns[0]), z = base[k] + dir[k] * (4 + shape.h * (ns.at(-1) + 1)); out.push(`<rect${at} x="${n1(x0 - w / 2)}" y="${n1(Math.min(a, z))}" width="${n1(w)}" height="${n1(Math.abs(z - a))}" fill="${col}"${f ? ' fill-opacity=".55"' : ""}/>`); }
  }
  // neither: outside the close, at their own closing price
  let tier = Math.min(shape.dots ? shape.p : 7, 9), rows; for (; ; tier -= 0.5) { rows = new Map(); for (const [p, f] of q.close.slice().sort((a, b) => a[1] - b[1])) { const i = Math.round(clamp(Y(p), y1 + tier, Math.max(y1 + tier, y2 - tier)) / tier); if (!rows.has(i)) rows.set(i, []); rows.get(i).push(f); } if (tier <= 2 || Math.max(0, ...[...rows.values()].map((r) => r.length)) * tier <= 62) break; }
  const most = Math.max(1, ...[...rows.values()].map((r) => r.length)), dx = Math.min(tier, 62 / most), flat = !shape.dots; for (const f of [0, 1]) { const h = tier - (flat ? 1.6 : 1.2), p = [...rows].flatMap(([i, r]) => r.map((k, n) => (k !== f ? "" : flat ? `M${n1(CLOSE + 10 + dx * n)} ${n1(i * tier)}h${n1(Math.max(1, dx - 1))}` : `M${n1(CLOSE + 10 + dx * (n + 0.5))} ${n1(i * tier)}h.01`))).join(""); if (p) out.push(`<g${run(len)}><path d="${p}" stroke="${c.none}" stroke-width="${n1(h)}"${flat ? (f ? ' opacity=".55"' : "") : ' stroke-linecap="round"'}/>${f && !flat && tier > 4 ? `<path d="${p}" stroke="${c.bg}" stroke-width="${n1(h * 0.45)}" stroke-linecap="round"/>` : ""}</g>`); } out.push("</g>");
  if (q.real) {
    const many = Math.max(1, Math.ceil(3.4 / bw)), w = Math.min(14, bw * many * 0.62); out.push(`<g clip-path="url(#f)">`); for (let i = 0; i < q.real.length; i += many) { const s = q.real.slice(i, i + many); out.push(candle(X(i + many / 2), Math.max(1.6, w), [s[0][0], Math.max(...s.map((b) => b[1])), Math.min(...s.map((b) => b[2])), s.at(-1)[3]], q.at.end !== "neither" && i >= q.at.bar ? ' opacity=".5"' : "")); } out.push("</g>"); soft(NOW + 1, XE - NOW, over(q.real));
    if (q.at.end !== "neither") { const k = q.at.end === "target" ? 0 : 1, b = binOf(q.at.bar), r = Math.ceil((cnt[k].get(b) ?? 0) / cols(b)) * shape.h; out.push(`<circle cx="${n1(mid(b))}" cy="${n1(clamp(base[k] + dir[k] * (r + 14), TOP + 6, BOTTOM - 8))}" r="8" fill="${c.ink}" stroke="${c.bg}" stroke-width="2.5"/>`); }
  }
  out.push(`<path d="M${NOW} ${n1(Y(q.price))}H${CLOSE + 76}" stroke="${c.soft}" opacity=".7"/>`, ...[["target", c.target], ["stop", c.stop]].map(([k, col]) => `<path d="M${NOW} ${n1(Y(q[k]))}H${CLOSE + 76}" stroke="${col}" stroke-width="3.2"/>`), `<circle cx="${NOW}" cy="${n1(Y(q.price))}" r="6.5" fill="${c.ink}" stroke="${c.bg}" stroke-width="2.5"/>`);
  // the three numbers beside their lines
  const spots = [["target", "Target first", c.target, Y(q.target), px(q.target)], ["neither", "Neither", c.none, (Y(q.target) + Y(q.stop)) / 2, ""], ["stop", "Stop first", c.stop, Y(q.stop), px(q.stop)]].sort((a, b) => a[3] - b[3]); for (let z = 0; z < 30; z++) { for (let i = 1; i < 3; i++) { const g = 118 - (spots[i][3] - spots[i - 1][3]); if (g > 0) { spots[i][3] += g / 2; spots[i - 1][3] -= g / 2; } } for (const s of spots) s[3] = clamp(s[3], TOP + 30, BOTTOM - 74); }
  const label = ([, words, , , price]) => `${words}${price ? ` ${price}` : ""}`, x0 = CLOSE + 90, side = EDGE - x0 - 22, named = Math.min(22, ...spots.map((e) => (22 * side) / wide(label(e), 22, 600)));
  for (const e of spots) { const [k, , col, y] = e, x = x0, n = q.counts?.[k] && !q.odds[k] ? "&lt;1" : String(q.odds[k]); out.push(`<text x="${x}" y="${n1(y + 21)}" font-size="72" font-weight="700" letter-spacing="-1.5" fill="${c.ink}">${n}<tspan dx="9" font-size="22" font-weight="400" letter-spacing="0" fill="${c.soft}">in 100</tspan></text>`, `<circle cx="${x + 7}" cy="${n1(y + 43)}" r="7" fill="${col}"/>`); text(x + 22, y + 50, named, c.ink, label(e), { w: 600, room: side + 1 }); if (k === "stop" && q.both) text(x + 22, y + 75, 20, c.soft, q.both, { room: side + 1 }); }
  // the times
  const landed = shape.more[0] + shape.more[1], nowW = wide(q.now, 20), base2 = BOTTOM + 27, nowX = Math.max(NOW, LEFT + nowW / 2); text(nowX, base2, 20, c.soft, q.now, { a: "middle", room: 420 });
  if (late) { text(XL, base2, 20, c.soft, `${landed.toLocaleString("en-US")} later, to ${q.end}`, { room: EDGE - XL }); if (XE - wide(q.edge, 20) - 24 > nowX + nowW / 2) text(XE, base2, 20, c.faint, q.edge, { a: "end" }); } else if (end < len && !q.out) { text(CLOSE + 10, base2, 20, c.soft, `to ${q.end}`, { room: EDGE - CLOSE - 10 }); if (CLOSE - wide(q.edge, 20) - 30 > nowX + nowW / 2) text(CLOSE - 8, base2, 20, c.faint, q.edge, { a: "end" }); } else text(CLOSE, base2, 20, c.soft, q.out ? `all out by ${q.out}` : q.end, { a: "middle", room: 2 * (EDGE - CLOSE) });
  // the words below
  const deal = `${short ? "Short" : "Long"} ${px(q.price)}, target ${ratioWords(q.ratio)}R. ${q.mean}`, days = `${q.range} (${shape.dots ? "hollow" : "pale"}), ${q.give}`, homeW = q.home ? wide(q.home, 20) + 24 : 0;
  text(LEFT, q.grade ? 603 : 614, 22, c.ink, deal, { w: 600, room: ROOM }); if (q.grade) text(LEFT, 631, 20, c.soft, q.grade, { room: ROOM });
  text(LEFT, q.grade ? 658 : 648, 20, c.soft, days, { room: ROOM - homeW }); if (q.home) text(EDGE, q.grade ? 658 : 648, 20, c.soft, q.home, { a: "end", room: 360 });
  const move = animate ? `<style>.p{animation:p .5s both}.g{animation:g .18s both}.s{transform-box:fill-box;transform-origin:0 0;animation:s ${n1(main)}s linear both}@keyframes p{0%{stroke:${c.ink};opacity:.55}}@keyframes g{0%{opacity:0}}@keyframes s{${Array.from({ length: 11 }, (_, i) => `${i * 10}%{transform:scaleX(${((i / 10) ** EASE).toFixed(3)})}`).join("")}}@media (prefers-reduced-motion:reduce){.p,.g,.s{animation:none}}</style>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${face}"><title>${esc(`Ghost Days: ${q.head.map(([w]) => w).join("")}`)}</title>${move}<rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join("")}</svg>`;
}

/** "I made +2.10R", "I lost 3.97R", "I came out even". */
export const resultWords = (x) => (Math.abs(x) < 0.005 ? "I came out even" : x > 0 ? `I made ${rWords(x)}` : `I lost ${rWords(x).slice(1)}`);
/** The result of the drill. { results: [R or null], total, luck: [number or words, what it is], taken, home, cost, words, more } */
export function drillSvg(q, { theme = "dark" } = {}) {
  const c = LOOK[theme === "light" ? "light" : "dark"], W = 1200, H = 675, out = [], text = (...a) => out.push(line(...a));
  text(LEFT, 58, 24, c.soft, `Ghost Days · Beat the ghosts · ${plural(q.results.length, "hidden day")}, ${plural(q.taken, "trade")}`, { w: 600, room: ROOM });
  const mine = resultWords(q.total), [n, of] = q.luck, theirs = n === "About even" ? "Luck comes out about even on the same tickets." : /costs/.test(of) ? `Luck comes out about even, less ${n.replace("−", "")} of costs.` : `The average ghost lost ${n.replace("−", "")} on the same tickets.`;
  text(LEFT, 144, 72, c.ink, `${mine}.`, { w: 700, room: ROOM }); text(LEFT, 197, 38, c.soft, theirs, { w: 600, room: ROOM });
  const list = q.results.slice(-40), top = Math.max(1, ...list.map((r) => Math.abs(r ?? 0))), w = ROOM / list.length, mid = 362, k = 116 / top; out.push(`<path d="M${LEFT} ${mid}H${EDGE}" stroke="${c.line}" stroke-width="2"/>`);
  list.forEach((r, i) => { const x = LEFT + i * w, v = r ?? 0, y = v >= 0 ? mid - v * k : mid, h = Math.max(3, Math.abs(v) * k), bw = Math.min(88, w - Math.min(10, w * 0.3)); out.push(`<rect x="${n1(x + (w - bw) / 2)}" y="${n1(r === null ? mid - 1.5 : y)}" width="${n1(bw)}" height="${n1(r === null ? 3 : h)}" rx="3" fill="${r === null ? c.faint : v >= 0 ? c.target : c.stop}"/>`); if (list.length <= 12) text(x + w / 2, r === null ? mid - 12 : v >= 0 ? y - 10 : y + h + 24, 20, r === null ? c.faint : c.ink, r === null ? "pass" : rWords(v), { a: "middle", w: 600 }); });
  text(LEFT, 552, 32, c.ink, q.words, { w: 700, room: ROOM }); wrap(q.more ?? "", 21, ROOM).forEach((s, i) => s && text(LEFT, 588 + 27 * i, 21, c.soft, s, { room: ROOM }));
  const note = `${q.cost > 0 ? "After costs." : "Before costs."} Real past days, date and market hidden.`; text(LEFT, 652, 20, c.soft, note, { room: 640 }); if (q.home) text(EDGE, 652, 20, c.soft, q.home, { a: "end", room: 420 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${face}"><title>${esc(`Beat the ghosts: ${mine}. ${theirs}`)}</title><rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join("")}</svg>`;
}

/** The same trade at every hour, as plain data. `away` is the stop in price, in words. */
export function hoursCardOf(S, H, { name = "", home = "", away = "" } = {}) {
  const clock = clockName(S), end = hoursEnd(S, H), R = H.target / H.stop;
  return {
    name, home, bars: barWords(S.tf), head: hoursHead(H), days: `${hoursDays(H)}, ${hoursSpan(H)}`, unit: hourUnit(H.times), ratio: R, end: `${end}${clock && !end.includes(clock) && !/^the close/.test(end) ? ` ${clock}` : ""}`, clock, book: 100 / (1 + R), give: hoursGiveTarget(H), trade: hoursTrade(S, H, away), money: hoursMoney(H),
    times: H.times.map((x) => ({ at: x.at, target: 100 * x.target, neither: 100 * x.neither, stop: 100 * x.stop, words: hourSays(x, "<1").target, far: reachWords(x) })),
  };
}
export function hoursSvg(q, { theme = "dark" } = {}) {
  const c = LOOK[theme === "light" ? "light" : "dark"], W = 1200, H = 675, out = [], text = (...a) => out.push(line(...a)), top = 190, u = 2.8, n = q.times.length, x1 = 1000, w = Math.min(92, (x1 - LEFT) / n), right = LEFT + n * w, bar = w * 0.78, hour = q.unit === "entry time" ? "time" : "hour";
  const rest = `${q.bars} bars · ${q.days}`; text(LEFT, 52, 23, c.soft, `Ghost Days · ${q.name ? `${cut(q.name, 23, ROOM - wide(`Ghost Days · , ${rest}`, 23, 600), 600)}, ` : ""}${rest}`, { w: 600, room: ROOM });
  text(LEFT, 102, 45, c.ink, q.head, { w: 700, room: ROOM });
  text(LEFT, 141, 25, c.soft, `How often in 100 a ${ratioWords(q.ratio)}R target came first, by the ${hour} you enter. Flat by ${q.end}.`, { w: 600, room: ROOM });
  // 2.8 px are 1 in 100: blue hangs from the top, orange stands on the ground, what ended in between is what is left. The blue is the story, so the orange is dimmed, down to 3 to 1 against the ground
  const size = Math.min(30, w * 0.6), hop = Math.ceil(64 / w), y = (v) => top + v * u, rows = { [c.target]: "", [c.none]: "", [c.stop]: "" };
  q.times.forEach((x, i) => { const a = LEFT + i * w + (w - bar) / 2; let v = 0; for (const [k, col] of [["target", c.target], ["neither", c.none], ["stop", c.stop]]) { if (x[k]) rows[col] += `M${n1(a)} ${n1(y(v))}h${n1(bar)}v${n1(x[k] * u)}h-${n1(bar)}z`; v += x[k]; } text(LEFT + (i + 0.5) * w, top - 10, size, c.ink, x.words, { a: "middle", w: 700 }); if (i % hop === 0) { text(LEFT + (i + 0.5) * w, y(100) + 25, 20, c.soft, x.at, { a: "middle" }); text(LEFT + (i + 0.5) * w, y(100) + 52, 20, c.ink, x.far, { a: "middle", w: 700 }); } });
  out.push(...Object.entries(rows).map(([col, d]) => `<path d="${d}" fill="${col}"${col === c.none ? ' opacity=".32"' : col === c.stop ? ` opacity="${parseFloat(c.dim) / 100}"` : ""}/>`));
  const at = y(q.book), x0 = right + 14, room = EDGE - x0, last = q.times.at(-1), mid = y(last.target + last.neither / 2) + 8, book = clamp(at + 7, top + 44, y(100) - 28); out.push(`<path d="M${LEFT} ${n1(at)}H${n1(right + 8)}" stroke="${c.ink}" stroke-width="2" stroke-dasharray="7 6"/>`);
  text(x0, top + 16, 22, c.target, "Target first", { w: 700, room }); text(x0, book, 20, c.soft, `No clock: ${Math.round(q.book)}`, { room }); if (q.times.some((x) => x.neither)) text(x0, clamp(Math.abs(mid - book) < 27 ? (mid >= book ? book + 27 : book - 27) : mid, top + 44, y(100) - 27), 22, c.soft, "Neither", { w: 700, room }); text(x0, y(100) - 1, 22, c.stop, "Stop first", { w: 700, room }); text(x0, y(100) + 52, 20, c.ink, "1 in 3 got", { w: 600, room });
  // the other half of it, large: a sentence a line, or all of it over three lines when it has more to say
  const money = q.money.split(/(?<=\.) (?=[A-Z])/), two = [money[0], money.slice(1).join(" ")], big = Math.min(23, ...two.map((x) => (23 * ROOM) / (wide(x, 23, 600) || 1))), short = big >= 19.5, rows3 = short ? two : q.money.split(" ").reduce((all, w) => { const x = `${all.at(-1)} ${w}`.trim(); return wide(x, 20, 600) <= ROOM ? [...all.slice(0, -1), x] : [...all, w]; }, [""]), low = short ? 626 : 632;
  rows3.forEach((x, i) => { if (x) text(LEFT, short ? 561 + 30 * i : 551 + 26 * i, short ? big : 20, c.ink, x, { w: 600, room: ROOM }); });
  text(LEFT, low, 20, c.soft, `${q.trade}. Long and short together, target first give or take ${q.give} in 100.`, { room: ROOM }); text(LEFT, low + 28, 20, c.soft, `What came, not a forecast.${q.clock ? ` Times are ${q.clock.replace(/^on /, "")}.` : ""} No clock: 1 ÷ (1 + R).`, { room: 660 }); if (q.home) text(EDGE, low + 28, 20, c.soft, q.home, { a: "end", room: 420 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="${face}"><title>${esc(`Ghost Days: a ${ratioWords(q.ratio)}R target came first ${q.times.map((x) => `${x.words} times in 100 at ${x.at}`).join(", ")}`)}</title><rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join("")}</svg>`;
}
