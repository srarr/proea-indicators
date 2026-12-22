# CISD on random prices: 50% with it, 34% without it, and no money either way

On random prices, setups with a CISD reached the target 50% of the time and setups without one 34%. Both made nothing: a
CISD puts you closer to the target and further from the stop.

This does not show the CISD is useless on a real market. It shows a higher hit rate alone proves nothing.

<p align="center"><img src="chart.svg" width="100%" alt="Random prices, three rows, each with the share that reached the target beside a coin flip with the same stops and targets. All setups: 45.3% reached, coin 45.2%. With CISD: 50.3%, coin 50.1%. Without CISD: 33.7%, coin 33.8%. Average per setup before costs: 0.00 times the risk in each row."></p>

The CISD (change in state of delivery) is the confirmation many traders of the TTrades / ICT Fractal Model wait for. We
wanted to know what the free [Fractal Model script](../../indicators/fractal-model/README.md) would print on a chart
where nothing can work. So we made charts of random prices and ran its counting rule on them.

## Run it

```bash
node research/cisd-on-random-prices/run.mjs     # about 20 seconds; writes results.json and chart.svg
node research/cisd-on-random-prices/test.mjs    # the checks
```

Node 20 or newer, nothing to install, no network, no market data. The random numbers are seeded, so you get the same
files, byte for byte.

## The rule

The same words stand at the top of the Pine script and of [`coin-line.mjs`](coin-line.mjs).

- Setup: C2 trades beyond exactly one side of C1 and closes back inside.
- Reference: the open of the first chart candle after C2 closes.
- Stop: C2's swept extreme. Target: C1's other side. A setup already at or beyond either is skipped.
- Result: which of the two is touched first. Both in one candle counts as the stop. Open setups are shown apart.
- Coin: the average of risk / (risk + reward).
- Smallest gap this many setups could show: 2 x sqrt(sum of p(1-p)) / n, where p is each setup's risk / (risk + reward).
- CISD: the first chart close, before C2 closes, back through the open of the run of candles that made the swept extreme.

C1 and C2 are two closed higher-timeframe candles in a row.

## The prices

- Price moves one tick at a time, up or down with equal chance. It has no memory and no direction.
- Every chart candle holds 480 ticks. In the "changing" charts it holds 480 to 7,680, drifting slowly, so quiet and busy
  hours come in clusters as they do on a market.
- Four pairings: 4, 12, 16 and 24 chart candles in one higher-timeframe candle. 12 is 5 minutes in 1 hour, 16 is 15
  minutes in 4 hours, and 24 is 1 hour in 1 day.
- 400 charts of each kind, 300 higher-timeframe candles on each: 3,200 charts.

## The result

All three rows always stand together. "Without CISD" is the group the CISD leaves out, not the model before you add the
CISD: that is "All setups".

| Candles | Volatility | Row | Reached | Coin | Average, in risks | Setups |
|--:|---|---|--:|--:|--:|--:|
| 4 | constant | All setups | 45.6% | 45.7% | -0.01 | 40,545 |
| 4 | constant | With CISD | 58.5% | 59.1% | -0.01 | 9,802 |
| 4 | constant | Without CISD | 41.5% | 41.4% | 0.00 | 30,743 |
| 12 | constant | All setups | 45.6% | 45.3% | 0.00 | 41,129 |
| 12 | constant | With CISD | 51.7% | 51.2% | 0.01 | 25,519 |
| 12 | constant | Without CISD | 35.8% | 35.7% | -0.01 | 15,610 |
| 16 | constant | All setups | 45.3% | 45.2% | 0.00 | 41,444 |
| 16 | constant | With CISD | 50.3% | 50.1% | 0.00 | 29,022 |
| 16 | constant | Without CISD | 33.7% | 33.8% | 0.00 | 12,422 |
| 24 | constant | All setups | 45.3% | 45.2% | 0.00 | 41,408 |
| 24 | constant | With CISD | 48.9% | 48.9% | 0.00 | 32,869 |
| 24 | constant | Without CISD | 31.1% | 30.8% | 0.02 | 8,539 |
| 4 | changing | All setups | 45.3% | 45.0% | 0.00 | 40,196 |
| 4 | changing | With CISD | 59.3% | 58.8% | 0.01 | 9,559 |
| 4 | changing | Without CISD | 40.9% | 40.7% | 0.00 | 30,637 |
| 12 | changing | All setups | 44.7% | 44.5% | 0.00 | 39,195 |
| 12 | changing | With CISD | 50.7% | 50.5% | 0.00 | 23,862 |
| 12 | changing | Without CISD | 35.4% | 35.1% | 0.00 | 15,333 |
| 16 | changing | All setups | 44.4% | 44.5% | 0.00 | 38,821 |
| 16 | changing | With CISD | 49.7% | 49.6% | 0.00 | 26,682 |
| 16 | changing | Without CISD | 32.8% | 33.2% | 0.00 | 12,139 |
| 24 | changing | All setups | 44.2% | 44.1% | 0.00 | 38,073 |
| 24 | changing | With CISD | 48.0% | 47.9% | 0.00 | 29,753 |
| 24 | changing | Without CISD | 30.4% | 30.3% | 0.00 | 8,320 |

"Candles" is the number of chart candles in one higher-timeframe candle. "Average, in risks" is what one setup made before costs: a stop costs 1, a target pays its distance divided by the
risk. No row is far from zero, and spread and fees would come off that.

**Why the CISD group reaches the target more often.** The CISD is a move away from the swept extreme. When C2 closes
after one, price already stands closer to C1's other side and further from the stop. In the 16-candle charts the middle
setup with a CISD aims at 1.05 times its risk, the middle one without at 2.12 times. A closer target is hit more
often and pays less. On random prices the two cancel out.

So waiting for the CISD moves the hit rate from 45% (all setups) to 50%, and the money stays where it was.

## What one chart can tell you

One of these charts gives about 100 setups, and 100 setups can't show a small gap. This is how often the script prints
**too few to tell from a coin flip** when the setups truly reach the target more often than the coin:

| Setups on the chart | No true gap | True gap of 5 points | True gap of 10 points |
|--:|--:|--:|--:|
| 30 | 96% | 91% | 77% |
| 60 | 96% | 87% | 61% |
| 100 | 96% | 81% | 43% |
| 200 | 96% | 67% | 14% |
| 400 | 96% | 43% | 1% |
| 1,000 | 96% | 7% | 0% |

So "too few to tell" is not "useless". It means this chart can't answer the question.

The other error happens too. On random prices, 4 to 11 charts in 100 print **further from a coin flip than chance
usually gives** in at least one of the three rows. Test many symbols and settings and some will look good by luck.

## What this does not show

- Real markets are not random walks. This says what the count looks like when there is nothing to find, so that you can
  compare your own chart with it.
- We tested the C2 closure rule only, not a trader's bias or point of interest.
- The CISD here is one written rule. Another rule gives other numbers.
- The numbers depend a little on how fine the prices are. With 120 ticks in a candle in place of 480, the 16-candle rows
  read 45.9%, 50.5% and 34.5%.
- Here a higher-timeframe candle is a fixed number of chart candles. On a chart, TradingView's own clock decides.
- No costs are taken off.

## Checks

- `test.mjs` runs small charts made by hand (target first, stop first, both in one candle, still open, a two-sided
  sweep) and the whole study again, and compares the tables on this page with [`results.json`](results.json).
- A second program, written apart from this one with its own random charts and its own CISD code, gave 45.2%, 50.0% and
  34.0% for the 16-candle charts, against coins of 45.0%, 49.6% and 34.1%.
- We ran the Pine script itself on 24 random charts in PineTS, an independent open-source Pine runtime. Its table and
  its C2 labels matched `coin-line.mjs` on every one. That is not a run on TradingView.

Found a mistake, or a rule you think is fairer? [Tell us](https://github.com/srarr/proea-indicators/issues).

---

MIT © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.) · Not affiliated with TTrades · Not financial advice
