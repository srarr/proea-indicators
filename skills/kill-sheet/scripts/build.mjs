// Packs the page, the engine and the example into one file that opens from disk: kill-sheet.html.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node kill-sheet/build.mjs            writes kill-sheet.html
//   node kill-sheet/build.mjs --check    fails when kill-sheet.html is not what the sources give
import { readFileSync, writeFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
/** A module without the lines that are only a comment. They stay in the sources, which the page names. */
const bare = (f) => read(f).replace(/^[ \t]*\/\/.*\n|^[ \t]*\/\*[^]*?\*\/[ \t]*\n/gm, "");
/** The modules as one script: their imports go, their exports become plain names. */
const pack = () => ["reader.mjs", "kill-sheet.mjs", "words.mjs", "card.mjs", "returns.mjs", "returns-page.mjs", "app.mjs", "zh.mjs"].map((f) => `{const M=globalThis.KS??={};\n${bare(f).replace(/^import \{([^}]+)\} from "\.\/[^"]+";$/gm, "const {$1}=M;").replace(/^export ((?:async )?(?:const|function\*?|class)) (\w+)/gm, "$1 $2").trimEnd()}\nObject.assign(M,{${[...read(f).matchAll(/^export (?:async )?(?:const|function\*?|class) (\w+)/gm)].map((m) => m[1]).join(",")}});}`).join("\n");

export const EXAMPLE = {
  name: "AUD/USD, Bollinger reversion, 1990 to 1999", tries: 100, lede: "Real prices, $100,000 in each trade, interest not counted. We tried 100 settings on ten years and kept the best one.",
  ask: "Then we ran it on the five years it had never seen.", button: "Show the next five years", span: "The next five years",
  reveal: "The backtest said $249 a trade and for 100 versions the sheet said to expect about $71. This is one example, and we chose it because it fools people. Of our 115 picks on real prices, 56 made money in their next five years.",
};

export function html(options, title = "Kill Sheet: drag your backtest until it dies") {
  const safe = JSON.stringify(options).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">
<meta name="description" content="What it takes to kill a backtest, what to expect after your search, and when to switch it off. Runs on your computer.">
<title>${title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>
<style>:root{color-scheme:light dark}body{margin:0}@media (prefers-color-scheme:dark){body{background:#0d1117}}</style>
</head>
<body>
<!-- Kill Sheet, MIT, © 2026 ProEA. Sources: https://github.com/srarr/proea-indicators/blob/main/kill-sheet/README.md -->
<main id="kill-sheet"></main>
<script>
${pack().replace(/<\/script/gi, "<\\/script")}
{const style=document.createElement("style");style.textContent=KS.CSS;document.head.append(style);
const title=document.title,named=(to)=>{document.documentElement.lang=to==="zh"?"zh-CN":"en";document.title=to==="zh"?KS.zh(title):title;};named(KS.firstLanguage());
globalThis.killSheetApp=KS.mount(document.getElementById("kill-sheet"),{...${safe},language:null,chinese:KS.chinese,onEvent:(what,{language})=>{if(what==="language")named(language);}});}
</script>
</body>
</html>
`;
}

if (process.argv[1]?.endsWith("build.mjs")) {
  const out = html({ example: { ...EXAMPLE, csv: read("example/aud-usd-best-of-100.csv"), after: read("example/aud-usd-the-next-five-years.csv") } });
  if (process.argv.includes("--check")) { const same = read("kill-sheet.html") === out; console.log(same ? "kill-sheet.html is up to date." : "kill-sheet.html is out of date: run node kill-sheet/build.mjs"); process.exitCode = same ? 0 : 1; } else { writeFileSync(new URL("./kill-sheet.html", import.meta.url), out); console.log(`kill-sheet.html: ${Math.round(out.length / 1024)} KB`); }
}
