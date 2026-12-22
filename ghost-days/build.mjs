// Packs the page, the engine and the example prices into one file that opens from disk: ghost-days.html.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/build.mjs            writes ghost-days.html, and the example's report card (data/demo-grade.json, for a site that mounts the page)
//   node ghost-days/build.mjs --check    fails when one of the two is not what the sources give
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { unpack } from "./chain.mjs";
import { openFile } from "./desk.mjs";
import { grade } from "./ghost.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const FILES = ["ghost.mjs", "prices.mjs", "chain.mjs", "desk.mjs", "words.mjs", "picture.mjs", "card.mjs", "app.mjs"];
/** The modules as one script: their imports go, their exports become plain names. */
const pack = () => FILES.map((f) => { const src = read(f), names = [...src.matchAll(/^export (?:async )?(?:const|function\*?|class) (\w+)/gm)].map((m) => m[1]); return `{const M=globalThis.GD??={};\n${src.replace(/^import \{([^}]+)\} from "\.\/[^"]+";$/gm, "const {$1}=M;").replace(/^export ((?:async )?(?:const|function\*?|class)) /gm, "$1 ").trimEnd()}\nObject.assign(M,{${names.join(",")}});}`; }).join("\n");
const safe = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

/** The example: ETH read from the public chain, 5-minute bars joined to 15. Costs of 0.1% of the price, in and out. */
export const DEMO = { name: "ETH/USD", join: 3, cost: 0.001 };

/**
 * The page as one file. `prices` is base64 of gzip: the packed chain format (`join`), or JSON { tf, clock, digits, notes, bars:
 * [[t, o, h, l, c], ...] } with `json: true`. `own` is true for a reader's own file: it opens on its last bar.
 * `grade` is the report card, worked out before: then the page has it at once.
 */
export function html({ prices, name, join = 1, json = false, cost = null, own = false, start = null, grade: known = null }, title = "Ghost Days: how often does price get there when your entry knows nothing?") {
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
const about=${safe({ name, join, json, cost, own, start, grade: known })},packed=${safe(prices)};
const demo=async()=>{
  const bytes=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(packed),(c)=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  let set;if(about.json){const j=JSON.parse(new TextDecoder().decode(bytes));set={...j,bars:j.bars.map(([t,o,h,l,c])=>({t,o,h,l,c}))};}else set=GD.unpack(bytes,{join:about.join});
  return {name:about.name,set:{...set,name:about.name},cost:about.cost,own:about.own,grade:about.grade,moments:about.start?[about.start]:about.own?[{at:Infinity}]:GD.ruleMoments(set)};
};
globalThis.ghostDays=GD.mount(document.getElementById("ghost-days"),{demo,loop:/[?&]loop\\b/.test(location.search)});}
</script>
</body>
</html>
`;
}

/** A report card as the page needs it: without its single forecasts, in ten decimals. */
export const slim = ({ rows, ...g }) => JSON.parse(JSON.stringify(g, (k, v) => (typeof v === "number" ? +v.toFixed(10) : v)));

if (process.argv[1]?.endsWith("build.mjs")) {
  const bytes = readFileSync(new URL("data/demo.bin.gz", import.meta.url)), S = openFile(unpack(gunzipSync(bytes), { join: DEMO.join })); let g; for (g of grade(S, { replays: 200 }));
  const card = slim({ ...g, tf: S.tf, bell: false }), made = { "ghost-days.html": html({ ...DEMO, prices: bytes.toString("base64"), grade: card }), "data/demo-grade.json": `${JSON.stringify(card)}\n` };
  for (const [file, out] of Object.entries(made)) {
    const old = existsSync(new URL(file, import.meta.url)) ? read(file) : "";
    if (!process.argv.includes("--check")) { writeFileSync(new URL(file, import.meta.url), out); console.log(`${file}: ${Math.ceil(out.length / 1024)} KB`); }
    else if (old === out) console.log(`${file} is up to date.`);
    else { console.log(`${file} is out of date: run node ghost-days/build.mjs`); process.exitCode = 1; }
  }
}
