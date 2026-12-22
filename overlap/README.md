# The overlap engine: which of your indicators say the same thing

RSI(14) above 50 and price above the 27 EMA are the same signal. Not similar: the same. This folder measures that kind
of overlap for 21 common yes/no signals. It holds the rules, the numbers, the code and the pictures.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/overlap-hero-dark.svg">
    <img src="../assets/overlap-hero-light.svg" width="100%" alt="Ten indicators beside ten coin flips over 120 bars. The ten indicator rows look nearly the same: all ten agree on 72 of 120 bars. The coin rows look like noise: all ten agree on 0 of 120 bars.">
  </picture>
</p>

**Ten indicators. Ten coin flips.** These ten say the same thing on about half of all bars. Ten unrelated yes/no
answers would do it on 1 bar in 500. The picture is one seeded random walk: the first in the list whose share is
within 3 points of the average, not one picked by eye. The rule behind each name is in [the map](#the-map).

```
node overlap/overlap.mjs rsi macd0 stoch                 # a card for this stack
node overlap/overlap.mjs rsi macd0 stoch --add cci       # what one more signal does
node overlap/overlap.mjs rsi macd0 stoch --csv my.csv    # the same on your own bars
```

Plain names work too: `"ema 20"`, `adx`, `stochastic`. The card then says which rule it took (`Read as`, or `read_as` with `--json`).
`macd` and `bollinger` can each be two rules, so it asks which one you mean. A length that no signal has, such as `ema 21`, is refused.

Node 20 or newer, nothing to install. Your price file stays on your computer: the code makes no network call. For the
same answer inside TradingView, use the
[Duplicate Indicator Finder](../indicators/duplicate-indicator-finder/README.md).

## What matrix.json holds

Other code reads [`matrix.json`](matrix.json). Every share in it is a fraction from 0 to 1. Rows and columns follow
the order of `signals`. The top-level numbers come from the random walks; a field called `fed` holds the same measure
on the Federal Reserve bars.

| Field | Shape | What it is |
|---|---|---|
| `version`, `method` | text | The version of this file, the formulas, the rounding, the 400 warm-up bars |
| `signals` | 21 × `{ id, label, rule, kind }` | `kind` is `oscillator`, `trend`, `average` or `filter` |
| `sets.walks`, `sets.fed` | objects | What was measured. `sets.fed` also has its own `phi` and `agree` |
| `phi` | 21 × 21 | Correlation of two yes/no answers, −1 to 1. This table gives the votes |
| `agree` | 21 × 21 | Share of bars on which two signals give the same answer |
| `ten` | `{ ids, votes, all_agree, … }` | The ten in the picture. `picture` has the 120 bars that were drawn |
| `stacks` | 8 × `{ id, label, ids, votes, all_agree, closest, drop_first, fewer_votes_than, fed }` | The table below |
| `ranks` | by size, `"2"` to `"6"` | How the votes of every stack of that size spread: `lowest`, `p10`, `p25`, `median`, `p75`, `p90`, `highest` |
| `identities` | list of `{ a, b, proof }` | Pairs that are one formula. The first one has the counts for RSI and EMA(27) |
| `other_measures` | object | The numbers in the limits section, every other set of ten among them |

[`overlap.mjs`](overlap.mjs) exports `phi(a, b)`, `agree(a, b)`, `votes(ids)`, `allAgree(ids)`, `closestPair(ids)`,
`dropFirst(ids)`, `repeats(ids)`, `addEffect(ids, id)` and `rank(ids)`. Each takes a table as its last argument: leave it out for the
walks, or pass `measure([bars])` for your own bars. `allAgree` needs every bar, so without a table it measures the
walks again (about one second). Four rules for edge cases: no signal gives 0 votes and one gives 1; a signal that
never changed its answer has a correlation of 0 with the others; `rank` answers for 2 to 6 signals only; the card says
there is nothing to drop when no two signals agree, or disagree, on 60% of bars.

## The score

Each signal is a yes or a no on every closed bar. phi is the correlation of two such answers. Then

    votes = n × n ÷ (the sum of phi × phi over every ordered pair, each signal with itself included)

Ten copies of one signal give 1 vote. Ten unrelated signals give 10. A mix lands between, because copies outvote the
rest. It measures overlap, not edge: **a coin flip adds votes too**, and it knows nothing.

| Stack | Signals | Votes, walks | Votes, Fed bars | All agree, walks |
|---|---|---|---|---|
| The ten in the picture | 10 | 1.90 | 1.91 | 57% |
| RSI + Stochastic + CCI + Bollinger %B | 4 | 1.32 | 1.33 | 83% |
| RSI + Stochastic + CCI + Bollinger %B + EMA 20 | 5 | 1.31 | 1.32 | 83% |
| RSI + MACD above 0 + Stochastic | 3 | 1.68 | 1.68 | 71% |
| EMA 20 + EMA 50 + SMA 200 | 3 | 1.84 | 1.87 | 66% |
| Supertrend + Kijun + Parabolic SAR | 3 | 1.97 | 1.81 | 62% |
| RSI + MACD over signal + EMA 20 over 50 | 3 | 2.34 | 2.33 | 47% |
| Bot Stack, our own: McGinley + ADX 25 + Supertrend + RSI + Bollinger width | 5 | 2.98 | 2.97 | 21% |

In this table every score of the Fed bars is within 0.2 votes of the walks.

Our own [Bot Stack](../strategies/bot-stack/README.md) is in the table, under 3 votes for 5 roles. McGinley and RSI
give the same answer on 97% of bars, so those two roles are close to one. Its two filters, ADX and band width, take no
side at all: that is why they add votes, and it says nothing about whether they help.

## Why RSI(14) above 50 is price above the 27 EMA

1. Wilder's average of 14 moves 1/14 of the way to each new value. So does an EMA of 27, because 2 ÷ (27 + 1) = 1/14.
2. RSI(14) is above 50 when the average gain is above the average loss. Call the difference W. Each bar, W = 13/14 of
   the last W + 1/14 of the price change.
3. Call D the close minus its EMA(27). Each bar, D = 13/14 of the last D + 13/14 of the price change.
4. Both forget the past at the same speed and take in the same change, 13 times larger in D. So D = 13 × W, and both
   cross zero on the same bar.

The same steps give RSI(n) above 50 = close above EMA(2n − 1): RSI(7) and EMA(13), RSI(21) and EMA(41).

We counted it with the full RSI formula, after 400 warm-up bars: 0 disagreements in 320,000 bars of random walks and
13,653 weekly bars of Federal Reserve exchange rates.

**This is not our finding.** Giorgos Siligardos wrote in *Reverse Engineering RSI* (Technical Analysis of Stocks &
Commodities, V.21:6) that Wilder's average of k is an EMA of 2k − 1, and used it to turn an RSI level back into a
price. A TradingView idea of 2 February 2023 by Zeiierman,
[What if RSI and EMA produce similar results?](https://www.tradingview.com/chart/DE30EUR/AlwGwEHh-What-if-RSI-and-EMA-produce-similar-results/),
tested it on charts: RSI crossing 50 matches price crossing an EMA of 2 × the RSI length − 1, so EMA 27 for RSI 14.

## The map

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/overlap-map-dark.svg">
    <img src="../assets/overlap-map-light.svg" width="100%" alt="A staircase of 21 indicators sorted by agreement with RSI. McGinley, EMA 20, Kijun, DI, Bollinger %B, EMA 50 and CCI agree with RSI on 90% of bars or more. ADX and Bollinger width agree with everything on about half of the bars, like a coin.">
  </picture>
</p>

| id | Signal | Yes when | Same answer as RSI |
|---|---|---|---|
| `rsi` | RSI | RSI(14) above 50 |  |
| `stoch` | Stochastic | Close above the middle of the 14-bar high-low range (the same as raw %K above 50, or Williams %R above -50) | 87% |
| `cci` | CCI | CCI(20) above 0 | 90% |
| `pctb` | Bollinger %B | Close above SMA(20) (the same as Bollinger %B above 0.5) | 91% |
| `macd0` | MACD above 0 | MACD(12, 26) above 0 | 83% |
| `macdsig` | MACD over signal | MACD(12, 26) above its 9-bar signal line | 72% |
| `mom` | Momentum | Close above the close 10 bars back | 83% |
| `ao` | Awesome Oscillator | Awesome Oscillator above 0 | 83% |
| `supertrend` | Supertrend | Supertrend(3, 10) points up | 82% |
| `kijun` | Ichimoku Kijun | Close above the middle of the 26-bar high-low range (the Kijun line) | 93% |
| `di` | +DI over -DI | +DI(14) above -DI(14) | 91% |
| `psar` | Parabolic SAR | Close above Parabolic SAR(0.02, 0.02, 0.2) | 76% |
| `ha` | Heikin Ashi | Heikin Ashi candle is green (its close above its open) | 73% |
| `mcginley` | McGinley | Close above McGinley Dynamic(14) | 97% |
| `ema20` | EMA 20 | Close above EMA(20) | 95% |
| `ema50` | EMA 50 | Close above EMA(50) | 90% |
| `sma200` | SMA 200 | Close above SMA(200) | 70% |
| `ema9x21` | EMA 9 over 21 | EMA(9) above EMA(21) | 87% |
| `ema20x50` | EMA 20 over 50 | EMA(20) above EMA(50) | 73% |
| `adx25` | ADX 25 | ADX(14) at 25 or more | 51% |
| `bbw` | Bollinger width | Bollinger band width(20, 2) above its own 20-bar average | 50% |

Some of these are one formula written twice: raw %K above 50, Williams %R above −50 and a close above the middle of
the range; %B above 0.5 and a close above SMA(20); MACD above 0 and EMA(12) above EMA(26).

## Limits

- **Side of the line only.** These are "above or below" conditions. Overbought and oversold triggers overlap much
  less: RSI above 70, %K above 80, CCI above 100 and %B above 1 hold about 2.4 votes of 4.
- **There is more than one way to count.** The ten score 1.4 by the variance of the count, 1.9 here, and 3.1 and 4.5
  by two entropy measures. We chose this one because it is simple and stays between 1 and n. Read it as "about 2", not
  as a decimal.
- **One more signal can lower the score.** Every signal counts the same, so duplicates outvote the rest. Adding one
  signal to a stack of two to five lowered the score in 39% of 455,259 cases. Nine copies of RSI plus ADX 25 score
  1.22, although they hold two different signals.
- **A coin flip adds votes too.** RSI plus a coin scores 2.0. In a stack with copies a coin adds less than one vote,
  but it always adds. More votes means less overlap. It does not mean a better stack, and a low score does not show
  that an indicator is useless.
- **The coins change on every bar and the indicators change slowly.** That makes the right side of the picture look
  busier, but it is not why the left side agrees. Read each of the ten on its own, unrelated random walk, so that they
  are just as slow, and all ten agree on 0.2% of bars, about 1 in 500, like the coins. On one shared walk they agree on
  57%.
- **Your chart will differ.** On nine of ten of our random-walk charts of 1,600 bars the ten hold from 1.8 to 2.0 votes
  and agree on 54% to 61% of bars. Those walks have steady volatility. A real chart, an intraday one above all, can sit
  outside that range: expect about 2 votes and about half of the bars. All ten agree on 57% of bars on the walks and
  57% on the Fed bars. 99% of all 20,349 stacks of five score within 0.2 votes on both sets. The largest gap, 0.46, is
  in a stack with Supertrend and Parabolic SAR, which read highs and lows.
- **Another ten agrees less.** Our ten overlap more than most. The 19 direction signals here make 92,378 sets of ten:
  the middle set agrees on 38% of bars, nine in ten sets agree on 29% to 51%, and about 1% agree more often than ours.
  Ten unrelated answers agree on 0.2%.
- **Early bars differ.** RSI and the EMA start from different first values and disagree about 1.5 times a chart before
  bar 400. The pair can also part on a chart where price has not moved for hundreds of bars.
- **Default settings only.** Another length is another signal. Use `--csv` for your market; the settings stay the
  same.

## Data

- **Walks:** 200 seeded random walks of 2,000 bars, zero drift, 60 steps inside each bar. No market data.
- **Fed bars:** weekly bars of EURUSD, GBPUSD, USDJPY, AUDUSD, USDCAD and USDCHF. Source: Board of Governors of the
  Federal Reserve System (US), H.10 Foreign Exchange Rates. The Board says: "Unless otherwise indicated, information
  on Board's website is in the public domain and may be copied and distributed without permission." The high and low
  of a week are its highest and lowest daily rate, not the traded high and low. Details:
  [data/SOURCE.md](data/SOURCE.md).

`node overlap/build.mjs` writes `matrix.json` and the four pictures again, byte for byte. `node overlap/test.mjs`
checks the maths, the files, the tables and the numbers in the limits. Code: MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.).
Not financial advice.
