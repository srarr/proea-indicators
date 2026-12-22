# CRT indicator for TradingView: candle range theory (free Pine Script v6)

<img src="../../assets/crt-candle-range-theory.png" alt="CRT: Candle Range Theory: illustration of the rule, C1's range, C2 sweeping its low and closing inside, C3 reaching C1's high" width="100%">

Candle range theory (CRT) reads three higher-timeframe candles in a row. This script marks each time the second one
swept one side of the first one's range and closed back inside it, boxes that range while the third candle forms, says
whether the third candle reached the range's other side, and counts both on your chart. Every mark is made on a closed
candle.

## What it marks

- **C1:** a closed higher-timeframe candle. Its high and low are the range.
- **C2:** the next higher-timeframe candle. Once it has closed, the script checks whether it went beyond one side of
  C1's range (not both) and closed back inside. If it did, a box covers C1's range with a dotted line at its 50%, and a
  label reads "C2 · low swept · inside C1" (bullish) or "C2 · high swept · inside C1" (bearish).
- **C3:** the candle after C2. The box runs along it. When C3 closes, a label reads "C3 reached C1 high",
  "C3 reached C1 low" or "C3 did not reach".
- **The count:** a table at the bottom right reads "CRT on this chart: 12 setups · C3 reached C1's other side: 7
  (58%) · a count on the loaded bars, not a backtest" (the numbers here are an example). A setup counts once its C3 has
  closed.

**Higher timeframe, automatic:** 1m reads 15m, 5m reads 1H, 15m reads 4H, 1H reads 1D, 4H reads 1W, above that 1M. Turn
automatic off to choose your own; it must be above the chart's.

## The rule

- **Bullish C2:** C2's low is below C1's low, C2's high is not above C1's high, and C2 closed strictly between C1's low
  and C1's high. It swept C1's low only and closed back inside.
- **Bearish C2:** the mirror. C2's high is above C1's high, C2's low is not below C1's low, and C2 closed strictly
  between C1's high and C1's low.
- **C3 reached C1's other side:** after a bullish C2, a closed chart candle inside C3 with a high at or above C1's high;
  after a bearish C2, one with a low at or below C1's low. A setup is closed when C3 closes, before the next C2 is read.
- The higher-timeframe candles are requested with an offset of one candle (`[1]` with `lookahead_on`), so the script
  never reads a candle that is still forming. Boxes, lines and labels are drawn on closed chart candles only, and a box
  only grows to the right while C3 forms.

```pine
// at the first chart bar of a new higher-timeframe candle:
// C2 is the candle that just closed ([1]), C1 the one before it ([2])
bullC2 = pL1 < pL2 and pH1 <= pH2 and pC1 > pL2 and pC1 < pH2
bearC2 = pH1 > pH2 and pL1 >= pL2 and pC1 < pH2 and pC1 > pL2

// on every closed chart candle of C3
reached = bullish ? high >= C1_high : low <= C1_low
```

## Settings

| Setting | Default | What it does |
|---|---|---|
| Automatic higher timeframe | on | Picks C1's timeframe from the chart's, as listed above |
| Higher timeframe when automatic is off | 60 | Your own C1 timeframe |
| Show the count table | on | The tally at the bottom right |
| Bullish / Bearish | teal (#089981) / red (#f23645) | Colours |

## Alerts

Bullish CRT: C2 swept C1's low and closed inside · Bearish CRT: C2 swept C1's high and closed inside · CRT: C3 reached
C1's other side

The two CRT alerts fire on the close of the first chart candle after C2 has closed; the C3 alert fires once per setup,
on the first closed chart candle of C3 that reaches C1's other side.

## How to add it

1. Copy [`crt-candle-range-theory.pine`](crt-candle-range-theory.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**.

Step by step, with fixes for paste errors: [how to add a Pine Script to TradingView](https://proea.app/en/blog/how-to-add-pine-script-to-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=crt_how-to-add).

## What it leaves out on purpose

No CISD, no C4 projection, no higher-timeframe candles drawn beside price, and no strategy twin with entry experiments
to backtest it. This script is the C2 rule and the C3 test, written fresh; it isn't a cut-down copy of a desk's code.
[Fractal Model](../fractal-model/README.md), free in this repository, adds the CISD.

### Its full desk

**Fractal Model Desk** reads the turn inside the three candles: the CISD, how fast and how straight price came back, and
its size against ATR. It follows C3 and C4, and keeps the reason each setup passed or ended. The marks alone (CISD, C3
and C4) are free in Fractal Model, linked above. The library also holds the strategy with the 108 settings we tested;
none of the 108 held up. It is one of 19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source. [See this file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=crt-candle-range-theory_compare#crt).

The **Complete Suite, $149 once**, holds Pine Pro Library plus 12 tools with their source and all 8 PDF guides
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=crt_suite#suite)). 7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time.

## Related reading

- [Candle range theory (CRT) in three candles](https://proea.app/en/blog/candle-range-theory?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=crt_explainer)
- [The most-boosted CRT indicators on TradingView, code-read](https://proea.app/en/blog/best-crt-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=crt_roundup)

Candle range theory is a public trading concept; this script is our reading of its C2 rule. The count is of this chart's loaded bars, not a backtest. Nothing here is financial advice.

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
