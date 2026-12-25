// Adds the newest days to the page's two examples, so that a reader who types today's price on them has days that are not old.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   node ghost-days/newest.mjs            reads the days since the files end, and writes all that is made of them (under a minute)
//   node ghost-days/newest.mjs --check    reads only the last day the files have, and says whether the chain still gives the same bars
//
// "Today, by hand" is good for ten days after a file ends (by-hand.mjs). This reads the two pools again as data/README.md says, from
// public nodes, with no key. It reads the last day that a file has once more too, and writes nothing when that day comes out different.
// A node can answer with a part of the swaps, or with none, and say nothing about it. So all is read twice, in other pieces and from
// another node, and nothing is written when the two don't hold the same swaps.
// The study's own files (eth, btc and arb) stay as they are: its numbers stand. So does the moment on which the page opens (ruleMoments()).
// This is the one file of Ghost Days that uses the network. It asks for swaps and block times, and sends nothing else.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { pack, unpack } from "./chain.mjs";

const DAY = 864e5, BAR = 3e5, SWAP = "0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67";
/** `most` is how many blocks a node answers for at once, `pace` about how many seconds a block takes, `price` the dollars of a pool's square root. */
export const POOLS = [
  { file: "demo", name: "WETH/USDC on Ethereum", pool: "0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640", nodes: ["https://rpc.flashbots.net", "https://rpc.mevblocker.io"], most: 2000, pace: 12, price: (root) => 1e12 / root ** 2 },
  { file: "demo-btc", name: "WBTC/USDC on Arbitrum", pool: "0x0e4831319a50228b9e450861297ab92dee15b44f", nodes: ["https://arb1.arbitrum.io/rpc", "https://arb-one.api.pocket.network"], most: 40_000, pace: 0.25, every: 5000, price: (root) => root ** 2 * 100 },
];

/** Swaps in the order of the chain, [{ block, t (seconds), price }], as the last price of every block, without the prices that one block had alone. */
export function lastPrices(swaps) {
  const out = []; for (const s of swaps) if (out.at(-1)?.block === s.block) out[out.length - 1] = s; else out.push(s);
  return out.filter((s, i) => {
    const six = [-3, -2, -1, 1, 2, 3].map((j) => out[i + j]?.price).filter(Boolean).sort((a, b) => a - b);
    return six.length < 6 || (s.price >= 0.98 * six[1] && s.price <= 1.02 * six[4]);
  });
}
/** Those prices as 5-minute bars from `from` up to `to` (milliseconds, UTC). `close` is the last price before them. */
export function barsOf(prices, { from, to, close }) {
  const in5 = new Map(); for (const { t, price } of prices) { const at = Math.floor((t * 1000) / BAR) * BAR; if (at >= from && at < to) in5.has(at) ? in5.get(at).push(price) : in5.set(at, [price]); }
  const bars = []; for (let t = from; t < to; t += BAR) { const p = in5.get(t) ?? [], o = close; close = p.at(-1) ?? o; bars.push({ t, o, h: Math.max(o, ...p), l: Math.min(o, ...p), c: close }); }
  return bars;
}
/** The largest difference between two rows of bars, in price steps. */
export const apart = (a, b, tick) => Math.max(...a.map((x, i) => Math.max(...["h", "l", "c"].map((k) => Math.abs(Math.round(x[k] / tick) - Math.round((b[i]?.[k] ?? Infinity) / tick))))));

/** The longest time without a change of the price, in minutes. In five years of the study's ETH it was 165, in three of its BTC 105. */
export const longestFlat = (bars) => { let n = 0, most = 0; for (const b of bars) { n = b.h === b.l ? n + 1 : 0; most = Math.max(most, n); } return (most * BAR) / 6e4; };

/** One question to the first of the nodes. A node that fails goes to the end of the list, and after a round of them all it waits. */
async function ask(nodes, method, params, tries = 8) {
  let why; for (let i = 0; i < tries; i++) {
    const node = nodes[0]; try {
      const r = await fetch(node, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(8_000) }), said = await r.json();
      if (said.result) return said.result; why = said.error?.message ?? `status ${r.status}`;
    } catch (e) { why = e.message; }
    if (nodes[0] === node) nodes.push(nodes.shift()); if ((i + 1) % nodes.length === 0) await new Promise((done) => setTimeout(done, 500 * 2 ** (i / nodes.length)));
  }
  throw new Error(`No node answered ${method}: ${why}`);
}
/** Work on a list, four at a time. */
async function each(list, f) { const out = [], left = list.map((x, i) => [x, i]); await Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = left.shift()); ) out[x[1]] = await f(x[0]); })); return out; }
const hex = (n) => `0x${n.toString(16)}`;

/** The swaps of a pool from `from` to `to` (milliseconds), and the ones of some minutes before and after. Read twice. */
export async function read({ name, nodes: all, pool, most, pace, every, price }, from, to) {
  const nodes = [...all], timeOf = async (n) => Number((await ask(nodes, "eth_getBlockByNumber", [hex(n), false])).timestamp), head = Number(await ask(nodes, "eth_blockNumber", [])), now = await timeOf(head);
  /** The first block at that time or later. */
  const blockAt = async (t) => {
    let a = Math.max(1, Math.floor(head - (1.2 * (now - t)) / pace) - 1000), b = head; while ((await timeOf(a)) >= t) { b = a; a = Math.max(1, a - 100_000); }
    while (b - a > 1) { const c = (a + b) >> 1; if ((await timeOf(c)) >= t) b = c; else a = c; } return b;
  };
  const [first, last] = await Promise.all([from / 1000 - 1800, to / 1000 + 600].map((t) => blockAt(Math.min(t, now))));
  /** All swaps from the first block to the last, in pieces of `most` blocks. The first piece is `short` blocks shorter. */
  const swaps = async (nodes, short) => {
    const parts = []; for (let a = first, b = first + most - 1 - short; a <= last; a = b + 1, b += most) parts.push([a, Math.min(last, b)]);
    const logs = (await each(parts, ([a, b]) => ask(nodes, "eth_getLogs", [{ address: pool, topics: [SWAP], fromBlock: hex(a), toBlock: hex(b) }]))).flat();
    return logs.map((x) => ({ block: Number(x.blockNumber), i: Number(x.logIndex), t: Number(x.blockTimestamp ?? 0), price: price(Number(BigInt(`0x${x.data.slice(130, 194)}`)) / 2 ** 96) })).sort((a, b) => a.block - b.block || a.i - b.i);
  };
  const logs = await swaps([...all], 0), twice = await swaps([...all].reverse(), most >> 1), key = (x) => `${x.block} ${x.i} ${x.price}`;
  if (logs.length !== twice.length || logs.some((x, i) => key(x) !== key(twice[i]))) throw new Error(`${name}: two readings of the same blocks gave ${logs.length} and ${twice.length} swaps that are not the same. Nothing was written. Run it again.`);
  // the time of a block: at every 5,000th one and a straight line between on Arbitrum, else each block's own
  const grid = every ? Array.from({ length: Math.ceil(last / every) - Math.floor(first / every) + 1 }, (_, i) => (Math.floor(first / every) + i) * every) : [...new Set(logs.filter((x) => !x.t).map((x) => x.block))];
  const clock = new Map((await each(grid, async (n) => [n, n > head ? null : await timeOf(n)])).filter(([, t]) => t)), at = (n) => { const a = Math.floor(n / every) * every, t = clock.get(a), u = clock.get(a + every) ?? t + every * pace; return t + ((u - t) * (n - a)) / every; };
  return logs.map((x) => ({ ...x, t: every ? at(x.block) : x.t || clock.get(x.block) }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  const check = process.argv.includes("--check"), path = (f) => new URL(f, import.meta.url), today = Math.floor((Date.now() - 18e5) / DAY) * DAY, iso = (t) => new Date(t).toISOString().slice(0, 10);
  const made = await Promise.all(POOLS.map(async (P) => {
    const packed = gunzipSync(readFileSync(path(`data/${P.file}.bin.gz`))), { tick, start } = JSON.parse(new TextDecoder().decode(packed.subarray(0, packed.indexOf(10)))), { bars } = unpack(packed), end = bars.at(-1).t + BAR, again = bars.slice(-DAY / BAR), to = check ? end : today;
    if (to < end) throw new Error(`${P.file} ends on ${iso(end - 1)}, and that is later than yesterday.`);
    const all = lastPrices(await read(P, end - DAY, to)), fresh = barsOf(all, { from: end - DAY, to, close: again[0].o }), off = apart(again, fresh, tick), flat = longestFlat(fresh);
    console.log(`${P.name}: ${iso(end - 1)} read again, ${off ? `at most ${off} price step${off > 1 ? "s" : ""} of ${tick} away from the file` : "the same as in the file"}.${check ? "" : ` ${(to - end) / DAY} new days, up to ${iso(to - 1)}.`} The price stood still for ${flat} minutes at most.`);
    if (off > 1) throw new Error(`${P.name}: ${iso(end - 1)} came out different from the file. Nothing was written. If a second run says so too, that day is wrong in the file: take data/${P.file}.bin.gz from an older commit and run this on it.`);
    if (flat > 240) throw new Error(`${P.name}: the price stood still for ${flat} minutes, and it never did for more than 165. Nothing was written.`);
    return { ...P, start, to, bytes: gzipSync(pack([...bars, ...fresh.slice(DAY / BAR)], { tick, start }), { level: 9 }) };
  }));
  if (!check) {
    let about = readFileSync(path("data/README.md"), "utf8");
    for (const { file, start, to, bytes } of made) {
      writeFileSync(path(`data/${file}.bin.gz`), bytes);
      about = about.replace(new RegExp(`^(\\| \`${file}\\.bin\\.gz\` \\|.*\\| )[^|]*\\|$`, "m"), `$1${(to - start * 1000) / DAY}, ${iso(start * 1000)} to ${iso(to - 1)} |`);
    }
    writeFileSync(path("data/README.md"), about); copyFileSync(path("data/demo.bin.gz"), path("../skills/ghost-days/scripts/data/demo.bin.gz"));
    for (const f of ["build.mjs", "hero.mjs"]) execFileSync(process.execPath, [fileURLToPath(path(f))], { stdio: "inherit" });
    const { hoursWords } = await import("./hero.mjs"), own = readFileSync(path("README.md"), "utf8");
    writeFileSync(path("README.md"), own.replace(/(<img src="\.\.\/assets\/ghost-days-hours-light\.svg"[^>]* alt=")[^"]*/, (_, a) => a + hoursWords()));
    console.log("Now run npm test. The site has its own copies: node scripts/aeo/check-open-core-sync.mjs --local <this folder>, in its repository, names them.");
  }
}
