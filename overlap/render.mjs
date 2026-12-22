// Draws the two pictures of the overlap engine as plain SVG text, one light and one dark copy of each.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
// Node 20+, no dependencies, no network. Blue and orange stay apart for red-green and blue-yellow colour blindness, and
// the words under each picture say the same thing without colour.

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const THEME = {
  light: {
    surface: "#ffffff", ink: "#191919", soft: "#57606a", empty: "#e7e7e7", yes: "#257de0", no: "#f47230",
    // under 60%, 60s, 70s, 80s, 90 and more
    steps: ["#eef3f8", "#cce3fd", "#84b9f3", "#257de0", "#0e3d7e"], onDark: "#ffffff",
  },
  dark: {
    surface: "#0d1117", ink: "#efefef", soft: "#a3abb5", empty: "#21262d", yes: "#338ced", no: "#e76624",
    steps: ["#1a2029", "#11315f", "#1b64be", "#519ced", "#cce3fd"], onDark: "#0b0b0b",
  },
};

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (x, y, size, fill, words, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${extra}>${escape(words)}</text>`;
const BOLD = ' font-weight="700"';
const frame = (width, height, colour, title, description, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="t d" font-family="${FONT}">
<title id="t">${escape(title)}</title>
<desc id="d">${escape(description)}</desc>
<rect width="${width}" height="${height}" fill="${colour.surface}"/>
${body.join("\n")}
</svg>
`;

// One row of yes/no bars: the "no" colour as the ground, the "yes" runs as one path on top.
function stripe(row, x, y, step, height, colour) {
  let path = "";
  for (let i = 0; i < row.length; i++) {
    if (row[i] !== 1) continue;
    let end = i;
    while (row[end + 1] === 1) end++;
    path += `M${x + i * step} ${y}h${(end - i + 1) * step}v${height}h-${(end - i + 1) * step}z`;
    i = end;
  }
  return path ? `<path d="${path}" fill="${colour}"/>` : "";
}

const NAMES = ["RSI", "Stochastic", "CCI", "Bollinger", "MACD", "Momentum", "Awesome", "Supertrend", "Kijun", "DMI"];

/** Ten indicators beside ten coin flips. `hero` comes from heroGrid() in build.mjs. */
export function heroSvg(hero, mode) {
  const c = THEME[mode];
  const [left, right, step, top, pitch, bar] = [170, 590, 3, 78, 34, 31];
  const width = hero.bars * step;
  const bottom = top + 10 * pitch;
  const body = [];
  const panel = (x, heading, rows, agree, yes, no) => {
    body.push(text(x, 52, 40, c.ink, heading, BOLD));
    rows.forEach((row, i) => {
      const y = top + i * pitch;
      body.push(`<rect x="${x}" y="${y}" width="${width}" height="${bar}" fill="${c.no}"/>`, stripe(row, x, y, step, bar, c.yes));
    });
    // A mark under every bar on which all ten rows show one colour.
    const same = rows[0].map((v, i) => (rows.every((row) => row[i] === v) ? 1 : 0));
    body.push(`<rect x="${x}" y="${bottom + 8}" width="${width}" height="12" fill="${c.empty}"/>`, stripe(same, x, bottom + 8, step, 12, c.ink));
    body.push(text(x, bottom + 62, 30, c.ink, `All ten agree on ${agree}`, BOLD));
    body.push(text(x, bottom + 96, 30, c.ink, `of ${hero.bars} bars (${Math.round((100 * agree) / hero.bars)}%)`, BOLD));
    body.push(`<rect x="${x}" y="${bottom + 122}" width="24" height="24" fill="${c.yes}"/>`, text(x + 34, bottom + 144, 27, c.soft, yes));
    body.push(`<rect x="${x + 172}" y="${bottom + 122}" width="24" height="24" fill="${c.no}"/>`, text(x + 206, bottom + 144, 27, c.soft, no));
  };
  NAMES.forEach((name, i) => body.push(text(left - 14, top + i * pitch + 25, 27, c.ink, name, ' text-anchor="end"')));
  panel(left, "Ten indicators", hero.indicators, hero.agree_bars, "says up", "says down");
  panel(right, "Ten coin flips", hero.coins, hero.coin_agree_bars, "heads", "tails");
  return frame(980, bottom + 166, c, "Ten indicators. Ten coin flips.",
    `Two grids of ten rows and ${hero.bars} bars. Left: ${NAMES.join(", ")} on one random walk, blue for up and orange for down. The rows look nearly the same: all ten agree on ${hero.agree_bars} of ${hero.bars} bars. Right: ten coin flips look like noise: all ten agree on ${hero.coin_agree_bars} of ${hero.bars} bars.`,
    body.filter(Boolean));
}

/** Every pair of the 21 signals as a staircase, sorted by agreement with RSI. `matrix` is matrix.json. */
export function mapSvg(matrix, mode) {
  const c = THEME[mode];
  const ids = matrix.signals.map((s) => s.id);
  const order = ids.map((_, i) => i).sort((a, b) => matrix.agree[0][b] - matrix.agree[0][a] || a - b);
  const [cell, top, left] = [38, 24, 14];
  const body = [];
  const band = (percent) => (percent >= 90 ? 4 : percent >= 80 ? 3 : percent >= 70 ? 2 : percent >= 60 ? 1 : 0);
  order.forEach((row, r) => {
    const y = top + r * cell;
    for (let k = 0; k < r; k++) {
      const percent = Math.round(matrix.agree[row][order[k]] * 100);
      const x = left + k * cell;
      body.push(`<rect x="${x + 1}" y="${y + 1}" width="${cell - 2}" height="${cell - 2}" fill="${c.steps[band(percent)]}"/>`);
      if (percent >= 90) body.push(text(x + cell / 2, y + 27, 22, c.onDark, String(percent), ' text-anchor="middle" font-weight="600"'));
    }
    body.push(text(left + r * cell + 8, y + 28, 26, c.ink, matrix.signals[row].label));
  });
  const x = 520;
  body.push(text(x, 58, 36, c.ink, "How often two indicators", BOLD), text(x, 100, 36, c.ink, "give the same answer", BOLD));
  const legend = ["90% of bars or more", "80 to 89%", "70 to 79%", "60 to 69%", "Under 60% (two coins: 50%)"];
  legend.forEach((words, i) => {
    const y = 128 + i * 38;
    body.push(`<rect x="${x}" y="${y}" width="28" height="28" fill="${c.steps[4 - i]}"/>`, text(x + 40, y + 23, 26, c.soft, words));
  });
  const bottom = top + order.length * cell;
  body.push(text(left, bottom + 40, 26, c.soft, "Find a name. Read its row to the left, then its column down."));
  body.push(text(left, bottom + 74, 26, c.soft, `Measured on ${matrix.sets.walks.bars.toLocaleString("en-US")} bars of random walks, no market data.`));
  return frame(1000, bottom + 94, c, "How often two indicators give the same answer",
    "A staircase of 21 indicators sorted by agreement with RSI. The darkest squares in light mode, the brightest in dark mode, are pairs that agree on 90% of bars or more. The numbers are in overlap/matrix.json.",
    body);
}
