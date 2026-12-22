# Previous hour high and low indicator for TradingView: the hourly range on 15-minute closes (free Pine Script v6)

The high and low of the previous complete UTC hour, on standard 15-minute candles. A mark where closes hold beyond a
line two in a row, and a mark where a candle wicks out one side and closes back inside. Two lines and four kinds of
mark, nothing else: no entry, stop, target, time window or order.

## What it draws

In the order the code applies it:

- **The chart:** standard 15-minute candles only. On any other chart it stops with a message saying so, because the
  hour is built from four of them, and Heikin Ashi or Renko candles aren't the market's prices.
- **The hour:** a UTC clock hour (13:00 to 14:00 UTC, say), built from the chart's own four 15-minute candles. It counts
  only when all four are there, in a row, the first opening on the hour. After a gap in the data there are no lines
  until a whole hour has passed. It is not TradingView's 1-hour candle, which starts at the session's open (9:30 New
  York on an NYSE stock).
- **The lines:** that hour's high and low, drawn through the hour after it, with the range shaded. The first close of
  each new hour moves them.
- **Two closes beyond:** a close strictly above the high for the second time in a row inside the current hour, and each
  close in a row after it. Below the low, the same. The count starts again each hour and after a gap.
- **Back inside:** a candle whose high goes above the previous hour's high while its low stays at or above the low, and
  whose close is strictly back inside the range. The low side is the mirror. A wick through both lines is no mark, and
  neither is a close on a line.

## How it decides

- Decisions on closed candles only (`barstate.isconfirmed`). A mark made on a closed candle never moves.
- The lines hold what the last close decided: while a new hour's first candle forms, they still show the hour before,
  and its close moves them.
- No other timeframe or symbol is read. The hour is rebuilt from the chart's own candles.

## Settings

| Setting | Default | What it does |
|---|---|---|
| The previous hour's high and low | on | The two lines |
| Shade the range | on | The fill between them |
| Mark two closes beyond a line | on | Blue triangles |
| Mark a wick back inside | on | Orange triangles |
| Lines / Two closes beyond / Wick back inside | grey / blue / orange | Colours |

## Alerts

None. The script marks the chart; it doesn't watch for the next close.

## Install

1. Copy [`previous-hour-high-low.pine`](previous-hour-high-low.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart** on a 15-minute chart.

## What it leaves out on purpose

No plan, no entry, no stop, no target, no ATR, no time window, no attempt limit, no warm-up, no panel, no alerts and no
strategy. So it marks many closes a trading rule would not act on: outside any window, after an hour's first signal,
and both readings at once.

### Its full desk

**Range Verdict Desk** reads the same hour and the same two readings, then gives one plan an hour. It reads closes only
inside a New York window (08:00 to 12:00 by default), one reading at a time, after a 250-candle warm-up. It freezes the
plan at the signal close: a stop at least 1 × ATR(14) away, an objective at 2R, entry at the next open, out at the stop,
the objective, the window's end or after 16 candles. It has a panel and plan alerts, and no strategy file. It is one of
19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source.
[See this file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=previous-hour-high-low_compare#previous-hour).

**Range Verdict Pro** keeps the desk's rule and adds the game plan before the New York window, each plan's size for
your risk, plain-English alerts, a board of eight markets and a strategy
([see it](https://proea.app/en/premium-vault/range-verdict?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=previous-hour-high-low_pro)).
It is $49 on its own, and in the **Complete Suite, $149 once**, with Pine Pro Library and ProEA's other paid tools
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=previous-hour-high-low_suite#suite)).
7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time.

## Related reading

- [1 hour candle strategy: the previous hour's high and low, read on 15-minute closes](https://proea.app/en/blog/previous-hour-high-low-strategy?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_previous-hour-high-low_strategy)
- [The previous candle and hourly high low indicators on TradingView, code-read](https://proea.app/en/blog/best-previous-candle-high-low-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_previous-hour-high-low_roundup)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
