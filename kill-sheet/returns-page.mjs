// The Kill Sheet page for daily returns and equity curves: months in the place of trades, and a second file for the prices.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// app.mjs draws the page and hands over its own helpers. This module fills the part under the headline when the file that
// was opened holds a curve. Nothing here is shown, and no box for prices, as long as the file is a list of trades.
import { luckyMean, noEdge, sizeFor, vitals } from "./kill-sheet.mjs";
import { readBytes } from "./reader.mjs";
import { CURVELESS, asPrices, curveCard, curveExpect, curveFall, curveJudged, curveKills, curveLine, curveMarket, curveNet, curveNow, curveRates, curveRule, curveShare, curveSheet, curveSlow, curveVersions, curveWhy } from "./returns.mjs";
import { chanceWords, day, moneyWords, paceWords, plural, shareWords, stampOf, versionsWords, whole } from "./words.mjs";

/** `kit` is what app.mjs lends: its element makers, its share row, the headline it writes and the line a screen reader hears. */
export function curvePage({ el, svg, path, picker, button, share, head, say, clear, home, privacy, root, onEvent }) {
  let curve = null, prices = null, base = null, name = "", asked = { tries: 1, ideas: 1 }, counted = false, most = null, line = null, later = 0, reads = 0, lucky = [], heard = "";
  const word = el("b"), why = el("span"), state = el("div", { class: "ks-state" }, word, why), chart = svg("svg", { role: "img" }), key = el("div", { class: "ks-key ks-grows" }), stage = el("div", { class: "ks-stage" }, state, chart, key);
  const panel = el("div", { class: "ks-knobs" }), kills = el("div", { class: "ks-kills", style: "grid-template-columns:repeat(auto-fit,minmax(150px,1fr))" }), todo = el("p", { class: "ks-todo" }), panels = el("div", { class: "ks-panels" }), more = el("div");
  const input = picker("The prices of the market it traded", (f) => read(f)), left = el("div", { class: "ks-left" }, stage);
  const box = el("div", { hidden: true }, el("div", { class: "ks-grid" }, left, panel), kills, todo, panels, more, input);
  const seen = new ResizeObserver(() => { if (base) { root.style.setProperty("--pin", `${stage.offsetHeight}px`); draw(); } }); seen.observe(stage);
  const minus = (words) => words.replace(/−(?=\S)/g, "−\u2060"), sheetNow = (l = null) => curveJudged(base, { ...asked, line: l });

  async function read(f) {
    if (!f) return;
    const first = ++reads, out = panel.querySelector("[data-prices]"); out.querySelector(".ks-err")?.remove();
    try {
      const q = await readBytes(new Uint8Array(await f.arrayBuffer()), asPrices); if (first !== reads || !curve) return;
      const was = prices, here = panel.contains(document.activeElement); prices = { ...q, file: f.name };
      try { build(); } catch (e) { prices = was; throw e; }
      clear(); if (here) panel.querySelector("[data-prices] button").focus({ preventScroll: true }); // the button that was pressed is drawn anew
      say(heard); onEvent("prices", { state: vitals(base, asked).state });
    } catch (e) { if (first === reads) out.append(el("p", { class: "ks-err", role: "alert" }, e.message)); onEvent("error", {}); }
  }

  function open(q, about = {}) {
    const was = [curve, prices, name, asked, counted, most];
    curve = q; prices = about.prices ?? null; name = about.name ?? ""; asked = { tries: about.tries ?? 1, ideas: about.ideas ?? 1 }; counted = about.tries != null; most = about.most ?? null; reads++;
    try { build(); } catch (e) { [curve, prices, name, asked, counted, most] = was; if (curve) build(); throw e; } // the file before stays on the page
    box.hidden = false; left.append(share);
    const s = base, span = `${day(s.first)} to ${day(s.last)}`;
    head(` · ${name}${name ? " · " : ""}${plural(s.trades, "month")}, ${span}`, s.alive ? `${plural(s.trades, "month")}. ${whole((100 * s.wins) / s.trades)}% ended up. ${curveNet(s)}.` : `${plural(s.trades, "month")}, ${curveNet(s)}. Dead on arrival.`,
      `This file holds ${s.source === "equity" ? "an equity curve" : "returns"}, not a list of trades. A ${s.every === "month" ? "month" : `${s.every} is not a trade, so the sheet counts in months`}${s.every === "month" ? " is the unit here" : ""}.`);
  }
  function close() { if (!curve) return; clearTimeout(later); delete box.dataset.waits; curve = base = null; reads++; box.hidden = true; }
  /** The sheet for the file and the prices as they are now. */
  function build() {
    base = curveSheet(curve, { ...(prices ? { prices } : {}), ...asked, line: null }); line = undefined; lucky = [];
    if (base.luck.p !== null) for (let i = 0; i < 200; i++) lucky.push(noEdge(base.x, 77 + i));
    lucky.sort((a, b) => a.at(-1) - b.at(-1));
    knobs(); draw(); settle();
  }

  function knobs() {
    const s = base, q = s.prices, TOP = 1000, of = (n) => 250 * Math.log10(Math.max(1, n));
    const file = el("div", { class: "ks-knob", "data-prices": true }, el("p", { style: "font-weight:650;font-size:15px;color:var(--ink)" }, "The market it traded"),
      el("p", { style: "margin:6px 0 10px" }, q ? `${prices ? prices.file ?? "The price file" : "In the same file"}, column ${q.column}. The market ${q.move > 0 ? "rose" : "fell"} ${whole(Math.abs(100 * q.move))}% in that time${q.splits ? ", with what looks like a split taken out" : ""}.` : "A strategy that holds a rising market looks good without any skill. With the market's prices, a date and a close in each row, the sheet takes that out. Without them it can't say ALIVE."),
      button(q ? "Change the prices" : "Add its prices", q ? "" : "ks-main", () => input.click()));
    if (!s.alive) return panel.replaceChildren(file);
    if (!s.tries) return panel.replaceChildren(file);
    const field = el("input", { type: "number", class: "ks-num", id: "ks-months-tries", min: 1, step: 1, inputmode: "numeric", value: asked.tries, "aria-label": "Versions tried" }), ideas = el("input", { type: "number", class: "ks-num", id: "ks-months-ideas", min: 1, step: 1, inputmode: "numeric", value: asked.ideas, "aria-label": "Different ideas among them" }), range = el("input", { type: "range", id: "ks-months-range", min: 0, max: TOP, step: 1, value: of(asked.tries), "aria-label": "Versions tried", "aria-valuetext": asked.tries.toLocaleString("en-US") });
    const only = counted ? null : button("It was my only version", "", () => { counted = true; only.remove(); draw(); settle(true); field.focus(); }); if (only) only.style.marginBottom = "10px";
    const set = (to, from) => { asked = { ...asked, ...to }; counted = true; only?.remove(); if (from !== field) field.value = asked.tries; if (from !== range) range.value = of(asked.tries); range.setAttribute("aria-valuetext", asked.tries.toLocaleString("en-US")); draw(); settle(true); };
    const typed = (i, id) => { i.addEventListener("input", () => { const v = Math.round(Number(i.value)); if (v >= 1 && v <= 1e6) set({ [id]: v }, i); }); i.addEventListener("blur", () => { i.value = asked[id]; }); };
    typed(field, "tries"); typed(ideas, "ideas");
    range.addEventListener("input", () => set({ tries: Math.round(10 ** (Number(range.value) / 250)) }, range)); range.addEventListener("change", () => onEvent("drag", { knob: "tries" }));
    range.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); set({ tries: Math.max(1, asked.tries + d * Math.max(1, Math.round(asked.tries * 0.05))) }, null); });
    panel.replaceChildren(file, el("div", { class: "ks-knob" }, el("label", { for: "ks-months-tries" }, "How many versions did you try?", field), el("div", { class: "ks-track", style: "padding-bottom:6px" }, range), el("label", { class: "ks-ideas" }, "How many different ideas were they?", ideas), only,
      el("p", {}, "Count every run, also the ones you threw away. A new number in the same rule is a setting. Another market, filter or reason to enter is another idea.")));
  }

  /** What a month should still make after the search, as the page says it. Null when nothing is left. */
  function hope(s, v) {
    if (v.test.p === null || v.state === "dead" || s.luck.mean <= 0) return null;
    const t = v.test, real = Math.expm1, left = t.mean - (v.count > 1 ? luckyMean(t, v.count) : 0);
    return left > 0 ? curveExpect(s, { pace: real(left), was: real(t.mean), give: real((t.sd * Math.sqrt((1 + t.rho) / (1 - t.rho))) / Math.sqrt(s.trades)) }) : null;
  }
  /** The stamp and its reason as one text. It is taken as they are written, in English: a moment later they can stand there in Chinese. */
  const spoken = () => `${word.textContent.slice(2)}. ${[...why.childNodes].map((n) => n.textContent.trim()).filter(Boolean).join(" ")}`.replaceAll("\u2060", "");

  function draw() {
    const s = sheetNow(), { v, ask, own } = stampOf(s, { counted }), tone = ask ? "doubt" : v.state, expect = hope(s, v);
    state.dataset.s = stage.dataset.s = tone; word.textContent = `${{ alive: "●", doubt: "▲", dead: "✕" }[tone]} ${own}`;
    if (ask) why.replaceChildren(el("strong", {}, "How many versions did you try?"), `If this was the only one: ${curveWhy(s, v).replace(/^L/, "l")}`);
    else why.replaceChildren(minus(curveWhy(s, v, asked)), " ", ...(expect ? [el("strong", {}, minus(expect))] : []));
    heard = spoken();

    const W = Math.max(280, chart.clientWidth || 0), small = W < 560, H = small ? 210 : 400, L = 4, R = small ? 62 : 74, T = 12, B = 24, n = s.trades, run = (x) => { let g = 0; return Float64Array.from(x, (q) => 100 * Math.expm1((g += q))); };
    const mine = run(s.x), held = s.prices && s.strict.by !== "another" && !s.prices.same ? run(Float64Array.from(s.prices.months, (r) => Math.log1p(r))) : null; let luck = null;
    if (s.luck.p !== null && lucky.length) { const end = luckyMean(s.luck, v.count) * n, one = lucky.find((l) => l.at(-1) >= end) ?? lucky.at(-1), lift = (end - one.at(-1)) / n; luck = run(one.map((q, i) => (i ? q - one[i - 1] : q) + lift)); }
    let lo = 0, hi = 0; for (const a of [mine, held, luck]) if (a) for (const q of a) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    const pad = (hi - lo || 1) * 0.06; hi += pad; lo -= pad;
    const X = (i) => L + (i / n) * (W - L - R), Y = (q) => T + ((hi - q) / (hi - lo)) * (H - T - B), text = (x, y, words, fill = "var(--soft)", rest = {}) => { const t = svg("text", { x, y, fill, "font-size": small ? 12 : 13, ...rest }); t.textContent = words; return t; };
    const stroke = (a, colour, width) => svg("path", { d: path(a, X, Y, W - L - R), fill: "none", stroke: colour, "stroke-width": width, "stroke-linejoin": "round" });
    const ends = [[mine, "var(--ink)", 700], held && [held, "var(--soft)", 400], luck && [luck, "var(--soft)", 400]].filter(Boolean).map(([a, fill, weight]) => ({ y: Math.min(H - B, Math.max(T + 6, Y(a.at(-1)))) + 4, words: moneyWords(Math.abs(a.at(-1)) < 0.05 ? 0 : a.at(-1), "%", true, true), fill, weight })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 15); // three names never stand on one another
    const over = Math.max(0, (ends.at(-1)?.y ?? 0) - (H - B + 4)); for (let i = ends.length - 1, top = H; i >= 0; i--) { ends[i].y = Math.min(ends[i].y - (i === ends.length - 1 ? over : 0), top - 15); top = ends[i].y; }
    chart.setAttribute("viewBox", `0 0 ${W} ${H}`); chart.setAttribute("aria-label", `The account at the end of each of ${plural(n, "month")}: ${curveNet(s)}${held ? `. Its market: ${moneyWords(held.at(-1), "%", true)}` : ""}. ${heard}`);
    chart.replaceChildren(svg("line", { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: "var(--line)", "stroke-width": 1 }), ...(held ? [stroke(held, "var(--ghost)", 1.5)] : []), ...(luck ? [stroke(luck, "var(--luck)", 2)] : []), stroke(mine, "var(--you)", 2.5),
      text(L, H - 6, day(s.first)), text(W - R, H - 6, day(s.last), "var(--soft)", { "text-anchor": "end" }), ...ends.map((e) => text(W - R + 6, e.y, e.words, e.fill, { "font-weight": e.weight })));
    const mark = (colour, words) => el("span", {}, el("i", { style: `background:${colour}` }), words);
    key.replaceChildren(mark("var(--you)", "This backtest, at each month's end"), held ? mark("var(--ghost)", "Its market") : "", luck ? mark("var(--luck)", asked.tries === 1 ? "One strategy with no edge" : small ? `The best of ${asked.tries.toLocaleString("en-US")} with no edge` : `The usual best of ${versionsWords(asked.tries, asked.ideas)} with no edge`) : "");
  }

  /** What takes a moment follows when the dragging pauses: the kill line, the numbers and the spoken state. Until then the box says that it waits, for the tests. */
  function settle(speak = false) { clearTimeout(later); box.dataset.waits = "1"; later = setTimeout(() => { delete box.dataset.waits; if (!base) return; line = curveSheet(curve, { ...(prices ? { prices } : {}), ...asked }).line; write(); if (speak) say(heard); }, 120); }
  function write() {
    const s = sheetNow(line), v = vitals(s, asked), typing = document.activeElement?.id === "ks-months-most", folds = () => [...box.querySelectorAll("details")].reverse(), opened = folds().map((d) => d.open); // counted from the end: a sheet without a kill line has one less
    kills.replaceChildren(...(s.alive ? curveKills(s) : []).map(([n, words]) => el("div", { class: "ks-kill" }, el("b", {}, n), el("span", {}, words))));
    todo.replaceChildren(el("b", {}, "What now? "), !counted && v.state === "alive" ? "First count your versions: every setting you looked at, also the ones you threw away. Without that number there is no verdict." : curveNow(v, s.every));
    const list = [], q = s.prices, own = q && !q.same && ["market", "still", "split", "clean"].includes(s.strict.by), apart = own && q.taken > 0.03 * Math.abs(s.net / 100 / s.trades);
    if (line) {
      const rows = [["The backtest's worst fall, between month ends", s.drawdown.backtest, "var(--you)"], [`Usual worst fall of the next ${plural(s.trades, "month")}, while it still works`, line.usual, "var(--ghost)"], ["The kill line", line.line, "var(--dead)"]], max = Math.max(...rows.map((r) => r[1]));
      list.push(el("div", { class: "ks-panel" }, el("h2", {}, `When to switch it off: after a fall of ${shareWords(line.line)}`), el("p", {}, el("b", { style: "color:var(--ink)" }, curveRates(s, line))),
        ...rows.map(([words, w, c]) => el("div", { class: "ks-bar" }, words, el("div", {}, el("i", { style: `background:${c};width:${((w / max) * 72).toFixed(1)}%` }), shareWords(w)))), sizer(s),
        el("details", {}, el("summary", {}, "More about this line"), el("p", {}, `The rule: ${curveRule(s, line)}. So ${curveSlow(s, line)}.`), el("p", {}, `Look when a month has ended, because it was drawn on month ends. ${curveFall(s)}`))));
    } else if (s.alive) list.push(el("div", { class: "ks-panel" }, el("h2", {}, "When to switch it off"), el("p", {}, curveLine(s, null))));
    if (q && s.alive) list.push(el("div", { class: "ks-panel" }, el("h2", {}, "What the market did, and what is left"), ...[curveMarket(s) && `${curveMarket(s)}.`, apart ? `Another ${paceWords(s, q.taken)} a month came in ${q.every}s in which the market stood still. A strategy that ${q.every === "day" ? "only gets in and out of this market" : `holds or sells this market for a whole ${q.every}`} makes nothing then, so that comes off too.` : null, own ? `Without ${apart ? "both" : "it"}, ${paceWords(s, q.left)} is left in an average month. ${q.short ? "That can't be tested." : `As the only version, luck leaves that much ${chanceWords(q.p)}. It has to pass by months and by ${q.every}s, and this is the harder one.`}` : null, `How much of the market it held is measured on this same file, in stretches of 20 ${q.every}s. The prices explain ${whole(100 * q.fit)}% of what it did.`].filter(Boolean).map((w) => el("p", { style: "margin-top:8px" }, minus(w)))));
    panels.replaceChildren(...list); if (typing) panels.querySelector("#ks-months-most")?.focus();
    const t = s.tries, p = (x) => (x === null ? "not tested" : `p = ${x < 0.0001 ? x.toExponential(1) : x.toFixed(4)}`);
    const rows = [["Net result", curveNet(s)], ["Months, up, down", `${s.trades}, ${s.wins}, ${s.losses}`], s.busy < s.trades ? ["Months with a result", `${s.busy}`] : null, ["Rows in the file", `${s.rows.toLocaleString("en-US")}, one a ${s.every}`], ["Luck does this well, one version", p(s.luck.p)], own ? [`Luck, with the market's move${q.taken ? " and what came in without it" : ""} taken out`, p(q.p)] : null, q ? ["Moves like this much of the market", q.beta.toFixed(2)] : null, q && q.every !== "month" && q.still > 0 ? ["Made while the market stood still, a month", paceWords(s, q.still)] : null, q && q.every === "day" ? ["Holds after a loss, against after a gain", `${q.adds.toFixed(2)} times`] : null, q ? ["Share of its moves that the prices explain", `${whole(100 * q.fit)}%`] : null, t ? ["Until luck usually does as well", curveVersions(t).replace(/, and luck.*/, "")] : null,
      s.need ? ["Months an edge this size needs to show itself", s.need.toLocaleString("en-US")] : null, ["Worst fall, between month ends", `${(100 * s.drawdown.backtest).toFixed(1)}%`], s.every !== "month" ? [`Worst fall, from ${s.every} to ${s.every}`, `${(100 * s.daily).toFixed(1)}%`] : null, line ? ["What a month should still make, give or take", `${paceWords(s, line.pace)}, ${paceWords(s, line.give)}`] : null, line ? ["Kill line, and the watch line that 1 healthy strategy in 5 passes", `${(100 * line.line).toFixed(1)}%, ${(100 * line.watch).toFixed(1)}%`] : null, ["Longest stretch without a new high", plural(s.drawdown.flat, "month")]].filter(Boolean);
    more.replaceChildren(...(s.warnings.length ? [el("p", { class: "ks-note" }, `About the file: ${s.warnings.join(" ")}`)] : []),
      el("details", {}, el("summary", {}, "Every number"), el("table", {}, el("tbody", {}, ...rows.map(([a, b]) => el("tr", {}, el("td", {}, a), el("td", {}, b)))))),
      el("details", {}, el("summary", {}, "What this sheet can't see"), el("ul", {}, ...[CURVELESS, "Skill in picking between markets. What came in while the market in the box stood still comes off, because another market, interest or insurance can have paid it. So such a strategy mostly stays IN DOUBT.", "A script that looks ahead. Its days never happened, and the sheet believes them.", "Every big loss that hasn't happened yet. One that holds much more after a loss is never ALIVE, and what came in while its market stood still comes off. In our tests that stopped every strategy that doubled up or sold insurance. Others can get through.", "Money put in or taken out. An equity that rose because of a deposit counts as a gain. Returns don't have that fault.", "How many versions you really tried, and how alike they were."].map((w) => el("li", {}, w)))), el("p", { class: "ks-note" }, `${privacy.replace(/^Your trades stay\b/, "Your file stays")} Not financial advice.`));
    folds().forEach((d, i) => { d.open = !!opened[i]; });
  }
  /** "The most I can lose" turned into a size. */
  function sizer(s) {
    const i = el("input", { type: "number", class: "ks-num", id: "ks-months-most", min: 0, max: 99, step: "any", inputmode: "decimal", value: most, style: "width:110px" }), out = el("p", { "aria-live": "polite", style: "margin-top:8px" });
    const show = () => { const f = sizeFor(s, line, most === null ? 0 : most / 100); out.textContent = f === null ? "" : f >= 1 ? "The size in this file already fits." : `What fits is ${f < 0.01 ? "less than 1%" : `${Math.floor(100 * f)}%`} of the size in this file. Expect about ${paceWords(s, f * line.pace)} a month. That leaves room for the month that crosses the line, as bad as the worst so far. A worse one costs more.`; };
    i.addEventListener("input", () => { most = Number(i.value) > 0 ? Number(i.value) : null; show(); }); show();
    return el("div", { class: "ks-set", style: "display:block" }, el("label", { for: "ks-months-most" }, "The most you can lose, in % of the account "), i, out);
  }

  return {
    box, open, close, redraw: () => { if (base) { draw(); settle(); } }, is: () => !!curve,
    set: (id, v) => { asked = { ...asked, [id]: v }; counted = true; knobs(); draw(); settle(); }, get: () => ({ ...asked, state: vitals(base, asked).state, months: base.trades }),
    /** The sheet and the words for the picture and the copied text, for app.mjs's own buttons. */
    result: () => { const s = curveSheet(curve, { ...(prices ? { prices } : {}), ...asked }); return [s, { name, home, counted, curve: curveCard(s, { counted }), post: curveShare(s, { name, home, counted }) }]; },
    destroy: () => { clearTimeout(later); reads++; curve = base = null; seen.disconnect(); },
  };
}
