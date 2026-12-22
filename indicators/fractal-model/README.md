# Fractal Model indicator for TradingView: TTrades CRT + CISD, C1 to C4 (free Pine Script v6)

<img src="../../assets/fractal-model.png" alt="Fractal Model: CRT + CISD: illustration of the rule" width="100%">

[简体中文](README.zh-CN.md)

TTrades' Fractal Model on your chart, from C1 to C4, decided on closed candles. Its C2 rule is candle range theory
(CRT): one higher-timeframe candle's range, swept on one side, closed back inside. The script also counts how often
these setups reach C1's other side, beside what a coin flip would reach with the same stops and targets.

This is the ICT / TTrades **Fractal Model** (higher-timeframe candle, sweep, CISD, lower-timeframe confirmation), not Bill Williams' fractals (the 5-candle swing arrows); for those, TradingView's built-in Williams Fractals indicator draws them.

> The script compiles on TradingView with 0 errors and 0 warnings. We have not yet looked at this version on a live
> chart. If something looks wrong on yours, tell us in [an issue](https://github.com/srarr/proea-indicators/issues).

## What it draws

- **C1:** the last closed higher-timeframe candle. Its high and low are dotted while the next candle (C2) forms.
- **The sweep:** a triangle marks the first sweep of C1's low or high.
- **CISD:** after a sweep, the first chart close back through the open of the run of candles that made the swept
  extreme. A wick through it doesn't count. A deeper sweep moves the line to the run that made the new extreme.
- **C2:** when C2 closes, a label if it swept one side of C1 (not both) and closed strictly back inside C1's range.
- **C3 and C4:** a label when each one opens, as long as C2's swept extreme still holds.
- **C2's swept extreme:** a level that runs until price trades past it or C4 closes. A small x marks the break. A touch
  at the exact price is no break.
- **The last four higher-timeframe candles** beside price, named C1 to C4, with the one still forming as an outline.
  **C2?** is a candle that may still become C2.
- **The coin line:** a small table, explained [below](#the-coin-line).

**Higher timeframe, automatic:** 1m reads 15m, 5m reads 1H, 15m reads 4H, 1H reads 1D, 4H reads 1W, above that 1M. Turn
automatic off to choose your own; it must be above the chart's, and best a whole multiple of it.

## Install

1. Copy [`fractal-model.pine`](fractal-model.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**.

The candles beside price need room. If they are cut off, drag the time axis or widen the right margin in the chart's
settings.

## Alerts

Every alert fires at the close of a chart candle, never on one that is still open. On a 5-minute chart that reads 1H,
"C3 open" for the 10:00 candle fires at 10:05.

| Alert | When |
|---|---|
| Bullish CISD after C1's low was swept | The CISD, while C2 is still forming |
| Bearish CISD after C1's high was swept | The same on the other side |
| C2 closed back inside C1 (bullish) | The first chart candle after C2 has closed |
| C2 closed back inside C1 (bearish) | The same on the other side |
| C3 open, C2's low holds (bullish) | The same candle, if it did not trade past C2's low |
| C3 open, C2's high holds (bearish) | The same on the other side |
| C4 open, C2's low holds (bullish) | C4's first chart candle has closed, and C2's low held all through C3 |
| C4 open, C2's high holds (bearish) | The same on the other side |
| C2's swept low was broken | Price traded below it in C3 or C4 |
| C2's swept high was broken | Price traded above it in C3 or C4 |

The first four are the alerts this script always had, under the same names. To get C3 and C4 alerts only when C2 had
its CISD, turn on **C3 and C4 alerts only when C2 had a CISD**.

**For a webhook:** turn on **Also send each event as JSON** and create one alert on **Any alert() function call**. Each
closed candle with an event sends one message. This one is made up:

```json
{"src":"FractalModel","symbol":"OANDA:XAUUSD","tf":"5","htf":"60","closed_at":"2026-12-22T10:05:00Z","close":2650.40,"places_order":false,"events":[{"event":"c2_closed","side":"bullish","level":2641.15,"cisd":true},{"event":"c3_open","side":"bullish","level":2641.15,"cisd":true}]}
```

`event` is `cisd`, `c2_closed`, `c3_open`, `c4_open` or `extreme_broken`. `level` is the CISD line for a `cisd` and
C2's swept extreme for the others. Read the whole `events` list, not only its first entry: `c3_open` always comes in
the same message as its `c2_closed`, and a `cisd`, a `c4_open` or an `extreme_broken` can be in it too. The message says what happened. It places no order and holds no size, stop or target.

## The coin line

Do these setups reach C1's other side more often than a coin flip would? The table counts them on your chart.

- Setup: C2 trades beyond exactly one side of C1 and closes back inside.
- Reference: the open of the first chart candle after C2 closes.
- Stop: C2's swept extreme. Target: C1's other side. A setup already at or beyond either is skipped.
- Result: which of the two is touched first. Both in one candle counts as the stop. Open setups are shown apart.
- Coin: the average of risk / (risk + reward).
- Smallest gap this many setups could show: 2 x sqrt(sum of p(1-p)) / n, where p is each setup's risk / (risk + reward).
- CISD: the first chart close, before C2 closes, back through the open of the run of candles that made the swept extreme.

If price has no direction, a target twice as far away as the stop is reached first one time in three. That share is the
coin. It is what every "reached" has to be read against.

This is the table on a **random chart, not a market**: chart 1 of the generator, 600 higher-timeframe candles.

| 15 → 240 | Setups | Reached | Coin | Gap (smallest) |
|---|--:|--:|--:|--:|
| All setups | 204 | 43.6% | 45.6% | -2.0 (6.3) |
| With CISD | 150 | 52.0% | 50.9% | +1.1 (7.5) |
| Without CISD | 54 | 20.4% | 30.8% | -10.4 (11.9) |

> All setups, With CISD, Without CISD: too few to tell from a coin flip

52% against 20% looks like a filter that works. On these prices there was nothing to find.

**How to read it**

- **Gap** is reached minus coin, in points. The number in brackets is the smallest gap this many setups could show.
- Inside it the table says **too few to tell from a coin flip**. That is not "it doesn't work". With 100 setups that
  truly beat the coin by 5 points, the table still says so about 8 times in 10.
- Outside it the table says **further from a coin flip than chance usually gives**. On random prices 4 to 11 charts in 100
  show that in at least one row, so one good chart proves little.
- Under 30 setups a row prints its count only.
- The count covers the bars TradingView has loaded for you, before spread, fees and slippage. **A count, not a
  backtest.** It places no trade.

**What random prices show.** On random prices, setups with a CISD reached the target 50% of the time and setups without
one 34%. Both made nothing: a CISD puts you closer to the target and further from the stop. This does not show the CISD
is useless on a real market. It shows a higher hit rate alone proves nothing. We tested the C2 closure rule only, not a
trader's bias or point of interest. [The study, with its code](../../research/cisd-on-random-prices/README.md) runs with
one command.

| Random prices, 15 minutes in 4 hours | Setups | Reached | Coin | Average, in risks |
|---|--:|--:|--:|--:|
| All setups | 41,444 | 45.3% | 45.2% | 0.00 |
| With CISD | 29,022 | 50.3% | 50.1% | 0.00 |
| Without CISD | 12,422 | 33.7% | 33.8% | 0.00 |

## What traders asked for

The first eight rows are public requests made under Fractal Model scripts, read in December 2026. The last four are what
the paid desk does besides.

| | This free script | [Fractal Model Desk](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_table#fractal) 2.1.0, paid |
|---|---|---|
| C3 and C4 marked | Yes | Yes, a switch in its Audit view |
| Alerts at C3 and C4 | Yes, when each one opens | Yes. For every setup, set Event stream to All observations; the default alerts only on setups that passed its delivery review |
| The swept extreme watched, with an alert when it breaks | Yes | Yes |
| A webhook message | Yes, a small JSON that places no order | Yes, JSON with an ID for each setup |
| Two higher timeframes on one chart | Add the script twice. In the second copy, turn off **Automatic higher timeframe** and pick the other timeframe, set **Distance from price, in chart candles** to 34 and the coin line's **Position** to another corner, or the two drawings cover each other | Add it twice |
| SMT against a second symbol | Not in either yet | Not in either yet |
| A session or time filter | Not in either yet | Not in either yet |
| Formation liquidity | Not built | Not built |
| The delivery judged: V reversal, displacement, decisive close | No | Yes |
| Projections from the CISD leg | No | Yes |
| Past setups kept, with the reason each one ended | No | Yes: 24 kept, the latest five listed in its Audit view |
| A strategy tester with costs | No | Yes, two: the desk's own rules, and a lab with 108 settings |

## Settings

| Setting | Default | What it does |
|---|---|---|
| Automatic higher timeframe | on | Picks C1's timeframe from the chart's, as listed above |
| Higher timeframe when automatic is off | 60 | Your own C1 timeframe |
| Show C1's high and low | on | The dotted range lines and the C1 name |
| Bullish / Bearish | teal / red | Colours |
| Show the last four higher-timeframe candles | on | The candles beside price |
| Distance from price, in chart candles | 6 | How far to the right they stand |
| Show C3, C4 and C2's swept extreme | on | The two labels, the level and the x at its break. The alerts work without it |
| C3 and C4 alerts only when C2 had a CISD | off | Also filters the JSON's `c3_open` and `c4_open` |
| Also send each event as JSON | off | One `alert()` per closed candle that has an event |
| Show the coin line | on | The table. It needs standard candles, so it stays away on Heikin Ashi or Renko |
| Position / Text size | Bottom left / Small | Where the table sits and how big it is. Try Tiny on a phone |

## How it decides

- Every mark is made on a closed chart candle, and marks don't move after the close. The candles beside price and the
  table are redrawn at each close.
- The higher-timeframe candles are requested with an offset of one candle (`[1]` with `lookahead_on`), so it never reads
  a candle that is still forming. The outlined one is built from this chart's own closed candles.
- C2's close is known at the first chart close after it. All C2, C3 and C4 labels stand on the candle where they became
  known.
- C2, C3 and C4 can overlap: when C3 also sweeps C2 and closes back inside, it starts a setup of its own.

## What it leaves out on purpose

No bias, no point of interest, no entries or targets to trade: the model's rules aren't an edge on their own. This
script isn't a cut-down copy of the desk's code; it's the rule, written fresh.

### Its full desk

**Fractal Model Desk** measures the turn that this script marks: the delivery review (V reversal, displacement, decisive
close), projections, 24 setups kept, the latest five listed with the reason each one passed or ended, a strategy
version, and a lab with the 108 settings we tested. None of the 108 held up on our seven markets. You pay for the
functions and the testing tools, not for a proven setup. [See the free file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_desk#fractal).

It is one of 19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source. The **Complete Suite, $149
once**, holds Pine Pro Library plus 12 tools with their source and all 8 PDF guides ([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_suite#suite)). 7-day refund before you view, copy or download the full code; a broken or
incomplete file is replaced or refunded at any time.

## Related reading

- [The TTrades Fractal Model explained](https://proea.app/en/blog/ttrades-fractal-model?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_ttfm)
- [Candle range theory (CRT)](https://proea.app/en/blog/candle-range-theory?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_crt) · [Change in state of delivery (CISD)](https://proea.app/en/blog/change-in-state-of-delivery?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_cisd)
- [Fractal Model backtest: 108 versions on 7 markets](https://proea.app/en/blog/fractal-model-what-we-measured?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_study)
- [The most-boosted Fractal Model indicators, code-read](https://proea.app/en/blog/best-fractal-model-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=fractal-model_roundup)
- Which of your other indicators say the same thing? [Duplicate Indicator Finder](../duplicate-indicator-finder/README.md), free

Not affiliated with TTrades.

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators) · Not financial advice
