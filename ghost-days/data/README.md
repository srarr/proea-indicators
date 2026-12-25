# The study's prices

Swaps on a public chain are public records. No exchange and no data vendor stands between you and them, so anyone can read them again.

| File | Pool (Uniswap v3, 0.05%) | Address | Days (UTC) |
|---|---|---|---|
| `eth.bin.gz` | WETH/USDC on Ethereum | `0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640` | 2,052, 2021-05-10 to 2026-12-21 |
| `btc.bin.gz` | WBTC/USDC on Arbitrum | `0x0e4831319a50228b9e450861297ab92dee15b44f` | 1,079, 2024-01-08 to 2026-12-21 |
| `arb.bin.gz` | ARB/USDC on Arbitrum | `0xb0f6ca40411360c03d41c5ffc5f179b8403cdcf8` | 1,289, 2023-06-12 to 2026-12-21 |
| `demo.bin.gz` | WETH/USDC again, the newest days: the page's example | | 348, 2026-01-11 to 2026-12-24 |
| `demo-btc.bin.gz` | WBTC/USDC again, the newest days: its second example | | 348, 2026-01-11 to 2026-12-24 |

The `-grade.json` and `-hours.json` files are the examples' report cards and the same trade at every hour, worked out by `build.mjs` so the page has them at once.

The two `demo` files get newer days, so that somebody who types today's price has days that are not old: `node ghost-days/newest.mjs` reads them from public nodes, in the way below.
Two nodes have to give the same swaps for every piece, and it reads the last day of the file again. It writes nothing when no two nodes agree, when that day is more than one price step away from the file, or when the newest block it is told of is too old. The study's three files stay as they are.

**How they were read.** The `Swap` events of each pool through a public node. The last price of every block that had a swap, put into 5-minute bars. A bar opens where the
last one closed. A bar without a swap repeats the last price. On Arbitrum the time of a block is read at every 5,000th block and drawn as a straight line between.

**What was dropped.** A swap can move one pool for one block and come straight back. That is not a market price. A price more than 2% outside the second lowest and second
highest of its six neighbours is left out: 593 of 4,915,095 in ARB, 57 of 6,433,085 in BTC, 153 of about 7 million in ETH.
That was until 2026-12-21. `newest.mjs` drops by the same rule.

**The form.** Gzip over a line of JSON (`tick`, `start` in Unix seconds, `n` bars, the `first` price in ticks), then three whole numbers of ticks for each bar.
[`chain.mjs`](../chain.mjs) reads and writes it:

```js
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { unpack } from "./ghost-days/chain.mjs";
const { bars } = unpack(gunzipSync(readFileSync("ghost-days/data/eth.bin.gz"))); // [{ t, o, h, l, c }], t in milliseconds UTC
```

It is one pool's price, not an exchange's. It holds no volume and no spread.
