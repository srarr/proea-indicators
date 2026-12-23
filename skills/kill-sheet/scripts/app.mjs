// The Kill Sheet page: drag a backtest until it dies. Plain DOM and SVG, no dependencies, no network.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// mount(root, options) draws the whole tool inside `root`. build.mjs packs it with the engine and the example into one
// file, kill-sheet.html; cli.mjs --html does the same with your own trades.
import { LIMITS, chanceOf, judged, killSheet, lining, liveOf, luckyMean, noEdge, sizeFor, together, turns, versionsFor, vitals } from "./kill-sheet.mjs";
import { cardSvg } from "./card.mjs";
import { only, parseTrades, readBytes, sample } from "./reader.mjs";
import { asCurve } from "./returns.mjs";
import { curvePage } from "./returns-page.mjs";
import { adviceWords, askWords, chanceWords, costPoint, day, expectWords, fallWords, inHundred, lineWords, liveWords, moneyWords, nowWords, paceWords, plural, rareWords, ratesWords, readWords, revealWords, shareText, shareWords, slowWords, stampWords, turnedWords, underWords, usedUp, versionsWords, whole, whyWords } from "./words.mjs";

export const CSS = `
.ks{--bg:#fff;--panel:#f6f8fa;--line:#d8dee4;--ink:#191919;--soft:#57606a;--you:#257de0;--next:#bf3989;--luck:#e8590c;--ghost:#818b98;--dead:#cf222e;--doubt:#9a6700;--alive:#1a7f37;--deadbg:#ffebe9;--doubtbg:#fff8c5;--alivebg:#dafbe1;
color:var(--ink);background:var(--bg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-text-size-adjust:100%}
@media (prefers-color-scheme:dark){.ks:not([data-theme=light]){--bg:#0d1117;--panel:#161b22;--line:#30363d;--ink:#efefef;--soft:#a3abb5;--you:#338ced;--next:#db61a2;--luck:#e76624;--ghost:#6e7781;--dead:#ff7b72;--doubt:#e3b341;--alive:#56d364;--deadbg:#3c1618;--doubtbg:#332701;--alivebg:#0f2d18}}
.ks[data-theme=dark]{--bg:#0d1117;--panel:#161b22;--line:#30363d;--ink:#efefef;--soft:#a3abb5;--you:#338ced;--next:#db61a2;--luck:#e76624;--ghost:#6e7781;--dead:#ff7b72;--doubt:#e3b341;--alive:#56d364;--deadbg:#3c1618;--doubtbg:#332701;--alivebg:#0f2d18}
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
.ks-what{font-size:16px;line-height:1.45;margin:0 0 12px;text-wrap:pretty}.ks-busy{font-weight:650;margin-top:10px}
.ks-share{margin-top:10px}.ks-share .ks-btn{justify-content:center;white-space:nowrap}.ks-stage .ks-share{flex-wrap:nowrap}
.ks-grid{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:20px;margin-top:18px;align-items:start}
.ks-stage{position:relative;border:1px solid var(--line);transition:border-color .2s;border-radius:12px;padding:12px;background:var(--bg)}
.ks-stage svg,.ks-panel svg{display:block;width:100%;height:auto;overflow:visible}
.ks-key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--soft);min-height:21px}
.ks-key i{display:inline-block;width:16px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}
.ks-state{display:flex;gap:12px;align-items:center;border-radius:10px;padding:10px 14px;margin-bottom:10px;min-height:66px;background:var(--alivebg);transition:background .2s}
.ks-state b{font-size:22px;letter-spacing:.06em;color:var(--alive);white-space:nowrap}.ks-state span{font-size:15px;line-height:1.35;text-wrap:pretty}.ks-state strong{display:block;font-weight:700}
.ks-state[data-s=doubt]{background:var(--doubtbg)}.ks-state[data-s=doubt] b{color:var(--doubt)}
.ks-state[data-s=dead]{background:var(--deadbg)}.ks-state[data-s=dead] b{color:var(--dead)}
.ks-stage[data-s=dead]{border-color:var(--dead)}
.ks-knobs{display:grid;gap:12px}
.ks-knob{border:1px solid var(--line);border-radius:12px;padding:12px 14px 10px;background:var(--panel)}
.ks-knob label{display:flex;justify-content:space-between;gap:10px;font-weight:650;font-size:15px;line-height:1.3}
.ks-knob output{font-variant-numeric:tabular-nums;white-space:nowrap}
.ks-knob p{font-size:13px;color:var(--soft);line-height:1.4}
.ks-num{font:650 15px/1.2 inherit;font-family:inherit;font-variant-numeric:tabular-nums;color:var(--ink);background:var(--bg);border:1px solid var(--soft);border-radius:6px;padding:5px 6px;min-height:32px;width:86px;text-align:right}
.ks-ideas{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 10px;font-size:14px}.ks-ideas .ks-num{width:64px}
.ks-track{position:relative;padding:12px 0 20px}.ks-track[data-two]{padding-bottom:36px}
.ks-track input{width:100%;margin:0;height:28px;accent-color:var(--you);cursor:pointer;touch-action:pan-y}
.ks-knob:has(input[type=range]:focus-visible){outline:3px solid var(--you);outline-offset:2px}.ks .ks-track input:focus-visible{outline:none}
.ks-tick{position:absolute;top:36px;font-size:12px;line-height:1.2;font-weight:650;white-space:nowrap;transform:translateX(-50%)}
.ks-tick::before{content:"";position:absolute;left:50%;top:-9px;width:2px;height:8px;background:currentColor}
.ks-tick[data-end=left]{transform:none}.ks-tick[data-end=left]::before{left:0}.ks-tick[data-end=right]{transform:translateX(-100%)}.ks-tick[data-end=right]::before{left:auto;right:0}
.ks-tick[data-row="2"]{top:52px}.ks-tick[data-row="2"]::before{top:-25px;height:24px}.ks-tick.d{color:var(--dead)}.ks-tick.q{color:var(--doubt)}
.ks-set{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-top:12px;font-size:14px}.ks-set select{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--soft);border-radius:6px;padding:5px 6px;min-height:32px}.ks-set .ks-num{width:120px}
.ks-knob .ks-check{display:flex;justify-content:flex-start;gap:10px;align-items:flex-start;font-weight:650;font-size:15px;line-height:1.3;cursor:pointer}.ks-check input{width:20px;height:20px;margin:0;accent-color:var(--you)}
.ks-after{margin-top:14px;border-radius:12px;border:2px dashed var(--line);padding:14px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between}
.ks-after p{max-width:60ch}
.ks-kills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:20px}
.ks-kill{border-top:3px solid var(--dead);padding:10px 2px}.ks-kill b{display:block;font-size:clamp(24px,3vw,34px);line-height:1.1;font-weight:750;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ks-todo{margin-top:20px;border-left:4px solid var(--you);padding:4px 0 4px 14px;font-size:17px;max-width:70ch}
.ks-kill span{font-size:14px;color:var(--soft);display:block;line-height:1.4;margin-top:2px}
.ks-panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:28px}
.ks-panel{border:1px solid var(--line);border-radius:12px;padding:16px}.ks-panel h2{font-size:19px;line-height:1.25;margin:0 0 4px;text-wrap:balance}.ks-panel p{font-size:15px;color:var(--soft)}
.ks-bar{margin-top:12px;font-size:15px}.ks-bar div{display:flex;align-items:center;gap:8px;font-weight:700;font-variant-numeric:tabular-nums}.ks-bar i{height:16px;border-radius:4px;min-width:3px}.ks-panel svg{margin:12px 0 6px}
.ks details{margin-top:20px;border-top:1px solid var(--line);padding-top:12px}.ks-panel details{margin-top:12px}.ks-panel details p{margin-top:8px}.ks summary{font-weight:650;cursor:pointer;min-height:32px}
.ks table{border-collapse:collapse;width:100%;font-size:15px;margin-top:8px}.ks td{border-top:1px solid var(--line);padding:7px 8px 7px 0;vertical-align:top}.ks td:last-child{text-align:right;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.ks td:first-child{min-width:42%}
.ks ul{margin:8px 0 0;padding-left:20px;font-size:15px}.ks a{color:var(--you)}.ks a.ks-btn{color:var(--ink)}.ks a.ks-main{color:var(--bg)}
.ks-note{font-size:13px;color:var(--soft);margin-top:8px}.ks-panels{align-items:start}.ks-live{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:14px}.ks-live label{display:flex;align-items:center;gap:8px}.ks-live select{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--soft);border-radius:6px;padding:5px 6px;min-height:32px}.ks-live .ks-num::placeholder{color:var(--soft)}.ks-err{color:var(--dead);font-weight:600;margin-top:10px}.ks-after .ks-err{margin:0;flex-basis:100%}
.ks-drop{outline:3px dashed var(--you);outline-offset:-6px}
.ks[lang^=zh]{font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Source Han Sans SC",Arial,sans-serif}.ks[lang^=zh] :is(.ks-big,.ks-kill b,.ks-state b){letter-spacing:0}.ks[lang^=zh] :is(.ks-big,.ks-what,.ks-state span,.ks-panel h2){text-wrap:wrap}
.ks-tongue{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;justify-content:flex-end;margin:-8px 0 10px;font-size:13px;color:var(--soft)}.ks-tongue div{display:flex}.ks-tongue button{font:inherit;font-size:13px;font-weight:600;line-height:1;color:var(--soft);background:none;border:1px solid var(--line);padding:8px 12px;min-height:32px;cursor:pointer}.ks-tongue button:first-child{border-radius:8px 0 0 8px}.ks-tongue button:last-child{border-radius:0 8px 8px 0;border-left:0}.ks-tongue button[aria-pressed=true]{color:var(--ink);background:var(--panel)}
.ks-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-width:900px){.ks-knobs input,.ks-after button{scroll-margin-top:calc(var(--pin,360px) + 12px)}.ks-grid{grid-template-columns:minmax(0,1fr);gap:12px}.ks-left{display:contents}.ks-after{order:3;margin:0}.ks-knobs{order:2}.ks-share{margin:0}.ks-left>.ks-share,.ks-after[data-ask]{order:1}.ks-stage .ks-share{margin-top:8px;gap:6px}.ks-stage .ks-share .ks-btn{flex:1 1 auto;padding:12px 6px}.ks-stage{position:sticky;top:0;z-index:2;padding:8px;border-radius:0 0 12px 12px}.ks-state{flex-direction:column;align-items:flex-start;justify-content:center;gap:0;min-height:104px;padding:6px 12px;margin-bottom:6px}.ks-state b{font-size:17px}.ks-state span{font-size:14px;line-height:1.3}.ks-key{height:40px;overflow:hidden}.ks-key.ks-grows{height:auto;min-height:40px}.ks-stage[data-after] .ks-key{height:21px}.ks-kills{grid-template-columns:repeat(2,minmax(0,1fr))}.ks-panels{grid-template-columns:minmax(0,1fr)}}
@media (max-width:900px) and (max-height:640px){.ks-stage{position:relative}}
@media (max-width:350px){.ks-stage[data-after] .ks-key{height:40px}.ks-stage .ks-share{gap:4px}.ks-stage .ks-share .ks-btn{padding:12px 2px}}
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

const FILES = ".csv,.txt,.tsv,.xlsx,.htm,.html,text/csv,text/plain,text/html,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** The line above the example, for somebody who has never seen the page. It goes when a file of their own is open. */
const WHAT = ["Is your backtest skill or luck?", " A backtest is a trading rule tried on past prices. This one is an example. Open your own list of trades, or press Kill it for me."], BARE = [WHAT[0], " A backtest is a trading rule tried on past prices. Open your own list of trades."];
const pause = () => new Promise((then) => setTimeout(then));
/** Whether this browser can hand a picture to other apps, as a phone does. */
const sends = () => { try { return navigator.canShare({ files: [new File([""], "kill-sheet.png", { type: "image/png" })] }); } catch { return false; } };

export function mount(root, options = {}) {
  const { example = null, what = example ? WHAT : BARE, home = "github.com/srarr/proea-indicators", offer = null, onEvent = () => {}, theme = null, heading = "h1", language = "en", chinese = null, privacy = "Your trades stay on this page: it has no code that sends anything." } = options;
  // `knobs` is what the person set. `view` stands in for it while something moves by itself, and is thrown away after.
  // `counted` is false until somebody says how many versions there were: a file alone can't earn a green stamp.
  let set, sheet, knobs, counted = true, most = null, view = null, file, after = null, shown = false, lucky = [], line = null, heldTo = null, lines = new Map(), turn = 0, whole1 = null, liveSize = null, liveAccount = null, liveSymbol = null, stop = () => {}, later = 0;
  /** The live trades as they stand: on the size, the account and the market that were given, or that the files show. */
  const held = (to = heldTo) => liveOf(sheet, after, to, { size: liveSize, account: liveAccount, symbol: liveSymbol });
  root.classList.add("ks");
  // the page writes English. chinese() from zh.mjs, when it is given, puts a switch at the top and turns what is written here
  if (language !== "en" && !chinese) throw new Error("Another language than English needs chinese, from zh.mjs.");
  const tongue = chinese?.(root, { language, changed: (to) => { if (months.is()) months.redraw(); else if (sheet) { draw(); settle(); } onEvent("language", { language: to }); } }) ?? null;
  const themed = root.dataset.theme, off = new AbortController(), { signal } = off; if (theme) root.dataset.theme = theme;

  const picker = (label, then) => { const i = el("input", { type: "file", accept: FILES, class: "ks-sr", tabindex: -1, "aria-label": label }); i.addEventListener("change", () => { then(i.files?.[0]); i.value = ""; }); return i; };
  /** Whether the sheet still shows the page's own example: only that one comes with a question of its own. */
  const ours = () => !!file?.ask && !whole1;
  const input = picker("Your list of trades", (f) => read(f)), inputLive = picker("The trades since it went live", (f) => read(f, true));
  const name = el("p", { class: "ks-name" }), intro0 = el("p", { class: "ks-what" }, ...(what ? [el("b", {}, what[0]), what[1]] : [])), busy = el("p", { class: "ks-busy", role: "status", hidden: true }), big = el(heading, { class: "ks-big" }), lede = el("p", { class: "ks-lede" }), err = el("p", { class: "ks-err", role: "alert", hidden: true });
  const stateWord = el("b"), stateWhy = el("span"), state = el("div", { class: "ks-state" }, stateWord, stateWhy), live = el("p", { class: "ks-sr", "aria-live": "polite" });
  const key = el("div", { class: "ks-key" }), chart = svg("svg", { role: "img" }), stage = el("div", { class: "ks-stage" }, state, chart, key);
  const panel = el("div", { class: "ks-knobs" }), next = el("div", { class: "ks-after", hidden: true }), kills = el("div", { class: "ks-kills" }), todo = el("p", { class: "ks-todo", hidden: true }), panels = el("div", { class: "ks-panels" }), more = el("div");
  const button = (words, cls, act) => { const b = el("button", { type: "button", class: `ks-btn ${cls}` }, words); b.words = words; b.addEventListener("click", () => act(b)); return b; };
  const open = button("Open your trades", "ks-main", () => input.click()), kill = button("▶ Kill it for me", "", () => play());
  // under the chart, and inside its box once something was revealed: there it stays in sight on a phone
  const share = el("div", { class: "ks-row ks-share" }, sends() ? button("Share", "ks-main", sharePicture) : null, button("Save the picture", "", savePicture), button("Copy the result", "", copyResult));
  const grid = el("div", { class: "ks-grid" }, el("div", { class: "ks-left" }, stage, share, next), panel), months = curvePage({ el, svg, path, picker, button, share, clear: () => { err.hidden = true; }, say: (words) => say(words), home, privacy, root, onEvent, head: (about, title, under) => { name.replaceChildren(el("b", {}, "Kill Sheet"), about); big.textContent = title; lede.textContent = under; } });
  root.replaceChildren(el("div", { class: "ks-in" }, tongue?.bar, intro0, el("div", { class: "ks-top" }, name, el("div", { class: "ks-row" }, open, input, inputLive, kill)), busy, err, big, lede, grid, kills, todo, panels, more, months.box, live));
  if (!example) for (const n of [grid, kills, panels, more, inputLive, kill]) n.hidden = true; // nothing to kill, to copy or to hold live trades to before a file is open

  root.addEventListener("dragover", (e) => { e.preventDefault(); root.classList.add("ks-drop"); }, { signal });
  root.addEventListener("dragleave", (e) => { if (!root.contains(e.relatedTarget)) root.classList.remove("ks-drop"); }, { signal });
  root.addEventListener("drop", (e) => { e.preventDefault(); root.classList.remove("ks-drop"); read(e.dataTransfer?.files?.[0]); }, { signal });
  // a curve has a chart of its own, and this one is hidden then
  const resize = new ResizeObserver(() => { if (!sheet || months.is()) return; root.style.setProperty("--pin", `${stage.offsetHeight}px`); draw(); });
  resize.observe(stage);

  /** The strategies of a file that holds several: a button for each, or a list when they are too many for that. */
  function columns(names, then) {
    if (names.length <= 12) return el("span", { class: "ks-row", translate: "no", style: "margin-top:8px" }, ...names.map((c) => button(c, "", () => then(c))));
    const list = el("select", { class: "ks-num", style: "width:auto;max-width:100%;text-align:left", "aria-label": "The strategies in this file" }, ...names.map((c) => el("option", { value: c, translate: "no" }, c)));
    return el("span", { class: "ks-row", style: "margin-top:8px" }, list, button("Open this one", "", () => then(list.value)));
  }
  async function read(f, isLive = false, column = null) {
    if (!f || (isLive && months.is())) return;
    const first = ++reads, late = () => first !== reads; // the last file opened is the one that counts
    try {
      err.hidden = true;
      // a screen reader finds the live trades' file box while the example is on the sheet: they are never held to its line
      if (isLive && ours()) throw new Error("Open your backtest first. The sheet still shows our example, and your live trades can't be judged by it.");
      if (f.size > 1e5) await working("Reading your trades...");
      const trades = await readBytes(new Uint8Array(await f.arrayBuffer()), isLive ? null : (q) => asCurve(q, { column }));
      if (late()) return;
      if (trades.curve) { load(trades, { name: `${f.name.replace(/\.(csv|txt|tsv|xlsx|html?)$/i, "")}${column ? `, ${column}` : ""}` }); whole1 = null; if (column) open.focus({ preventScroll: true }); onEvent("file", { months: months.get().months, state: months.get().state }); return; }
      if (trades.trades.length > 1000) await working(`Reading ${plural(trades.trades.length, "trade")}...`);
      if (late()) return;
      if (isLive) { after = trades; shown = true; liveSize = liveAccount = liveSymbol = null; if (whole1) file = { ...file, ask: null }; fit(); writeNext(); draw(); if (sheet.alive) say(liveWords(sheet, held(), heldTo)); next.querySelector("button")?.focus({ preventScroll: true }); onEvent("live", { trades: trades.trades.length }); return; }
      whole1 = null; load(trades, { name: f.name.replace(/\.(csv|txt|tsv|xlsx|html?)$/i, "") });
      onEvent("file", { trades: sheet.trades, state: vitals(sheet).state });
    } catch (e) { if (late()) return; if (isLive) { next.querySelector(".ks-err")?.remove(); next.append(el("p", { class: "ks-err", role: "alert" }, e.message)); } else { err.textContent = `${e.message}${!file ? "" : ours() ? " The sheet below is still our example." : ` The sheet below is still ${file.name || "the file before"}.`}`; err.hidden = false; if (e.columns) err.append(columns(e.columns, (c) => read(f, false, c))); err.scrollIntoView?.({ block: "nearest" }); } onEvent("error", {}); } finally { if (!late()) busy.hidden = true; }
  }
  let reads = 0;
  /** Says what is going on, and waits until it is on the screen: the work after it leaves no room to draw. */
  async function working(words) {
    busy.textContent = words; busy.hidden = false;
    await new Promise((then) => { requestAnimationFrame(() => setTimeout(then)); setTimeout(then, 200); });
  }

  /** A live file with whole positions beside a backtest that keeps their parts as trades of their own: the sheet is drawn again on whole ones. */
  function fit() {
    if (!after || held().ask !== "whole") return;
    const { cost, best, market, ...told } = knobs;
    load(set, { ...file, whole: true, after, most, liveSize, liveCapital: liveAccount, liveSymbol, ...told, tries: counted ? told.tries : undefined }); shown = true;
  }
  function load(trades, about) {
    stop();
    if (trades.curve) months.open(trades, about); else months.close(); // a file of months has a part of the page to itself
    for (const n of [grid, kills, panels, more, inputLive]) n.hidden = !!trades.curve; // live trades are held to a list of trades
    if (trades.curve) { clearTimeout(later); turn++; view = after = null; shown = false; file = about; err.hidden = todo.hidden = kill.hidden = intro0.hidden = true; return; }
    if (share.parentNode !== stage) stage.after(share);
    err.hidden = true; view = null; shown = false;
    set = trades; file = about;
    after = about.after ?? null; liveSize = about.liveSize ?? null; liveAccount = about.liveCapital ?? null; liveSymbol = about.liveSymbol ?? null;
    sheet = killSheet(set, { tries: about.tries, ideas: about.ideas, capital: about.capital ?? null, size: about.size ?? "auto", whole: about.whole ?? false, line: null });
    lines = new Map(); turned = new Map();
    knobs = { tries: about.tries ?? 1, ideas: about.ideas ?? 1, cost: 0, best: 0, market: false };
    counted = about.tries != null; most = about.most ?? null;
    line = heldTo = lineFor(plain(knobs), 120);
    lucky = []; // strategies without an edge, sorted by where they end
    if (sheet.luck.p !== null) for (let i = 0; i < 300; i++) lucky.push(noEdge(sheet.x, 77 + i));
    lucky.sort((a, b) => a[a.length - 1] - b[b.length - 1]);
    kills.style.visibility = "hidden"; // the last file's numbers, until this one's are counted
    write(); buildKnobs(); draw(); settle();
  }

  /**
   * The kill line stands on 2,000 redraws of the file. One that was drawn is kept, and a long file's is drawn a few
   * milliseconds at a time so that the page answers meanwhile: undefined until it is there, null when there is none.
   */
  function lineFor(k, ms = 0) {
    const id = [k.tries, k.ideas, k.cost, !!k.market].join(), until = performance.now() + ms;
    if (!lines.has(id)) lines.set(id, sheet.alive ? { job: lining(sheet, k) } : { line: null });
    const q = lines.get(id);
    while (q.line === undefined && performance.now() < until) { const s = q.job.next(); if (s.done) q.line = s.value; }
    return q.line;
  }
  /** Without the extra cost and the market's move: what the picture shows, and what live trades are held to, because they have paid their real costs already. */
  const plain = (k) => ({ tries: k.tries, ideas: k.ideas, cost: 0, market: false });
  let turned = new Map();
  /** turns(), kept: one question is asked by a slider's marks and by the numbers under the chart. */
  const turnsAt = (id, k) => { const key = [id, id !== "tries" && k.tries, k.ideas, id !== "cost" && k.cost, id === "tries" && k.best, !!k.market].join(); if (!turned.has(key)) turned.set(key, turns(sheet, id, k)); return turned.get(key); };

  const cur = () => sheet.currency ?? null, now = () => view ?? knobs;
  const cash = (v, sign = false) => moneyWords(v, cur(), sign), fall = (v) => fallWords(sheet, v);
  /** From the test's scale (money, or a log share of the account) to what the chart shows. */
  const shownAs = (v) => (sheet.compounding ? sheet.start * Math.expm1(v) : v);
  const say = (words) => { live.textContent = words; };
  const stateText = () => `${stateWord.textContent.slice(2)}. ${[...stateWhy.childNodes].map((n) => n.textContent.trim()).filter(Boolean).join(" ")}`.replaceAll("\u2060", "");
  /** A minus sign stays with its number at the end of a line. */
  const tied = (words) => words.replace(/−(?=\S)/g, "−\u2060");

  function write() {
    const s = sheet, span = s.first && s.last ? `, ${day(s.first)} to ${day(s.last)}` : "";
    name.replaceChildren(el("b", {}, "Kill Sheet"), ` · ${file.name} · ${plural(s.trades, "trade")}${span}`);
    big.textContent = s.alive ? `${plural(s.trades, "trade")}. ${whole((100 * s.wins) / s.trades)}% winners. ${cash(s.net, true)}.` : `${plural(s.trades, "trade")}, ${cash(s.net, true)}. Dead on arrival.`;
    lede.textContent = !s.alive ? "It made no profit, so there is nothing to kill." : file.lede ?? (s.tries ? "Say how many versions you tried. Then drag it until it dies, and ask whether your real costs are past that point." : `${whyWords(s, { why: "untested", test: s.luck })} You can still drag the cost and the best trades, and see what is left.`);
    kill.hidden = !s.alive; intro0.hidden = !what || !ours();
    writeNext(); writePanels(); writeMore();
  }

  /** The words about the live trades. The boxes under them stay as they are, so a number can be typed in peace. */
  let tell = () => {};
  /** Under the chart: the example's next years, or your own live trades held to the kill line. */
  function writeNext() {
    next.hidden = !sheet.alive && !file.ask; tell = () => {}; if (file.ask) next.dataset.ask = ""; else delete next.dataset.ask;
    if (next.hidden) return;
    // what is left made nothing, so "would you trade it?" is no question: the hidden trades are shown at once, with the way back
    if (!sheet.alive && whole1 && file.ask) { shown = true; return void next.replaceChildren(el("p", {}, `Without the ${plural(after.trades.length, "trade")} we hid, this file made no profit. They made all of it.`), button("Back to all the trades", "ks-main", back)); }
    const add = (words) => button(words, "", () => inputLive.click());
    if (!after) {
      const apart = set.unseen >= 5 && set.trades.length - set.unseen >= LIMITS.minTrades;
      next.replaceChildren(el("p", {}, `Already trading it? Add the trades since it went live, and see ${sheet.tries ? "how much of its kill line is used up" : "them beside the backtest"}.${sheet.last !== null ? " The whole list is fine: trades from the backtest are left out." : " This file has no dates, so give only the new trades, or the whole list in the same order."}`),
        el("div", { class: "ks-row" }, add("Add live trades"), !whole1 && (apart || sheet.trades >= 90) ? button(apart ? `Hide the ${set.unseen.toLocaleString("en-US")} out-of-sample trades` : "Hide my last third", "", () => hide(apart)) : ""));
      return;
    }
    if (!shown && file.ask) {
      next.replaceChildren(el("p", {}, file.ask), button(file.button, "ks-main", () => { stop(); shown = true; writeNext(); draw(); const p = next.querySelector("p"); p.tabIndex = -1; p.focus({ preventScroll: true }); see(); if (sends()) ahead = setTimeout(() => picture().catch(() => {}), 300); onEvent("reveal", {}); }));
      return;
    }
    shown = true;
    const own = whole1 && file.ask, words = el("b"), note = el("p", { class: "ks-note", style: "flex-basis:100%;margin:0" });
    tell = () => {
      const q = held();
      words.textContent = tied(file.ask && !own ? `${file.span}: ${cash(q.net, true)}, or ${paceWords(sheet, q.pace)} a trade.` : liveWords(sheet, q, heldTo, { named: heldTo !== line }));
      note.hidden = !q.notes.length || !!file.ask; note.textContent = `About the live file: ${q.notes.join(" ")}`;
      return q;
    };
    const q = tell();
    next.replaceChildren(el("p", {}, words, file.ask ? ` ${tied(file.reveal)}` : ""), note, ...(own ? [button("Back to all the trades", "", back)] : file.ask ? [] : [liveBoxes(q), add("Change the live file")]));
  }
  /** What stands behind the line in the chart, in words: the example's next years, the part of a file that was hidden, or live trades. */
  const behind = (q) => (!file.ask ? { how: "live", short: "live" } : file.late ?? { lead: `The next ${q.trades.toLocaleString("en-US")}, never seen before`, how: "never seen before", short: "never seen" });
  /** The moment has to be seen: on a short screen the chart isn't pinned, and the button stands under it. */
  function see() { const r = stage.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView?.({ block: r.height > innerHeight ? "start" : "nearest" }); }
  /** What the live file can't say by itself: which market, the size it was traded at, and the account of a strategy that sizes from it. */
  function liveBoxes(q) {
    const hint = (t) => (t.ask === "size" && t.shows === null ? "fill it in" : `${t.why ? "about " : ""}${readWords(t).replaceAll("%", "")}`), typed = () => (liveSize > 0 ? Number((100 * liveSize).toPrecision(4)) : "");
    // the size is a question unless both files show the backtest's own: one click says that the files are right, or that nothing changed
    const answers = el("div", { class: "ks-row" }), answer = (words, value, cls) => button(words, cls, () => { liveSize = value; told(); next.querySelector("#ks-live-size").focus({ preventScroll: true }); });
    const offer = (t) => { answers.hidden = t.ask !== "size"; answers.replaceChildren(...(t.ask !== "size" ? [] : [t.shows !== null && !t.why ? answer(`Yes, ${readWords(t)}`, "read", "ks-main") : "", t.why === "mixed" ? "" : answer("I trade the backtest's size", 1, t.shows !== null && !t.why ? "" : "ks-main")])); };
    const told = () => { const t = tell(), size = next.querySelector("#ks-live-size"); size.value = typed(); size.placeholder = hint(t); offer(t); draw(); say(liveWords(sheet, t, heldTo)); };
    const box = (id, words, value, shown0, most, then) => {
      const i = el("input", { type: "number", class: "ks-num", id, min: 0, max: most, step: "any", inputmode: "decimal", value, placeholder: shown0 });
      i.addEventListener("change", () => { const v = Number(i.value), far = most && v > most, much = "100 is the size of the backtest. The most is 1,000."; i.setCustomValidity(far ? tongue?.say(much) ?? much : ""); if (far) return void i.reportValidity(); then(v > 0 ? v : null); told(); });
      return el("label", { for: id }, words, i);
    };
    const pick = q.symbols && el("select", { id: "ks-live-symbol" }, el("option", { value: "" }, "choose"), ...q.symbols.slice(0, 40).map(([name, n]) => el("option", { value: name, selected: name === liveSymbol }, `${name} (${n.toLocaleString("en-US")})`)), el("option", { value: "*", selected: liveSymbol === "*" }, "all of them"));
    pick?.addEventListener("change", () => { liveSymbol = pick.value || null; told(); });
    offer(q);
    return el("div", { class: "ks-live" }, answers, pick ? el("label", { for: "ks-live-symbol" }, "This strategy's market", pick) : null, box("ks-live-size", "Live size, % of the backtest's", typed() || null, hint(q), 1000, (v) => { liveSize = v === null ? null : v / 100; }),
      sheet.compounding ? box("ks-live-account", "Account when it went live", liveAccount, q.ask === "account" ? "fill it in" : null, null, (v) => { liveAccount = v; }) : null);
  }
  /**
   * Judges the first two thirds of the person's own file, and keeps the rest behind a button. When the file itself marks
   * the trades that the search never saw (`apart`), those are the ones kept back.
   */
  function hide(apart = false) {
    const all = apart ? set : together(set), n = all.trades.length;
    let cut = Math.ceil((2 * n) / 3);
    while (cut < n - 1 && all.trades[cut].exit != null && all.trades[cut].exit === all.trades[cut - 1].exit) cut++;
    const first = apart ? sample(all, true) : { ...all, trades: all.trades.slice(0, cut), unseen: 0 }, late = apart ? sample(all) : { ...all, trades: all.trades.slice(cut) }, rest = plural(late.trades.length, "trade"), day0 = first.trades.at(-1).exit;
    const told = counted ? { tries: knobs.tries, ideas: knobs.ideas } : { tries: undefined, ideas: undefined };
    whole1 = { set, about: { ...file } };
    load(first, { ...file, ...told, most, after: { ...late, capital: null, start: null, warnings: [], follows: true }, lede: apart ? `The ${rest} that the file marks as out of sample are hidden.` : `The last ${rest} ${late.trades.length === 1 ? "is" : "are"} hidden. Judge the rest as if today were ${day0 != null ? day(day0) : "the day before them"}.`,
      ask: `We hid ${apart ? "the" : "your last"} ${rest}. Would you trade what is left? ${apart ? "Decide before you look: a second look is a second try." : "It is a fair test only if those trades had no part in choosing the strategy. If you picked it on the whole file, they were picked too."}`, button: `Show ${apart ? "the" : "the last"} ${rest}`, reveal: "", late: apart ? { lead: `The ${late.trades.length.toLocaleString("en-US")} marked out of sample`, how: "out of sample", short: "kept out" } : { lead: `The last ${late.trades.length.toLocaleString("en-US")}, hidden until now`, how: "hidden until now", short: "hidden" } });
    next.querySelector("button")?.focus({ preventScroll: true });
    onEvent("hide", { trades: n });
  }
  /** Back to the whole file, judged with what was counted and chosen in the meantime. */
  function back() {
    clearTimeout(ahead);
    const { set: all, about } = whole1, told = counted ? { tries: knobs.tries, ideas: knobs.ideas } : { tries: undefined, ideas: undefined };
    whole1 = null;
    load(all, { ...about, ...told, most, capital: file.capital, size: file.size });
    open.focus({ preventScroll: true });
  }

  function writeKills() {
    const s = sheet, k = now(), n0 = (n) => (n > TOP ? `${TOP.toLocaleString("en-US")}+` : n.toLocaleString("en-US"));
    kills.style.visibility = ""; if (!s.alive) { kills.replaceChildren(); return; }
    // the same knobs as the marks under the sliders, so one question has one answer on the page
    const t = { settings: turnsAt("tries", { ...k, ideas: 1 }), ideas: turnsAt("tries", { ...k, ideas: Infinity }) }, gone = k.market ? Math.max(0, s.market.rest / s.trades) : s.cost.profit, more = costPoint(s, turnsAt("cost", k).dead, gone), best = turnsAt("best", k).dead;
    kills.replaceChildren(...[
      !s.tries ? ["?", whyWords(s, { why: "untested", test: s.luck })] : t.ideas.dead === null ? ["0", "Nothing is left to test."] : [n0(t.ideas.dead), `unrelated ${t.ideas.dead === 1 ? "idea" : "ideas"}, or about ${n0(t.settings.dead)} settings of one, and luck usually does as well. In doubt from ${n0(t.ideas.doubt ?? 1)}${t.ideas.doubt === t.settings.doubt ? "" : `, or ${n0(t.settings.doubt ?? 1)}`}.`],
      more.luck ? [cash(more.at), `more cost a trade, and luck does as well. At ${cash(gone)} the profit is gone.`] : [cash(more.at), `more cost a trade${s.cost.percent && !k.market ? ` (${(100 * s.cost.percent).toFixed(s.cost.percent < 0.001 ? 3 : 2)}% of its size)` : ""}, and the profit is gone.`],
      [`${best}`, best ? `best ${best === 1 ? "trade" : "trades"} of ${s.trades.toLocaleString("en-US")} ${best === 1 ? "carries" : "carry"} the whole profit.` : "Nothing is left to carry."],
      line === undefined ? ["...", "The kill line is being drawn."] : line && pace(vitals(s, { ...k, best: 0 })) ? [fall(line.line), underWords(s, line)] : ["No line", s.luck.p === null ? "Too few trades, wins or losses to draw one." : "No edge is left to hold it to. Don't start it."],
    ].map(([n, words]) => el("div", { class: "ks-kill" }, el("b", {}, n), el("span", {}, words))));
  }

  /** One next step for the backtest as it is and the versions that were counted, whatever the other sliders say. Live trades have their own words. */
  function writeTodo() {
    const { tries, ideas } = knobs, v = vitals(sheet, { tries, ideas });
    todo.hidden = shown && !!after && !(file.ask && !whole1);
    todo.replaceChildren(el("b", {}, "What now? "), !counted && v.state === "alive" ? "First count your versions: every setting you looked at, also the ones you threw away. Without that number there is no verdict." : nowWords(v));
  }

  /** What a trade should still make after the search, on the test's scale; null when nothing is left. */
  const pace = (v) => { if (v.test.p === null || v.state === "dead") return null; const p = v.test.mean - (v.count > 1 ? luckyMean(v.test, v.count) : 0); return p > 0 ? p : null; };

  function buildKnobs() {
    const s = sheet;
    panel.replaceChildren(); panel.tries = panel.cost = panel.best = null;
    if (!s.alive) return;
    const knob = ({ id, title, hint, max, of, put, words, turn, extra = null, field = null }) => {
      const out = field ?? el("output", { for: `ks-${id}` }), range = el("input", { type: "range", id: `ks-${id}`, min: 0, max, step: 1, value: 0 }), track = el("div", { class: "ks-track" }, range);
      const show = () => { const k = now(); if (field) { if (document.activeElement !== field) field.value = k[id]; } else out.textContent = words(k); range.value = of(k); range.setAttribute("aria-valuetext", words(k)); };
      const change = (v) => { stop(); knobs[id] = v; if (id === "tries") counted = true; show(); draw(); settle(true); };
      range.addEventListener("input", () => change(put(Number(range.value))));
      range.addEventListener("change", () => onEvent("drag", { knob: id }));
      if (field) {
        field.addEventListener("input", () => { const v = Math.round(Number(field.value)); if (v >= 1 && v <= 1e6) change(v); });
        field.addEventListener("blur", show); field.addEventListener("focus", () => { if (view) { stop(); show(); } });
        // the arrows count versions, not steps of the slider
        range.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); change(Math.max(1, knobs[id] + d * Math.max(1, Math.round(knobs[id] * 0.05)))); });
      }
      const box = el("div", { class: "ks-knob" }, el("label", { for: `ks-${id}` }, title, out), track, extra, el("p", {}, hint));
      box.show = show;
      /** Where the state changes, given everything else that is set. Labels that would touch take two rows. */
      box.marks = () => {
        for (const m of [...track.querySelectorAll(".ks-tick")]) m.remove();
        const at = turn(now()), made = [["doubt", "q"], ["dead", "d"]].filter(([w]) => at[w] !== null && at[w] > (id === "tries" ? 1 : 0) && of({ ...now(), [id]: at[w] }) <= max && !(w === "doubt" && at.doubt >= at.dead)).map(([w, kind]) => {
          const f = of({ ...now(), [id]: at[w] }) / max, tick = el("span", { class: `ks-tick ${kind}`, "data-end": f < 0.14 ? "left" : f > 0.86 ? "right" : null, style: `left:calc(8px + ${f.toFixed(4)} * (100% - 16px))` }, `${w} ${words({ ...now(), [id]: at[w] }).replace("+", "").replace(/ of .*/, "")}`);
          track.append(tick); return tick;
        });
        delete track.dataset.two;
        if (made.length === 2) { const [a, b] = made.map((m) => m.getBoundingClientRect()); if (a.right + 8 > b.left) { made[0].dataset.row = "2"; track.dataset.two = ""; } }
      };
      panel.append(box);
      return box;
    };
    if (s.tries) {
      const number = (id, label, min) => el("input", { type: "number", class: "ks-num", id, min, step: 1, inputmode: "numeric", "aria-label": label }), ideas = number("ks-ideas", "Different ideas among them", 1), field = number("ks-tries-n", "Versions tried", 1);
      ideas.value = knobs.ideas;
      const only = button("It was my only version", "", () => { counted = true; only.remove(); draw(); settle(true); field.focus(); });
      only.style.marginBottom = "10px"; panel.only = only;
      ideas.addEventListener("input", () => { const v = Math.round(Number(ideas.value)); if (v >= 1 && v <= 1e6) { stop(); knobs.ideas = v; counted = true; draw(); settle(true); } });
      ideas.addEventListener("blur", () => { ideas.value = knobs.ideas; });
      panel.tries = knob({ id: "tries", title: "How many versions did you try?", hint: "Count every run, also the ones you threw away. A new number in the same rule is a setting. Another market, filter or reason to enter is another idea: 20 settings on 5 markets are 100 versions of 5 ideas. If a builder wrote the rules, type the same number in both boxes.", max: 1000, of: (k) => placeOf(k.tries), put: triesAt, words: (k) => k.tries.toLocaleString("en-US"), field, turn: (k) => { const t = turnsAt("tries", k); return { doubt: t.doubt === null ? null : Math.min(t.doubt, TOP + 1), dead: t.dead }; },
        extra: el("div", {}, el("label", { class: "ks-ideas" }, "How many different ideas were they?", ideas), ...(counted ? [] : [only])) });
    }
    const top = s.cost.profit * 1.3, all = Math.min(s.trades, Math.max(s.best.count + 1, Math.ceil(s.best.count * 1.3)));
    panel.cost = knob({ id: "cost", title: "What if each trade cost more?", hint: "Slippage, spread, fees, a late fill. Added to what the backtest already charged.", max: 1000, of: (k) => (k.cost / top) * 1000, put: (v) => (v / 1000) * top, words: (k) => `+${cash(k.cost)}`, turn: (k) => turnsAt("cost", k) });
    panel.best = knob({ id: "best", title: "What if you missed the best trades?", hint: "A holiday, a rejected order, a sleepless night. This one is about profit only.", max: all, of: (k) => k.best, put: (v) => v, words: (k) => `${k.best} of ${s.trades.toLocaleString("en-US")}`, turn: (k) => turnsAt("best", k) });
    if (s.market && s.market.gift > 0.03 * s.net) {
      const box = el("input", { type: "checkbox" });
      box.addEventListener("change", () => { stop(); knobs.market = box.checked; draw(); settle(true); onEvent("drag", { knob: "market" }); });
      panel.append(el("div", { class: "ks-knob" }, el("label", { class: "ks-check" }, box, `Take out the market's own move (${cash(s.market.gift)})`), el("p", { style: "margin-top:6px" }, `${s.market.move === null ? "The markets moved while the trades ran." : `The market went ${s.market.move > 0 ? "up" : "down"} ${whole(100 * Math.abs(s.market.move))}% from the first trade to the last.`} Holding the same positions at its average pace earns this much with no skill.`)));
    }
  }

  /** What takes a moment to count follows when the dragging pauses: the marks, the replays, the spoken state. */
  function settle(speak = false) {
    clearTimeout(later); const mine = ++turn;
    later = setTimeout(async () => {
      const { tries, ideas, cost, market } = knobs, k = { tries, ideas, cost, market }, both = (ms) => { line = lineFor(k, ms); heldTo = line === undefined ? undefined : lineFor(plain(k), ms); return heldTo !== undefined; };
      const show = () => { writePanels(); writeKills(); writeTodo(); numbers(); tell(); draw(); };
      if (!view) for (const p of [panel.tries, panel.cost, panel.best]) p?.marks();
      if (!both(60)) { show(); do { await pause(); if (mine !== turn) return; } while (!both(24)); }
      show();
      if (speak) say(stateText());
    }, 90);
  }

  const touched0 = (k) => k.cost > 0 || k.best > 0 || k.market;
  function draw() {
    const k = now(), v = vitals(sheet, k), s = sheet, words = { alive: "ALIVE", doubt: "IN DOUBT", dead: "DEAD" }, left = pace(k.best ? vitals(s, { ...k, best: 0 }) : v);
    for (const p of [panel.tries, panel.cost, panel.best]) p?.show();
    state.dataset.s = stage.dataset.s = v.state; stateWord.textContent = `${{ alive: "●", doubt: "▲", dead: "✕" }[v.state]} ${words[v.state]}`;
    const ask = !counted && !view && v.state === "alive" && k.tries === 1 && s.tries;
    if (ask) { state.dataset.s = stage.dataset.s = "doubt"; stateWord.textContent = "▲ ALIVE?"; }
    if (counted) panel.only?.remove();
    const q0 = shown && after && !view ? held() : null, judged0 = q0 && (!file.ask || whole1), waits = judged0 ? askWords(q0) : null, lagging = judged0 && !q0.crossed && q0.like !== null && q0.like < LIMITS.pace, stands = judged0 && !waits && q0.trades && q0.room !== null, used = stands && q0.warned, them = file.ask ? ["hidden", "Hidden", "Results"] : ["live", "Live", "Live trades"];
    if (q0?.crossed) { state.dataset.s = stage.dataset.s = "dead"; stateWord.textContent = "✕ CROSSED"; } else if (lagging) { state.dataset.s = stage.dataset.s = v.state === "dead" ? "dead" : "doubt"; stateWord.textContent = "▲ LAGGING"; } else if (waits) { state.dataset.s = stage.dataset.s = v.state === "dead" ? "dead" : "doubt"; stateWord.textContent = "▲ LIVE?"; } else if (used) { state.dataset.s = stage.dataset.s = v.state === "dead" ? "dead" : "doubt"; stateWord.textContent = `▲ ${usedUp(q0)}% USED`; }
    const real = sheet.compounding ? Math.expm1 : (q) => q, hope = left !== null && k.best === 0 ? expectWords(s, { pace: real(left), was: real(s.luck.mean), give: real((v.test.sd * Math.sqrt((1 + v.test.rho) / (1 - v.test.rho))) / Math.sqrt(s.trades)) }) : null;
    const alone = `The backtest alone: ${words[v.state].toLowerCase()}${ask ? ", if this was your only version" : ""}.`; // never without its condition, whatever the live trades say
    if (q0?.crossed) stateWhy.replaceChildren(el("strong", {}, `At ${them[0]} trade ${q0.crossed.toLocaleString("en-US")} it passed its kill line. Switch it off.`), `${alone} ${tied(whyWords(s, v, k))}`);
    else if (lagging) stateWhy.replaceChildren(el("strong", {}, `${them[2]} this bad come ${chanceWords(q0.like).replace(/^1 time/, "about 1 time")} while it still works. Check the fills, the costs and the rules.`), alone);
    else if (waits) stateWhy.replaceChildren(el("strong", {}, `The live trades aren't judged yet. ${waits}`), `${alone} ${tied(whyWords(s, v, k))}`);
    else if (stands) stateWhy.replaceChildren(el("strong", {}, tied(stampWords(s, q0).replace("Live", them[1]))), `${alone} ${tied(whyWords(s, v, k))}`);
    else if (ask) stateWhy.replaceChildren(el("strong", {}, "How many versions did you try?"), `If this was the only one, luck does this well ${chanceWords(v.chance)}. ${s.tries.settings.dead <= TOP ? `At ${s.tries.settings.dead.toLocaleString("en-US")}, luck usually does as well.` : ""}`);
    else stateWhy.replaceChildren(tied(whyWords(s, v, k)), " ", ...(hope ? [el("strong", {}, tied(hope))] : v.state === "alive" && s.rare && !touched0(k) ? [el("strong", {}, rareWords(s).replace(/^.*?: o/, "O"))] : []));

    const W = Math.max(280, chart.clientWidth || stage.clientWidth - 26), small = W < 560, H = small ? 210 : 400, L = 4, R = small ? 62 : 74, T = 12, B = 24;
    const mine = running(v.x), was = running(s.x), kept = heldTo && left !== null ? heldTo : null, live = shown && after ? held(kept) : null, run = live?.trades && !live.ask ? live : null;
    const n = s.trades + (run ? run.trades : 0), touched = touched0(k);
    // luck's line: one strategy without an edge, moved to the end that the best of this search reaches half the time
    let luck = null;
    if (s.luck.p !== null && lucky.length) {
      const end = luckyMean(s.luck, v.count) * s.trades;
      let i = lucky.findIndex((l) => l[l.length - 1] >= end);
      if (i < 0) i = lucky.length - 1;
      const own = lucky[i], lift = (end - own[own.length - 1]) / own.length;
      luck = Float64Array.from(own, (q, j) => q + lift * (j + 1));
    }
    const as = (a) => Float64Array.from(a, shownAs), M = as(mine), G = as(was), U = luck && as(luck), at0 = mine[mine.length - 1], base = shownAs(at0);
    const F = run && as(running(run.x).map((q) => q + at0)), K = run?.floor && as(run.floor.map((q) => q + at0));
    let lo = 0, hi = 0;
    for (const a of [M, G, U, F, K]) if (a) for (const q of a) { if (q < lo) lo = q; if (q > hi) hi = q; }
    const room = (hi - lo || 1) * 0.06; hi += room; lo -= room;
    const X = (i) => L + (i / n) * (W - L - R), Y = (q) => T + ((hi - q) / (hi - lo)) * (H - T - B), px = W - L - R;
    const at = (q) => Math.min(H - B, Math.max(T + 6, Y(q)));
    const text = (x, y, words, fill = "var(--soft)", more = {}) => { const t = svg("text", { x, y, fill, "font-size": small ? 12 : 13, ...more }); t.textContent = words; return t; };
    chart.setAttribute("viewBox", `0 0 ${W} ${H}`);
    chart.setAttribute("aria-label", `The running profit of ${plural(s.trades, "trade")}${luck ? `, beside what the best of this search makes by luck` : ""}. ${run && file.ask ? `${revealWords(s, { ...behind(run), net: run.net })} ` : ""}${stateText()}`);
    const marks = [svg("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: "var(--line)", "stroke-width": 1 })];
    if (touched) marks.push(svg("path", { d: path(G, X, Y, px), fill: "none", stroke: "var(--ghost)", "stroke-width": 1.5, "stroke-dasharray": "3 3" }));
    if (U) marks.push(svg("path", { d: path(U, X, Y, px), fill: "none", stroke: "var(--luck)", "stroke-width": 2, "stroke-linejoin": "round" }));
    marks.push(svg("path", { d: path(M, X, Y, px), fill: "none", stroke: "var(--you)", "stroke-width": 2.5, "stroke-linejoin": "round" }));
    for (const i of v.taken) marks.push(svg("circle", { cx: X(i + 1), cy: Y(M[i]), r: 4, fill: "var(--bg)", stroke: "var(--dead)", "stroke-width": 2 }));
    if (F) {
      const cut = X(s.trades), XF = (i) => X(s.trades + i), from = (a, y) => { const d = path(a, XF, Y, px); return `M${cut} ${Y(y)}${d.slice(d.indexOf("L"))}`; };
      marks.push(svg("rect", { x: cut, y: T, width: W - R - cut, height: H - T - B, fill: "var(--panel)" }), svg("line", { x1: cut, x2: cut, y1: T, y2: H - B, stroke: "var(--soft)", "stroke-width": 1 }));
      marks.push(svg("path", { d: `M${cut} ${Y(base)}H${W - R}`, fill: "none", stroke: "var(--soft)", "stroke-width": 1, "stroke-dasharray": "2 4" })); // where it stood at the line
      if (K) marks.push(svg("path", { d: from(K, shownAs(at0 - kept.raw.line)), fill: "none", stroke: "var(--dead)", "stroke-width": 2, "stroke-dasharray": "6 4" }));
      const words = behind(run)[small ? "short" : "how"], fits = W - R - cut > 7 * words.length + 6;
      marks.push(svg("path", { d: from(F, base), fill: "none", stroke: "var(--next)", "stroke-width": 2.5, "stroke-linejoin": "round" }),
        fits ? text(cut - 6, H - 8, "the backtest", "var(--soft)", { "text-anchor": "end" }) : text(L, H - 8, "the backtest"), fits ? text(cut + 6, H - 8, words) : text(W - R, H - 8, words, "var(--soft)", { "text-anchor": "end" }));
    } else marks.push(text(L, H - 8, s.first ? day(s.first) : "first trade"), text(W - R, H - 8, s.last ? day(s.last) : "last trade", "var(--soft)", { "text-anchor": "end" }));
    // the ends, named; when two are close the lower one steps down. Behind the line the name says what changed since it, not the running total
    const short = (q, plus) => moneyWords(q, cur(), plus, true), end = (y, words, fill, weight) => marks.push(text(W - R + 6, y, words, fill, { "font-weight": weight, ...(words.length > 8 && words !== "at full size" && words !== "since then" && small ? { "font-size": 10 } : {}) }));
    if (F) {
      const now0 = was[was.length - 1], moved = shownAs(now0 + run.x.reduce((a, b) => a + b, 0)) - shownAs(now0), full = Math.abs(moved - run.net) > 0.01 * Math.abs(moved), y = Math.max(T + 24, at(F[F.length - 1]) + 8), k = K && at(K[K.length - 1]) + 4; // live trades at another size are drawn at the backtest's
      end(y - 15, full ? "at full size" : "since then", "var(--soft)", 400); end(y, short(full ? moved : run.net, true), "var(--ink)", 700);
      if (K) end(Math.abs(k - y + 7) > 23 ? k : k > y - 7 ? y + 17 : y - 30, "kill line", "var(--dead)", 600);
    } else {
      const ends = [[M[M.length - 1], "var(--ink)", 700], U ? [U[U.length - 1], "var(--soft)", 400] : null].filter(Boolean).map(([q, ...look]) => [at(q) + 4, short(q), ...look]);
      if (ends.length === 2 && Math.abs(ends[0][0] - ends[1][0]) < 16) { const mid = (ends[0][0] + ends[1][0]) / 2, up = ends[0][0] <= ends[1][0] ? -8 : 8; ends[0][0] = mid + up; ends[1][0] = mid - up; }
      for (const e of ends) end(...e);
    }
    chart.replaceChildren(...marks);
    const mark = (colour, words) => el("span", {}, el("i", { style: `background:${colour}` }), words);
    key.replaceChildren(mark("var(--you)", touched ? "This backtest now" : "This backtest"), U ? mark("var(--luck)", k.tries === 1 ? "One strategy with no edge" : small ? `The best of ${k.tries.toLocaleString("en-US")} with no edge` : `The usual best of ${versionsWords(k.tries, k.ideas)} with no edge`) : "", touched ? mark("var(--ghost)", "As tested") : "", F && !small ? mark("var(--next)", { live: "Live trades" }[behind(run).how] ?? `Then, ${behind(run).how}`) : "", K && !small ? mark("var(--dead)", "Kill line") : "");
    key.setAttribute("class", U && touched && !F ? "ks-key ks-grows" : "ks-key"); // three names need more than two lines on a narrow phone
    stage.toggleAttribute("data-after", !!F);
    if (F && share.parentNode !== stage) stage.append(share); else if (!F && share.parentNode === stage) stage.after(share);
    drawLuck(v, k); if (view) writeKills();
  }

  let luckChart;
  /** The best of the search without an edge, as a hill, with this backtest marked. */
  function drawLuck(v, k) {
    if (!luckChart || sheet.luck.p === null) return;
    const s = sheet, W = Math.max(260, luckChart.clientWidth || 480), H = 170, B = 24, bins = 64, t = v.test.p === null ? s.luck : v.test, spread = t.sd / Math.sqrt(s.trades);
    const lo = Math.min(-3.2 * spread, t.mean * 1.12), hi = Math.max(5 * spread, t.mean * 1.12), w = (hi - lo) / bins, below = (m) => Math.exp(v.count * Math.log1p(-Math.min(1 - 1e-12, chanceOf(t, m))));
    const heights = Array.from({ length: bins }, (_, i) => Math.max(0, below(lo + (i + 1) * w) - below(lo + i * w))), top = Math.max(...heights), X = (m) => ((m - lo) / (hi - lo)) * W, bar = W / bins;
    const y = (h) => (h / top) * (H - B - 26), x = X(t.mean), end = x > W * 0.6;
    const label = svg("text", { x: x + (end ? -6 : 6), y: 14, fill: "var(--ink)", "font-size": 13, "font-weight": 700, "text-anchor": end ? "end" : "start" }); label.textContent = "this backtest";
    const foot = (px, words, anchor) => { const q = svg("text", { x: px, y: H - 6, fill: "var(--soft)", "font-size": 12, "text-anchor": anchor }); q.textContent = words; return q; };
    luckChart.setAttribute("viewBox", `0 0 ${W} ${H}`);
    luckChart.setAttribute("aria-label", `What luck makes in ${versionsWords(k.tries, k.ideas)}. It does as well as this backtest ${chanceWords(v.chance ?? 1)}.`);
    luckChart.replaceChildren(...heights.map((h, i) => svg("rect", { x: (i * bar + 0.5).toFixed(1), y: (H - B - y(h)).toFixed(1), width: Math.max(1, bar - 1).toFixed(1), height: y(h).toFixed(1), fill: "var(--luck)", opacity: lo + i * w >= t.mean ? 1 : 0.38, rx: 1 })),
      svg("line", { x1: 0, x2: W, y1: H - B, y2: H - B, stroke: "var(--line)" }), svg("line", { x1: x, x2: x, y1: 4, y2: H - B, stroke: "var(--ink)", "stroke-width": 2 }), label, foot(X(0), "made nothing", "middle"), foot(W, "made more", "end"));
    const separateWords = v.count < 1.5 ? "" : ` They count as about ${whole(v.count)} separate ${whole(v.count) === "1" ? "try" : "tries"}.`;
    luckChart.say.textContent = v.chance === null ? "" : `${versionsWords(k.tries, k.ideas)}: luck does this well ${chanceWords(v.chance)}.${separateWords} ${k.tries === 1 ? "Drag the versions and watch the hill move." : "The solid part is luck beating it."}`;
  }

  /** "The most I can lose" turned into a size. */
  function sizer() {
    const s = sheet, box = el("input", { type: "number", class: "ks-num", id: "ks-most", min: 0, step: "any", inputmode: "decimal", value: most, style: "width:110px" }), out = el("p", { "aria-live": "polite", style: "margin-top:8px" });
    const show = () => {
      const f = sizeFor(s, line, most === null ? 0 : s.compounding ? most / 100 : most);
      out.textContent = f === null ? "" : f >= 1 ? "The size in this file already fits." : `What fits is ${f < 0.01 ? "less than 1%" : `${Math.floor(100 * f)}%`} of the size in this file. Expect about ${paceWords(s, f * line.pace)} a trade. That leaves room for the trade that crosses the line, as large as the biggest loss so far. A larger one costs more.`;
    };
    box.addEventListener("input", () => { most = Number(box.value) > 0 ? Number(box.value) : null; show(); });
    show();
    return el("div", { class: "ks-set", style: "display:block" }, el("label", { for: "ks-most" }, `The most you can lose${s.compounding ? ", in % of the account" : cur() ? `, in ${cur()}` : ""} `), box, out);
  }

  function writePanels() {
    const typing = document.activeElement?.id === "ks-most", open = !!panels.querySelector("details")?.open;
    const s = sheet, list = [], d = s.drawdown;
    if (s.luck.p !== null && s.alive) {
      if (!luckChart || !luckChart.isConnected) { luckChart = svg("svg", { role: "img" }); luckChart.say = el("p"); }
      list.push(el("div", { class: "ks-panel" }, el("h2", {}, "The best of many versions is a lucky one"), el("p", {}, "What the best of your search makes when none of it has an edge, with these same trades."), luckChart, luckChart.say));
    } else luckChart = null;
    if (line === undefined) list.push(el("div", { class: "ks-panel" }, el("h2", {}, "When to switch it off"), el("p", {}, `Drawing your trades again ${LIMITS.paths.toLocaleString("en-US")} times to find the kill line...`)));
    else if (line) {
      const rows = [["The backtest's worst fall", d.backtest, "var(--you)"], [`Usual worst fall of the next ${plural(s.trades, "trade")}, while it still works`, line.usual, "var(--ghost)"], ["The kill line", line.line, "var(--dead)"]], max = Math.max(...rows.map((r) => r[1]));
      list.push(el("div", { class: "ks-panel" }, el("h2", {}, `When to switch it off: after a fall of ${fall(line.line)}`), el("p", { "data-catch": true }, el("b", { style: "color:var(--ink)" }, ratesWords(s, line))),
        ...rows.map(([words, v, c]) => el("div", { class: "ks-bar" }, words, el("div", {}, el("i", { style: `background:${c};width:${((v / max) * 72).toFixed(1)}%` }), fall(v)))),
        sizer(), el("details", { open }, el("summary", {}, "More about this line"), ...[
          `${!s.compounding && line.line > s.net ? "The limit is more than the whole backtest made. " : ""}${adviceWords(s, line).trim()}`.trim(),
          `Too slow counts too. ${s.compounding ? `The mark rises by ${shareWords(line.climb, 2)} with each trade` : `The limit shrinks by ${paceWords(s, line.climb)} a trade`}, half of what a trade should make, so ${slowWords(s, line)}.`,
          `${turnedWords(line)} It stops more healthy ones when their edge is weak, and far more when they double up after a loss or run in long spells.`,
          `Many people stop at the backtest's worst fall. A strategy that still makes ${paceWords(s, line.pace)} a trade falls past it at least ${whole(100 * line.past)} times in 100 over as many trades again.`,
        ].filter(Boolean).map((w) => el("p", {}, w))), offer?.line ? offer.line(el) : null));
    } else if (s.alive) list.push(el("div", { class: "ks-panel" }, el("h2", {}, "When to switch it off"), el("p", {}, lineWords(s, null))));
    panels.replaceChildren(...list);
    if (typing) panels.querySelector("#ks-most")?.focus();
    if (luckChart) drawLuck(vitals(s, now()), now());
  }

  let numbers = () => {};
  function writeMore() {
    const s = sheet, d = s.drawdown, n0 = (n) => (n > TOP ? "over 10,000" : n.toLocaleString("en-US")), opened = more.querySelector("details")?.open;
    const rows = () => [["Net result", cash(s.net, true)], ["Trades, winners, losers", `${s.trades}, ${s.wins}, ${s.losses}`], ["First half, second half", `${cash(s.halves[0], true)}, ${cash(s.halves[1], true)}`],
      s.luck.p !== null ? ["Luck does this well, one version", `p = ${s.luck.p < 0.0001 ? s.luck.p.toExponential(1) : s.luck.p.toFixed(4)}`] : ["Luck", "not tested"], s.luck.sharpe !== null ? ["Sharpe per trade", s.luck.sharpe.toFixed(3)] : null,
      s.luck.rho ? ["Streaks: correlation with the trade before", s.luck.rho.toFixed(2)] : null, s.tries ? ["Settings of one idea until doubt, until dead", `${n0(s.tries.settings.doubt ?? 1)}, ${n0(s.tries.settings.dead)}`] : null, s.tries ? ["Unrelated ideas until doubt, until dead", `${n0(s.tries.ideas.doubt ?? 1)}, ${n0(s.tries.ideas.dead)}`] : null,
      s.need ? ["Trades an edge this size needs to show itself", s.need.toLocaleString("en-US")] : null, s.market ? ["From the market's own move", cash(s.market.gift, true)] : null,
      s.market?.test.p != null ? ["Luck, with the market's move taken out", `p = ${s.market.test.p.toFixed(4)}`] : null, ["Worst fall in the backtest", fall(d.backtest)], line ? ["What a trade should still make, give or take", `${paceWords(s, line.pace)}, ${paceWords(s, line.give)}`] : null, line ? ["Kill line, and the watch line that 1 healthy strategy in 5 passes", `${fall(line.line)}, ${fall(line.watch)}`] : null, line ? ["The kill line catches an edge that is gone, one that turned", `${inHundred(line.catches.gone)}, ${inHundred(line.catches.turned)}`] : null, ["Longest stretch without a new high", plural(d.flat, "trade")],
      ["Trades at the end that made nothing in total", s.quiet.trades ? `${s.quiet.trades}${line ? `. A healthy one has a stretch like this ${whole((100 * line.still.filter((x) => x >= s.quiet.trades).length) / line.still.length)} times in 100` : ""}` : "none"],
      line ? ["Replays that lose, if the average trade is worth what the sheet expects", `${whole(100 * line.loses)} in 100`] : null, ["Judged in", s.compounding ? "% of the account, because the size follows it" : `money${{ steady: " (its size is steady)", unknown: " (no sizes in the file)", changes: "" }[s.size] ?? ""}`]].filter(Boolean);
    const account = el("input", { type: "number", class: "ks-num", min: 1, step: "any", inputmode: "decimal", value: s.start ? Math.round(s.start) : null }), size = el("select", {}, ...[["auto", "let the sheet decide"], ["money", "in money"], ["account", "as a share of the account"]].map(([v, w]) => el("option", { value: v, selected: v === (file.size ?? "auto") }, w)));
    const whole0 = file.all ?? set, market = whole0.symbols && !whole1 ? el("select", {}, el("option", { value: "" }, "all of them"), ...whole0.symbols.slice(0, 40).map(([m, n]) => el("option", { value: m, selected: m === file.symbol }, `${m} (${n.toLocaleString("en-US")})`))) : null;
    const body = el("tbody");
    numbers = () => body.replaceChildren(...rows().map(([a, b]) => el("tr", {}, el("td", {}, a), el("td", {}, b))));
    numbers();
    const again = (at) => {
      const { cost, best, market, ...told } = knobs, was = shown, one = counted;
      load(market ? (market.value ? only(whole0, market.value) : whole0) : set, { ...file, ...(market ? { all: whole0, symbol: market.value } : {}), after, most, liveSize, liveCapital: liveAccount, liveSymbol, ...told, tries: one ? told.tries : undefined, capital: Number(account.value) > 0 ? Number(account.value) : null, size: size.value });
      Object.assign(knobs, { cost: Math.min(cost, sheet.cost.profit * 1.3 || 0), best: Math.min(best, sheet.trades), market: market && !!sheet.market }); shown = was;
      const box = panel.querySelector("input[type=checkbox]"); if (box) box.checked = knobs.market;
      draw(); settle(); if (shown) writeNext();
      more.querySelector("details").open = true; more.querySelector(at)?.focus({ preventScroll: true });
    };
    account.addEventListener("change", () => again(".ks-set input")); size.addEventListener("change", () => again("[data-size]")); market?.addEventListener("change", () => again("[data-market]"));
    size.dataset.size = ""; if (market) market.dataset.market = "";
    more.replaceChildren(
      ...(s.warnings.length || s.rare ? [el("p", { class: "ks-note" }, `About the file: ${[rareWords(s), ...s.warnings].filter(Boolean).join(" ")}`)] : []),
      el("details", { open: !!opened }, el("summary", {}, "Every number"), el("table", {}, body), el("div", { class: "ks-set" }, el("label", {}, "Account it started with ", account), el("label", {}, "Judge the falls ", size), market ? el("label", {}, "Market ", market) : null)),
      el("details", {}, el("summary", {}, "What this sheet can't see"), el("ul", {}, ...["A script that repaints or looks ahead. Its trades never happened, and the sheet believes them.", "How many versions you really tried, and how alike they were. The square root for settings of one rule on one market was measured on three textbook rules and six dollar pairs, up to 100 settings of each. It is too kind to the Bollinger rule, the one in our example.", "A market that changes. Every number assumes tomorrow's trades come from the same drawer as yesterday's.", "A big loss that hasn't happened yet. With a system that wins 9 times in 10 and loses big, luck passes for an edge 26 times in 100, and the kill line stops 43 in 100 healthy ones when a loss as large as 100 wins is still to come.", "The fall inside an open trade. Only closed trades are counted.", "Doubling up after a loss, and long good and bad spells. With those, luck passes for an edge 12 to 15 times in 100 instead of 5.", "Your account. On our real prices the strategies that said IN DOUBT lost money on average in the next five years, and the ALIVE ones made about a third of what they had shown.", "Whether it will make money. ALIVE means that luck does this well less than 1 time in 20 after your search. DEAD means at least half of the time, or no profit is left. IN DOUBT is what lies between, and files with too little to tell. ALIVE is no promise: this file did not kill it, and nothing more."].map((w) => el("li", {}, w)))),
      el("p", { class: "ks-note" }, `${privacy} Not financial advice.`));
  }

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Drags each slider to its death, lets go, and puts everything back the way it was. */
  function play() {
    if (!sheet || months.is()) return;
    stop();
    const s = sheet, k = { ...knobs, cost: 0, best: 0, market: false }, one = { ...k, tries: 1 }, dead = s.tries?.settings.dead ? Math.ceil(versionsFor(s.tries.ideas.dead, Math.min(k.ideas, s.tries.ideas.dead))) : null;
    const steps = [dead && dead <= TOP ? (f) => ({ ...one, tries: triesAt(Math.ceil((placeOf(dead) + 1) * f)) }) : null, (f) => ({ ...one, cost: s.cost.profit * 1.004 * f }), (f) => ({ ...one, best: Math.ceil(s.best.count * f) })].filter(Boolean);
    const still = calm();
    let i = 0, start = null, frame = 0;
    const end = () => { cancelAnimationFrame(frame); view = null; stop = () => {}; draw(); settle(); };
    const tick = (at) => {
      const t = at - (start ??= at), f = still ? 1 : Math.min(1, t / 2200);
      if (t < 3400) { view = steps[i](1 - (1 - f) ** 2); draw(); } else { start = null; i++; }
      if (i < steps.length) frame = requestAnimationFrame(tick); else end();
    };
    for (const p of [panel.tries, panel.cost, panel.best]) for (const m of p?.querySelectorAll(".ks-tick") ?? []) m.remove();
    stop = end;
    frame = requestAnimationFrame(tick);
    onEvent("play", {});
  }

  /** What is copied, saved and shared: the backtest as tested, judged with the versions that were set, and what was revealed after it. It waits for the kill line, because a picture without one would say that there is none. */
  async function result() {
    if (months.is()) return months.result();
    const k = plain(knobs), mine = sheet, about = file; let l;
    while ((l = lineFor(k, 24)) === undefined) { await pause(); if (sheet !== mine) return result(); }
    const s = judged(mine, { ...k, line: l }), q = shown && after ? held(l) : null, own = !about.ask || whole1;
    return [s, { name: about.name, home, cost: knobs.cost, best: knobs.best, market: knobs.market ? s.market.gift : 0, counted, live: q && own ? q : null, reveal: q && about.ask && q.trades && !q.ask ? { ...q, ...behind(q) } : null }];
  }
  /** The button says what happened, at the width it had, and goes back. */
  function flash(b, words, done = true) {
    b.words ??= b.textContent; b.style.minWidth ||= `${b.offsetWidth}px`; b.textContent = words; clearTimeout(b.back); if (!done) return;
    say(`${words}.`); b.back = setTimeout(() => { b.textContent = b.words; b.style.minWidth = ""; }, 1800);
  }
  const toldOf = (s, about) => { const words = about.post ?? shareText(s, about); return tongue?.share(words, about.name) ?? words; };
  async function copyResult(b) {
    const [s, about] = await result(), words = toldOf(s, about); let done = true;
    try { await navigator.clipboard.writeText(words); } catch { const t = el("textarea", {}, words); root.append(t); t.select(); done = document.execCommand("copy"); t.remove(); b.focus({ preventScroll: true }); }
    flash(b, done ? "Copied" : "Can't copy"); if (done) onEvent("copy", {});
  }

  let made = {}, ahead = 0;
  /** The card as a PNG, 2400 × 1260, kept while it says the same: a phone shares only what is ready soon after the tap. */
  async function picture() {
    const [s, about] = await result(), art = cardSvg(s, { ...about, ...tongue?.card(), dark: getComputedStyle(root).getPropertyValue("--bg").trim() !== "#fff" });
    if (made.art !== art) made = { art, png: paint(art) };
    return [await made.png, toldOf(s, about)];
  }
  async function paint(art) {
    const img = new Image(), c = document.createElement("canvas"); c.width = 2400; c.height = 1260;
    await new Promise((then, no) => { img.onload = then; img.onerror = no; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art)}`; });
    c.getContext("2d").drawImage(img, 0, 0, 2400, 1260);
    return new Promise((then, no) => c.toBlob((b) => (b ? then(b) : no(new Error("no picture"))), "image/png"));
  }
  async function savePicture(b) {
    flash(b, "Drawing...", false);
    try {
      const [png] = await picture(), a = el("a", { href: URL.createObjectURL(png), download: "kill-sheet.png" });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); flash(b, "Saved"); onEvent("picture", {});
    } catch { flash(b, "Can't save"); }
  }
  async function sharePicture(b) {
    flash(b, "...", false);
    try {
      const [png, text] = await picture();
      await navigator.share({ files: [new File([png], "kill-sheet.png", { type: "image/png" })], text }); flash(b, "Shared"); onEvent("share", {});
    } catch (e) { if (e?.name === "AbortError") { b.textContent = b.words; b.style.minWidth = ""; } else flash(b, "Can't share"); } // closing the phone's own sheet is an answer, not a failure
  }

  /** The example shows itself once: the versions climb from 1 to the number that was really tried. */
  function intro(to) {
    if (calm() || !panel.tries || to < 2) return;
    let start = null, frame = 0;
    const end = () => { seen.disconnect(); cancelAnimationFrame(frame); view = null; stop = () => {}; draw(); settle(); };
    const tick = (at) => { const f = Math.min(1, Math.max(0, at - (start ??= at) - 900) / 2600); view = { ...knobs, tries: Math.max(1, Math.min(to, triesAt(Math.round(placeOf(to) * (1 - (1 - f) ** 2))))) }; draw(); if (f < 1) frame = requestAnimationFrame(tick); else end(); };
    const seen = new IntersectionObserver((e) => { if (e.some((q) => q.isIntersecting)) { seen.disconnect(); frame = requestAnimationFrame(tick); } }, { threshold: 0.4 });
    seen.observe(stage);
    stop = end;
  }

  const setOf = (q) => (typeof q === "string" ? asCurve(q) ?? parseTrades(q) : q);
  if (example) { load(setOf(example.set ?? example.csv), { ...example, after: example.after ? setOf(example.after) : null }); if (knobs) intro(knobs.tries); }
  return { load: (text, about = {}) => load(setOf(text), { name: "", ...about }), play, set: (id, v) => { if (months.is()) return months.set(id, v); if (!sheet) return; stop(); knobs[id] = v; if (id === "tries" || id === "ideas") counted = true; draw(); settle(); }, get: () => (months.is() ? months.get() : sheet ? { ...knobs, state: vitals(sheet, knobs).state } : { state: null }), destroy: () => { stop(); clearTimeout(later); clearTimeout(ahead); turn++; reads++; months.destroy(); resize.disconnect(); tongue?.off(); off.abort(); root.replaceChildren(); root.classList.remove("ks", "ks-drop"); root.style.removeProperty("--pin"); if (theme) { if (themed === undefined) delete root.dataset.theme; else root.dataset.theme = themed; } } };
}
