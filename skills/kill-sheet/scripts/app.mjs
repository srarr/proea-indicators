// The Kill Sheet page: drag a backtest until it dies. Plain DOM and SVG, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// mount(root, options) draws the whole tool inside `root`. build.mjs packs it with the engine and the example into one
// file, kill-sheet.html; cli.mjs --html does the same with your own trades.
import { LIMITS, chanceOf, killSheet, luckyMean, noEdge, parseTrades, vitals } from "./kill-sheet.mjs";
import { cardSvg } from "./card.mjs";
import { chanceWords, day, moneyWords, plural, shareText, whole } from "./words.mjs";

export const CSS = `
.ks{--bg:#fff;--panel:#f6f8fa;--line:#d8dee4;--ink:#191919;--soft:#57606a;--you:#257de0;--luck:#f47230;--ghost:#a9b1ba;--dead:#cf222e;--doubt:#9a6700;--alive:#1a7f37;--deadbg:#ffebe9;--doubtbg:#fff8c5;--alivebg:#dafbe1;
color:var(--ink);background:var(--bg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-text-size-adjust:100%}
@media (prefers-color-scheme:dark){.ks:not([data-theme=light]){--bg:#0d1117;--panel:#161b22;--line:#30363d;--ink:#efefef;--soft:#a3abb5;--you:#338ced;--luck:#e76624;--ghost:#59636e;--dead:#ff7b72;--doubt:#e3b341;--alive:#56d364;--deadbg:#3c1618;--doubtbg:#332701;--alivebg:#0f2d18}}
.ks[data-theme=dark]{--bg:#0d1117;--panel:#161b22;--line:#30363d;--ink:#efefef;--soft:#a3abb5;--you:#338ced;--luck:#e76624;--ghost:#59636e;--dead:#ff7b72;--doubt:#e3b341;--alive:#56d364;--deadbg:#3c1618;--doubtbg:#332701;--alivebg:#0f2d18}
.ks *{box-sizing:border-box}.ks [hidden]{display:none!important}
.ks-in{max-width:1180px;margin:0 auto;padding:20px 16px 40px}
.ks-top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}
.ks-name{font-size:14px;color:var(--soft);min-width:0;overflow-wrap:anywhere}
.ks-row{display:flex;flex-wrap:wrap;gap:8px}
.ks-btn{font:600 14px/1 inherit;font-family:inherit;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:12px 14px;min-height:44px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;text-decoration:none}
.ks-btn:hover{border-color:var(--soft)}.ks-main{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.ks :focus-visible{outline:3px solid var(--you);outline-offset:2px}
:where(.ks) :is(h1,h2,p){margin:0}
.ks-big{font-size:clamp(26px,4.6vw,46px);line-height:1.1;font-weight:750;letter-spacing:-.02em;margin:18px 0 4px;text-wrap:balance}
.ks-lede{color:var(--soft);font-size:17px;max-width:62ch}
.ks-grid{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:20px;margin-top:18px;align-items:start}
.ks-stage{position:relative;border:1px solid var(--line);transition:border-color .2s;border-radius:12px;padding:12px;background:var(--bg)}
.ks-stage svg,.ks-panel svg{display:block;width:100%;height:auto;overflow:visible}
.ks-key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--soft);min-height:21px}
.ks-key i{display:inline-block;width:16px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}
.ks-state{display:flex;gap:12px;align-items:center;border-radius:10px;padding:10px 14px;margin-bottom:10px;min-height:66px;background:var(--alivebg);transition:background .2s}
.ks-state b{font-size:22px;letter-spacing:.06em;color:var(--alive);white-space:nowrap}.ks-state span{font-size:15px;line-height:1.35}
.ks-state[data-s=doubt]{background:var(--doubtbg)}.ks-state[data-s=doubt] b{color:var(--doubt)}
.ks-state[data-s=dead]{background:var(--deadbg)}.ks-state[data-s=dead] b{color:var(--dead)}
.ks-stage[data-s=dead]{border-color:var(--dead)}
.ks-knobs{display:grid;gap:12px}
.ks-knob{border:1px solid var(--line);border-radius:12px;padding:12px 14px 10px;background:var(--panel)}
.ks-knob label{display:flex;justify-content:space-between;gap:10px;font-weight:650;font-size:15px;line-height:1.3}
.ks-knob output{font-variant-numeric:tabular-nums;white-space:nowrap}
.ks-knob p{font-size:13px;color:var(--soft);line-height:1.4}
.ks-track{position:relative;padding:12px 0 20px}
.ks-track input{width:100%;margin:0;height:28px;accent-color:var(--you);cursor:pointer;touch-action:pan-y}
.ks-tick{position:absolute;top:36px;font-size:12px;line-height:1.2;font-weight:650;white-space:nowrap;transform:translateX(-50%)}
.ks-tick::before{content:"";position:absolute;left:50%;top:-9px;width:2px;height:8px;background:currentColor}
.ks-tick[data-end=left]{transform:none}.ks-tick[data-end=left]::before{left:0}.ks-tick[data-end=right]{transform:translateX(-100%)}.ks-tick[data-end=right]::before{left:auto;right:0}
.ks-tick.d{color:var(--dead)}.ks-tick.q{color:var(--doubt)}
.ks-check{display:flex;gap:10px;align-items:flex-start;font-weight:650;font-size:15px;line-height:1.3;cursor:pointer}.ks-check input{width:20px;height:20px;margin:0;accent-color:var(--you)}
.ks-after{margin-top:14px;border-radius:12px;border:2px dashed var(--line);padding:14px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between}
.ks-after p{max-width:60ch}
.ks-kills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:20px}
.ks-kill{border-top:3px solid var(--dead);padding:10px 2px}.ks-kill b{display:block;font-size:clamp(24px,3vw,34px);line-height:1.1;font-weight:750;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ks-kill span{font-size:14px;color:var(--soft);display:block;line-height:1.4;margin-top:2px}
.ks-panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:28px}
.ks-panel{border:1px solid var(--line);border-radius:12px;padding:16px}.ks-panel h2{font-size:19px;line-height:1.25;margin:0 0 4px;text-wrap:balance}.ks-panel p{font-size:15px;color:var(--soft)}
.ks-bar{margin-top:12px;font-size:15px}.ks-bar div{display:flex;align-items:center;gap:8px;font-weight:700;font-variant-numeric:tabular-nums}.ks-bar i{height:16px;border-radius:4px;min-width:3px}.ks-panel svg{margin:12px 0 6px}
.ks details{margin-top:20px;border-top:1px solid var(--line);padding-top:12px}.ks summary{font-weight:650;cursor:pointer;min-height:32px}
.ks table{border-collapse:collapse;width:100%;font-size:15px;margin-top:8px}.ks td{border-top:1px solid var(--line);padding:7px 8px 7px 0;vertical-align:top}.ks td:last-child{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.ks ul{margin:8px 0 0;padding-left:20px;font-size:15px}.ks a{color:var(--you)}.ks a.ks-btn{color:var(--ink)}.ks a.ks-main{color:var(--bg)}
.ks-note{font-size:13px;color:var(--soft);margin-top:8px}.ks-err{color:var(--dead);font-weight:600;margin-top:10px}
.ks-drop{outline:3px dashed var(--you);outline-offset:-6px}
.ks-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-width:900px){.ks-grid{grid-template-columns:minmax(0,1fr);gap:12px}.ks-left{display:contents}.ks-after{order:3;margin:0}.ks-knobs{order:2}.ks-stage{position:sticky;top:0;z-index:2;padding:8px;border-radius:0 0 12px 12px}.ks-state{min-height:62px;padding:8px 12px;margin-bottom:6px}.ks-state b{font-size:18px}.ks-state span{font-size:14px}.ks-kills{grid-template-columns:repeat(2,minmax(0,1fr))}.ks-panels{grid-template-columns:minmax(0,1fr)}}
@media (max-width:900px) and (max-height:640px){.ks-stage{position:relative}}
@media (prefers-reduced-motion:reduce){.ks *{transition:none!important}}
`;

const NS = "http://www.w3.org/2000/svg";
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v === true) n.setAttribute(k, ""); else if (v !== false && v != null) n.setAttribute(k, v);
  n.append(...kids.filter((k) => k != null));
  return n;
};
const svg = (tag, props = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) if (v != null) n.setAttribute(k, v); n.append(...kids); return n; };

/** A line through a running total, thinned to the pixels there are, keeping each pixel's high and low. */
export function path(total, X, Y, width) {
  const n = total.length, step = Math.max(1, Math.floor(n / width));
  let d = `M${X(0).toFixed(1)} ${Y(0).toFixed(1)}`;
  for (let i = 0; i < n; i += step) {
    if (step === 1) { d += `L${X(i + 1).toFixed(1)} ${Y(total[i]).toFixed(1)}`; continue; }
    let lo = i, hi = i;
    for (let k = i; k < Math.min(n, i + step); k++) { if (total[k] < total[lo]) lo = k; if (total[k] > total[hi]) hi = k; }
    for (const k of lo < hi ? [lo, hi] : [hi, lo]) d += `L${X(k + 1).toFixed(1)} ${Y(total[k]).toFixed(1)}`;
  }
  return `${d}L${X(n).toFixed(1)} ${Y(total[n - 1]).toFixed(1)}`;
}
const running = (x) => { let s = 0; return Float64Array.from(x, (v) => (s += v)); };
const TOP = 10000, triesAt = (v) => Math.round(10 ** (v / 250)), placeOf = (n) => 250 * Math.log10(Math.max(1, n)); // the slider's 0 to 1000 is 1 to 10,000 tries

export function mount(root, options = {}) {
  const { example = null, home = "github.com/srarr/proea-indicators", offer = null, onEvent = () => {}, theme = null } = options;
  let set, sheet, knobs, file, after = null, shown = false, lucky = [], stop = () => {};
  root.classList.add("ks");
  if (theme) root.dataset.theme = theme;

  const input = el("input", { type: "file", accept: ".csv,.txt,text/csv,text/plain", class: "ks-sr", "aria-label": "Your list of trades, a CSV file" });
  const name = el("p", { class: "ks-name" }), big = el("h1", { class: "ks-big" }), lede = el("p", { class: "ks-lede" }), err = el("p", { class: "ks-err", role: "alert", hidden: true });
  const stateWord = el("b"), stateWhy = el("span"), state = el("div", { class: "ks-state" }, stateWord, stateWhy), live = el("p", { class: "ks-sr", "aria-live": "polite" });
  const key = el("div", { class: "ks-key" }), chart = svg("svg", { role: "img" }), stage = el("div", { class: "ks-stage" }, state, chart, key);
  const panel = el("div", { class: "ks-knobs" }), next = el("div", { class: "ks-after", hidden: true }), kills = el("div", { class: "ks-kills" }), panels = el("div", { class: "ks-panels" }), more = el("div");
  const button = (words, cls, act) => { const b = el("button", { type: "button", class: `ks-btn ${cls}` }, words); b.addEventListener("click", () => act(b)); return b; };
  const open = button("Open your trades (CSV)", "ks-main", () => input.click()), kill = button("▶ Kill it for me", "", () => play()), copy = button("Copy the result", "", copyResult), save = button("Save the picture", "", savePicture);
  root.replaceChildren(el("div", { class: "ks-in" }, el("div", { class: "ks-top" }, name, el("div", { class: "ks-row" }, open, input, kill, copy, save)), err, big, lede, el("div", { class: "ks-grid" }, el("div", { class: "ks-left" }, stage, next), panel), kills, panels, more, live));

  input.addEventListener("change", () => { read(input.files?.[0]); input.value = ""; });
  root.addEventListener("dragover", (e) => { e.preventDefault(); root.classList.add("ks-drop"); });
  root.addEventListener("dragleave", (e) => { if (!root.contains(e.relatedTarget)) root.classList.remove("ks-drop"); });
  root.addEventListener("drop", (e) => { e.preventDefault(); root.classList.remove("ks-drop"); read(e.dataTransfer?.files?.[0]); });
  const resize = new ResizeObserver(() => sheet && draw());
  resize.observe(stage);

  async function read(f) {
    if (!f) return;
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (bytes[0] === 0x50 && bytes[1] === 0x4b) throw new Error("This is an Excel workbook. Save its List of trades sheet as CSV, then open that.");
      const text = new TextDecoder(bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : "utf-8").decode(bytes);
      load(parseTrades(text), { name: f.name });
      onEvent("file", { trades: sheet.trades, state: vitals(sheet).state });
    } catch (e) { err.textContent = e.message; err.hidden = false; onEvent("error", {}); }
  }

  function load(trades, about) {
    stop();
    err.hidden = true;
    set = trades; file = about; shown = false;
    after = about.after ? parseTrades(about.after) : null;
    sheet = killSheet(set, about.capital ? { capital: about.capital } : {});
    knobs = { tries: 1, cost: 0, best: 0, market: false };
    lucky = []; // each strategy without an edge is drawn once, when a number of tries first needs it
    if (sheet.luck.p !== null) for (let i = 0; i < 300; i++) { const total = noEdge(sheet.x, 77 + i); lucky.push(total); }
    lucky.sort((a, b) => a[a.length - 1] - b[b.length - 1]);
    write(); buildKnobs(); draw();
  }

  const cur = () => sheet.currency ?? null;
  const cash = (v, sign = false) => moneyWords(v, cur(), sign);
  const fall = (v) => (sheet.drawdown.share ? `${(100 * v).toFixed(1)}%` : cash(v));
  /** From the test's scale (money, or a log share of the account) to what the chart shows. */
  const shownAs = (v) => (sheet.compounding ? sheet.capital * Math.expm1(v) : v);

  function write() {
    const s = sheet, wins = s.wins / s.trades;
    const span = s.first && s.last ? `, ${day(s.first)} to ${day(s.last)}` : "";
    name.replaceChildren(el("b", {}, "Kill Sheet"), ` · ${file.name} · ${plural(s.trades, "trade")}${span}`);
    big.textContent = s.alive ? `${plural(s.trades, "trade")}. ${whole(100 * wins)}% winners. ${cash(s.net, true)}.` : `${plural(s.trades, "trade")}, ${cash(s.net, true)}. Dead on arrival.`;
    lede.textContent = !s.alive ? "There is no profit to kill. The panels below still show what its falls look like." : file.lede ?? "Now drag it until it dies. Every backtest does. What matters is how hard you had to pull.";
    for (const b of [kill]) b.hidden = !s.alive;
    next.hidden = !after;
    if (after) {
      const b = button("Show the next five years", "ks-main", () => { shown = true; next.replaceChildren(el("p", {}, el("b", {}, `The next five years: ${cash(killSheet(after).net, true)}.`), ` ${file.reveal}`)); draw(); onEvent("reveal", {}); });
      next.replaceChildren(el("p", {}, file.ask), b);
    }
    kills.replaceChildren(...(s.alive ? [
      [s.tries === null ? "?" : s.tries.coin > TOP ? `${TOP.toLocaleString("en-US")}+` : s.tries.coin.toLocaleString("en-US"), s.tries === null ? untested(s) : `${s.tries.coin === 1 ? "try" : "tries"}, and luck usually does as well.${s.tries.evidence < 1 ? " In doubt from the first." : s.tries.evidence < TOP ? ` In doubt after ${s.tries.evidence.toLocaleString("en-US")}.` : ""}`],
      [cash(s.cost.profit), `more cost a trade${s.cost.percent ? ` (${(100 * s.cost.percent).toFixed(s.cost.percent < 0.001 ? 3 : 2)}% of its size)` : ""}, and the profit is gone.${s.cost.evidence ? ` In doubt from ${cash(s.cost.evidence)}.` : ""}`],
      [`${s.best.count}`, `best ${s.best.count === 1 ? "trade" : "trades"} of ${s.trades} make all the profit.`],
      s.drawdown.line ? [fall(s.drawdown.line), "below its high is the line to switch it off at. The backtest's worst fall was " + fall(s.drawdown.backtest) + "."] : null,
    ].filter(Boolean) : []).map(([n, words]) => el("div", { class: "ks-kill" }, el("b", {}, n), el("span", {}, words))));
    writePanels(); writeMore();
  }

  const untested = (s) => ({ trades: `Too few trades to tell from luck: ${s.trades}, and the test needs ${LIMITS.minTrades}.`, losses: `Too few losing trades to test: ${s.losses}, and it needs ${LIMITS.minLosses}. The loss that matters may not have come yet.`, wins: `Too few winning trades to test: ${s.wins}, and it needs ${LIMITS.minWins}.`, flat: "Every trade is the same, so there is nothing to test." })[s.luck.why];

  function buildKnobs() {
    const s = sheet;
    panel.replaceChildren(); panel.tries = panel.cost = panel.best = null;
    if (!s.alive) return;
    const knob = ({ id, title, hint, max, step, get, put, say, ticks }) => {
      const out = el("output", { for: `ks-${id}` }), range = el("input", { type: "range", id: `ks-${id}`, min: 0, max, step, value: get() });
      const show = () => { out.textContent = say(); range.setAttribute("aria-valuetext", say()); };
      range.addEventListener("input", () => { stop(); put(Number(range.value)); show(); draw(); });
      range.addEventListener("change", () => { live.textContent = `${stateWord.textContent}. ${stateWhy.textContent}`; onEvent("drag", { knob: id }); });
      show();
      const marks = ticks.filter((t) => t.at !== null && t.at <= max).map((t) => { const f = t.at / max; return el("span", { class: `ks-tick ${t.kind}`, "data-end": f < 0.14 ? "left" : f > 0.86 ? "right" : null, style: `left:calc(8px + ${f.toFixed(4)} * (100% - 16px))` }, t.words); });
      // two labels that would touch: the first one steps aside
      if (marks.length === 2 && (ticks[1].at - ticks[0].at) / max < 0.3) marks[0].remove();
      const box = el("div", { class: "ks-knob" }, el("label", { for: `ks-${id}` }, title, out), el("div", { class: "ks-track" }, range, ...marks), el("p", {}, hint));
      box.set = (v) => { put(v); range.value = v; show(); };
      panel.append(box);
      return box;
    };
    const t = s.tries;
    if (t) panel.tries = knob({ id: "tries", title: "How many versions did you try?", hint: "Count every setting, indicator, market and timeframe. An optimizer run counts them all.", max: 1000, step: 1, get: () => placeOf(knobs.tries), put: (v) => (knobs.tries = triesAt(v)), say: () => knobs.tries.toLocaleString("en-US"), ticks: [{ at: t.evidence >= 1 ? placeOf(t.evidence + 1) : null, kind: "q", words: `doubt ${(t.evidence + 1).toLocaleString("en-US")}` }, { at: t.coin <= TOP ? placeOf(t.coin) : null, kind: "d", words: `dead ${t.coin.toLocaleString("en-US")}` }] });
    const c = s.cost, top = c.profit * 1.3;
    panel.cost = knob({ id: "cost", title: "What if each trade cost more?", hint: "Slippage, spread, fees, a late fill. Added to what the backtest already charged.", max: 1000, step: 1, get: () => 0, put: (v) => (knobs.cost = (v / 1000) * top), say: () => `+${cash(knobs.cost)}`, ticks: [{ at: c.evidence && t ? (c.evidence / top) * 1000 : null, kind: "q", words: `doubt ${cash(c.evidence ?? 0)}` }, { at: 1000 / 1.3, kind: "d", words: `dead ${cash(c.profit)}` }] });
    const b = s.best.count, all = Math.min(s.trades, Math.max(b + 1, Math.ceil(b * 1.3)));
    panel.best = knob({ id: "best", title: "What if you missed the best trades?", hint: "A holiday, a rejected order, a sleepless night. This one is about profit only.", max: all, step: 1, get: () => 0, put: (v) => (knobs.best = v), say: () => `${knobs.best} of ${s.trades}`, ticks: [{ at: b, kind: "d", words: `dead ${b}` }] });
    if (s.market && s.market.gift > 0.03 * s.net) {
      const box = el("input", { type: "checkbox" });
      box.addEventListener("change", () => { stop(); knobs.market = box.checked; draw(); onEvent("drag", { knob: "market" }); });
      panel.append(el("div", { class: "ks-knob" }, el("label", { class: "ks-check" }, box, `Take out the market's own move (${cash(s.market.gift)})`), el("p", { style: "margin-top:6px" }, `The market went ${s.market.move > 0 ? "up" : "down"} ${whole(100 * Math.abs(s.market.move))}% from the first trade to the last. Holding the same positions at its average pace earns this much with no skill.`)));
    }
  }

  function draw() {
    const v = vitals(sheet, knobs), s = sheet, words = { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" };
    state.dataset.s = stage.dataset.s = v.state; stateWord.textContent = `${{ alive: "●", doubt: "▲", dead: "✕" }[v.state]} ${words[v.state]}`;
    const many = knobs.tries > 1 ? `With ${knobs.tries.toLocaleString("en-US")} tries, luck` : "Luck alone";
    stateWhy.textContent = v.why === "profit" ? "Nothing is left." : v.why === "untested" ? untested(s) : v.why === "luck" ? `${many} usually does this well: ${chanceWords(v.chance)}.` : `${many} does this well ${chanceWords(v.chance)}.`;

    const W = Math.max(280, chart.clientWidth || stage.clientWidth - 26), small = W < 560, H = small ? 210 : 400, L = 4, R = small ? 58 : 74, T = 12, B = 24;
    const mine = running(v.x), was = running(s.x), later = shown && after ? running(after.trades.map((t) => t.pnl)) : null;
    const n = s.trades + (later ? later.length : 0), touched = knobs.cost > 0 || knobs.best > 0 || knobs.market;
    // luck's line: one strategy without an edge, moved to the end that the best of this many tries reaches half the time
    let luck = null;
    if (s.luck.p !== null && lucky.length) {
      const end = luckyMean(s.luck, knobs.tries) * s.trades;
      let k = lucky.findIndex((l) => l[l.length - 1] >= end);
      if (k < 0) k = lucky.length - 1;
      const own = lucky[k], lift = (end - own[own.length - 1]) / own.length;
      luck = Float64Array.from(own, (q, i) => q + lift * (i + 1));
    }
    const as = (a) => Float64Array.from(a, shownAs), M = as(mine), G = as(was), U = luck && as(luck), base = G[G.length - 1], F = later && later.map((q) => base + q);
    let lo = 0, hi = 0;
    for (const a of [M, G, U, F]) if (a) for (const q of a) { if (q < lo) lo = q; if (q > hi) hi = q; }
    const room = (hi - lo || 1) * 0.06; hi += room; lo -= room;
    const X = (i) => L + (i / n) * (W - L - R), Y = (q) => T + ((hi - q) / (hi - lo)) * (H - T - B), px = W - L - R;
    const colour = "var(--you)", at = (q) => Math.min(H - B, Math.max(T + 6, Y(q)));
    const text = (x, y, words, fill = "var(--soft)", more = {}) => { const t = svg("text", { x, y, fill, "font-size": small ? 12 : 13, ...more }); t.textContent = words; return t; };
    chart.setAttribute("viewBox", `0 0 ${W} ${H}`);
    chart.setAttribute("aria-label", `The running profit of ${plural(s.trades, "trade")}${luck ? `, beside the typical best of ${knobs.tries} strategies without an edge` : ""}. ${words[v.state]}: ${stateWhy.textContent}`);
    const marks = [svg("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: "var(--line)", "stroke-width": 1 })];
    if (touched) marks.push(svg("path", { d: path(G, X, Y, px), fill: "none", stroke: "var(--ghost)", "stroke-width": 1.5, "stroke-dasharray": "3 3" }));
    if (U) marks.push(svg("path", { d: path(U, X, Y, px), fill: "none", stroke: "var(--luck)", "stroke-width": 2, "stroke-linejoin": "round" }));
    marks.push(svg("path", { d: path(M, X, Y, px), fill: "none", stroke: colour, "stroke-width": 2.5, "stroke-linejoin": "round" }));
    for (const i of v.taken) marks.push(svg("circle", { cx: X(i + 1), cy: Y(M[i]), r: 4, fill: "var(--bg)", stroke: "var(--dead)", "stroke-width": 2 }));
    if (F) {
      const cut = X(s.trades), XF = (i) => X(s.trades + i);
      marks.push(svg("rect", { x: cut, y: T, width: W - R - cut, height: H - T - B, fill: "var(--deadbg)", opacity: 0.6 }), svg("line", { x1: cut, x2: cut, y1: T, y2: H - B, stroke: "var(--soft)", "stroke-width": 1 }),
        svg("path", { d: `M${cut} ${Y(base)}${path(F, XF, Y, px).slice(path(F, XF, Y, px).indexOf("L"))}`, fill: "none", stroke: colour, "stroke-width": 2.5, "stroke-linejoin": "round" }),
        text(cut - 6, H - 8, "the backtest", "var(--soft)", { "text-anchor": "end" }), text(cut + 6, H - 8, small ? "after" : "never seen before"));
    } else marks.push(text(L, H - 8, s.first ? day(s.first) : "first trade"), text(W - R, H - 8, s.last ? day(s.last) : "last trade", "var(--soft)", { "text-anchor": "end" }));
    // the two ends, named; when they are close the lower one steps down
    const short = (q) => moneyWords(q, cur(), false, true);
    let y1 = at(M[M.length - 1]) + 4, y2 = U ? at(U[U.length - 1]) + 4 : null;
    if (U && Math.abs(y1 - y2) < 16) { const mid = (y1 + y2) / 2, up = y1 <= y2 ? -8 : 8; y1 = mid + up; y2 = mid - up; }
    if (!F) { marks.push(text(W - R + 6, y1, short(M[M.length - 1]), "var(--ink)", { "font-weight": 700 })); if (U) marks.push(text(W - R + 6, y2, short(U[U.length - 1]))); }
    else marks.push(text(W - R + 6, at(F[F.length - 1]) + 4, short(F[F.length - 1] - base), "var(--ink)", { "font-weight": 700 }));
    chart.replaceChildren(...marks);
    const mark = (colour, words) => el("span", {}, el("i", { style: `background:${colour}` }), words);
    key.replaceChildren(mark(colour, touched ? "This backtest now" : "This backtest"), U ? mark("var(--luck)", knobs.tries === 1 ? "One strategy with no edge" : `Best of ${knobs.tries.toLocaleString("en-US")} with no edge, typically`) : "", touched ? mark("var(--ghost)", "As tested") : "");
    drawLuck(v);
  }

  let luckChart;
  /** The best of N strategies without an edge, as a hill, with yours marked. */
  function drawLuck(v) {
    if (!luckChart || sheet.luck.p === null) return;
    const s = sheet, W = Math.max(260, luckChart.clientWidth || 480), H = 170, B = 24, bins = 64, t = v.test.p === null ? s.luck : v.test, spread = t.sd / Math.sqrt(s.trades);
    const lo = -3.2 * spread, hi = Math.max(5 * spread, t.mean * 1.12), w = (hi - lo) / bins, below = (m) => Math.exp(knobs.tries * Math.log1p(-Math.min(1 - 1e-12, chanceOf(t, m))));
    const heights = Array.from({ length: bins }, (_, i) => Math.max(0, below(lo + (i + 1) * w) - below(lo + i * w))), top = Math.max(...heights), X = (m) => ((m - lo) / (hi - lo)) * W, bar = W / bins;
    const y = (h) => (h / top) * (H - B - 26), x = X(t.mean), end = x > W * 0.6;
    const label = svg("text", { x: x + (end ? -6 : 6), y: 14, fill: "var(--ink)", "font-size": 13, "font-weight": 700, "text-anchor": end ? "end" : "start" }); label.textContent = "this backtest";
    const foot = (px, words, anchor) => { const q = svg("text", { x: px, y: H - 6, fill: "var(--soft)", "font-size": 12, "text-anchor": anchor }); q.textContent = words; return q; };
    luckChart.setAttribute("viewBox", `0 0 ${W} ${H}`);
    luckChart.setAttribute("aria-label", `What luck makes in ${plural(knobs.tries, "try", "tries")}. It does as well as this backtest ${chanceWords(v.chance ?? 1)}.`);
    luckChart.replaceChildren(...heights.map((h, i) => svg("rect", { x: (i * bar + 0.5).toFixed(1), y: (H - B - y(h)).toFixed(1), width: Math.max(1, bar - 1).toFixed(1), height: y(h).toFixed(1), fill: "var(--luck)", opacity: lo + i * w >= t.mean ? 1 : 0.38, rx: 1 })),
      svg("line", { x1: 0, x2: W, y1: H - B, y2: H - B, stroke: "var(--line)" }), svg("line", { x1: x, x2: x, y1: 4, y2: H - B, stroke: "var(--ink)", "stroke-width": 2 }), label, foot(X(0), "made nothing", "middle"), foot(W, "made more", "end"));
    luckChart.say.textContent = v.chance === null ? "" : `${knobs.tries === 1 ? "One try" : `${knobs.tries.toLocaleString("en-US")} tries`}: luck does this well ${chanceWords(v.chance)}. ${knobs.tries === 1 ? "Drag the tries and watch the hill move." : "The solid part is luck beating it."}`;
  }

  function writePanels() {
    const s = sheet, list = [];
    if (s.luck.p !== null && s.alive) {
      luckChart = svg("svg", { role: "img" }); luckChart.say = el("p");
      list.push(el("div", { class: "ks-panel" }, el("h2", {}, "The best of many tries is a lucky one"), el("p", {}, "What the best strategy with no edge makes, given these same trades and your number of tries."), luckChart, luckChart.say));
    } else luckChart = null;
    if (s.drawdown.line) {
      const d = s.drawdown, rows = [["The backtest's worst fall", d.backtest, "var(--you)"], [`Usual worst fall of the next ${plural(s.trades, "trade")}`, d.usual, "var(--ghost)"], ["The kill line: a healthy strategy passes it about 1 time in 20", d.line, "var(--dead)"]], max = Math.max(...rows.map((r) => r[1]));
      list.push(el("div", { class: "ks-panel" }, el("h2", {}, `When to switch it off: ${fall(d.line)} below its high`), el("p", {}, "Many people stop at the backtest's worst fall. A strategy that still works falls past that about half the time in as many trades again."),
        ...rows.map(([words, v, c]) => el("div", { class: "ks-bar" }, words, el("div", {}, el("i", { style: `background:${c};width:${((v / max) * 72).toFixed(1)}%` }), fall(v)))), offer?.line ? offer.line(el) : null));
    }
    panels.replaceChildren(...list);
  }

  function writeMore() {
    const s = sheet, d = s.drawdown;
    const rows = [["Net result", cash(s.net, true)], ["Trades, winners, losers", `${s.trades}, ${s.wins}, ${s.losses}`], ["First half, second half", `${cash(s.halves[0], true)}, ${cash(s.halves[1], true)}`],
      s.luck.p !== null ? ["Luck does this well, one try", `p = ${s.luck.p < 0.0001 ? s.luck.p.toExponential(1) : s.luck.p.toFixed(4)}`] : ["Luck", "not tested"], s.luck.sharpe !== null ? ["Sharpe per trade", s.luck.sharpe.toFixed(3)] : null,
      s.luck.rho ? ["Streaks: the last trade explains", `${whole(100 * s.luck.rho)}% of the next`] : null, s.tries ? ["Tries until 5%, until 50%", `${s.tries.evidence.toLocaleString("en-US")}, ${s.tries.coin.toLocaleString("en-US")}`] : null,
      s.need ? ["Trades an edge this size needs to show itself", s.need.toLocaleString("en-US")] : null, s.market ? ["From the market's own move", cash(s.market.gift, true)] : null,
      s.market?.test.p != null ? ["Luck, with the market's move taken out", `p = ${s.market.test.p.toFixed(4)}`] : null, d.line ? ["Worst fall: backtest, usual, kill line", `${fall(d.backtest)}, ${fall(d.usual)}, ${fall(d.line)}`] : null, ["Longest stretch without a new high", plural(d.flat, "trade")], ["Last trades that made nothing together", s.quiet.trades ? `${s.quiet.trades}${s.quiet.usual === null ? "" : ` (${whole(100 * s.quiet.usual)} in 100 replays: at least as many)`}` : "none"],
      s.loses !== null ? ["Replays that lose over as many trades", `${whole(100 * s.loses)} in 100`] : null, ["Judged in", s.compounding ? "% of the account (it sizes from the account)" : "money (its size is steady)"]].filter(Boolean);
    more.replaceChildren(
      ...(s.warnings.length ? [el("p", { class: "ks-note" }, s.warnings.join(" "))] : []),
      el("details", {}, el("summary", {}, "Every number"), el("table", {}, el("tbody", {}, ...rows.map(([a, b]) => el("tr", {}, el("td", {}, a), el("td", {}, b)))))),
      el("details", {}, el("summary", {}, "What this sheet can't see"), el("ul", {}, ...["A script that repaints or looks ahead. Its trades never happened, and the sheet believes them.", "How many versions you really tried. Tries that are close cousins count for less than unrelated ones, so the true number sits between one and your count.", "A market that changes. Every number assumes tomorrow's trades come from the same drawer as yesterday's.", "The fall inside an open trade. Only closed trades are counted.", "Whether it will make money. Alive only means these ways of dying need a harder pull."].map((w) => el("li", {}, w)))),
      el("p", { class: "ks-note" }, "Your trades stay on this page. Nothing is uploaded. Not financial advice."));
  }

  /** Drags each slider to its death, lets go, and moves to the next. */
  function play() {
    stop();
    for (const k of ["tries", "cost", "best"]) panel[k]?.set(0);
    const s = sheet, steps = [[panel.tries, s.tries && s.tries.coin <= TOP ? Math.ceil(placeOf(s.tries.coin)) + 1 : null], [panel.cost, 1000 / 1.3 + 2], [panel.best, s.best.count]].filter(([k, v]) => k && v !== null);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let i = 0, start = null, frame = 0;
    const tick = (now) => {
      const [k, end] = steps[i], t = now - (start ??= now), f = still ? 1 : Math.min(1, t / 2200), ease = 1 - (1 - f) ** 2;
      if (t < 3400) { k.set(Math.ceil(end * ease)); draw(); } else { k.set(0); draw(); start = null; i++; }
      if (i < steps.length) frame = requestAnimationFrame(tick); else stop = () => {};
    };
    stop = () => { cancelAnimationFrame(frame); stop = () => {}; };
    frame = requestAnimationFrame(tick);
    onEvent("play", {});
  }

  async function copyResult(b) {
    const words = shareText(sheet, { name: file.name, home, tries: knobs.tries });
    try { await navigator.clipboard.writeText(words); } catch { const t = el("textarea", {}, words); root.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    const was = b.textContent; b.textContent = "Copied"; setTimeout(() => (b.textContent = was), 1600);
    onEvent("copy", {});
  }

  function savePicture() {
    const img = new Image(), dark = getComputedStyle(root).getPropertyValue("--bg").trim() !== "#fff";
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = 2400; c.height = 1260;
      c.getContext("2d").drawImage(img, 0, 0, 2400, 1260);
      c.toBlob((b) => { const a = el("a", { href: URL.createObjectURL(b), download: "kill-sheet.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cardSvg(sheet, { name: file.name, home, dark, tries: knobs.tries }))}`;
    onEvent("picture", {});
  }

  /** The example shows itself once: the tries climb to the number that was really tried. */
  function intro(to) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !panel.tries) return;
    let start = null, frame = 0;
    const tick = (now) => { const f = Math.min(1, Math.max(0, now - (start ??= now) - 900) / 2600); panel.tries.set(Math.round(placeOf(to) * (1 - (1 - f) ** 2))); draw(); if (f < 1) frame = requestAnimationFrame(tick); else stop = () => {}; };
    const seen = new IntersectionObserver((e) => { if (e.some((q) => q.isIntersecting)) { seen.disconnect(); frame = requestAnimationFrame(tick); } }, { threshold: 0.4 });
    seen.observe(stage);
    stop = () => { seen.disconnect(); cancelAnimationFrame(frame); stop = () => {}; };
  }

  if (example) { load(parseTrades(example.csv), example); if (example.tries) intro(example.tries); }
  return { load: (text, about) => load(parseTrades(text), about), play, set: (id, v) => { panel[id].set(v); draw(); }, destroy: () => { stop(); resize.disconnect(); root.replaceChildren(); } };
}

