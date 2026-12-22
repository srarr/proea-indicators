# RSI(14) above 50 is price above the 27 EMA: check it on your own chart (free Pine Script v6)

RSI(14) above 50 and price above the 27 EMA are the same signal. Not similar: the same. These
18 lines of code count, on your own chart, every closed bar on which the two give different answers.

## What it draws

- **The line:** EMA(27) of the close.
- **The background:** blue while RSI(14) is above 50, orange while it isn't. It starts at bar 401, where the count
  starts. The colour changes when the price is on the other side of the line. On the candle still forming it can change
  back; the count reads closed candles only.
- **The count,** in the top right corner: `Bars checked 19600, disagreements 0`. Your number of bars will differ.

> The script compiles on TradingView with 0 errors and 0 warnings. It is not yet seen on a live chart by us. If yours
> shows a disagreement, tell us the symbol and timeframe in [an issue](https://github.com/srarr/proea-indicators/issues).

## Install

1. Copy [`rsi-50-is-ema-27.pine`](rsi-50-is-ema-27.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**. To see the RSI itself, add TradingView's own RSI with length 14.

There are no settings and no alerts.

## Why they are the same

- RSI(14) uses Wilder's average of 14. Each bar it moves 1/14 of the way to the new value. So does an EMA of 27,
  because 2 ÷ (27 + 1) = 1/14.
- RSI is above 50 when the average gain is above the average loss. The gap between those two averages is the distance
  from the close to EMA(27), divided by 13. So both change sides on the same bar.

The same holds for other lengths: RSI(n) above 50 is a close above EMA(2n − 1). RSI(7) goes with EMA(13), RSI(21) with
EMA(41). The four steps in full are in
[the overlap engine](../../overlap/README.md#why-rsi14-above-50-is-price-above-the-27-ema).

If you use both as two confirmations, you count one opinion twice. This is about the 50 line only: RSI at 70 and 30, or
a divergence, is another question.

## What we counted

0 disagreements in 320,000 bars of random walks and 13,653 weekly bars of Federal Reserve exchange rates, after 400
warm-up bars. That was with our own code, not on TradingView. Where they can part:

- **Before bar 400.** The two averages start from different first values, so the early bars differ now and then.
- **A price that doesn't move for hundreds of bars.** Both gaps shrink until only rounding error is left.
- **Coins with many zeros.** Pine's comparisons keep nine decimals, so the script compares the close and the EMA in
  ticks. `close > ema` on its own would miss small differences at a price of 0.00001.

**This is not our finding.** Giorgos Siligardos wrote in *Reverse Engineering RSI* (Technical Analysis of Stocks &
Commodities, V.21:6) that Wilder's average of k is an EMA of 2k − 1. A TradingView idea of 2 February 2023 by
Zeiierman,
[What if RSI and EMA produce similar results?](https://www.tradingview.com/chart/DE30EUR/AlwGwEHh-What-if-RSI-and-EMA-produce-similar-results/),
tested it on charts: RSI crossing 50 matches price crossing an EMA of 2 × the RSI length − 1, so EMA 27 for RSI 14.

## Next

[Duplicate Indicator Finder](../duplicate-indicator-finder/README.md): the same question for 21 common signals and for
your own indicators, on your chart. It measures overlap, not edge.

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · Not financial advice
