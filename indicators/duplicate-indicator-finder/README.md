# Duplicate Indicator Finder for TradingView: which of your indicators say the same thing (free Pine Script v6)

Tick the indicators you use. On every closed bar of your own chart the finder asks each one yes or no, then tells you
which two are closest to copies, which one to drop first, and how many separate votes the whole set casts.
No chart open? [Ask the same question in your browser](https://proea.app/en/tools/duplicate-indicator-finder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=finder_browser).

```text
5 indicators, about 1.3 votes
RSI, Stochastic, CCI, Bollinger %B,
EMA 20
Closest pair: the same on 95% of bars
CCI and Bollinger %B
Drop first: Bollinger %B
The other 4 hold about 1.3 votes
All 5 agree on 83% of bars
Overlap, not edge. A coin flip adds votes too.
```

That is the table's text with the average numbers of 320,000 random-walk bars. Yours prints your own chart's numbers,
how many bars it counted and since when.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/overlap-hero-dark.svg">
    <img src="../../assets/overlap-hero-light.svg" width="100%" alt="Ten indicators beside ten coin flips over 120 bars. The ten indicator rows look nearly the same: all ten agree on 72 of 120 bars. The coin rows look like noise: all ten agree on 0 of 120 bars.">
  </picture>
</p>

**Ten indicators. Ten coin flips.** The picture is a seeded random walk, not a screenshot. One pair is exact: RSI(14)
above 50 and price above the 27 EMA are the same signal. [Check that on your chart](../rsi-50-is-ema-27/README.md) with
18 lines of code.

> The script compiles on TradingView with 0 errors and 0 warnings. It is not yet seen on a live chart by us. If the
> table looks wrong on yours, tell us in [an issue](https://github.com/srarr/proea-indicators/issues).

## Install in 60 seconds

1. Copy [`duplicate-indicator-finder.pine`](duplicate-indicator-finder.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**.
4. Open the script's settings and tick what you use, up to 12 at a time. RSI, Stochastic and MACD above 0 are on at the
   start.

The chart needs at least 500 closed bars: the first 400 are warm-up and aren't counted. The table's corner and its
text size are at the bottom of the settings.

## Add your own indicator

There are four slots, for any indicator that draws a line.

1. Put the indicator on the same chart first. Your TradingView plan limits how many indicators you can load on a chart,
   and the finder is one of them.
2. In the finder's settings, under **Your own indicators**, pick a rule in **Slot 1**:

   | Rule | Yes when | Fits |
   |---|---|---|
   | Price above it | The close is above the line | An average, a trend line or a band drawn on the price |
   | It is above level X | The line is above the number X | An oscillator: X is 50 for an RSI-like line, 0 for a MACD-like one |

3. In the list beside the rule, pick the indicator's line. For the second rule, type X in the box after it.
4. Give it a name, so you know it in the table. The table shows the first 20 characters.

TradingView lists lines only: an indicator that draws just labels, boxes or a table has nothing to pick, and a
strategy can't be picked. A bar on which the line has no value is left out for every indicator. Many Supertrend
scripts draw one line for up and one for down, each empty half of the time, so use the Supertrend switch for that.

## How to read the table

| Line | What it says |
|---|---|
| 5 indicators, about 1.3 votes | How many separate opinions the set holds. Five copies of one indicator cast 1 vote; five unrelated ones cast 5; a mix lands between. An indicator that always says the opposite of another counts as its copy |
| Closest pair | The two that gave the same answer most often, and on what share of bars |
| Drop first | The one the others already cover best: without it, the most votes are left. It doesn't say the indicator is bad. When no two agree, or disagree, on 60% of bars, it says there is nothing to drop |
| All 5 agree | The share of bars on which every one said yes, or every one said no |
| If you add | Your set with one more signal, picked under **If I add**. The two scores have two decimals |
| One answer on every bar | An indicator that never changed its mind on this chart. Nothing can be compared, so it counts as unrelated. In a slot, it often means that the line is still set to `close` |
| Bars counted since | The closed bars behind these numbers, and the first one's date |

**One more indicator can lower the score.** Each one counts the same, so copies outvote the rest. Then the table says
which one it repeats: "Adding CCI lowered it: it repeats Stochastic, so your count leans harder on one opinion."

**Overlap, not edge.** A coin flip adds votes too, and it knows nothing. More votes means less overlap. It doesn't mean
a better set, and a low score doesn't show that an indicator is useless.

The score is n × n ÷ (the sum of phi × phi over every ordered pair, each indicator with itself included). phi is the
correlation of two yes/no answers. The same rules and formula, with the numbers behind them, are in
[the overlap engine](../../overlap/README.md).

<details>
<summary><b>The 21 rules</b> (each switch's tooltip has its own)</summary>

| Switch | Yes when |
|---|---|
| RSI | RSI(14) above 50 |
| Stochastic | Close above the middle of the 14-bar high-low range (the same as raw %K above 50, or Williams %R above -50) |
| CCI | CCI(20) above 0 |
| Bollinger %B | Close above SMA(20) (the same as Bollinger %B above 0.5) |
| MACD above 0 | MACD(12, 26) above 0 |
| MACD over signal | MACD(12, 26) above its 9-bar signal line |
| Momentum | Close above the close 10 bars back |
| Awesome Oscillator | Awesome Oscillator above 0 |
| Supertrend | Supertrend(3, 10) points up |
| Ichimoku Kijun | Close above the middle of the 26-bar high-low range (the Kijun line) |
| +DI over -DI | +DI(14) above -DI(14) |
| Parabolic SAR | Close above Parabolic SAR(0.02, 0.02, 0.2) |
| Heikin Ashi | Heikin Ashi candle is green (its close above its open) |
| McGinley | Close above McGinley Dynamic(14) |
| EMA 20 | Close above EMA(20) |
| EMA 50 | Close above EMA(50) |
| SMA 200 | Close above SMA(200) |
| EMA 9 over 21 | EMA(9) above EMA(21) |
| EMA 20 over 50 | EMA(20) above EMA(50) |
| ADX 25 | ADX(14) at 25 or more |
| Bollinger width | Bollinger band width(20, 2) above its own 20-bar average |

</details>

## Limits

- **Side of the line only.** The switches ask "above or below". If you use RSI for 70 and 30 or for divergence, this
  says nothing about it.
- **One setting each.** RSI(7) is another signal than RSI(14). For your own length, put that indicator on the chart and
  use a slot.
- **The numbers belong to your chart.** Another symbol, timeframe or date range moves them. Read the score as "about".
- **It reads the lines as they stand on the chart.** If an indicator redraws its past, the finder counts the redrawn
  line. On a Heikin Ashi or Renko chart it reads those prices.
- **Closed bars only.** The bar still forming isn't counted. No other symbol or timeframe is read.
- **It tells you what overlaps, not what to trade.** It has no alerts and gives no entries.

## Next

- Free: [Does the smaller stack still take the same trades? Run it on your own price file](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=finder_stacktest).
- Paid: rebuilding a stack means trying many, and some will look good by luck. Pine Evolution Lab and Pine Quant
  Studio, in the Complete Suite, $149 once, are built to test for that: [see what they do](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=finder_suite#finder).

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · Not financial advice
