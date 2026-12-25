// Packs the page, the engine and the example prices into one file that opens from disk: ghost-days.html.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/build.mjs            writes ghost-days.html, and for a site that mounts the page what the examples show at once:
//                                        their report cards (data/demo-grade.json, data/demo-btc-grade.json) and the same trade at
//                                        every hour (data/demo-hours.json, data/demo-btc-hours.json)
//   node ghost-days/build.mjs --check    fails when one of these is not what the sources give
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { ruleMoments } from "./app.mjs";
import { pack as packPrices, unpack } from "./chain.mjs";
import { byHour, openFile } from "./desk.mjs";
import { grade, moment } from "./ghost.mjs";
import { barAt, hourTicket, lengthAt } from "./words.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const FILES = ["ghost.mjs", "prices.mjs", "chain.mjs", "desk.mjs", "words.mjs", "picture.mjs", "card.mjs", "app.mjs"];
/** The modules as one script: their imports go, their exports become plain names. */
const pack = () => FILES.map((f) => { const src = read(f), names = [...src.matchAll(/^export (?:async )?(?:const|function\*?|class) (\w+)/gm)].map((m) => m[1]); return `{const M=globalThis.GD??={};\n${src.replace(/^import \{([^}]+)\} from "\.\/[^"]+";$/gm, "const {$1}=M;").replace(/^export ((?:async )?(?:const|function\*?|class)) /gm, "$1 ").trimEnd()}\nObject.assign(M,{${names.join(",")}});}`; }).join("\n");
const safe = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

/** The example: ETH read from the public chain, 5-minute bars joined to 15. Costs of 0.1% of the price, in and out. */
export const DEMO = { name: "ETH/USD", join: 3, cost: 0.001 };
/** All the examples: their prices and what was worked out before are data/<file>.bin.gz, -grade.json and -hours.json. */
export const DEMOS = [{ ...DEMO, short: "ETH", file: "demo" }, { ...DEMO, name: "BTC/USD", short: "BTC", file: "demo-btc" }];

/**
 * The page as one file. `prices` is base64 of gzip: the packed chain format (`join`), or JSON { tf, clock, digits, notes, bars:
 * [[t, o, h, l, c], ...] } with `json: true`. `own` is true for a reader's own file: it opens on its last bar.
 * `start` is the ticket it opens on, also in a browser that keeps a file of the reader's: somebody asked for this one.
 * `grade` is the report card and `hours` the same trade at every hour, worked out before: then the page has them at once.
 * `more`: other examples in the same form, each with its `short` name. They are opened when they are pressed.
 */
export function html({ more = [], ...one }, title = "Ghost Days: how often does price get there when your entry knows nothing?") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">
<meta name="description" content="Every past day in your price file, replayed from this minute. How often your target or your stop comes first when the entry knows nothing. Runs on your computer.">
<title>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>
<style>:root{color-scheme:light dark}body{margin:0;background:#fbfaf7}@media (prefers-color-scheme:dark){body{background:#0a0d12}}</style>
</head>
<body>
<!-- Ghost Days, MIT, © 2026 ProEA. Sources: https://github.com/srarr/proea-indicators/blob/main/ghost-days/README.md -->
<main id="ghost-days"></main>
<script>
${pack().replace(/<\/script/gi, "<\\/script")}
{const style=document.createElement("style");style.textContent=GD.CSS;document.head.append(style);
const all=${safe([one, ...more].map(({ name, short = null, join = 1, json = false, cost = null, own = false, start = null, grade: known = null, hours = null, prices }) => ({ name, short, join, json, cost, own, start, grade: known, hours, prices })))};
const open=async({prices:packed,...about})=>{
  const bytes=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(packed),(c)=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  let set;if(about.json){const j=JSON.parse(new TextDecoder().decode(bytes));set={...j,bars:j.bars.map(([t,o,h,l,c])=>({t,o,h,l,c}))};}else set=GD.unpack(bytes,{join:about.join});
  return {name:about.name,set:{...set,name:about.name},cost:about.cost,own:about.own,asked:!!about.start,grade:about.grade,hours:about.hours,moments:about.start?[about.start]:about.own?[{at:Infinity}]:GD.ruleMoments(set)};
};
globalThis.ghostDays=GD.mount(document.getElementById("ghost-days"),{...(all.length>1?{demos:all.map((x)=>({name:x.short,load:()=>open(x)}))}:{demo:()=>open(all[0])}),loop:/[?&]loop\\b/.test(location.search)});}
</script>
</body>
</html>
`;
}

/** A report card as the page needs it: without its single forecasts, in ten decimals. */
export const slim = ({ rows, ...g }) => JSON.parse(JSON.stringify(g, (k, v) => (typeof v === "number" ? +v.toFixed(10) : v)));

/** The bars the page shows, in the same form: its 5-minute steps hold the joined bar and then nothing, which packs into half the room. */
function joined(bytes, join) {
  const { tick, start } = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), { bars } = unpack(bytes, { join }), out = packPrices(bars.flatMap((b) => [b, ...Array.from({ length: join - 1 }, () => ({ o: b.c, h: b.c, l: b.c, c: b.c }))]), { tick, start });
  if (JSON.stringify(unpack(out, { join }).bars) !== JSON.stringify(bars)) throw new Error("The joined bars are not the same bars."); return gzipSync(out, { level: 9 });
}
/** A page with its prices taken out of the gzip: other versions of Node pack the same bytes in another way. */
const plain = (page) => page.replace(/"prices":"([^"]+)"/g, (_, z) => createHash("sha256").update(gunzipSync(Buffer.from(z, "base64"))).digest("hex"));
/** What an example shows at once: its report card, and its opening trade at every hour. */
export function ready(bytes, join) {
  const set = unpack(bytes, { join }), S = openFile(set), at = barAt(S, ruleMoments(set)[0].at); let g, h; for (g of grade(S, { replays: 200 })); for (h of byHour(S, hourTicket(moment(S, { ...at, len: lengthAt(S, at) })))); return { grade: slim({ ...g, tf: S.tf, bell: false }), hours: slim(h) };
}

if (process.argv[1]?.endsWith("build.mjs")) {
  const all = DEMOS.map(({ file, ...d }) => { const bytes = gunzipSync(readFileSync(new URL(`data/${file}.bin.gz`, import.meta.url))); return { file, ...d, prices: joined(bytes, d.join).toString("base64"), ...ready(bytes, d.join) }; }), [one, ...more] = all.map(({ file, ...d }) => d);
  const made = { "ghost-days.html": html({ ...one, more }), ...Object.fromEntries(all.flatMap(({ file, grade: g, hours }) => [[`data/${file}-grade.json`, `${JSON.stringify(g)}\n`], [`data/${file}-hours.json`, `${JSON.stringify(hours)}\n`]])) };
  for (const [file, out] of Object.entries(made)) {
    const old = existsSync(new URL(file, import.meta.url)) ? read(file) : "";
    if (!process.argv.includes("--check")) { writeFileSync(new URL(file, import.meta.url), out); console.log(`${file}: ${Math.ceil(out.length / 1024)} KB`); }
    else if (plain(old) === plain(out)) console.log(`${file} is up to date.`);
    else { console.log(`${file} is out of date: run node ghost-days/build.mjs`); process.exitCode = 1; }
  }
}
