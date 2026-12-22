// Films the Kill Sheet page for the front page: assets/kill-sheet-demo.gif, and an MP4 for posts (not kept in the repository).
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node scripts/film.mjs                     writes assets/kill-sheet-demo.gif
//   node scripts/film.mjs --mp4 <file.mp4>    writes an MP4 as well, at twice the size
//
// The one script here that needs something installed: Playwright with Chromium, and ffmpeg. Nothing is staged. It opens
// kill-sheet/kill-sheet.html, moves the slider, and presses the page's own button. The page's clock is stepped by hand,
// so every run gives the same film.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const page = new URL("../kill-sheet/kill-sheet.html", import.meta.url), gif = fileURLToPath(new URL("../assets/kill-sheet-demo.gif", import.meta.url));
const mp4 = process.argv.includes("--mp4") ? process.argv[process.argv.indexOf("--mp4") + 1] : null, FPS = 12, STEP = 1000 / FPS, SIZE = { width: 600, height: 692 };
const dir = mkdtempSync(join(tmpdir(), "kill-sheet-film-")), browser = await chromium.launch();
try {
  const p = await browser.newPage({ viewport: SIZE, deviceScaleFactor: mp4 ? 2 : 1, colorScheme: "dark" });
  await p.clock.install({ time: new Date("2026-12-22T12:00:00Z") });
  await p.goto(page.href);
  await p.clock.runFor(9000); // the page plays itself once when it opens; let that end
  // as wide as a phone can show with its words still readable: the stamp, the chart, the button and the slider in one view
  const see = () => p.evaluate(() => { document.activeElement?.blur(); const stage = document.querySelector(".ks-stage"); window.scrollTo(0, 0); window.scrollTo(0, stage.getBoundingClientRect().top - 8); });
  let n = 0;
  const shoot = async (frames = 1) => { for (let i = 0; i < frames; i++) { await p.clock.runFor(STEP); await p.screenshot({ path: join(dir, `${String(n++).padStart(4, "0")}.png`) }); } };
  const tries = async (k) => { await p.locator("#ks-tries-n").fill(String(k)); await p.locator("#ks-tries-n").dispatchEvent("input"); await p.locator("#ks-tries-n").dispatchEvent("change"); };
  await tries(1); await p.mouse.move(0, 0); await see();
  await p.clock.runFor(1500); await shoot(14);
  for (const k of [1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 21, 25, 29, 33, 38, 45, 52, 60, 70, 80, 90, 100]) { await tries(k); await p.evaluate(() => document.activeElement?.blur()); await shoot(); }
  await shoot(22);
  await p.getByRole("button", { name: "Show the next five years" }).click(); await see(); await shoot(34);
  await shoot(20);
  const from = ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%04d.png")];
  execFileSync("ffmpeg", [...from, "-vf", "scale=600:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle", "-loop", "0", gif]);
  if (mp4) execFileSync("ffmpeg", [...from, "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-movflags", "+faststart", mp4]);
  console.log(`${n} frames, ${(n / FPS).toFixed(1)} seconds, ${Math.round(statSync(gif).size / 1024)} KB`);
} finally { await browser.close(); rmSync(dir, { recursive: true, force: true }); }
