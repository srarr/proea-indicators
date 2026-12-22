# Donchian channel breakout indicator for TradingView: 20/10 with each trade in R (free Pine Script v6)

A Donchian channel breakout on the chart's market. Each trade is measured in R from its own entry and initial stop, and
a table keeps the running count. One market at a time. A hypothetical tool: it never places orders, and every trade it
draws is one the rules below would have taken on this chart's closed bars.

The 20 and 10 lengths are the Turtle System 1 lengths. This is a Turtle-style channel breakout, not the full Turtle
system: see what it leaves out, below.

## What it draws

In the order the code applies it:

- **The channels, on every bar:** the upper band is the highest high of the previous 20 bars, the lower band the lowest
  low of the previous 20. The exit bands are the lowest low and the highest high of the previous 10. The bar itself is
  never in its channel (`ta.highest(high, 20)[1]`), so a close can be above it. Wilder's ATR(20) beside them.
- **Entry:** while flat, a close strictly above the upper band enters long, at that close. Long only by default; "Both
  ways" also takes a close strictly below the lower band as a short. The first 20 bars take no trade.
- **Stop:** 2 × ATR(20) from the entry, set once at the entry and never moved. One R is that distance.
- **Exit, the stop first, then the close:** a bar that opens beyond the stop exits at its open. A bar that trades
  through the stop exits at the stop. Otherwise a close below the 10-bar low (above the 10-bar high, for a short) exits
  at that close. An exit bar never enters: the next entry needs a later bar.
- **R:** long (exit − entry) ÷ (entry − initial stop); short (entry − exit) ÷ (initial stop − entry). No fees,
  slippage or funding are taken off.
- **On the chart:** the bands, the entry price and the stop while a trade is open, a triangle at each entry, and a
  label at each exit with its R. The label's tooltip gives the entry, the stop, the exit and why it exited.
- **The table:** direction, trades, wins, net R, average R, largest loss and the open trade's R at the last close.

**Fills.** This indicator counts R from the signal bar's close. For a Strategy Tester version, use
[the Donchian breakout strategy](../../strategies/donchian-breakout/README.md) with Side set to Long, the trend filter
(SMA 200) and trend strength (ADX) switched off, and ATR length 20. It then takes the same entries and exits, filled at
the next bar's open, so each trade's R differs a little. On its defaults that strategy adds the SMA(200) and ADX(14)
filters, uses ATR(14) and trades both ways.

## How it decides

- Decisions on closed bars only (`barstate.isconfirmed`). Nothing decided on a closed bar moves afterwards.
- No other timeframe or symbol is read.
- Standard candles only. On Heikin Ashi and other synthetic candles it takes no trade, hides the bands, and the table
  says "needs standard candles".

## Settings

| Setting | Default | What it does |
|---|---|---|
| Entry length | 20 | The bars before this one whose high (low) a close must beat to enter |
| Exit length | 10 | The bars before this one whose low (high) a close must break to exit |
| ATR length | 20 | Wilder's ATR |
| ATR multiplier | 2.0 | The stop's distance from the entry, in ATRs: one R |
| Direction | Long only | Or Both ways |
| Show the bands / Show the table | on / on | |
| Table position | Top right | |
| Text size | Small | Tiny, Small or Normal |
| Colours | | Entry band, exit band, stop, trades above and below 0R |

## Alerts

None. It measures a rule on the bars loaded; it doesn't watch for the next signal.

## Install

1. Copy [`donchian-breakout-r.pine`](donchian-breakout-r.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**.

## What it leaves out on purpose

No alerts, no second market, no costs, no position size, no pyramiding, no skip-after-a-winner filter, no 55-day
failsafe and no Strategy Tester. What the table shows is this chart's past, before costs. It is not a forecast.

### Its full desk

**Breakaway Desk** plans a different breakout: a close through the last confirmed swing, then a limit order back into the
first fair value gap, on 1 to 5 minute charts. It sizes the plan after estimated fees and can stop for the day at your
limit. It is one of 19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source.
[See this file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=donchian-breakout-r_compare#donchian).

**Breakaway Desk Premium** holds the same entry, stop and exit as this script in its Trend Radar: a close above the
20-candle high, a stop 2 × ATR below, out on a 10-candle low. The Radar runs it on six crypto perpetuals on 4-hour
candles at once, with one alert for all six (alerts need a paid TradingView plan). Premium also holds the same rules as
a strategy twin with an R table and a trade log, and a Research Lab that downloads Binance's public data to reproduce
its pre-registered test. That test charged fees, stop slippage and funding; this script charges none
([see Breakaway Desk Premium](https://proea.app/en/premium-vault/breakaway-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=donchian-breakout-r_premium)).
It is $49 on its own, and in the **Complete Suite, $149 once**, with Pine Pro Library and ProEA's other paid tools
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=donchian-breakout-r_suite#suite)).
7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time.

## Related reading

- [The Donchian channel strategy, explained: the breakout, the stop and the Turtle rules](https://proea.app/en/blog/donchian-channel-strategy?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_donchian-breakout-r_strategy)
- [The Donchian channel indicators on TradingView, code-read](https://proea.app/en/blog/best-donchian-channel-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_donchian-breakout-r_roundup)
- [Does Turtle trading still work?](https://proea.app/en/blog/does-turtle-trading-still-work?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_donchian-breakout-r_turtle) · [Turtle position size calculator](https://proea.app/en/tools/turtle-position-size-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_donchian-breakout-r_size)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
