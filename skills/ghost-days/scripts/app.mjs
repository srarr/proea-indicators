// The Ghost Days page: from this minute, how often does price get there when the entry knows nothing? Plain DOM and canvas.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   import { CSS, mount } from "./app.mjs";
//   const app = mount(element, { demo });   // -> { destroy(), get(), set(change), open(file or text, name) }
//
// Options: demo ({ name, set, cost, grade, moments: [{ at, side, stop, target }] }, or an async function that gives it; `at` is a
// time on the page's clock, `stop` a part of the usual day, `target` in R, `cost` a part of the price; a moment can also carry
// `away` ({ stop, target } as distances in price), `cost` in price, `until`, `most` days and `bars` (how many the trade runs, when
// no `until` says it); `own: true` for a reader's own file; `asked: true` for a ticket that somebody asked for: it opens, and not the file kept in this browser; `grade` is its report card and `hours` what byHour() gives for its first moment, worked out before: without them the page
// works them out), demos (more than one market: [{ name: "BTC", load }], `load` gives the same object as `demo` does. The first one opens,
// or `demo` when it is there too; the others are asked for when they are pressed), theme ("light", "dark" or null for the system's; later set data-theme on the element), heading ("h1" or "h2"),
// home (the address on the saved card), privacy (a sentence about the reader's file), offer ({ under(element) } gives one quiet
// element under the result), onEvent(event, about), loop (true: the six seconds for a recording, again and again). No request
// leaves the page, and no event carries a number from the file. The reader's ticket for each market name is kept in this
// browser's localStorage ("ghost-days"), and the file itself in its IndexedDB when the reader presses Keep. Nothing else is stored. `now` (a
// function, for tests) says what time it is.
import { GRADE, GhostError, grade, moment, reach, RULES, summary } from "./ghost.mjs";
import { byHand, byHour, gradeTimes, halfDayClose, hoursOf, odds, openFile, proof } from "./desk.mjs";
import { PriceError, readPrices } from "./prices.mjs";
import { barAt, barsUntil, barWords, betterWords, bothWords, cameHeadline, clockEffect, clockName, clockWords, costWords, countedWords, dayClose, dayWords, didWords, endName, flatFile, give, gradeLine, gradeShort, handAt, handWords, headline, hourMean, hourSays, hoursDays, hoursGap, hoursGive, hoursLine, hoursMoney, hoursNote, hoursRaw, hoursSpan, hoursTrade, hourTicket, hundred, inHundred, jumpWords, kindWords, lastsWords, LEAST, leftWords, lengthAt, linePrice, linesNow, loses, luckWords, marketName, meanWords, missWords, momentWords, needShort, needWords, neverCloses, nowOn, oddsOf, oddsWords, painWords, plural, priceWords, proofLine, proofShort, ratioWords, reachGive, reachNote, reachWords, rawMean, rivalWords, rootName, rowStart, rWords, sameTape, shareWords, snap, spokenOdds, textbook, ticketAt, tickWords, tidy, timeAfter, tooFlat, tooShort, untilText, whenWords } from "./words.mjs";
import { FONT, lookCss, picture, PICTURE_CSS, race } from "./picture.mjs";
import { cardOf, cardSvg, drillSvg, hoursCardOf, hoursSvg } from "./card.mjs";

/** Every rule under .gd, with the weight of an id: what a host page says about buttons, headings or tables can't reach in. "&" is the element itself. */
function scope(css, by = ":is(#gd-,.gd)") {
  let out = "", i = 0; const under = (s) => (s.includes("&") ? s.replaceAll("&", by) : `${by} ${s}`);
  for (let a; (a = css.indexOf("{", i)) >= 0; ) {
    let n = 1, z = a + 1; while (n && z < css.length) { const c = css[z++]; if (c === "{") n++; else if (c === "}") n--; }
    const head = css.slice(i, a).trim(), body = css.slice(a + 1, z - 1); i = z;
    if (head[0] === "@") { out += `${head}{${/^@(media|container|supports)/.test(head) ? scope(body, by) : body}}`; continue; }
    const list = [""]; let deep = 0; for (const c of head) { if (c === "(") deep++; if (c === ")") deep--; if (c === "," && !deep) list.push(""); else list[list.length - 1] += c; }
    out += `${list.map((q) => under(q.trim())).join(",")}{${body}}`;
  }
  return out;
}
const INNER = `
&{container-type:inline-size;background:var(--bg);color:var(--ink);font:400 15px/1.5 ${FONT};font-variant-numeric:tabular-nums;letter-spacing:normal;word-spacing:normal;text-transform:none;text-align:start;text-indent:0;text-shadow:none;white-space:normal;-webkit-text-size-adjust:100%;-webkit-font-smoothing:antialiased}
:where(div,span,section,h1,h2,h3,p,ul,li,b,i,small,kbd,label,table,tbody,tr,th,td,button,input,select,option,textarea,details,summary):not(:where(.gdp,.gdp *,.gd-under *)){all:revert}
:where(svg,canvas):not(:where(.gdp *,.gd-under *)){min-width:0;min-height:0;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;box-shadow:none;fill:none;stroke:none;stroke-width:1}
:where(*){box-sizing:border-box}[hidden]{display:none!important}
:where(h1,h2,h3,p,ul,table){margin:0}
.gd-in{max-width:1760px;margin:0 auto;padding:0 28px}
.gd-first{display:flex;flex-direction:column;height:calc(100vh - var(--gd-top,0px));height:calc(100svh - var(--gd-top,0px));min-height:620px;max-height:1240px;padding:14px 0 14px}
.gd-bar{display:flex;align-items:center;gap:10px;min-height:40px}
.gd-brand{display:flex;align-items:baseline;gap:12px;margin-right:auto;min-width:0;white-space:nowrap;font-size:14px}.gd-brand b{font-weight:700;letter-spacing:-.01em;font-size:15px}.gd-brand span{color:var(--soft);overflow:hidden;text-overflow:ellipsis}
.gd-where{display:none;color:var(--soft);font-size:13px;line-height:20px;gap:12px;justify-content:space-between}.gd-where span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gd-link{font:500 13px/20px ${FONT};color:var(--ink);background:none;border:0;padding:0;cursor:pointer;white-space:nowrap;text-decoration:underline;text-decoration-color:var(--faint);text-underline-offset:3px;position:relative}.gd-link:after{content:"";position:absolute;inset:-8px -6px}
.gd-btn{font:600 13.5px/1 ${FONT};color:var(--ink);background:none;border:1px solid var(--line);border-radius:9px;height:38px;padding:0 14px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none}
@media (hover:hover){.gd-btn:hover{border-color:var(--faint);background:var(--panel)}.gd-btn.gd-main:hover{background:var(--ink);opacity:.88}.gd-seg button:not([aria-pressed=true]):hover{color:var(--ink)}}
.gd-main{background:var(--ink);color:var(--bg);border-color:var(--ink)}.gd-btn:disabled{opacity:.45;cursor:default}
.gd-icon{width:38px;padding:0}.gd-icon svg{width:16px;height:16px}
:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.gd-seg{display:flex;height:38px;border:1px solid var(--line);border-radius:9px;overflow:hidden}.gd-seg button{font:500 13.5px/1 ${FONT};color:var(--soft);background:none;border:0;padding:0 13px;cursor:pointer;white-space:nowrap}.gd-seg button+button{border-left:1px solid var(--line)}.gd-seg button[aria-pressed=true]{background:var(--ink);color:var(--bg);font-weight:650}.gd-seg button:focus-visible{outline-offset:-3px}.gd-seg button:disabled{color:var(--line);cursor:default}
.gd-h{font-size:clamp(24px,2.5cqw,40px);line-height:1.15;letter-spacing:-.024em;font-weight:680;margin:14px 0 0;text-wrap:balance}
[data-c=stop]{color:var(--stop)}[data-c=target]{color:var(--target)}[data-c=none]{color:var(--none)}.gd-h [data-c=none]{color:var(--faint)}.gd-h [data-c]{white-space:nowrap}
.gd-facts{display:grid;gap:1px;color:var(--soft);font-size:14.5px;line-height:1.45;margin:7px 0 12px}.gd-facts b{color:var(--ink);font-weight:600}
.gd-pic{flex:1;min-height:0}
.gd-ticket{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-start;margin-top:12px}
.gd-f{display:grid;gap:3px;font-size:12px;line-height:15px;color:var(--soft)}.gd-f>span:first-child{font-weight:600;color:var(--ink)}.gd-f small{font-size:12px;white-space:nowrap;min-height:15px}.gd-f small .gd-link{font-size:12px;line-height:15px}.gd-f small .gd-link:after{inset:-4px 0 -8px}
.gd-f .gd-seg{height:36px}
.gd-f input,.gd-f select,.gd-num{font:600 14.5px/1 ${FONT};font-variant-numeric:tabular-nums;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;height:36px;padding:0 10px;width:118px}
input::placeholder{color:var(--soft);opacity:1}
.gd-f input[aria-invalid=true]{border-color:var(--stop)}.gd-f [data-c=stop],.gd-f [data-c=target]{color:var(--ink)}.gd-f [data-c=stop] i,.gd-f [data-c=target] i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;background:var(--stop)}.gd-f [data-c=target] i{background:var(--target)}
.gd-hand{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}.gd-hand p{flex:1 1 260px;font-size:13px;line-height:18px;color:var(--soft);align-self:flex-end;min-height:36px;display:flex;align-items:center}.gd-hand p[data-bad]{color:var(--ink);font-weight:600}
.gd-end{margin-left:auto;display:flex;gap:10px;padding-top:18px}.gd-end .gd-main{min-width:176px}
.gd-need{color:var(--soft);font-size:13px;white-space:nowrap}.gd-first[data-old]>:is(.gd-h,.gd-facts,.gd-pic,.gd-ticket){opacity:.32}
.gd-err{border-left:3px solid var(--stop);padding-left:10px;font-weight:600;font-size:14.5px;margin-top:10px}
.gd-notes{color:var(--soft);font-size:13px;margin-top:8px;max-width:110ch}.gd-about{padding:0 0 18px;margin-top:6px}
.gd-sec{border-top:1px solid var(--line);padding:26px 0 30px}.gd-sec h2{font-size:21px;line-height:1.25;letter-spacing:-.015em;font-weight:680}.gd-sec h2+p{color:var(--soft);margin-top:4px;max-width:78ch}.gd-sec h2+p b{color:var(--ink);font-weight:600}
.gd-hhead{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap}.gd-hhead .gd-seg{height:32px}.gd-hours>.gd-notes{max-width:none}.gd-hours .gd-hsay{color:var(--ink);font-size:clamp(17px,1.45cqw,21px);line-height:1.42;margin-top:8px;max-width:none;text-wrap:pretty}.gd-hsay b{font-weight:680;white-space:nowrap}
.gd-hours .gd-hgap{color:var(--soft);font-size:15px;line-height:22px;margin-top:5px;max-width:none}
.gd-hnote{color:var(--soft);font-size:12.5px;line-height:18px;margin-top:14px}.gd-hnote b{color:var(--ink);font-weight:600}
.gd-hpic{--u:4px;--top:28px;position:relative;display:grid;grid-template-columns:minmax(0,calc(var(--n)*114px)) 128px;margin-top:8px;transition:opacity .15s}.gd-hours[data-old] .gd-hpic{opacity:.38}
.gd-hcols{position:relative;display:flex;height:calc(var(--top) + 100*var(--u) + 54px);border-radius:4px}
.gd-hc{isolation:isolate;flex:1 1 0;min-width:0;display:block;position:relative;border:0;padding:0;background:none;cursor:pointer;font:700 var(--num,19px)/24px ${FONT};letter-spacing:-.02em;text-align:center;color:var(--ink);font-variant-numeric:tabular-nums}.gd-hc>b{display:block;height:var(--top);font-weight:750}
.gd-hc>span{display:block;height:calc(100*var(--u));margin:0 11%}.gd-hc i{display:block;height:calc(var(--h)*var(--u));background:currentColor;transition:height .32s cubic-bezier(.3,.7,.3,1)}.gd-hc i[data-c=none]{color:color-mix(in srgb,var(--none) 32%,var(--bg))}.gd-hc:not([aria-pressed=true]) i[data-c=stop]{color:color-mix(in srgb,var(--stop) var(--dim),var(--bg))}.gd-hc i+i{box-shadow:0 -1px var(--bg)}
.gd-hc>small{display:block;font:500 13px/18px ${FONT};letter-spacing:0;color:var(--soft);margin-top:7px;white-space:nowrap;position:relative;left:50%;width:max-content;transform:translateX(-50%)}.gd-hc>small[data-off]{visibility:hidden}.gd-hc>em{display:block;font:600 13px/18px ${FONT};letter-spacing:0;margin-top:6px;white-space:nowrap;position:relative;left:50%;width:max-content;transform:translateX(-50%)}
.gd-hc:before{content:"";position:absolute;inset:0 0 52px;border-radius:5px;background:var(--ink);opacity:0;z-index:-1}.gd-hc[aria-pressed=true]:before{opacity:.24}.gd-hc:hover:before,.gd-hc:focus-visible:before{opacity:.16}.gd-hc[aria-pressed=true]:hover:before{opacity:.32}.gd-hc:focus-visible{outline:none}.gd-hc:focus-visible:before{outline:2px solid var(--ink);opacity:1;background:none}
.gd-hme{position:absolute;left:0;bottom:27px;height:21px;border-radius:6px;padding:0 6px;background:var(--ink);color:var(--bg);font:700 13px/21px ${FONT};white-space:nowrap;pointer-events:none;z-index:2}.gd-hme:before{content:"";position:absolute;left:calc(50% + var(--off,0px));bottom:100%;margin-left:-5px;border:5px solid transparent;border-bottom-color:var(--ink);border-top:0}
.gd-hbook{position:absolute;left:0;right:-6px;height:0;border-top:1.5px dashed var(--ink);pointer-events:none;z-index:1}
.gd-hlab{position:absolute;left:14px;font-size:13px;line-height:18px;white-space:nowrap}.gd-hlab:not([data-c=target],[data-c=stop]){color:var(--soft)}.gd-hlab[data-c]{font-size:15px;line-height:20px;font-weight:650}.gd-hlabs{position:relative}
.gd-htip{position:absolute;left:0;top:0;z-index:4;pointer-events:none;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 13px 10px;font-size:13px;line-height:1.45;color:var(--soft);white-space:nowrap;box-shadow:0 8px 28px rgba(0,0,0,.28);visibility:hidden}.gd-htip[data-on]{visibility:visible}.gd-htip b{display:block;font-size:22px;line-height:29px;letter-spacing:-.02em;color:var(--ink);font-weight:650}.gd-htip b+span{color:var(--ink)}.gd-htip span{display:block}
.gd-hfoot{display:flex;flex-wrap:wrap;gap:10px 24px;align-items:center;justify-content:space-between;margin-top:14px}.gd-hfoot p{color:var(--soft);font-size:13.5px}.gd-hfoot [role=status]:empty{margin-right:-10px!important}.gd-hours details{margin-top:8px}.gd-hours details>div{max-width:860px}
.gd-hkey{display:none}
.gd-tm{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 24px;align-items:end}.gd-tm>div:first-child{min-width:0}.gd-row{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center}
.gd-strip{position:relative;height:92px;margin-top:16px}.gd-strip canvas{position:absolute;inset:0;width:100%;height:100%}
.gd-strip input,.gd-clock input{-webkit-appearance:none;appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;touch-action:pan-y}
.gd-strip:has(input:focus-visible),.gd-clock:has(input:focus-visible){outline:2px solid var(--ink);outline-offset:3px;border-radius:4px}
.gd-clock{position:relative;height:40px;margin-top:8px}.gd-clock canvas{position:absolute;inset:0;width:100%;height:100%}
.gd-three{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:auto 1fr;gap:26px 40px;margin-top:16px}.gd-three>.gd-lb{grid-column:3;grid-row:1/3}.gd-three>.gd-kept{grid-column:1/3}.gd-sec h3{font-size:14px;line-height:1.4;font-weight:650;color:var(--soft);margin-bottom:6px}
.gd-big{font-size:40px;line-height:1.05;font-weight:680;letter-spacing:-.035em}.gd-big small{display:inline-block;font-size:15px;line-height:1.35;letter-spacing:0;color:var(--soft);font-weight:500}
.gd-three .gd-big small{display:block;margin:3px 0 0}.gd-three p{margin-top:8px;max-width:46ch}.gd-three p+p{color:var(--soft)}
table{border-collapse:collapse;border-spacing:0;width:100%;font-size:14px}th{font-weight:600;text-align:right;vertical-align:bottom;color:var(--soft);padding:5px 0 5px 12px}td{border-top:1px solid var(--line);padding:6px 0 6px 12px;text-align:right;white-space:nowrap}:is(th,td):first-child{text-align:left;padding-left:0}
.gd-lines td button{font:500 14px/1.3 ${FONT};color:var(--ink);background:none;border:0;padding:0;cursor:pointer;text-align:left;text-decoration:underline;text-decoration-color:var(--faint);text-underline-offset:3px;white-space:normal}.gd-lines td b{white-space:normal}.gd-lines td button:disabled{color:var(--soft);text-decoration:none;cursor:default}
.gd-grade{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(260px,400px);gap:18px 56px;margin-top:16px;align-items:start}.gd-grade svg{display:block;width:100%;height:auto}.gd-grade td span{color:var(--faint);padding:0 .3em}
.gd-miss{font-weight:600;margin-top:10px;max-width:78ch}
.gd-bargo{height:3px;background:var(--line);border-radius:2px;margin-top:14px;max-width:420px}.gd-bargo i{display:block;height:100%;width:0;background:var(--ink);border-radius:2px}
.gd-drill{display:flex;flex-direction:column;gap:12px;margin-top:16px;border:1px solid var(--line);border-radius:14px;padding:16px 18px;outline:none;scroll-margin:calc(var(--gd-top,0px) + 12px) 0 12px}.gd-drill:focus-visible{outline:2px solid var(--ink)}
.gd-dpic{height:clamp(270px,calc(100svh - var(--gd-top,0px) - 290px),430px)}.gd-dbtns{min-height:38px;justify-content:space-between}
.gd-set{gap:8px 18px}.gd-set label{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--soft)}.gd-set .gd-num{width:64px}
.gd-days{display:flex;gap:5px}.gd-days button,.gd-days i{flex:1;min-width:0;height:28px;max-width:92px;border:0;border-radius:5px;background:var(--panel);font:650 11.5px/28px ${FONT};padding:0;text-align:center;color:var(--bg);overflow:hidden}.gd-days button{cursor:pointer}.gd-days [data-r=up]{background:var(--target)}.gd-days [data-r=down]{background:var(--stop)}.gd-days [data-r=pass]{color:var(--soft)}.gd-days [data-now]{box-shadow:inset 0 0 0 1.5px var(--ink)}
.gd-btn kbd{font:600 11px/1 ${FONT};border:1px solid currentColor;opacity:.6;border-radius:4px;padding:3px 5px}
.gd-side3 .gd-btn{border-color:var(--faint)}
.gd-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 32px;margin:2px 0 10px}
.gd-tell{font-size:16px;line-height:24px;min-height:24px;font-weight:600}.gd-tell b{font-weight:600}.gd-tell span{color:var(--soft);font-weight:400}
.gd-how{columns:2;column-gap:56px;padding:0;list-style:none;margin-top:12px}.gd-how li{display:block;break-inside:avoid;padding:0 0 10px;color:var(--soft)}.gd-how b{color:var(--ink);font-weight:600}
details{margin-top:16px}summary{cursor:pointer;font-weight:600;width:fit-content;padding:4px 0}details>div{max-width:760px;margin-top:10px;overflow-x:auto}
.gd-foot{color:var(--soft);font-size:13px;padding:0 0 40px}.gd-foot a{color:inherit}
&.gd-drop{position:relative}&.gd-drop:after{content:"Drop your price file";position:fixed;inset:14px;border:3px dashed var(--ink);border-radius:18px;background:color-mix(in srgb,var(--bg) 82%,transparent);display:grid;place-items:center;font-size:32px;font-weight:680;letter-spacing:-.02em;z-index:20;pointer-events:none}
.gd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.gd-short{display:none}:is(.gd-seg,.gd-mk)[data-wait]{opacity:.5;cursor:progress}.gd-mk{display:flex;flex:none;margin:0 -9px}.gd-mk .gd-link{padding:0 9px;font-size:14px}.gd-where .gd-link:after{inset:0 0 -20px}.gd-mk [aria-pressed=true]{text-decoration:none;font-weight:700}.gd-mk [aria-pressed=false]{color:var(--soft)}
@container (max-width:1200px){.gd-need{display:none}}
@container (min-width:1300.1px) and (max-width:1418px){.gd-ticket{column-gap:9px}.gd-day .gd-seg button{padding:0 9px}.gd-ticket .gd-f input,.gd-ticket .gd-f select{max-width:112px}.gd-end{gap:8px}.gd-end .gd-btn{padding:0 10px}}
@container (max-width:1300px){.gd-first{min-height:660px}.gd-ticket{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}.gd-f{min-width:0;order:2}.gd-side,.gd-day,.gd-end{order:1}.gd-f input,.gd-f select{width:100%}.gd-ticket>.gd-day{grid-column:span 2}.gd-end{grid-column:span 2;margin:0}.gd-end .gd-btn{flex:1;min-width:0;padding:0 10px}.gd-f .gd-seg button{flex:1;padding:0 8px}}
@container (max-width:900px){.gd-facts p:first-child .gd-long{display:none}.gd-facts p+p{min-height:2.9em}.gd-brand .gd-long,.gd-f small .gd-long{display:none}.gd-end .gd-btn:first-child{flex:0 0 auto}.gd-end .gd-main{min-width:0}}
@container (max-width:1000px){.gd-three{grid-template-columns:repeat(2,minmax(0,1fr))}.gd-three>.gd-lb,.gd-three>.gd-kept{grid-column:1/-1;grid-row:auto}.gd-tm{grid-template-columns:minmax(0,1fr)}.gd-grade{grid-template-columns:minmax(0,1fr);gap:22px}.gd-grade svg{max-width:460px}.gd-bar .gd-seg button{padding:0 10px;font-size:13px}.gd-days button,.gd-days i{font-size:10.5px}}
@container (max-width:699px){.gd-in{padding:0 14px}.gd-first{padding:8px 0 10px;min-height:0;max-height:none;height:auto}.gd-pic{height:clamp(362px,calc(100svh - 338px),620px);flex:none;order:3}
.gd-brand span,.gd-long,.gd-bar .gd-seg,.gd-bar .gd-back{display:none}.gd-where{display:flex}.gd-short{display:inline}.gd-btn,.gd-seg,.gd-f .gd-seg{height:40px}.gd-icon{width:40px}.gd-btn{padding:0 12px}.gd-seg button{padding:0 10px;font-size:13px}.gd-h{font-size:22px;line-height:1.18;margin:6px 0 5px}
.gd-facts{margin:0 0 8px}.gd-facts p{font-size:13.5px;line-height:19px}.gd-facts p+p{min-height:0}
.gd-ticket{gap:8px;margin-top:8px;order:4;grid-template-columns:repeat(6,minmax(0,1fr))}.gd-ticket>.gd-f{grid-column:span 2}.gd-ticket>.gd-side,.gd-ticket>.gd-day{grid-column:span 3}.gd-day small,.gd-side small:not([data-last]){display:none}.gd-end{grid-column:1/-1;padding:0}.gd-f input,.gd-f select{height:40px;font-size:16px;padding:0 8px}
.gd-hand{order:5;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.gd-hand .gd-f input{width:100%;padding:0 6px}.gd-hand .gd-f{order:0}.gd-hand :is(.gd-btn,p){grid-column:1/-1}.gd-hand p{min-height:0}.gd-three{grid-template-columns:minmax(0,1fr);gap:24px}.gd-how{columns:1}.gd-dpic{height:clamp(250px,calc(100svh - 330px),380px);margin:0 -4px}.gd-drill{padding:12px;gap:10px}.gd-days button,.gd-days i{font-size:0}.gd-sum{grid-template-columns:minmax(0,1fr)}.gd-sec{padding:22px 0 24px}.gd-tell{font-size:15px;line-height:22px;min-height:44px}.gd-drill{scroll-margin-bottom:36px}.gd-drill[data-phase=idle] .gd-tell{min-height:0}.gd-dbtns{flex-direction:column;align-items:stretch}.gd-drill:not([data-phase=idle],[data-phase=end]) .gd-set{display:none}.gd-dbtns .gd-btn{flex:1;height:46px}.gd-dbtns kbd{display:none}.gd-big{font-size:34px}
.gd-grade th{font-size:12px;line-height:15px;padding-left:8px}.gd-grade td{font-size:13px;padding-left:8px}.gd-grade td span{padding:0 .1em}.gd-lines td{height:41px;padding-top:0;padding-bottom:0}.gd-lines td button{min-height:40px}summary{padding:10px 0}
.gd-hpic{--u:3px;--top:22px;grid-template-columns:minmax(0,1fr)}.gd-hlabs{display:none}.gd-hc{line-height:20px}.gd-hc>span{margin:0 9%}.gd-hc>small{font-size:11.5px}.gd-hc>em{font-size:11.5px}.gd-hme{font-size:12px;padding:0 5px}.gd-hbook{right:0}.gd-hkey{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:12px;line-height:18px;color:var(--soft);margin-top:8px}.gd-hkey i{display:inline-block;width:9px;height:9px;margin-right:5px;background:currentColor}.gd-hkey i[data-c=none]{color:color-mix(in srgb,var(--none) 45%,var(--bg))}.gd-hkey i[data-c=stop]{color:color-mix(in srgb,var(--stop) var(--dim),var(--bg))}.gd-hkey i:not([data-c]){width:16px;height:0;border-top:1.5px dashed var(--ink);background:none;vertical-align:3px}.gd-hfoot .gd-row{width:100%}.gd-hfoot .gd-btn:first-of-type{flex:1}.gd-hours td,.gd-hours th{padding-left:8px;font-size:12.5px}.gd-hours .gd-hhead .gd-seg{height:40px}}
@container (max-width:385px){.gd-ticket>.gd-side{grid-column:span 2}.gd-ticket>.gd-day{grid-column:span 4}.gd-side .gd-seg button{padding:0 4px}.gd-day .gd-seg button{padding:0 8px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;
export const CSS = `${lookCss(".gd")}${scope(PICTURE_CSS + INNER)}`;

const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ""); else if (v !== false && v != null) n.setAttribute(k, v); n.append(...kids.flat().filter((k) => k != null && k !== false)); return n; };
const NS = "http://www.w3.org/2000/svg", sv = (tag, props = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) if (v != null) n.setAttribute(k, v); n.append(...kids); return n; };
const DAY = 864e5, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), FILES = ".csv,.txt,.tsv,.prn,text/csv,text/plain";
/** Words in their colours: [words, colour key] as headline() gives them. */
const inks = (parts) => parts.map(([w, c]) => (c ? el("span", { "data-c": c }, w) : w));

/** Where the examples ended when the front page's picture, film and numbers were made of them. */
export const PICTURED = Date.UTC(2026, 11, 22);
/**
 * The moments the page opens on, by rule and never by what came after: the last weekday of the file with a whole day after it,
 * 14:00, long; and the same weekday one week before, 08:00, short. Stop 0.2 of the usual day, target 2R. Days from `before` on don't
 * count: they are there for the reader who types today's price (newest.mjs adds them), and the example stays the one in the pictures.
 */
export function ruleMoments(set, before = PICTURED) {
  const old = set.bars.filter((b) => b.t < before), n = new Map(); for (const b of old.length ? old : set.bars) { const d = Math.floor(b.t / DAY); n.set(d, (n.get(d) ?? 0) + 1); } const full = Math.max(...n.values()), days = [...n.keys()].sort((a, b) => a - b).filter((d) => n.get(d) === full), whole = new Set(days);
  const weekday = (x) => x % 7 !== 2 && x % 7 !== 3; // 1 January 1970 was a Thursday
  let d = days.at(-1); while (d > days[0] && !(whole.has(d) && whole.has(d + 1) && weekday(d))) d--;
  const at = (x, h) => x * DAY + h * 36e5; return [{ at: at(d, 14), side: "long", target: 2 }, { at: at(d - 7, 8), side: "short", target: 2 }];
}

/** The text of a file, whatever its encoding: MetaTrader writes UTF-16. */
export function decode(bytes) { const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes); const zeros = b.subarray(0, 400).reduce((s, v, i) => s + (v === 0 && i % 2 ? 1 : 0), 0); return new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : zeros > 60 ? "utf-16le" : "utf-8").decode(b); }

/** The tickets this browser remembers, one for each market name. A browser that allows no storage just forgets. */
const KEPT = "ghost-days", kept = {
  all() { try { return JSON.parse(localStorage.getItem(KEPT)) ?? {}; } catch { return {}; } },
  put(x) { try { const n = Object.keys(x); if (n.length) localStorage.setItem(KEPT, JSON.stringify(Object.fromEntries(n.slice(-40).map((k) => [k, x[k]])))); else localStorage.removeItem(KEPT); return true; } catch { return false; } },
};
/** The one price file a reader asked to keep, in this browser's IndexedDB: tomorrow only today's price is missing. */
const shelf = {
  open: () => new Promise((ok, no) => { const q = indexedDB.open(KEPT, 1); q.onupgradeneeded = () => q.result.createObjectStore("file"); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }),
  async ask(way, f) { const db = await shelf.open(); try { return await new Promise((ok, no) => { const t = db.transaction("file", way), q = f(t.objectStore("file")); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } },
  put({ bars, ...set }, name, kept) { const p = new Float64Array(5 * bars.length); bars.forEach((b, i) => p.set([b.t, b.o, b.h, b.l, b.c], 5 * i)); return shelf.ask("readwrite", (s) => s.put({ name, kept, set, bars: p }, "one")); },
  /** { name, kept, set }, or nothing. A browser that doesn't answer is not waited for. */
  async get() { try { if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === KEPT)) return null; const f = await Promise.race([shelf.ask("readonly", (s) => s.get("one")), new Promise((r) => setTimeout(r, 700))]); if (!f?.bars?.length) return null; const p = f.bars, bars = Array.from({ length: p.length / 5 }, (_, i) => ({ t: p[5 * i], o: p[5 * i + 1], h: p[5 * i + 2], l: p[5 * i + 3], c: p[5 * i + 4] })); return { name: f.name, kept: f.kept, set: { ...f.set, bars } }; } catch { return null; } },
  drop: () => new Promise((ok, no) => { const q = indexedDB.deleteDatabase(KEPT); q.onsuccess = ok; q.onerror = q.onblocked = no; }),
};

export function mount(root, options = {}) {
  const { demo = null, theme = null, heading = "h1", home = "github.com/srarr/proea-indicators", privacy = "Your prices stay in this page. It has no code that sends anything.", offer = null, onEvent = () => {}, loop = false } = options;
  /** The example's markets. One: its moments stand in the bar. More: the markets do, and each opens on its first moment. */
  const shops = [...(demo ? [{ name: "", load: typeof demo === "function" ? demo : () => demo }] : []), ...(options.demos ?? [])], many = () => shops.length > 1; let shop = 0, asked = 0;
  const clockNow = options.now ?? Date.now; let base = null, stored = false; // the file as it is: S is the same with one more day behind it when today was typed by hand
  let S = null, V = null, T = null, G = null, dead = false, mine = false, name = "", example = null, chosen = -1, at = null, revealed = false, tellTimer = 0, looping = 0, handle = null, forgot = false;
  /**
   * The trade. Until a line is touched the stop is a part of the usual day (`part`, or null for a fifth, less late in the day) and the target a number of R, so both follow you
   * from day to day. Once a line was typed or dragged, `sd` and `td` hold the distances in price, and those stay.
   */
  const t = { side: "long", part: null, R: 2, sd: null, td: null, stop: 0, target: 0, cost: 0, costPart: null, until: "", most: Infinity, bars: 10 };
  root.classList.add("gd"); if (theme) root.dataset.theme = theme;
  const btn = (words, cls, act, more = {}) => el("button", { type: "button", class: `gd-btn ${cls}`, onclick: act, ...more }, words);

  // ---- the first view
  const market = el("span"), where = el("span"), h = el(heading, { class: "gd-h" }), money = el("p"), report = el("p"), pic = el("div", { class: "gd-pic" }), err = el("p", { class: "gd-err", role: "alert", hidden: true }), live = el("p", { class: "gd-sr", "aria-live": "polite" });
  const input = el("input", { type: "file", accept: FILES, class: "gd-sr", tabindex: -1, "aria-label": "Your price file", onchange: () => { open(input.files?.[0]); input.value = ""; } });
  const toExample = () => { onEvent("moment", { example: true }); startDemo(true); }, moments = el("div", { class: "gd-seg", role: "group", "aria-label": many() ? "Example" : "Moment" }), mk2 = el("div", { class: "gd-mk", role: "group", "aria-label": "Example" }), back = btn("Back to the example", "gd-back", toExample, { hidden: true }), back2 = el("button", { type: "button", class: "gd-link", hidden: true, "aria-label": "Back to the example", onclick: toExample }, "Example");
  const themeBtn = btn("", "gd-icon", () => { root.dataset.theme = dark() ? "light" : "dark"; relook(); }, { "aria-label": "Switch between dark and light" }); themeBtn.append(sv("svg", { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": "true" }, sv("circle", { cx: 8, cy: 8, r: 6.5, fill: "none", stroke: "currentColor", "stroke-width": 1.5 }), sv("path", { d: "M8 1.5a6.5 6.5 0 0 1 0 13z", fill: "currentColor" })));
  const openBtn = btn("Open your prices", "gd-main", choose, { title: "A CSV from TradingView, MetaTrader, NinjaTrader, Sierra Chart or a spreadsheet. Dropping or pasting works too." }), need = el("span", { class: "gd-need" }, `CSV, ${LEAST} days or more`), reread = btn("Read it again", "", again1, { hidden: true, title: "The same file, with the bars it has now. Your ticket stays." });
  const field = (label, c, control, hint) => el("label", { class: "gd-f" }, el("span", { "data-c": c }, c ? el("i") : null, label), control, hint);
  const num = (kind, more = {}) => el("input", { type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false", onchange: () => typed(kind), onkeydown: (e) => { if (e.key === "Enter") typed(kind); }, ...more });
  const side = el("div", { class: "gd-seg", role: "group", "aria-label": "Side" }, ["long", "short"].map((s) => el("button", { type: "button", "data-s": s, onclick: () => { if (t.side !== s) { turn(s); keep(); onEvent("drag", { line: "side" }); } } }, s === "long" ? "Long" : "Short")));
  const box = { stop: num("stop"), target: num("target"), cost: num("cost"), until: num("until", { inputmode: "text" }), most: el("select", { onchange: () => { t.most = +box.most.value || Infinity; keep(); again(); } }) }, hint = Object.fromEntries(Object.keys(box).map((k) => [k, el("small")]));
  const show = btn("Show what happened", "gd-main", () => (P.at && !P.at.bar ? walk(-1) : reveal())), rerun = btn("Run again", "", () => { P.reveal(false, 0); revealed = false; words(); P.run(); onEvent("play", {}); });
  // today, typed by hand
  const handIn = Object.fromEntries(["price", "high", "low", "clock"].map((k) => [k, el("input", { type: "text", inputmode: k === "clock" ? "text" : "decimal", autocomplete: "off", spellcheck: "false", onkeydown: (e) => { if (e.key === "Enter") today(); } })])), handClock = el("span"), handSay = el("p", { role: "status" });
  const handBox = el("div", { class: "gd-hand", role: "group", "aria-label": "Today, by hand", hidden: true }, field("Price now", null, handIn.price), field("Today's high", null, handIn.high), field("Today's low", null, handIn.low), el("label", { class: "gd-f" }, handClock, handIn.clock), btn("Run from there", "gd-main", () => today()), handSay);
  const todayBtn = el("button", { type: "button", "aria-expanded": "false", title: "Type where price is now. An export from last week is enough.", onclick: () => { showHand(handBox.hidden); if (!handBox.hidden) handIn.price.focus(); } }, "Today");
  const dayNow = el("small"), prev = el("button", { type: "button", "aria-label": "Previous day", onclick: () => walk(-1) }, "‹"), next = el("button", { type: "button", "aria-label": "Next day", onclick: () => walk(1) }, "›"), dayBox = el("div", { class: "gd-f gd-day" }, el("span", { class: "gd-long" }, "Day"), el("div", { class: "gd-seg", role: "group", "aria-label": "Day" }, prev, next, el("button", { type: "button", "aria-label": "Any past day", onclick: anyDay }, "Random"), todayBtn), dayNow);
  const untilLabel = field("Flat by", null, box.until, hint.until), sooner = el("button", { type: "button", class: "gd-link", onclick: (e) => { e.preventDefault(); t.until = soonerAt; t.run = null; keep(); again(); } }), fromWords = el("span"), toHours = el("span", { class: "gd-long" }, ", ", el("button", { type: "button", class: "gd-link", onclick: () => hoursBox.scrollIntoView({ block: "start", behavior: calm() }) }, "other hours")), from = el("small", { title: "The entry is the close of the last finished bar." }, fromWords, toHours); let soonerAt = "";
  const row = el("div", { class: "gd-ticket" }, el("div", { class: "gd-f gd-side" }, el("span", { class: "gd-long" }, "Side"), side, from), field("Stop", "stop", box.stop, hint.stop), field("Target", "target", box.target, hint.target), field("Costs, in and out", null, box.cost, hint.cost), untilLabel, field("Past days", null, box.most, hint.most), dayBox, el("div", { class: "gd-end" }, rerun, show));
  const first = el("section", { class: "gd-first", "aria-label": "Ghost Days" }, el("div", { class: "gd-bar" }, el("div", { class: "gd-brand" }, el("b", {}, "Ghost Days"), market), moments, back, reread, need, openBtn, input, themeBtn), el("div", { class: "gd-where" }, where, mk2, back2), err, h, el("div", { class: "gd-facts" }, money, report), pic, row, handBox);

  // ---- the same trade at every hour
  const hourSay = el("p", { class: "gd-hsay" }), hourGap = el("p", { class: "gd-hgap", hidden: true }), hourAbout = el("p", { class: "gd-hnote" }), hourCols = el("div", { class: "gd-hcols", role: "group", "aria-label": "Target first, neither and stop first by the hour you enter. Arrow keys go from hour to hour, Enter stands there.", onkeydown: hourKeys, onpointerleave: () => hourTip(null) }), hourLabs = el("div", { class: "gd-hlabs", "aria-hidden": "true" }), hourBook = el("div", { class: "gd-hbook" }), hourMe = el("div", { class: "gd-hme" }), tipBox = el("div", { class: "gd-htip", "aria-hidden": "true" });
  const hourPic = el("div", { class: "gd-hpic" }, hourCols, hourLabs, tipBox), hourWhere = el("span"), hourUp = el("button", { type: "button", class: "gd-link", onclick: () => first.scrollIntoView({ block: "start", behavior: calm() }) }, "See it in the picture"), hourKey = el("div", { class: "gd-hkey", "aria-hidden": "true" }), hourMore = el("p", { class: "gd-notes" }), hourTable = el("div"), hourTableBox = el("details", { ontoggle: () => { if (hourTableBox.open) writeHourTable(); } }, el("summary", {}, "Show as a table"), hourTable), hourSaid = el("span", { role: "status", class: "gd-notes", style: "margin:0" });
  const hourDay = el("div", { class: "gd-seg", role: "group", "aria-label": "Hours", hidden: true }, ["Day session", "Whole day"].map((w, i) => el("button", { type: "button", onclick: () => { hoursAll = !!i; startHours(); } }, w)));
  const hourFoot = el("div", { class: "gd-hfoot" }, el("p", {}, hourWhere, " ", hourUp), el("div", { class: "gd-row" }, hourSaid, btn("Save this picture (PNG)", "", () => saveHours("png")), btn("SVG", "", () => saveHours("svg"), { "aria-label": "Save the hours as SVG" })));
  const hoursBox = el("section", { class: "gd-sec gd-hours", "aria-label": "Your trade, by the hour you enter", hidden: true }, el("div", { class: "gd-hhead" }, el("h2", {}, "Your trade, by the hour you enter"), hourDay), hourSay, hourGap, hourAbout, hourKey, hourPic, hourFoot, hourMore, hourTableBox);

  // ---- the time machine
  const strip = el("canvas", { "aria-hidden": "true" }), clock = el("canvas", { "aria-hidden": "true" }), dayIn = el("input", { type: "range", step: 1, "aria-label": "Day", oninput: () => jump(+dayIn.value, V.k) }), clockIn = el("input", { type: "range", step: 1, min: 0, "aria-label": "Time of day", oninput: () => jump(V.d, +clockIn.value) }), standing = el("b"), standOdds = el("span");
  const clockBox = el("div", { class: "gd-clock" }, clock, clockIn);
  const machine = el("section", { class: "gd-sec", "aria-label": "Time machine" }, el("div", { class: "gd-tm" }, el("div", {}, el("h2", {}, "Time machine"), el("p", {}, "You stand at ", standing, ": ", standOdds, " Only days that were over by then become ghosts. Slide to any past day, or click a past candle in the picture.")), el("div", { class: "gd-row" }, btn("Day before", "", () => walk(-1)), btn("Day after", "", () => walk(1)), btn("Random day", "", anyDay), btn("Latest", "", () => { stand(S.last); }))), el("div", { class: "gd-strip" }, strip, dayIn), clockBox);

  // ---- what it means
  const luck = el("div"), whenBox = el("div"), lineBox = el("div", { class: "gd-lb" }), under = el("div", { class: "gd-under" }), table = el("div"), tableBox = el("details", { ontoggle: () => { if (tableBox.open) writeTable(); } }, el("summary", {}, "Show as a table"), table);
  const about = el("span"), source = { set: null }, keeping = el("span"), shelfSay = el("span"), notes = el("p", { class: "gd-notes gd-about", role: "status" }, about, keeping, shelfSay);
  const said = el("span", { role: "status", class: "gd-notes", style: "margin:0" }), save1 = el("div", { class: "gd-row" }, btn("Save the picture (PNG)", "", () => save("png")), btn("SVG", "", () => save("svg")), btn("Copy the sentence", "", copy), said);
  const meaning = el("section", { class: "gd-sec", "aria-label": "What it means" }, el("h2", {}, "What it means"), el("div", { class: "gd-three" }, luck, whenBox, lineBox, el("div", { class: "gd-kept" }, under, save1, tableBox)));
  // ---- the report card
  const gradeHead = el("p"), gradeBody = el("div", { class: "gd-grade" }), going = el("div", { class: "gd-bargo", hidden: true }, el("i")), missed = el("p", { class: "gd-miss", hidden: true }), card = el("section", { class: "gd-sec", "aria-label": "Report card" }, el("h2", {}, "Report card on this file"), gradeHead, missed, going, gradeBody);
  const drillBox = el("section", { class: "gd-sec", "aria-label": "Beat the ghosts" });
  const howList = el("ul", { class: "gd-how" }), how = el("section", { class: "gd-sec", "aria-label": "How it works" }, el("h2", {}, "How it works, and what it can't do"), howList);
  const writeHow = () => howList.replaceChildren(...[
    S.whole ? ["A ghost is a real stretch of past bars.", "Nothing is made up. It is what followed a past close, started at your price."] : ["A ghost is a real past day.", "Nothing is made up. It is the rest of that day, from the same clock time, started at your price."],
    ["Each one is stretched or squeezed once,", S.whole ? "by how lively this market looks now against how lively it looked then." : "by how lively the rest of your day looks against how lively that day looked at the same minute."],
    ["Each runs twice,", "as it was and upside down. So the ghosts take no side on up or down."],
    ["A bar that touches both lines counts as the stop.", "The file doesn't say which came first. Stops and targets that are jumped fill at the open."],
    S.whole ? ["You stand at a close.", "Past starts that were not over by then are never used."] : ["Clock times are the end of a bar.", "Days that were not over at your moment are never used."],
    ["It can't say whether your trade is good.", "It says what luck gives. The rest has to come from your entry."],
  ].map(([a, b]) => el("li", {}, el("b", {}, a), ` ${b}`)));
  const foot = el("p", { class: "gd-foot" }, `${privacy} This browser keeps your ticket for each market name, and your file only when you press Keep. Free and open source, MIT. ${home}`);
  root.replaceChildren(el("div", { class: "gd-in" }, first, notes, hoursBox, machine, meaning, card, drillBox, how, foot, live));

  const dark = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches);
  const calm = () => (matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth");
  /** For screen readers. A line or a slider under the keyboard speaks for itself. */
  const say = (w) => { clearTimeout(tellTimer); tellTimer = setTimeout(() => { if (!root.getRootNode().activeElement?.closest?.("[role=slider],input[type=range]")) live.textContent = w; }, 500); };
  const put = (e, w) => { if (e.textContent !== w) e.textContent = w; };
  /** A hint of two parts: a phone shows the first. */
  const put2 = (e, a, b) => { if (e.textContent !== a + b) e.replaceChildren(a, el("span", { class: "gd-long" }, b)); };
  let grabbed = 0;
  const P = picture(pic, { steady: loop, on: {
    line(k, p) { set(k, p); }, side(s) { turn(s); }, stand(i) { const j = V.d * S.M + V.k + i; onEvent("moment", { by: "candle" }); stand({ d: Math.floor(j / S.M), k: j % S.M }); },
    grab() { grabbed = 1; }, drop(k, moved) { grabbed = 0; if (moved) onEvent("drag", { line: k }); after1(); keep(); }, end(what) { if (what === "reveal") { revealed = true; words(); say(h.textContent); drawStrip(); } if (what === "run") wake(); },
  } });

  // ---- the trade
  const px = (p) => priceWords(p, S.digits), away = (p) => Math.abs(p - V.price);
  /** Prices of the ticket on the market's own steps: the distances that were typed or dragged, or the default for this day. */
  function lay() { const max = 0.9 * V.price, own = t.sd !== null && t.sd < max && t.td < max; Object.assign(t, ticketAt(V, { side: t.side, ...(t.part && { part: t.part }), R: t.R, ...(own && { stop: t.sd, target: t.td }) })); }
  const hold = () => { t.sd = tidy(away(t.stop), S.digits); t.td = tidy(away(t.target), S.digits); };
  function set(k, p) { t[k] = p; hold(); ask(); }
  function turn(s) { if (s === t.side) return; const max = 0.9 * V.price; Object.assign(t, { side: s }, ticketAt(V, { side: s, stop: Math.min(away(t.stop), max), target: Math.min(away(t.target), max) })); ask(); }
  const costNow = () => (t.costPart !== null ? t.costPart * V.price : t.cost);
  function ask(fresh = false) {
    T = odds(V, { side: t.side, stop: away(t.stop), target: away(t.target), cost: costNow() });
    P.show({ V, T, side: t.side, stop: t.stop, target: t.target, levels: near, until: !!t.until || !!t.run }); if (!fresh && P.revealed) revealed = true; words(); if (!grabbed) after1();
  }
  /** What can wait until a line is let go. */
  function after1() { write(); if (tableBox.open) writeTable(); say(`${t.side === "short" ? "Short" : "Long"}. ${spokenOdds(T)}`); startHours(); startProof(); wake(); }
  /** Remember the ticket of the reader's own market, after each change of theirs. */
  function keep() {
    drill?.sync(); if (!mine || forgot) return; const { side: s, sd, td, cost, until, most, bars } = t, x = kept.all(), any = sd !== null || cost > 0 || until || most !== Infinity; const key = rootName(name); delete x[key]; if (any) x[key] = { side: s, sd, td, cost, until, most: most === Infinity ? 0 : most, bars }; if (kept.put(x)) keepWords(any);
  }
  function keepWords(any) {
    keeping.replaceChildren(...(any ? [` This browser remembers your ticket and costs for ${rootName(name)}. `, el("button", { type: "button", class: "gd-link", onclick: () => { forgot = true; kept.put({}); keeping.textContent = " Your tickets are forgotten."; } }, "Forget them")] : [])); notes.hidden = !notes.textContent;
  }

  // ---- today, typed by hand
  function showHand(on) {
    handBox.hidden = !on; todayBtn.setAttribute("aria-expanded", on); if (!on || !base) return; const c = clockName(base); put(handClock, c ? `Time, ${c.replace(/^on /, "").replace(/ time$/, "")}` : "Time"); handIn.clock.placeholder = clockWords(nowOn(base, clockNow(), new Date(clockNow()).getTimezoneOffset())); if (!S.hand) { delete handSay.dataset.bad; put(handSay, `${mine ? "Your file ends" : "This example ends"} on ${momentWords({ S: base, ...base.last }, false)}. Type where price is now, and its past days run on from there.`); }
  }
  /** Stand at a price that was typed: the file's days, and one more behind them. */
  function today(typed = null) {
    const read = (k) => Number(handIn[k].value.trim().replace(/[, ](?=\d{3}(\D|$))/g, "").replace(",", ".")), x = typed ?? { price: read("price"), high: read("high"), low: read("low"), clock: handIn.clock.value.trim() }, was = S; let Z;
    try { Z = byHand(base, handAt(base, x, nowOn(base, clockNow(), new Date(clockNow()).getTimezoneOffset()))); } catch (e) { if (!(e instanceof GhostError)) throw e; handSay.dataset.bad = ""; put(handSay, e.message); return false; }
    S = Z; if (!stand(S.last, { run: true })) { S = was; return false; } delete handSay.dataset.bad; put(handSay, handWords(S)); onEvent("moment", { by: "typed" }); if (pic.getBoundingClientRect().top < 0) first.scrollIntoView({ block: "start", behavior: calm() }); return true;
  }
  /** The file stays in this browser only when its reader asks. */
  function shelfWords() {
    const link = (w, f) => el("button", { type: "button", class: "gd-link", onclick: f }, w), can = mine && !S.whole && source.set && globalThis.indexedDB;
    shelfSay.replaceChildren(...(!can ? [] : stored ? [" This file is kept in this browser and goes nowhere else. ", link("Remove it", async () => { try { await shelf.drop(); stored = false; } catch { /* it stays */ } shelfWords(); })] : [" ", link("Keep this file in this browser", async () => { try { await shelf.put(source.set, name, clockNow()); stored = true; shelfWords(); onEvent("keep", {}); } catch { put(shelfSay, " This browser won't keep it."); } }), " and tomorrow you only type today's price."])); notes.hidden = !notes.textContent;
  }
  /** Open the file that was kept. */
  function openKept(f) {
    try { const Z = openFile(f.set, { now: clockNow() }); source.set = f.set; handle = null; load(Z, f.name, true, null, `This is your file, kept in this browser on ${dayWords(f.kept, false)}.`); stored = true; shelfWords(); showHand(!S.whole); return true; } catch (e) { if (options.debug) console.error(e); S = V = null; return false; }
  }

  // ---- the moment
  let near = [];
  const span = () => { const a = RULES.month + RULES.minDays + Math.max(1, S.whole ? 1 + t.bars : Math.ceil((t.run ?? 0) / S.M)); return [Math.min(a, S.n - 1), S.n - 1]; };
  function stand({ d, k }, { run = false } = {}) {
    // the file's last day ends at its own close: the days between it and a day that was typed are missing, the market was not shut
    const F = S.hand?.missed && d < S.last.d ? base : S; let v; try { v = moment(F, { d, k, len: lengthAt(F, { d, k }, { until: t.until, bars: S.whole ? t.bars : t.run }), most: t.most }); } catch (e) { if (!(e instanceof GhostError)) throw e; if (!V) throw e; return trouble(e.message, false); }
    err.hidden = true; delete first.dataset.old; V = v; at = { d, k }; revealed = false; if (example && !mine) chosen = many() ? shop : example.moments.findIndex((m) => { const b = barAt(S, m.at) ?? S.last; return b.d === d && b.k === k; }); if (P.at) P.reveal(false, 0); near = linesNow(V); lay(); ask(true); if (run) P.run(); drawStrip(); drawClock(); head(); return true;
  }
  function again() { return stand(at); }
  /** To a day, at the nearest bar the file has there. */
  function jump(d, k, event = false) { const [a, b] = span(); d = clamp(d, a, b); const top = d === S.last.d ? S.last.k : S.M - 1; k = clamp(k, 0, top); let i = k; while (i > 0 && !S.real[d * S.M + i]) i--; if (!S.real[d * S.M + i]) { i = k; while (i < top && !S.real[d * S.M + i]) i++; } if (stand({ d, k: i }) && event) onEvent("moment", { by: "random" }); }
  function walk(by) { onEvent("moment", { by: "step" }); jump(V.d + by, V.k); }
  function anyDay() { const [a, b] = span(); jump(a + Math.floor(Math.random() * (b - a)), V.k, true); }
  function reveal() {
    if (!V) return; // nothing is open yet
    if (P.revealed || revealed) { revealed = false; P.reveal(false); words(); drawStrip(); return; }
    revealed = false; P.reveal(true); onEvent("reveal", {}); head(); put(show, "Hide what happened");
  }

  // ---- words
  const byMe = () => !!S.hand && V.d === S.last.d;
  function words() {
    const parts = revealed && P.at ? cameHeadline(T, V, P.at) : headline(T, V), key = parts.flat().join("|"); if (h._k !== key) { h._k = key; h.replaceChildren(...inks(parts)); standOdds.replaceChildren(...inks([...headline(T).slice(1)])); }
    const m = meanWords(T), n = needShort(T), key2 = m + n; if (money._k !== key2) { money._k = key2; money.replaceChildren(el("b", {}, m), el("span", { class: /^Your entry/.test(n) ? "gd-long" : "" }, ` ${n}`)); }
    for (const k of ["stop", "target"]) { const w = px(t[k]); if (box[k].value !== w) box[k].value = w; box[k].removeAttribute("aria-invalid"); }
    const steps = (x) => tickWords(x, S), sa = away(t.stop), ta = away(t.target), c = costNow();
    const lastBar = S.cut !== null && V.d === S.last.d && V.k === S.last.k; from.toggleAttribute("data-last", lastBar); toHours.hidden = S.whole || lastBar; put2(fromWords, `${S.whole ? dayWords(timeAfter(V, 0), false) : whenWords(V, 0, { day: false })} ${byMe() ? "typed" : "close"}`, lastBar ? `, last ${px(S.cut)}` : "");
    put2(hint.stop, `${px(sa)} away`, `, ${steps(sa) || `${(sa / (V.usual * V.price)).toFixed(2)} of a ${S.tf > 1440 ? "bar" : "day"}`}`); put2(hint.target, `${px(ta)} away`, `, ${steps(ta) || `${ratioWords(T.ratio)}R`}`);
    if (root.getRootNode().activeElement !== box.cost) { const w = t.costPart !== null ? px(c) : costWords(c, S.digits); if (box.cost.value !== w) box.cost.value = w; } put2(hint.cost, T.costR > 0 ? (T.costR < 0.005 ? "under 0.01R" : `${T.costR.toFixed(2)}R`) : "spread, fees", T.costR > 0 ? (t.costPart !== null ? `, ${(100 * t.costPart).toFixed(1)}% of price` : steps(c) ? `, ${steps(c)}` : "") : ", slippage");
    for (const b of side.children) b.setAttribute("aria-pressed", b.dataset.s === t.side); const none = P.at && !P.at.bar; put(show, none ? "Go back a day" : revealed || (P.at && P.revealed) ? "Hide what happened" : "Show what happened");
  }
  function head() {
    const when = momentWords(V), c = clockName(S), full = `${when}${c ? ` ${c}` : ""}`, half = halfDayClose(S, V.d), close = half || dayClose(S); need.hidden = mine;
    put2(market, name, `, ${barWords(S.tf)} bars`); put(where, `${name}, ${when}`); todayBtn.hidden = S.whole; for (const box of [moments, mk2]) [...box.children].forEach((b, i) => b.setAttribute("aria-pressed", i === chosen)); put(standing, full); put(dayNow, when); prev.disabled = V.d <= span()[0]; next.disabled = V.d >= S.n - 1;
    if (root.getRootNode().activeElement !== box.until) box.until.value = S.whole ? String(t.bars) : t.until; box.until.placeholder = S.whole ? "" : neverCloses(S) || t.run ? endName(V, { until: !!t.run }).split(" ")[0] : "the close"; put(untilLabel.firstChild, S.whole ? "Out after" : "Flat by");
    // futures: the end of the day session, one press away
    const early = !S.whole && !t.until && close && barsUntil(S, V, close) < V.len; put(hint.until, S.whole ? (S.tf === 1440 ? "trading days" : "bars") : `${leftWords(V)} left`); if (t.run) { soonerAt = ""; put(sooner, neverCloses(S) ? "or midnight" : "or the close"); hint.until.replaceChildren(el("span", { class: "gd-long" }, `${leftWords(V)} left, `), sooner); } else if (early) { soonerAt = close; put(sooner, half ? `half day: ${close}` : `or ${close}`); hint.until.append(", ", sooner); }
    const all = V.past.length, have = S.n - RULES.month, rest = [1000, 500, 250, 120, 60].filter((x) => x < (t.most === Infinity ? all : have)); const key = `${all}/${rest}/${t.most}`; if (box.most._k !== key) { box.most._k = key; box.most.replaceChildren(el("option", { value: "" }, t.most === Infinity ? `all ${all.toLocaleString("en-US")}` : "all"), ...(t.most === Infinity || rest.includes(t.most) ? rest : [...rest, t.most].sort((x, y) => y - x)).map((x) => el("option", { value: x, selected: x === t.most }, `latest ${x.toLocaleString("en-US")}`))); }
    put(hint.most, t.most !== Infinity && all < Math.min(t.most, have) ? `${all.toLocaleString("en-US")} have this ${S.whole ? "bar" : "time"}` : "also upside down");
    dayIn.min = span()[0]; dayIn.max = span()[1]; dayIn.value = V.d; dayIn.setAttribute("aria-valuetext", dayWords(timeAfter(V, 0) - 1)); clockIn.max = S.M - 1; clockIn.value = V.k; clockIn.setAttribute("aria-valuetext", whenWords(V, 0)); clockBox.hidden = S.whole; back.hidden = back2.hidden = !mine || !example || !!example.own; reread.hidden = !mine || !handle;
  }
  function typed(kind) {
    const raw = box[kind].value.trim().replace(/[, ](?=\d{3}(\D|$))/g, "").replace(",", "."), v = Number(raw), bad = (w) => { box[kind].setAttribute("aria-invalid", "true"); put(hint[kind], w); };
    if (kind === "until") {
      if (S.whole) { if (!(Number.isInteger(v) && v >= 1 && v <= 60)) return bad("1 to 60"); t.bars = v; box.until.removeAttribute("aria-invalid"); keep(); return again(); }
      const word = box.until.value.trim(), hour = word && untilText(S, V, word); if (word && !barsUntil(S, V, word)) return bad(hour ? "shut until then" : "a time like 15:55"); t.until = hour; t.run = null; box.until.removeAttribute("aria-invalid"); keep(); return again();
    }
    if (!Number.isFinite(v) || raw === "" || v < 0) return bad("a number"); box[kind].removeAttribute("aria-invalid");
    if (kind === "cost") { if (raw.replace(/,/g, "") === px(costNow()).replace(/,/g, "") && t.costPart !== null) return; t.cost = +v.toFixed(6); t.costPart = null; keep(); return ask(); }
    // a price or a distance: near the entry it is a price, as on the command line
    const p = linePrice(V, t.side, kind, v), over = (kind === "target") === (t.side === "long"); if (p === null) return bad(v > 0 && v < S.tick ? `a step is ${priceWords(S.tick, S.digits)}` : `${over ? "above" : "below"} ${px(V.price)}`);
    if (p !== t[kind]) { set(kind, p); keep(); } else words();
  }

  // ---- the strip of all days, and the clock of one
  const sized = (c) => { const r = c.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * q), hh = Math.round(r.height * q); if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; } const x = c.getContext("2d"); x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, r.width, r.height); return [x, r.width, r.height]; };
  const tone = (k) => getComputedStyle(root).getPropertyValue(`--${k}`).trim();
  function drawStrip() {
    if (!V) return; const [c, w, hh] = sized(strip); if (!(w > 0)) return; const [a, b] = [0, S.n - 1], M = S.M, bottom = hh - 18; let hi = -Infinity, lo = Infinity; const H = new Float64Array(S.n), L = new Float64Array(S.n); for (let d = a; d <= b; d++) { let u = -Infinity, v = Infinity; const top = d === V.d && !P.revealed ? V.k : M - 1; for (let i = 0; i <= top; i++) if (S.real[d * M + i]) { u = Math.max(u, S.H[d * M + i]); v = Math.min(v, S.L[d * M + i]); } H[d] = u; L[d] = v; if (u > hi) hi = u; if (v < lo) lo = v; }
    const [m0, m1] = span(), X = (d) => 8 + ((d - m0) / Math.max(1, m1 - m0)) * (w - 16), Y = (y) => 4 + ((hi - y) / (hi - lo || 1)) * (bottom - 10), bw = Math.max(1, ((w - 16) / Math.max(1, m1 - m0)) * 0.62), used = new Set(V.past), ink = tone("soft"), faint = tone("line");
    for (let d = Math.max(0, m0 - 60); d <= b; d++) { if (!(H[d] > -Infinity)) continue; const x = X(d); if (x < -2) continue; c.fillStyle = d === V.d ? tone("ink") : used.has(d) ? ink : faint; c.fillRect(x - bw / 2, Y(H[d]), bw, Math.max(1.5, Y(L[d]) - Y(H[d]))); }
    const x = X(V.d); c.fillStyle = tone("ink"); c.fillRect(x - 1, 0, 2, bottom); c.font = `600 12px ${FONT}`; const s = dayWords(timeAfter(V, 0) - (S.whole ? 0 : 1)), sw = c.measureText(s).width; c.fillText(s, clamp(x - sw / 2, 0, w - sw), hh - 4); c.font = `400 12px ${FONT}`; c.fillStyle = tone("soft"); const l = `${plural(V.past.length, "ghost day")} before it`, r = V.d < S.n - 1 ? "not over yet, not used" : ""; if (x - sw / 2 > c.measureText(l).width + 14) c.fillText(l, 0, hh - 4); if (r && w - x - sw / 2 > c.measureText(r).width + 14) c.fillText(r, w - c.measureText(r).width, hh - 4);
  }
  function drawClock() {
    if (!V || S.whole) return; const [c, w, hh] = sized(clock); if (!(w > 0)) return; const X = (k) => 8 + (k / (S.M - 1)) * (w - 16), t0 = rowStart(S, V.d), step = [15, 30, 60, 120, 180, 240].find((m) => (m / S.tf) * ((w - 16) / (S.M - 1)) > 64) ?? 360; c.fillStyle = tone("line"); c.fillRect(8, 9, w - 16, 3); c.fillStyle = tone("soft"); c.fillRect(8, 9, X(V.k) - 8, 3); c.textAlign = "center"; const x = X(V.k), now = whenWords(V, 0); c.font = `600 12px ${FONT}`; const half = c.measureText(now).width / 2, nx = clamp(x, half, w - half);
    c.font = `400 12px ${FONT}`; for (let k = 0; k < S.M; k++) { const tt = t0 + (k + 1) * S.tf * 6e4; if (((tt % DAY) / 6e4) % step === 0 && Math.abs(X(k) - nx) > half + 24 && X(k) > 16 && X(k) < w - 16) c.fillText(clockWords(tt), X(k), hh - 6); }
    c.fillStyle = tone("ink"); c.beginPath(); c.arc(x, 10.5, 7.5, 0, 7); c.fill(); c.font = `600 12px ${FONT}`; c.fillText(now, nx, hh - 6); c.textAlign = "left";
  }

  // ---- three short blocks
  function write() {
    const o = oddsOf(T), end = endName(V, { until: !!t.until || !!t.run }), [big, small] = luckWords(T);
    luck.replaceChildren(el("h3", {}, "Luck's result"), el("div", { class: "gd-big" }, big, " ", el("small", {}, small)), el("p", {}, needWords(T)), el("p", {}, `${o.neither ? `The ${o.neither} in 100 that reached neither ended at ${rWords(T.openWorth)} on average, before costs. ` : ""}The textbook, 1 ÷ (1 + R), says ${textbook(T)} in 100 for a target of ${ratioWords(T.ratio)}R. ${clockEffect(T, neverCloses(S) || S.whole || t.until || t.run ? "The clock" : "The close")}`));
    whenBox.replaceChildren(el("h3", {}, "When"), el("div", { class: "gd-big" }, T.half ? lastsWords(T.half, S) : "Never"), el("p", {}, T.half ? `Half of the ghosts that reached the target did it within ${lastsWords(T.half, S)}, 9 in 10 within ${lastsWords(T.late, S)}.` : `No ghost reached this target by ${end}.`), el("p", {}, [painWords(T), T.halfStop ? `Half of the stops came within ${lastsWords(T.halfStop, S)}.` : ""].filter(Boolean).join(" ")), ...[bothWords(T), jumpWords(T)].filter(Boolean).map((w) => el("p", {}, w)));
    const up = t.side === "short" ? -1 : 1, same = near.reduce((a, l) => { const q = a.find((x) => Math.abs(x.price - l.price) < S.tick / 2); if (q) q.name += `, ${l.name[0].toLowerCase()}${l.name.slice(1)}`; else a.push({ ...l }); return a; }, [{ name: "Your entry", price: V.price }]), rows = same.sort((a, b) => b.price - a.price).map((l) => {
      if (l.name.startsWith("Your entry")) return el("tr", {}, el("td", {}, el("b", {}, l.name)), el("td", {}, el("b", {}, px(l.price))), el("td", {}, ""));
      const c = reach(V, l.price).at(-1), right = (l.price - V.price) * up > S.tick * 0.9; return el("tr", {}, el("td", {}, el("button", { type: "button", disabled: !right, title: right ? "Put the target here" : `Not on the target's side of a ${t.side}`, onclick: () => { set("target", snap(l.price, S)); keep(); onEvent("drag", { line: "level" }); pic.scrollIntoView({ block: "nearest", behavior: calm() }); } }, l.name)), el("td", {}, px(l.price)), el("td", {}, inHundred(c)));
    });
    lineBox.replaceChildren(el("h3", {}, "Lines"), el("table", { class: "gd-lines" }, el("tr", {}, el("th", {}, "Press one to aim there"), el("th", {}, "Price"), el("th", {}, "Touched")), ...rows), el("p", { class: "gd-notes" }, `Touched by ${end}, before or after your stop.`));
    if (offer?.under && !under.firstChild) { const e = offer.under(under); if (e && !under.contains(e)) under.append(e); }
  }
  /** The same numbers as rows: where most ghosts land the steps are small, and the last row is the rest of the way. */
  function writeTable() {
    const landed = [...T.outs].filter(Boolean).map(Math.abs).sort((a, b) => a - b), of = T.counts.of, busy = landed.length ? landed[Math.floor(0.95 * (landed.length - 1))] : V.len, to = busy > 0.7 * V.len ? V.len : busy, per = Math.max(1, Math.ceil(to / 8)), rows = [];
    for (let a = 0; a < V.len; ) { const b = a >= to ? V.len : Math.min(V.len, a + per), c = [0, 0]; for (const o of T.outs) if (o && Math.abs(o) > a && Math.abs(o) <= b) c[o > 0 ? 0 : 1]++; rows.push(el("tr", {}, el("td", {}, `${whenWords(V, a)} to ${whenWords(V, b)}`), el("td", {}, String(c[1])), el("td", {}, String(c[0])))); a = b; }
    const o = oddsWords(T), raw = rawMean(T); table.replaceChildren(el("table", {}, el("tr", {}, el("th", {}, "Ghosts that landed"), el("th", {}, "Stop first"), el("th", {}, "Target first")), ...rows, el("tr", {}, el("td", {}, `All ${of.toLocaleString("en-US")} ghosts, from ${plural(T.days, S.whole ? "past start" : "day")}`), el("td", {}, `${T.counts.stop} (${o.stop} in 100)`), el("td", {}, `${T.counts.target} (${o.target} in 100)`)), el("tr", {}, el("td", {}, `Neither by ${endName(V, { until: !!t.until || !!t.run })}`), el("td", {}, ""), el("td", {}, `${T.counts.neither} (${o.neither} in 100)`)), el("tr", {}, el("td", {}, "Give or take"), el("td", {}, ""), el("td", {}, `${give(T)} in 100`)), el("tr", {}, el("td", {}, "Average ghost, raw count"), el("td", {}, ""), el("td", {}, raw.words))), el("p", { class: "gd-notes" }, raw.note));
  }

  // ---- the same trade at every hour: what came on the last days of the file. It is counted again after each change of the ticket
  let H = null, stay = "", hoursKey = "", hoursJob = null, hoursAll = false, shown = [], pointed = null, pin = null, hourAway = "";
  /** A ticket that was set stays the same part of the usual day at every hour of that day, though the price moves on: so its count stays too. */
  const heldBy = (d) => [d, t.sd, t.td, t.part, t.R].join("/"), pinned = () => (pin && pin.by === heldBy(V.d) ? pin : null);
  const keyOf = (q) => [q.stop.toFixed(4), q.target.toFixed(4), q.over, q.all, ...hoursOf(S, q).slice(0, 1).map((x) => x.k + x.len)].join("/");
  function startHours() {
    if (!V || grabbed) return; hoursBox.hidden = S.whole; if (S.whole) return; const q = hourTicket(V, { ...(t.sd !== null && { stop: away(t.stop), target: away(t.target) }), part: t.part ?? undefined, R: t.R, until: t.until, over: stay === t.until, all: hoursAll }), held = pinned(); if (held) Object.assign(q, { stop: held.stop, target: held.target }); else pin = t.sd !== null || t.part !== null ? { by: heldBy(V.d), stop: q.stop, target: q.target } : null; const key = keyOf(q);
    hourDay.hidden = !S.bell; [...hourDay.children].forEach((b, i) => b.setAttribute("aria-pressed", q.all === !!i)); if (key === hoursKey) return void (H && hourMark());
    hoursKey = key; hoursJob = null; const ready = example?.hours && base === example.S && keyOf(example.hours) === key ? example.hours : null; if (ready) return void hoursDone(ready);
    hoursJob = byHour(S, q); hoursBox.dataset.old = ""; if (!H) writeHours(); wake(true);
  }
  function hoursDone(x) { hoursJob = null; H = x; delete hoursBox.dataset.old; writeHours(); if (pointed !== null) hourTip(shown[pointed] ? pointed : null); }
  /** The columns that fit: every hour, or every second or third one, always with the one you stand at. */
  function hourPlan() { const all = H ? H.times : hoursOf(S, { all: hoursAll }), w = hourPic.clientWidth - hourLabs.offsetWidth || 1100, step = [1, 2, 3, 4].find((n) => w / Math.ceil(all.length / n) >= 24) ?? 4, i = all.findIndex((x) => x.k === V.k); return step === 1 ? all : all.filter((_, j) => j % step === (i >= 0 ? i % step : (step - 1) % all.length)); }
  function writeHours() {
    const none = H && !H.times.length; for (const e of [hourAbout, hourKey, hourPic, hourFoot, hourTableBox]) e.hidden = !!none; hourMore.hidden = hourGap.hidden = true;
    if (none) { hourSay.textContent = H.few.length ? `Only ${plural(H.days, "day")} of this file could be counted at these hours. It needs 60.` : "No hour of this day has an hour left before the end you typed."; return; }
    shown = hourPlan(); const cols = [...hourCols.querySelectorAll(".gd-hc")], same = cols.length === shown.length;
    if (!same) hourCols.replaceChildren(...shown.map((_, i) => el("button", { type: "button", class: "gd-hc", tabindex: i ? -1 : 0, onclick: () => hourStand(shown[i]), onpointerenter: (e) => { if (e.pointerType === "mouse") hourTip(i); }, onfocus: (e) => { if (e.target.matches(":focus-visible")) hourTip(i); }, onblur: () => { if (pointed === i) hourTip(null); } }, el("b"), el("span", {}, ...["target", "none", "stop"].map((c) => el("i", { "data-c": c }))), el("small"), el("em"))), hourBook, hourMe);
    hourPic.style.setProperty("--n", shown.length); [...hourCols.querySelectorAll(".gd-hc")].forEach((b, i) => { const x = shown[i], o = H ? [x.target, x.neither, x.stop] : [0, 1, 0]; put(b.children[0], H ? hourSays(x, "<1").target : ""); o.forEach((h, j) => b.children[1].children[j].style.setProperty("--h", (100 * h).toFixed(2))); put(b.children[2], x.at); });
    hourBook.hidden = !H; if (!H) { hourSay.textContent = "Counting this trade at every hour on the last 250 days of this file."; hourAbout.textContent = ""; hourLabs.replaceChildren(); hourKey.replaceChildren(); return hourMark(); }
    hourFoot.lastChild.hidden = H.times.length < 2; const R = H.target / H.stop, book = 100 / (1 + R); hourBook.style.top = `calc(var(--top) + ${book.toFixed(2)}*var(--u))`;
    // the names stand beside the last column, each at its own part, and out of the way of the dashed line's
    const last = shown.at(-1), lab = (y, words, c) => el("div", { class: "gd-hlab", "data-c": c, style: `top:calc(var(--top) + ${y}px)` }, words), line = Math.max(24, 4 * book - 9), mid = 4 * 100 * (last.target + last.neither / 2) - 10, clear = Math.abs(mid - line) < 21 ? (mid >= line ? line + 21 : line - 21) : mid, text = `Textbook: ${Math.round(book)}`;
    hourLabs.replaceChildren(lab(0, "Target first", "target"), lab(line, text), shown.some((x) => x.neither >= 0.005) ? lab(clamp(clear, 46, 350), "Neither", "none") : "", lab(380, "Stop first", "stop"), lab(434, "1 in 3 got this far")); hourKey.replaceChildren(...[["target", "Target first"], ["none", "Neither"], ["stop", "Stop first"], [null, text]].map(([c, w]) => el("span", {}, el("i", { "data-c": c }), w)), el("span", {}, "Last row: how far 1 in 3 got, in R"));
    hourMore.hidden = false; hourMark(); if (hourTableBox.open) writeHourTable();
  }
  /** Where you stand: on a column, or between two. The times that would touch it make room. */
  function hourMark() {
    const cols = [...hourCols.querySelectorAll(".gd-hc")]; if (!cols.length) return; const w = hourCols.getBoundingClientRect().width / cols.length, end = shown[0].k + shown[0].len, len = t.until ? ((((end - V.k - 1) % S.M) + S.M) % S.M) + 1 : end - V.k, on = shown.findIndex((x) => x.k === V.k), i = on >= 0 ? on : shown.findIndex((x) => x.len < len) - 1, at = on >= 0 ? on : i >= 0 ? i + (shown[i].len - len) / (shown[i].len - shown[i + 1].len) : null, words = whenWords(V, 0, { day: false }), mid = at === null ? -999 : (at + 0.5) * w;
    cols.forEach((b, j) => { b.tabIndex = j === Math.max(0, on) ? 0 : -1; b.setAttribute("aria-pressed", j === on); if (H) b.setAttribute("aria-label", `${shown[j].at}: ${hourWords(shown[j]).join(" ")}`); });
    hourMe.hidden = at === null; put(hourMe, words); const half = hourMe.offsetWidth / 2, x = clamp(mid, half, Math.max(half, w * cols.length - half)); hourMe.style.transform = `translateX(${x - half}px)`; hourMe.style.setProperty("--off", `${mid - x}px`); hourPic.style.setProperty("--num", `${clamp(w * 0.56, 12, 19).toFixed(1)}px`); const wide = 36, hop = Math.max(1, Math.ceil((wide + 8) / w)), from = on >= 0 ? on % hop : 0; cols.forEach((b, j) => { b.children[2].toggleAttribute("data-off", j % hop !== from || Math.abs((j + 0.5) * w - mid) < wide + 6); put(b.children[3], H ? (w >= 36 ? reachWords(shown[j]) : ratioWords(shown[j].third)) : ""); });
    if (H) { const me = H.times.find((x) => x.k === V.k)?.at, parts = [...hoursLine(shown, me), [` ${hoursMoney(H)}`]], key = parts.flat().join("|"); if (hourSay._k !== key) { hourSay._k = key; hourSay.replaceChildren(...parts.map(([w, c]) => (c ? el("b", { "data-c": c }, w) : w))); } }
    if (H?.times.length) {
      // the stop in price belongs to the count: a new day rewrites it, and while a new ticket is counted the old one stands
      if (!hoursJob) hourAway = px(away(t.stop)); const days = hoursDays(H), about = `, ${hoursSpan(H)}, long and short at every column. ${hoursTrade(S, H, hourAway)}. ${hoursGive(H)}`; if (hourAbout.textContent !== days + about) hourAbout.replaceChildren(el("b", {}, days), about);
      const gap = T && !hoursJob ? hoursGap(V, T, H) : ""; put(hourGap, gap); hourGap.hidden = !gap; put(hourMore, `What came, not a forecast. ${reachNote} ${hoursNote(H)}`.trim());
    }
    put(hourWhere, `Press a column to stand at that hour. You stand at ${momentWords(V)}.`);
  }
  /** One hour in words: the counts, the margin, the average. */
  const hourWords = (x) => { const o = hourSays(x), n = (k) => x.counts[k].toLocaleString("en-US"); return [`Target first ${o.target} in 100, give or take ${Math.max(1, Math.round(100 * x.give.target))}.`, `${n("target")} of ${plural(x.trades, "trade")} on ${plural(x.days, "day")}.`, `Stop first ${o.stop} in 100 (${n("stop")}), neither ${o.neither} (${n("neither")}).`, `1 in 3 got ${reachWords(x)} or further before the stop.`, hourMean(x, H)]; };
  function hourTip(i) {
    pointed = i; if (i === null || !H || !shown[i]) return tipBox.removeAttribute("data-on"); const x = shown[i], [a, ...rest] = hourWords(x); tipBox.replaceChildren(el("b", {}, `Entered at ${x.at}`), el("span", {}, a), ...rest.map((w) => el("span", {}, w)));
    const r = hourCols.getBoundingClientRect(), all = hourPic.getBoundingClientRect().width, w = r.width / shown.length, tw = tipBox.offsetWidth, right = (i + 1) * w + 8, left = i * w - tw - 8; tipBox.style.transform = `translate(${right + tw <= all ? right : left >= 0 ? left : clamp((i + 0.5) * w - tw / 2, 0, all - tw)}px,${right + tw <= all || left >= 0 ? 96 : -tipBox.offsetHeight + 16}px)`; tipBox.setAttribute("data-on", "");
  }
  function hourKeys(e) { const cols = [...hourCols.querySelectorAll(".gd-hc")], i = cols.indexOf(e.target), j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: cols.length - 1 }[e.key]; if (e.key === "Escape") return hourTip(null); if (i < 0 || j === undefined) return; e.preventDefault(); const c = cols[clamp(j, 0, cols.length - 1)]; cols.forEach((b) => { b.tabIndex = b === c ? 0 : -1; }); c.focus(); }
  /** To that hour of the shown day, or of the newest day that has it, with the same trade: the same part of the day, the same end. */
  function hourStand({ k }) {
    stay = H?.over ? t.until : ""; // a view that runs over midnight stays one, also from an hour after it
    let d = V.d; const has = (d) => S.real[d * S.M + k] && (d < S.last.d || k <= S.last.k); if (!has(d)) { d = S.last.d; while (d > span()[0] && !has(d)) d--; }
    const counted = hoursJob ? pin : H; if (t.sd === null) t.part = hourTicket(V, { part: t.part ?? undefined, R: t.R }).stop; pin = d === V.d && counted ? { by: heldBy(d), stop: counted.stop, target: counted.target } : null; onEvent("moment", { by: "hour" }); stand({ d, k }); keep();
  }
  function writeHourTable() {
    if (!H?.times.length) return; const pm = (x, k) => `${hourSays(x, "<1")[k]} ±${Math.max(1, Math.round(100 * x.give[k]))}`; hourTable.replaceChildren(el("table", {}, el("tr", {}, ...["Entered at", "Target first", "Stop first", "Neither", "1 in 3 got", "Average", "Trades"].map((w) => el("th", {}, w))), ...H.times.map((x) => el("tr", {}, el("td", {}, x.k === V.k ? el("b", {}, x.at) : x.at), ...["target", "stop", "neither"].map((k) => el("td", {}, pm(x, k))), el("td", {}, reachGive(x)), el("td", {}, `${rWords(x.mean)} ±${x.give.mean.toFixed(2)}`), el("td", {}, String(x.trades))))), el("p", { class: "gd-notes" }, `In 100, with 95% margins from whole weeks. ${hoursRaw(H)}`));
  }
  const hourCard = () => hoursCardOf(S, H, { name, home, away: hourAway });
  async function saveHours(kind) { try { const s = hoursSvg(hourCard(), { theme: dark() ? "dark" : "light" }); file(kind === "svg" ? new Blob([s], { type: "image/svg+xml" }) : await toPng(s, 1200, 675), `ghost-days-hours.${kind}`); put(hourSaid, "Saved."); onEvent("card", { kind: `hours-${kind}` }); } catch { put(hourSaid, "This browser wouldn't save it. Try the other format."); } }

  // ---- the report card, a few days at a time while nothing moves
  let job = null, jobTimer = 0, check = null, checked = null, checkKey = "";
  const idle = () => !grabbed && !P.busy && !document.hidden && (!drill || !drill.busy());
  function wake(soon = false) { if (soon) { clearTimeout(jobTimer); jobTimer = 0; } if ((job || check || hoursJob) && !jobTimer) jobTimer = setTimeout(slice, soon ? 20 : 60); }
  function startGrade() { G = null; job = check = checked = null; checkKey = ""; clearTimeout(jobTimer); jobTimer = 0; if (example?.grade && base === example.S) G = example.grade; writeGrade(); if (!G) job = grading(base); startProof(); wake(); }
  /** The reader's own stop and target, tried on the last days at this clock time. A ticket nobody touched has the report card. */
  function startProof() {
    if (!V || grabbed) return; const u = V.usual * V.price, held = pinned(), own = held ? { stop: held.stop * u, target: held.target * u } : { stop: away(t.stop), target: away(t.target) }, key = t.sd === null ? "" : `${V.k}/${V.len}/${(own.stop / u).toFixed(4)}/${(own.target / u).toFixed(4)}`; if (key === checkKey) return;
    checkKey = key; checked = null; check = key ? proof(V, own) : null; writeReport(); wake();
  }
  /**
   * The engine's report card, cut into pieces: grade() on a view of the file that ends a few days earlier each time says the
   * same as one long run, because no forecast looks past its own day. summary() then adds up all the rows.
   */
  function* grading(Z) {
    const most = 250, ks = Z.whole ? [0] : gradeTimes(Z) ?? [...new Set(Array.from({ length: GRADE.starts }, (_, i) => Math.round(((i + 0.5) / (GRADE.starts + 0.5)) * (Z.M - 1))))].filter((k) => Z.M - 1 - k >= 3), rows = [], chunk = 2; let done = 0, total = 0, L = 0;
    const plan = ks.map((k) => { const len = Z.whole ? 10 : Z.M - 1 - k, over = Math.ceil((k + len + 1) / Z.M) - 1, end = Z.n - 1 - over - (Z.last.k < Z.M - 1 && !over ? 1 : 0), start = Math.max(RULES.month + RULES.minDays + over, end - most + 1); L = Math.max(L, len); total += Math.max(0, end - start + 1); return { k, over, end, start }; });
    for (const { k, over, end, start } of plan) for (let a = start; a <= end; a += chunk) { const z = Math.min(end, a + chunk - 1), n = z + over + 1; let g; for (g of grade({ ...Z, n, last: { d: n - 1, k: Z.M - 1 } }, { most: z - a + 1, at: [k], replays: 200 })); if (g) for (const r of g.rows) rows.push(r); done += z - a + 1; yield { part: done / total }; }
    yield { part: 1, g: { ...(rows.length ? summary(Z, rows, 1, 1, Math.max(5, Math.ceil((2 * L) / Z.M))) : { enough: false, days: 0, forecasts: 0 }), tf: Z.tf, bell: !!Z.bell } };
  }
  function slice() {
    jobTimer = 0; if (dead || !(job || check || hoursJob)) return; const t0 = performance.now(), quick = !grabbed && !document.hidden; let x = null;
    // the hours take some milliseconds in all, so they are counted while the ghosts still run. All else waits until nothing moves
    while (quick && hoursJob && performance.now() - t0 < (P.busy ? 4 : 7)) { const s = hoursJob.next(); if (s.done || s.value) hoursDone(s.value); }
    if (!idle()) return void (jobTimer = setTimeout(slice, quick && hoursJob ? 16 : 250));
    while (check && performance.now() - t0 < 7) { const s = check.next(); if (s.done || s.value) { check = null; checked = s.value ?? { days: 0 }; writeReport(); } }
    while (!check && job && performance.now() - t0 < 7) { const s = job.next(); if (s.done) { job = null; break; } x = s.value; if (x.g) { job = null; G = x.g; onEvent("grade", { enough: G.enough }); writeGrade(); break; } }
    if (x && !G) { part = x.part; going.hidden = false; going.firstChild.style.width = `${100 * part}%`; writeReport(); } if (job || check || hoursJob) jobTimer = setTimeout(slice, 4);
  }
  let part = 0;
  /** One line of proof under the headline: about the reader's own trade when there is one, else the report card's. A phone gets it in a few words. */
  function writeReport() {
    const own = checkKey && checked?.said !== undefined ? checked : null, both = own ? [proofLine(own, S.whole ? "" : whenWords(V, 0, { day: false })), proofShort(own)] : check ? ["Checking a stop and target like yours on the last 250 days."] : G ? [gradeLine(G), gradeShort(G)] : [`Checking the last 250 days of this file${part ? `, ${Math.round(100 * part)}% done` : ""}.`];
    const key = both.join("|"); if (report._k === key) return; report._k = key; const lead = (w) => { const i = w.indexOf(": ") + 1; return i && (own || G?.enough) ? [el("b", {}, w.slice(0, i)), w.slice(i)] : [w]; };
    report.replaceChildren(...(both[1] && both[1] !== both[0] ? [el("span", { class: "gd-long" }, ...lead(both[0])), el("span", { class: "gd-short" }, ...lead(both[1]))] : lead(both[0])));
  }
  function writeGrade() {
    missed.hidden = true; if (!G) part = 0; writeReport(); if (!G) { gradeHead.textContent = "It goes back over the file, says the odds with what was known then, and looks at what came."; gradeBody.replaceChildren(); going.hidden = true; going.firstChild.style.width = 0; return; }
    going.hidden = true;
    if (!G.enough) { gradeHead.textContent = `${gradeLine(G)} Export a longer history to see whether the odds hold on this market.`; gradeBody.replaceChildren(); return; }
    gradeHead.textContent = [countedWords(G), betterWords(G), kindWords(G)].filter(Boolean).join(" "); const m = missWords(G); missed.textContent = m; missed.hidden = !m;
    const cell = (a) => hundred(a).flatMap((v, i) => (i ? [el("span", {}, "/"), String(v)] : [String(v)])), top = (words) => el("th", {}, words);
    gradeBody.replaceChildren(el("div", {}, el("table", {}, el("tr", {}, el("th", {}, "In 100: ", ...inks([["target", "target"], [" / "], ["stop", "stop"], [" / "], ["neither", "none"]])), top("Ghosts said"), top("Came"), top("Shuffled candles said")), ...[["Quiet days", G.quiet], ["In between", G.middle], ["Busy days", G.busy], ["All", G.all]].map(([n, k]) => el("tr", {}, el("td", {}, n), el("td", {}, cell(k.said)), el("td", {}, el("b", {}, cell(k.happened))), el("td", {}, cell(k.shuffled))))), el("p", { class: "gd-notes" }, rivalWords(G))), calibration(G));
  }
  function calibration(g) {
    const W = 380, H = 262, x0 = 34, y0 = H - 38, top = Math.min(1, Math.ceil(10 * Math.max(0.3, ...g.steps.map((s) => Math.max(s.said, s.happened + s.give)))) / 10), X = (v) => x0 + (v / top) * (W - x0 - 12), Y = (v) => y0 - (v / top) * (y0 - 28), tx = (x, y, s, a = "middle") => sv("text", { x, y, "text-anchor": a, "font-size": 12, fill: "var(--soft)", "font-family": FONT }, s);
    const ticks = Array.from({ length: Math.round(top * 10) + 1 }, (_, i) => i / 10).filter((v, i) => top <= 0.5 || i % 2 === 0);
    return el("div", {}, sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Said against happened, target first: ${g.steps.map((s) => `said ${Math.round(100 * s.said)}, happened ${Math.round(100 * s.happened)}`).join("; ")}` }, ...ticks.flatMap((v) => [sv("line", { x1: x0, x2: W - 12, y1: Y(v), y2: Y(v), stroke: "var(--line)" }), tx(x0 - 8, Y(v) + 4, String(Math.round(100 * v)), "end"), tx(X(v), y0 + 16, String(Math.round(100 * v)))]), sv("line", { x1: X(0), y1: Y(0), x2: X(top), y2: Y(top), stroke: "var(--faint)", "stroke-dasharray": "4 4" }), ...g.steps.flatMap((s) => [sv("line", { x1: X(s.said), x2: X(s.said), y1: Y(Math.max(0, s.happened - s.give)), y2: Y(Math.min(top, s.happened + s.give)), stroke: "var(--target)", "stroke-width": 2, opacity: 0.6 }), sv("circle", { cx: X(s.said), cy: Y(s.happened), r: 3.6, fill: "var(--target)", stroke: "var(--bg)", "stroke-width": 1 })]), tx(W - 12, y0 + 33, "said, in 100", "end"), tx(0, 12, "came, in 100", "start")), el("p", { class: "gd-notes" }, "Target first: what it said against what came. On the dashed line it was right. The bars are 95% ranges from whole weeks."));
  }

  // ---- files
  function trouble(w, isFile = true) { err.textContent = isFile && S ? `${w} ${mine ? `Below is still your last file, ${name}.` : "Below is still the example, not your file."}` : w; err.hidden = false; if (isFile) { if (S) first.dataset.old = ""; onEvent("error", {}); } return false; }
  // whoever goes on with what is there wants to see it
  first.addEventListener("pointerdown", (e) => { if (!e.target.closest(".gd-bar")) delete first.dataset.old; });
  /** The browser's own chooser. Where it hands out the file itself and not a copy, the page can read it again in one press. */
  async function choose() {
    if (globalThis.showOpenFilePicker) try { const [f] = await showOpenFilePicker({ id: "ghost-days", types: [{ description: "Price files", accept: { "text/plain": [".csv", ".txt", ".tsv", ".prn"] } }] }); return void open(await f.getFile(), null, { from: f }); } catch (e) { if (e?.name === "AbortError") return; }
    input.click();
  }
  async function again1() { let f; try { f = await handle.getFile(); } catch { handle = null; reread.hidden = true; return void trouble("This file can't be read any more. Open it once more.", false); } open(f, name, { from: handle, twice: true }); }
  /** The newest daily bar was left out because a date can't tell whether it has closed. The reader can. */
  function countIt() { const Z = openFile(source.set, { now: Date.now(), count: true }); load(Z, name, true, null, `The bar of ${S.doubt} counts as closed now.`); }
  async function open(file, called = null, { from = null, twice = false } = {}) {
    if (!file) return false; const text = typeof file === "string"; asked++; stopLoop(); put(openBtn, "Reading"); err.hidden = true;
    try {
      await new Promise((r) => setTimeout(r, 30)); const words = text ? file : decode(new Uint8Array(await file.arrayBuffer())); if (dead) return false; const n = called ?? (text ? "Pasted prices" : marketName(file.name)), set = readPrices(words, { name: n }), still = flatFile(set); if (still) throw new GhostError(still); const Z = openFile(set, { now: Date.now() }), few = tooShort(Z, set.bars.length); if (few) throw new GhostError(few); const flat = tooFlat(moment(Z, { ...Z.last, len: lengthAt(Z, Z.last) })); if (flat) throw new GhostError(flat);
      const time = (X) => timeAfter({ S: X, ...X.last, len: 1 }, 0), v = { S: Z, ...Z.last }, same = twice && S && time(Z) === time(S); handle = from; source.set = set;
      load(Z, n, true, null, twice ? (same ? `Read again. No newer bar yet: the last one is still ${momentWords(v)}.` : `Read again. The newest bar is ${momentWords(v)}.`) : ""); onEvent("file", { bars: barWords(Z.tf), ...(twice && { again: true }) }); return true;
    } catch (e) { if (e instanceof GhostError || e instanceof PriceError) trouble(e.message); else { trouble("This file could not be read. Export the bars as CSV: time, open, high, low, close."); if (options.debug) console.error(e); } } finally { if (!dead) put(openBtn, "Open your prices"); }
    return false;
  }
  /** Take in a market. The reader's ticket stays when it is the same market as before, by its name or by its bars, or comes back when this browser knows it. No other market gets it. */
  function load(Z, called, own, start = null, first = "") {
    // a field that still holds the cursor would keep the last market's number
    const held = root.getRootNode().activeElement; if (Object.values(box).includes(held)) held.blur();
    const key = rootName(called), same = own && mine && S && !start && (key === rootName(name) || sameTape(S, Z)), old = own && !start && !same ? kept.all()[key] ?? kept.all()[called] : null, usual = { side: "long", part: null, R: 2, sd: null, td: null, until: "", most: Infinity, bars: 10, run: null };
    if (!same) Object.assign(t, usual, own && { cost: 0, costPart: null }); else { t.part = null; t.R = 2; }
    if (old && [old.cost, old.bars].every(Number.isFinite)) Object.assign(t, { side: old.side === "short" ? "short" : "long", sd: old.sd > 0 && old.td > 0 ? old.sd : null, td: old.sd > 0 && old.td > 0 ? old.td : null, cost: old.cost, until: String(old.until ?? ""), most: old.most || Infinity, bars: old.bars || 10 });
    if (start) Object.assign(t, { side: start.side ?? "long", part: start.stop ?? null, R: start.target ?? 2, sd: start.away?.stop ?? null, td: start.away?.target ?? null, until: start.until ?? "", most: start.most ?? Infinity, ...(Z.whole ? { bars: start.bars ?? 10 } : { run: (!start.until && start.bars) || null }), ...(start.cost !== undefined && { cost: start.cost, costPart: null }) });
    const moved = same && key !== rootName(name); S = base = Z; stored = false; name = called; mine = own; chosen = own ? -1 : many() ? shop : 0; V = null; H = hoursJob = pin = null; hoursKey = ""; hoursAll = false; hourTip(null); moments.hidden = mk2.hidden = own || !moments.children.length; for (const k of Object.keys(box)) box[k].removeAttribute("aria-invalid");
    const notes = S.notes.map((x) => (S.cut !== null && /left out\.$/.test(x) && /^The (newest bar|bar of)/.test(x) ? `${x} Its price so far: ${px(S.cut)}.` : x)), unsure = own && !S.whole && S.cut === null && /^the clock/.test(S.clock) && S.zone === undefined;
    about.replaceChildren([first, old ? `Your last ticket for ${key} is back.` : "", own && notes.length ? `About the file: ${notes.join(" ")}` : "", unsure ? "Times are the file's own clock, and its newest bar counts as closed." : ""].filter(Boolean).join(" ")); if (own && S.doubt && source.set) about.append(" ", el("button", { type: "button", class: "gd-link", onclick: countIt }, "It has closed, count it"), " ");
    keepWords(!!old || (same && !!kept.all()[key])); if (moved) keep();
    if (start?.hand) S = byHand(base, start.hand);
    stand(start && !start.hand ? barAt(S, start.at) ?? S.last : S.last, { run: true }); startGrade(); shelfWords();
    // a file that ended some hours or days ago: the reader most likely wants to know about now
    const age = own && !S.whole && !start ? nowOn(S, clockNow(), new Date(clockNow()).getTimezoneOffset()) - timeAfter({ S, ...S.last, len: 1 }, 0) : 0; showHand(!!S.hand || (age > 36e5 && age < 45 * DAY)); if (S.hand) put(handSay, handWords(S)); writeHow(); drill?.end(); drill = makeDrill();
  }
  function pickMoment(i) { const m = example.moments[i]; chosen = i; Object.assign(t, { side: m.side ?? "long", part: m.stop ?? null, R: m.target ?? 2, sd: null, td: null, until: "", run: null, most: Infinity }); onEvent("moment", { example: true }); stand(barAt(S, m.at) ?? S.last, { run: true }); }
  /** Open the example, or another market of it. Whoever presses again or opens a file meanwhile gets that. */
  async function startDemo(again = false, i = shop) {
    if (!shops.length) { const f = again || S ? null : await shelf.get(); if (f && !dead && !S) openKept(f); return; } const turn = ++asked, q = shops[i], wait = again && !q.got; if (wait) moments.dataset.wait = mk2.dataset.wait = "";
    let x; try { x = q.got ??= await q.load(); } catch { if (turn === asked) trouble(S ? `${q.name || "The example"} could not be opened. Press it again, or open your own prices.` : "The example could not be opened in this browser. Open your own prices.", false); return; } finally { if (turn === asked) for (const e of [moments, mk2]) delete e.dataset.wait; }
    if (dead || !x || turn !== asked || (S && !again)) return; example = x; shop = i; err.hidden = true;
    const Z = (x.S ??= openFile(x.set)); if (!q.name) { q.name = x.name.split("/")[0]; for (let j = shops.length - 1; j > 0; j--) if (shops[j].name === q.name) shops.splice(j, 1); }
    const press = (j) => () => { onEvent("moment", { example: true, market: shops[j].name }); startDemo(true, j); };
    if (many()) { moments.replaceChildren(...shops.map((m, j) => el("button", { type: "button", onclick: press(j) }, m.name))); mk2.replaceChildren(...shops.map((m, j) => el("button", { type: "button", class: "gd-link", onclick: press(j) }, m.name))); }
    else moments.replaceChildren(...(x.moments.length > 1 ? x.moments : []).map((m, j) => { const v = { S: Z, ...(barAt(Z, m.at) ?? Z.last) }; return el("button", { type: "button", onclick: () => pickMoment(j) }, momentWords(v)); }));
    if (!again && !x.own && !x.asked && !loop) { const f = await shelf.get(); if (dead || turn !== asked || S) return; if (f && openKept(f)) return; }
    handle = null; if (x.cost != null) { t.costPart = x.cost; } load(Z, x.name, !!x.own, x.moments[0]); if (loop) film();
  }
  const over = (e) => { if (![...(e.dataTransfer?.types ?? [])].includes("Files")) return; e.preventDefault(); root.classList.add("gd-drop"); }, out = (e) => { if (!root.contains(e.relatedTarget)) root.classList.remove("gd-drop"); };
  // the file itself has to be asked for during the drop; a moment later the browser no longer gives it
  const dropped = async (e) => { root.classList.remove("gd-drop"); const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); const q = await e.dataTransfer.items?.[0]?.getAsFileSystemHandle?.().catch(() => null); open(f, null, { from: q?.kind === "file" ? q : null }); };
  const pasted = (e) => { const el0 = e.target; if (el0?.closest?.("input,textarea,select") && root.contains(el0)) return; if (!root.contains(el0) && !(el0 === document.body && document.querySelector(".gd") === root)) return; const f = e.clipboardData?.files?.[0], w = e.clipboardData?.getData("text/plain") ?? ""; if (f) { e.preventDefault(); open(f); } else if (w.split("\n").length > 60) { e.preventDefault(); open(w); } };
  root.addEventListener("dragover", over); root.addEventListener("dragleave", out); root.addEventListener("drop", dropped); document.addEventListener("paste", pasted);
  const relook = () => { P.look(); drawStrip(); drawClock(); drill?.look(); }, dk = matchMedia("(prefers-color-scheme:dark)"), ro = new ResizeObserver(() => { drawStrip(); drawClock(); if (V && !S.whole) { if (shown.length !== hourPlan().length) writeHours(); else hourMark(); } }), seen = () => { if (!document.hidden) wake(); }; dk.addEventListener("change", relook); ro.observe(strip); document.addEventListener("visibilitychange", seen);

  // ---- keep it
  const cardData = () => cardOf(V, T, { side: t.side, stop: t.stop, target: t.target, name, home, grade: G, until: !!t.until || !!t.run, at: revealed ? P.at : null });
  function file(blob, called) { const a = el("a", { href: URL.createObjectURL(blob), download: called }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function toPng(svg, w, hh, k = 2) { const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, im = new Image(); im.src = url; await im.decode(); const c = el("canvas"); c.width = w * k; c.height = hh * k; c.getContext("2d").drawImage(im, 0, 0, w * k, hh * k); return new Promise((r) => c.toBlob(r, "image/png")); }
  const called = (kind) => `ghost-days-${kind}-${new Date(timeAfter(V, 0)).toISOString().slice(0, 16).replace(/[:T]/g, "-")}`;
  async function save(kind) { try { const s = cardSvg(cardData(), { theme: dark() ? "dark" : "light" }); file(kind === "svg" ? new Blob([s], { type: "image/svg+xml" }) : await toPng(s, 1200, 675), `${called(t.side)}.${kind}`); put(said, "Saved."); onEvent("card", { kind }); } catch { put(said, "This browser wouldn't save it. Try the other format."); } }
  async function copy() { const w = shareWords(V, T, { side: t.side === "short" ? "Short" : "Long", stop: t.stop, target: t.target, name }); try { await navigator.clipboard.writeText(w); put(said, "Copied."); } catch { const a = el("textarea", { class: "gd-sr" }); a.value = w; root.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* no clipboard here */ } a.remove(); put(said, ok ? "Copied." : w); } onEvent("card", { kind: "words" }); }

  // ---- beat the ghosts
  let drill = null;
  const DRAWS = 4000, random = options.random ?? Math.random;
  /** Ten random past days, date and market hidden. Luck plays the same tickets 4,000 times, from the ghosts' own results. */
  function makeDrill() {
    let phase = "idle", D = null, DT = null, D2 = null, Q = null, side0 = null, round = [], all = [], used = new Set(), draws = new Float64Array(DRAWS), total = 0, ghosts = 0, fees = 0, blur = 0, taken = 0, spread = 0, gone = false, edited = false;
    /** The tickets of the drill: the reader's own stop and target, in price, when they have typed or dragged them, else parts of a usual day. */
    const yours = () => (t.sd !== null ? { price: true, stop: t.sd, target: t.td } : { price: false, part: S.whole ? 1 : 0.2, R: 2 }); let own = yours();
    const word = el("p", { class: "gd-tell", "aria-live": "polite" }), host = el("div", { class: "gd-dpic", hidden: true }), days = el("div", { class: "gd-days", hidden: true, role: "group", "aria-label": "Your days" }), keys = el("div", { class: "gd-row" }), sum = el("div", { hidden: true }), fields = el("div", { class: "gd-row gd-set" });
    const key = (k) => el("kbd", {}, k), act = (words, k, f, cls = "") => btn([words, k ? key(k) : null], cls, f), small = (label, k, from, to) => { const i = el("input", { class: "gd-num", type: "text", inputmode: "decimal", value: own[k], onchange: () => { const v = Number(i.value.replace(",", ".")); if (v >= from && v <= to) { own[k] = v; edited = true; if (phase === "ask") lay2(); } else i.value = own[k]; } }); return el("label", {}, label, i); };
    const writeFields = () => { const top = S.C[S.last.d * S.M + S.last.k]; fields.replaceChildren(...(own.price ? [small("Stop distance", "stop", S.tick, Math.exp(top)), small("Target distance", "target", S.tick, 9 * Math.exp(top))] : [small(`Stop, part of a usual ${S.tf > 1440 ? "bar" : "day"}`, "part", 0.02, 2), small("Target, R", "R", 0.2, 20)])); }; writeFields();
    const area = el("div", { class: "gd-drill", tabindex: 0, role: "group", "aria-label": "Beat the ghosts. L is long, S is short, P is pass, Enter goes on.", onkeydown: (e) => { if (e.target.closest("input") || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), f = phase === "ask" && { l: "long", s: "short", p: "pass" }[k]; if (f) { e.preventDefault(); choose(f); } else if (e.key === "Enter" && e.target === area && phase !== "run" && phase !== "ask") { e.preventDefault(); onward(); } } });
    area.append(word, sum, el("div", { class: "gd-row gd-dbtns" }, keys, fields), host, days);
    drillBox.replaceChildren(el("h2", {}, "Beat the ghosts"), el("p", {}, `Ten random past ${S.whole ? "closes" : "days"} from this file, date and market hidden, prices in percent from the entry${S.bell ? ", all in the day session" : ""}. Go long, short or pass, then ${S.whole ? `the next ${plural(t.bars, "bar")} run` : "the day runs"}. The ghosts take the same tickets.`), area);
    const buttons = (...b) => { area.dataset.phase = phase; const had = keys.contains(document.activeElement); keys.replaceChildren(...b); keys.classList.toggle("gd-side3", phase === "ask"); if (had) area.focus({ preventScroll: true }); };
    const costOf = () => (t.costPart !== null ? t.costPart * D.price : t.cost), dist = () => { const s = Math.min(D.price * 0.5, Math.max(2 * S.tick, own.price ? own.stop : own.part * D.usual * D.price)); return { stop: s, target: Math.min(own.price ? own.target : s * own.R, D.price * 0.95) }; };
    const prices = (s) => { const { stop, target } = dist(), u = s === "short" ? -1 : 1; return { stop: D.price - u * stop, target: D.price + u * target }; };
    const strips = () => { days.replaceChildren(...Array.from({ length: 10 }, (_, i) => { const q = round[i], v = q?.r; return q ? el("button", { type: "button", "data-r": v === null ? "pass" : v > 0 ? "up" : "down", title: `${momentWords(q.V)}. Open it in the picture above.`, "aria-label": `Day ${i + 1}, ${momentWords(q.V)}, ${v === null ? "passed" : rWords(v)}. Open it in the picture above.`, onclick: () => visit(q) }, v === null ? "pass" : rWords(v)) : el("i", { "data-now": i === round.length && phase !== "end" }); })); };
    /** A day that was played, in the main picture, with the ticket it was played with. */
    function visit(q) { Object.assign(t, { side: q.side ?? t.side, sd: tidy(q.stop, S.digits), td: tidy(q.target, S.digits) }); if (stand({ d: q.V.d, k: q.V.k })) { onEvent("moment", { by: "drill" }); first.scrollIntoView({ block: "start", behavior: calm() }); } }
    /** What a trader knows at that minute: where yesterday and the night stand from here. */
    const RAILS = /^(Yesterday's|Last session's|Overnight) (high|low)$/;
    function around(V) {
      const at = Object.fromEntries(linesNow(V).filter((l) => RAILS.test(l.name)).map((l) => { const p = (100 * (l.price - V.price)) / V.price; return [l.name.replace("Last session's", "Yesterday's"), `${p < -0.004 ? "−" : p > 0.004 ? "+" : ""}${Math.abs(p).toFixed(2)}%`]; })), pair = (a) => (at[`${a} high`] ? `${a} high ${at[`${a} high`]}, low ${at[`${a} low`]}.` : "");
      return [pair("Yesterday's"), pair("Overnight")].filter(Boolean).join(" ");
    }
    // futures: from a quarter of an hour after the bell to four and a half hours after it, when people trade
    const bar0 = S.bell + Math.max(1, Math.round(15 / S.tf)) - 1, bar1 = Math.max(bar0, S.bell + Math.round(270 / S.tf) - 1);
    function find() {
      const [a, b] = span(); for (let n = 0; n < 300; n++) { const d = a + Math.floor(random() * (b - a + 1)); if (used.has(d)) continue; const k = S.whole ? 0 : S.bell ? bar0 + Math.floor(random() * (bar1 - bar0 + 1)) : Math.floor((0.2 + 0.45 * random()) * S.M); if (!S.whole && !S.real[d * S.M + k]) continue; const len = lengthAt(S, { d, k }, { until: t.until, bars: S.whole ? t.bars : null }); if (len < 3) continue; let v; try { v = moment(S, { d, k, len, most: t.most }); } catch { continue; } const x = race(v, { side: "long", stop: v.price * 0.9, target: v.price * 9 }); if (!x.whole && x.end === "neither") continue; used.add(d); return v; } return null;
    }
    let rails2 = [];
    function lay2() { const z = prices("long"); DT = odds(D, { side: "long", ...dist(), cost: costOf() }); Q.show({ V: D, T: DT, side: "long", ...z, blind: true, levels: rails2 }); }
    function begin() {
      D = find(); if (!D) { phase = "idle"; word.textContent = "This file has too few whole days left for the drill. Open a longer one."; buttons(); return; } phase = "ask"; rails2 = linesNow(D).filter((l) => RAILS.test(l.name)); host.hidden = days.hidden = false; sum.hidden = true; Q ??= picture(host, { percent: true, quiet: true, still: true, rail: false, note: false, on: { end(w) { if (w === "reveal" && phase === "run") settle(); } } }); Q.reveal(false, 0); lay2(); strips();
      word.replaceChildren(`Day ${all.length + 1}. Long, short or pass? `, el("span", {}, around(D))); buttons(act("Long", "L", () => choose("long")), act("Short", "S", () => choose("short")), act("Pass", "P", () => choose("pass")));
      const r = area.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) area.scrollIntoView({ block: r.height > innerHeight ? "start" : "nearest", behavior: calm() });
    }
    function choose(s) {
      if (phase !== "ask") return; phase = "run"; side0 = s; buttons(); if (s !== "pass") { const d = dist(), z = prices(s); DT = odds(D, { side: s, ...d, cost: costOf() }); D2 = race(D, { side: s, ...d }); Q.show({ V: D, T: DT, side: s, ...z, blind: false, levels: rails2 }); word.textContent = `${s === "long" ? "Long" : "Short"}. ${S.whole ? "The bars run." : "The day runs."}`; } else { D2 = null; word.textContent = `Passed. ${S.whole ? "The bars run" : "The day runs"} without you.`; } Q.reveal(true, s === "pass" ? 900 : 1700); const day = D; setTimeout(() => { if (phase === "run" && D === day && !gone) settle(); }, 6000); // a picture that can't draw must not hold the drill
    }
    function settle() {
      let v = null; const { stop, target } = dist(); if (side0 !== "pass") { const w = DT.worth, n = w.length, c = DT.costR; v = D2.r - c; let q = 0; for (const x of w) q += (x - c - DT.mean) ** 2; spread += q / n; for (let i = 0; i < DRAWS; i++) draws[i] += w[Math.floor(random() * n)] - c; total += v; ghosts += DT.mean; fees += c; blur += DT.meanGive ** 2; taken++; }
      round.push({ r: v, V: { S, d: D.d, k: D.k, len: D.len }, side: side0 === "pass" ? null : side0, stop, target }); all.push(v); phase = "seen"; strips(); const date = el("b", {}, `${momentWords(D)}. `); word.replaceChildren(...(v === null ? ["You passed. ", el("span", {}, "It was "), date] : [`${rWords(v)}. `, el("span", {}, `${D2.end === "neither" ? "Neither line came by the end." : `Your ${D2.end} came first, after ${lastsWords(D2.bar, S)}.`} ${didWords(DT, D2.end)} `, el("span", { class: "gd-long" }, "It was ")), date]));
      buttons(act(round.length >= 10 ? "See the result" : "Next day", "Enter", onward, "gd-main"));
    }
    /** What the ten say, and what they can't. */
    function told() {
      if (!taken) return { luck: 1, words: "You passed on every day. Nothing to compare.", more: "" }; let as = 0; for (const x of draws) if (x >= total - 1e-9) as++; const luck = as / DRAWS, sd = Math.sqrt(spread / taken), edge = (total - ghosts) / taken, e = edge > 0.05 ? edge : 0.2, need = Math.ceil(((1.645 + 0.842) * sd / e) ** 2);
      return { luck, need, words: `Luck does as well ${luck > 0 && luck < 0.01 ? "less than once" : Math.round(100 * luck) === 1 ? "once" : `${Math.round(100 * luck)} times`} in 100 with the same tickets.`, more: `${plural(taken, "trade")} can't show skill unless it is huge. ${edge > 0.05 ? `If you really are ${e.toFixed(2)}R a trade better than the ghosts, it takes` : "Someone who is 0.20R a trade better than the ghosts needs"} about ${need.toLocaleString("en-US")} trades to show it.` };
    }
    /** What luck made on the same tickets. As everywhere on the page: a loss beyond its margin, else its costs, and never a plus. */
    const luckSum = () => { const n = taken || 1; return loses(ghosts / n, Math.sqrt(blur) / n) ? [rWords(ghosts), "on the same tickets"] : fees >= 0.005 ? [rWords(-fees), "the costs of the same tickets"] : ["About even", "on the same tickets"]; };
    function finish() {
      phase = "end"; strips(); host.hidden = true; const z = told(), hit = Math.round(100 * z.luck); word.replaceChildren(`${plural(all.length, "day")} done. `, el("span", {}, "Press a day to open it in the picture above.")); sum.hidden = false;
      sum.replaceChildren(el("div", { class: "gd-sum" }, ...[["You", rWords(total), t.costPart || t.cost ? "after costs" : "before costs"], ["The average ghost", ...luckSum()], ["Luck does as well", taken ? (z.luck > 0 && z.luck < 0.01 ? "<1" : String(hit)) : "100", hit === 1 || (z.luck > 0 && z.luck < 0.01) ? "time in 100" : "times in 100"]].map(([a, b, c]) => el("div", {}, el("h3", {}, a), el("div", { class: "gd-big" }, b, " ", el("small", {}, c))))), el("p", {}, z.more));
      buttons(act("Ten more", "Enter", onward, "gd-main"), act("Save the result (PNG)", null, () => saveDrill("png")), act("SVG", null, () => saveDrill("svg")), act("Start over", null, () => { drill.end(); drill = makeDrill(); onEvent("moment", { drill: true }); })); onEvent("drill-end", { days: all.length });
    }
    const card2 = () => { const z = told(); return drillSvg({ results: all, total, ghosts, luck: luckSum(), taken, home, cost: t.costPart || t.cost, words: z.words, more: z.more }, { theme: dark() ? "dark" : "light" }); };
    async function saveDrill(kind) { try { const s = card2(); file(kind === "svg" ? new Blob([s], { type: "image/svg+xml" }) : await toPng(s, 1200, 675), `ghost-days-drill.${kind}`); onEvent("card", { kind: `drill-${kind}` }); } catch { word.textContent = "This browser wouldn't save it. Try the other format."; } }
    function onward() { if (phase === "seen" && round.length >= 10) return finish(); if (phase === "end" || phase === "idle") { if (phase === "idle") onEvent("drill", {}); round = []; if (!edited) { own = yours(); writeFields(); } } begin(); }
    word.textContent = "Ten days, about two minutes."; buttons(act("Start", "Enter", onward, "gd-main"));
    return { sync() { if (phase === "idle" && !edited) { own = yours(); writeFields(); } }, end() { gone = true; phase = "idle"; Q?.destroy(); Q = null; }, look: () => Q?.look(), busy: () => !gone && phase === "run", choose, onward, card: card2, get state() { return { phase, V: D, T: DT, at: D2, stop: D ? dist().stop : 0, target: D ? dist().target : 0, round: round.map((q) => q.r), all: [...all], total, ghosts, taken, draws, picture: Q, told: told() }; } };
  }

  // ---- the six seconds: run, drag, reveal
  const wait = (ms) => new Promise((r) => { looping = setTimeout(r, ms); }), stopLoop = () => { clearTimeout(looping); looping = 0; filming = false; };
  let filming = false;
  async function film() {
    filming = true; for (let i = 0; i < 300 && !G && filming && !dead; i++) await wait(150); const glide = (k, from, to, ms) => new Promise((r) => { let t0 = 0; const f = (n) => { if (!filming || dead) return; t0 ||= n; const u = clamp((n - t0) / ms, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; set(k, snap(from + (to - from) * e, S)); if (u < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
    while (filming && !dead) { P.reveal(false, 0); revealed = false; words(); P.run(2300); await wait(2450); if (!filming) break; const a = t.target, far = snap(V.price + (a - V.price) * 0.5, S); grabbed = 1; P.light("target"); await glide("target", a, far, 700); await glide("target", far, a, 600); P.light(null); grabbed = 0; await wait(150); if (!filming) break; P.reveal(true, 1250); await wait(2100); }
  }

  startDemo();
  return {
    destroy() { dead = true; stopLoop(); clearTimeout(jobTimer); clearTimeout(tellTimer); job = null; P.destroy(); drill?.end(); ro.disconnect(); dk.removeEventListener("change", relook); document.removeEventListener("visibilitychange", seen); document.removeEventListener("paste", pasted); root.removeEventListener("dragover", over); root.removeEventListener("dragleave", out); root.removeEventListener("drop", dropped); root.classList.remove("gd", "gd-drop"); if (theme || root.dataset.theme) delete root.dataset.theme; root.replaceChildren(); },
    /** What stands on the page: the engine's V, T and report card, and the trade. */
    get: () => ({ S, V, T, today: S?.hand ?? null, kept: stored, grade: G, hours: hoursJob ? null : H, hoursCard: H?.times.length ? hourCard() : null, name, mine, side: t.side, stop: t.stop, target: t.target, cost: V ? costNow() : 0, until: t.until, most: t.most, revealed, at: V && { d: V.d, k: V.k }, picture: P, drill }),
    /** Change it: { side, stop, target (prices), cost, until ("15:55"), most (days), today ({ price, high, low, clock }: typed by hand), at ("2026-12-18 10:15" on the page's clock, the same with a Z for UTC, or { d, k }) }. */
    set(c = {}) { if (!V) return false; if (c.most !== undefined) t.most = c.most || Infinity; if (c.until !== undefined) { t.until = c.until ?? ""; t.run = null; } if (c.today && !today(c.today)) return false; if (c.at !== undefined) stand((typeof c.at === "string" || typeof c.at === "number" ? barAt(S, c.at) : c.at) ?? S.last); else if (c.most !== undefined || c.until !== undefined) again(); if (c.side && c.side !== t.side) turn(c.side); if (c.cost !== undefined) { t.cost = c.cost; t.costPart = null; } for (const k of ["stop", "target"]) if (c[k] !== undefined) { t[k] = snap(c[k], S); hold(); } ask(); return true; },
    open: (file, called) => open(file, called), run: (ms) => P.run(ms), reveal,
  };
}
