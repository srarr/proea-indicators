#!/usr/bin/env node
// Ghost Days on the command line.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { ruleMoments } from "./app.mjs";
import { DEMO, html, slim } from "./build.mjs";
import { cardOf, cardSvg } from "./card.mjs";
import { unpack } from "./chain.mjs";
import { byHand, byHour, fromUtc, gradeTimes, odds, openFile } from "./desk.mjs";
import { grade, moment, reach } from "./ghost.mjs";
import { readPrices } from "./prices.mjs";
import { barAt, barsUntil, barWords, betterWords, bothWords, clockName, clockText, dayWords, flatFile, give, gradeLine, handAt, handWords, hoursDays, hourSays, hoursGap, hoursLine, hoursMoney, hoursNote, hoursRaw, hoursSpan, hoursTrade, hourTicket, hundred, inHundred, jumpWords, lastsWords, lengthAt, linePrice, linesNow, marketName, meanWords, missWords, momentWords, needShort, nowOn, oddsWords, painWords, plural, priceWords, reachWords, rWords, ratioWords, ticketAt, tidy, timeAfter, tooFlat, tooShort, untilText, whenWords } from "./words.mjs";

/** The command as this person can type it again: under npx, from a clone or from a skill's folder. A path with a space gets quotes. */
const typedAs = (file, folder = process.cwd()) => { const short = /^[\\/]/.test(file.slice(folder.length)) && file.startsWith(folder) ? file.slice(folder.length + 1) : file; return `node ${/[^\w@%+=:,.~\\/-]/.test(short) ? `"${short}"` : short}`; };
const AS = process.env.GHOST_DAYS_AS, ME = AS ?? typedAs(process.argv[1] ?? "ghost-days/cli.mjs");
const EXAMPLE = new URL("data/demo.bin.gz", import.meta.url); // the page's own example, in the repository, the package and the skill
const HELP = `Ghost Days: how often does price get there from this minute, when the entry knows nothing?

  ${ME}   (no file yet? Our example: ETH, on a real day. Move its --stop and --target)
  ${ME} prices.csv --stop 20 --target 40
  ${ME} prices.csv --short --stop 21520 --target 21440 --cost 1 --until 15:55
  ${ME} prices.csv --at "2026-12-18 10:15" --stop 20 --target 40
  ${ME} prices.csv --price 21480 --high 21530 --low 21410 --time 10:15 --stop 20 --target 40${AS ? `
  ${ME} open   (the page, to drag the lines: opened from this computer, it works offline)` : ""}

  --stop, --target   how far from the entry, or the prices themselves
                     (default: a fifth of a usual day, one usual day on daily bars, and twice that)
  --short            a short trade (default: long)
  --cost             the whole round trip, in price: spread, commission, slippage (the example: 0.1% of the price)
  --at               any past moment on the clock it prints (default: the last closed bar). A file in UTC with a
                     market in New York comes out in New York time; write 2026-12-18 15:15Z for a time in UTC
  --price, --high, --low   today by hand, when the file ends some days ago: where price is, and how far it has been today
  --time             the clock time of that price, on the clock it prints (default: now)
  --until            a clock time to be flat by, "15:55" or "3:55 pm" (default: the end of the trading day)
  --bars             or: this many bars from now
  --days             use only this many of the latest days (default: all)
  --hours            the same trade entered at every hour: what came on the last 250 days. A future shows its day
                     session; --hours all shows its whole day
  --html out.html    the whole page with your prices inside, opened on this ticket. The file holds your prices: mind who gets it
  --card out.svg     the picture: 1200 by 675, for a post or a journal
  --light, --animate for the picture: light colours, ghosts that run once
  --count-last       the newest daily bar has closed, count it. Without this a bar that may still be open is left out
  --name             what to call the market on the page and the picture
  --no-grade         skip the report card
  --json             every number`;
const die = (words) => { console.error(words); process.exit(1); };

export function parse(argv) {
  const o = { file: null, side: "long", grade: true, cost: null }, need = (i, k) => (argv[i + 1] === undefined ? die(`${k} needs a value.`) : argv[i + 1]);
  for (let i = 0; i < argv.length; i++) { const k = argv[i];
    if (k === "--help" || k === "-h") o.help = true; else if (k === "--short") o.side = "short"; else if (k === "--long") o.side = "long"; else if (k === "--json") o.json = true; else if (k === "--no-grade") o.grade = false; else if (k === "--light") o.light = true; else if (k === "--animate") o.animate = true; else if (k === "--count-last") o.count = true; else if (k === "--hours") { o.hours = true; if (argv[i + 1] === "all") { o.allHours = true; i++; } }
    else if (["--stop", "--target", "--cost", "--bars", "--days", "--price", "--high", "--low"].includes(k)) { const v = Number(String(need(i, k)).replace(/,/g, "")); if (!Number.isFinite(v) || v < 0) die(`${k} needs a number.`); o[k.slice(2)] = v; i++; }
    else if (["--at", "--until", "--time", "--html", "--card", "--name"].includes(k)) { o[k.slice(2)] = need(i, k); i++; }
    else if (k.startsWith("--")) die(`There is no ${k}. Try --help.`); else o.file = k; }
  return o;
}
const HOME = "github.com/srarr/proea-indicators";
const save = (file, words) => { try { writeFileSync(file, words); } catch { die(`Can't write ${file}.`); } console.error(`Wrote ${file}, ${Math.max(1, Math.round(Buffer.byteLength(words) / 1024))} KB.`); };
/** The page with these prices inside, opened on this ticket. `packed` is the example's file: the page then says that it isn't theirs. */
export const page = (set, { name, start, grade: g = null, hours = null, packed = null }) => html({ ...(packed ? { prices: packed.toString("base64"), join: DEMO.join } : { prices: gzipSync(JSON.stringify({ ...set, bars: set.bars.map((b) => [b.t, b.o, b.h, b.l, b.c]) }), { level: 9 }).toString("base64"), json: true, own: true }), name, start, grade: g && slim(g), hours: hours && slim(hours) }, `Ghost Days: ${name}`);
/** Is the moment somebody typed later than these prices? A day without a time counts as later when the file has no bar of it. */
export function typedAfter(S, at) {
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{1,2}):(\d{2})(?::\d{2})?\s*(Z|UTC)?)?$/i.exec(at?.trim() ?? ""), end = timeAfter({ S, ...S.last }, 0); if (!m) return false;
  if (!m[2] || S.whole) return m[1] > new Date(end - 1).toISOString().slice(0, 10);
  const t = Date.parse(`${m[1]}T${m[2].padStart(2, "0")}:${m[3]}Z`); return (m[4] ? fromUtc(S, t) ?? 0 : t) >= end + S.tf * 6e4;
}
/** The table of byHour() as text. */
export function hourRows(S, H, V, T, away) {
  if (!H.times.length) return [H.few.length ? `Only ${plural(H.days, "day")} of this file could be counted at these hours. It needs 60.` : "No hour of this day has an hour left before the end you typed."];
  const me = H.times.find((x) => x.k === V.k)?.at, wide = [10, 14, 13, 13, 12, 17, 7], pm = (x, k) => `${hourSays(x, "<1")[k]} ±${String(Math.max(1, Math.round(100 * x.give[k]))).padEnd(2)}`, row = (a) => a.map((x, i) => (i ? String(x).padStart(wide[i]) : x.padEnd(wide[0]))).join("");
  return [`${hoursDays(H)}, ${hoursSpan(H)}, long and short at every one of these times.`, `${hoursTrade(S, H, away)}. In 100:`, "", row(["Entered at", "Target first", "Stop first", "Neither", "1 in 3 got", "Average", "Days"]),
    ...H.times.map((x) => row([x.at, pm(x, "target"), pm(x, "stop"), pm(x, "neither"), reachWords(x), `${rWords(x.mean)} ±${x.give.mean.toFixed(2)}`, x.days]) + (x.at === me ? "  you are here" : "")), "", hoursLine(H.times, me).map(([w]) => w).join(""), hoursMoney(H), ...[hoursGap(V, T, H, "The odds above say"), hoursNote(H), hoursRaw(H)].filter(Boolean), "This is what came on these days, not a forecast."];
}
function main() {
  const o = parse(process.argv.slice(2)); if (o.help) return console.log(HELP);
  // no file: the example, on the moment and with the costs that the page opens with
  const example = o.file === null || (o.file === "example" && !statSync(o.file, { throwIfNoEntry: false })?.isFile()); if (example && !existsSync(EXAMPLE)) die("The example is not in this copy. Take the whole folder.");
  const theirs = example && ["price", "high", "low", "time", "name"].find((k) => o[k] !== undefined); if (theirs) die(`--${theirs} is for your own market. Name its file first: ${ME} prices.csv --${theirs} ...`);
  const read = () => { let text; try { text = readFileSync(o.file); } catch { die(existsSync(o.file) ? `Can't read ${o.file}.` : `There is no ${o.file || "file with an empty name"} here. Give the file that your chart exports: time, open, high, low and close, in bars of 1 to 60 minutes or a day. Put it in this folder, or type its whole path.\nNo file yet? ${ME} alone shows our example.`); } return readPrices(text[0] === 0xff && text[1] === 0xfe ? text.toString("utf16le") : text.toString("utf8"), { name }); }; // MetaTrader writes UTF-16
  const name = o.name ?? (example ? DEMO.name : marketName(basename(o.file))), packed = example ? readFileSync(EXAMPLE) : null, set = example ? unpack(gunzipSync(packed), { join: DEMO.join }) : read(), still = flatFile(set), file = still ? die(still) : openFile(set, { now: Date.now(), count: !!o.count }), few = tooShort(file, set.bars.length), $ = (v) => priceWords(v, S.digits);
  if (few) die(few);
  // today typed by hand: one more day behind the file's last whole one
  const hand = ["price", "high", "low", "time"].some((k) => o[k] !== undefined); if (hand && o.at) die("--at is a past moment of the file, and --price is today. Use one of them."); const typed0 = hand && handAt(file, { price: o.price, high: o.high, low: o.low, clock: o.time }, nowOn(file, Date.now(), new Date().getTimezoneOffset())), S = hand ? byHand(file, typed0) : file;
  if (file.cut !== null) set.bars = set.bars.slice(0, -1); // so that a saved page never holds half a bar
  // the moment, the length and the lines: the same functions as the page
  const at = o.at ? barAt(S, o.at) ?? die(/^\d{4}-\d{2}-\d{2}([T ]\d{1,2}:\d{2}(:\d{2})?)?$/.test(o.at.trim()) ? "That moment is before the file starts." : /Z|UTC/i.test(o.at) ? "Nobody can tell how far this file's clock is from UTC. Give the time on the file's own clock." : "--at wants a time like 2026-12-18 10:15.") : example ? barAt(S, ruleMoments(set)[0].at) : S.last;
  if (o.until && S.whole) die("--until is for bars smaller than a day. Use --bars."); if (o.until && !clockText(o.until)) die("--until wants a time like 15:55."); if (o.until && !barsUntil(S, at, o.until)) die("That time is less than one bar away, or the market is shut until then."); if (o.until) o.until = untilText(S, at, o.until);
  const V = moment(S, { ...at, len: lengthAt(S, at, { until: o.until, bars: o.bars }), most: o.days ?? Infinity }), p = V.price, side = o.side, short = side === "short", flat = tooFlat(V); if (flat) die(flat);
  // somebody who forgot the file types lines that fit another market
  const forgot = example ? ` This is our example, ${DEMO.name}. For your own market, name your file first: ${ME} prices.csv --stop 20 --target 40` : "";
  const typed = {}; for (const kind of ["stop", "target"]) if (o[kind] !== undefined) typed[kind] = Math.abs((linePrice(V, side, kind, o[kind]) ?? die(`${o[kind] < S.tick ? `One step of this market is ${$(S.tick)}.` : `A ${side} ${kind} belongs ${(kind === "target") === short ? "below" : "above"} the entry at ${$(p)}.`}${forgot}`)) - p);
  const { stop, target } = ticketAt(V, { side, ...typed }), away = { stop: Math.abs(stop - p), target: Math.abs(target - p) }, cost = o.cost ?? (example ? DEMO.cost * p : 0);
  const T = odds(V, { side, ...away, cost }), near = linesNow(V).map((l) => ({ ...l, chance: reach(V, l.price).at(-1) })).sort((a, b) => b.price - a.price);
  let g = null; if (o.grade) { for (g of grade(S, { replays: 200, at: gradeTimes(S) })); g.tf = S.tf; g.bell = !!S.bell; }
  // the same trade at every hour, counted as the page counts it: a ticket nobody typed is a part of the usual day
  let H = null; if (!S.whole) { const own = typed.stop || typed.target ? away : {}; for (H of byHour(S, hourTicket(V, { ...own, until: o.until ?? "", all: !!o.allHours }))); } else if (o.hours) die("--hours is for bars smaller than a day.");
  const time = timeAfter(V, 0), end = timeAfter(V, V.len), clock = clockName(S), stamp = (t) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
  // the page counts small bars by the clock, which can say any end within a day or so
  const flatBy = !o.bars || S.whole ? o.until : barsUntil(S, at, stamp(end).slice(11)) === V.len ? stamp(end).slice(11) : undefined;
  if (typedAfter(S, o.at)) S.notes.push(`These prices end on ${momentWords({ S, ...S.last })}. The moment you typed is later, so it starts from there.`);
  if (o.card) save(o.card, cardSvg(cardOf(V, T, { side, stop, target, name, home: HOME, grade: g, until: !!o.until }), { theme: o.light ? "light" : "dark", animate: !!o.animate }));
  if (o.html) save(o.html, page(set, { name, packed, grade: g, hours: H, start: { ...(hand ? { hand: typed0 } : { at: time }), side, away: { stop: tidy(away.stop, 10), target: tidy(away.target, 10) }, cost, until: flatBy, bars: S.whole ? V.len : undefined, most: o.days } }));
  if (o.html && o.bars && !S.whole && !flatBy) console.error(`The page counts small bars by the clock, and can't open on ${plural(o.bars, "bar")}. It opens on the end of the day.`);
  if (o.json) return console.log(JSON.stringify({ ...(example ? { example: true } : { file: basename(o.file) }), name, bars: barWords(S.tf), days: S.n, clock: S.clock, notes: S.notes, ...(hand && { today: { price: o.price, high: o.high, low: o.low, words: handWords(S) } }), now: stamp(time), until: stamp(end), price: tidy(p, 10), side, stop, target, tick: S.tick, odds: { ...T, outs: undefined, worth: undefined }, average: meanWords(T), lines: near, hours: H && { ...H, words: H.times.length ? `${hoursLine(H.times).map(([w]) => w).join("")} ${hoursMoney(H)}` : `Only ${plural(H.days, "day")} could be counted. It needs 60.` }, grade: g && { ...g, rows: undefined, words: [gradeLine(g), missWords(g), betterWords(g)].filter(Boolean).join(" ") } }, null, 1));
  const { target: t, stop: s, neither: n } = oddsWords(T, "<1"), out = [];
  if (example) out.push(`Our example, not your prices: ${DEMO.name}, read from the public chain.`, "");
  out.push(`Ghost Days  ${name}`, `${barWords(S.tf)} bars, ${dayWords(S.days[0])} to ${dayWords(timeAfter({ S, ...S.last }, 0) - (S.whole ? 0 : 1))}, ${plural(S.n, S.whole ? "bar" : "day")}.${clock ? ` Times are ${clock}.` : ""}`, ...S.notes.map((x) => `Note: ${x}`), ...(hand ? [`Today is typed by hand: ${$(o.price)}, high ${$(o.high)}, low ${$(o.low)}. ${handWords(S)}`] : []), "");
  out.push(`${side.toUpperCase()} at ${$(p)}, ${momentWords(V)}${clock ? ` ${clock}` : ""}. Stop ${$(stop)}, target ${$(target)} (${ratioWords(T.ratio)}R). ${S.whole ? `Out after ${lastsWords(V.len, S)}.` : `Flat by ${whenWords(V, V.len)}.`}`, "");
  out.push(`  Target first  ${t.padStart(3)} in 100`, `  Stop first    ${s.padStart(3)} in 100`, `  Neither       ${n.padStart(3)} in 100${T.neither ? `   ended at ${rWords(T.openWorth)} on average, before costs` : ""}`, `  ${plural(T.days, S.whole ? "past start" : "real past day")}, each also upside down. Give or take ${give(T)} in 100.`, "");
  if (T.half) out.push(`  Half of the ghosts that got there did it within ${lastsWords(T.half, S)}. ${painWords(T)}`);
  // two lines at one price are one line, as on the page
  const levels = []; for (const l of near) if (Math.abs(l.price - p) > S.tick / 2) { const last = levels.at(-1); if (last && $(last.price) === $(l.price)) last.names.push(`${l.name[0].toLowerCase()}${l.name.slice(1)}`); else levels.push({ ...l, names: [l.name] }); } const wide = Math.max(22, ...levels.map((l) => l.names.join(", ").length));
  out.push(`  ${meanWords(T)} ${needShort(T)}`, ...[bothWords(T) === needShort(T) ? "" : bothWords(T), jumpWords(T)].filter(Boolean).map((x) => `  ${x}`), "", `Chance of touching by ${whenWords(V, V.len)}, before or after the stop:`, ...levels.map((l) => `  ${l.names.join(", ").padEnd(wide)} ${$(l.price).padStart(12)}  ${inHundred(l.chance).padStart(15)}`));
  if (o.hours) out.push("", "Your trade, by the hour you enter", ...hourRows(S, H, V, T, $(away.stop)).map((x) => (x ? `  ${x}` : "")));
  if (g) { const h = (a) => hundred(a).map((x) => String(x).padStart(4)).join(" "); out.push("", `Report card. ${gradeLine(g)}`); if (g.enough) out.push(`  ${g.forecasts.toLocaleString("en-US")} forecasts. Target, stop, neither:`, ...["quiet", "middle", "busy", "all"].map((k) => `  ${k.padEnd(7)} said ${h(g[k].said)}   came ${h(g[k].happened)}   shuffled candles said ${h(g[k].shuffled)}`), ...[missWords(g), betterWords(g)].filter(Boolean).map((x) => `  ${x}`)); }
  out.push("", "The ghosts have no opinion on direction. They say what luck gives, not whether this trade is good.");
  if (example) { const plain = process.argv.slice(2).every((a) => a === "example"), nearer = !plain ? [] : [`Pull the target in to 1R:  ${ME} --target ${$(away.stop)}`]; out.push("", ...nearer, `Drag it yourself:          ${AS ? `${ME} open` : `${ME} --html my-page.html, then open that file`}`, `Now yours:                 ${ME} prices.csv --stop 20 --target 40`, "                           prices.csv is your chart's export: bars of 1 to 60 minutes, three months or more"); }
  console.log(out.join("\n"));
}
if (process.argv[1]?.endsWith("cli.mjs")) try { main(); } catch (e) { if (["GhostError", "PriceError"].includes(e?.constructor?.name)) die(e.message); throw e; }
