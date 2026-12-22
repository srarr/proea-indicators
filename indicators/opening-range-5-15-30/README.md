# Opening range indicator for TradingView: 5, 15 and 30-minute ORB lines (free Pine Script v6)

The first 5, 15 and 30 minutes of a session as three opening ranges. Each range is drawn from its end to the session's
end, with its height and the first close above and below it. Marks only: no trade plan.

## What it marks

In the order the code applies it:

- **The session:** a start and an end, read in the timezone you pick (09:30 to 16:00 New York by default), whatever
  the chart's timezone is. A candle before the start belongs to the previous day's session. An end equal to the start
  runs the lines to the next session's start.
- **The chart it needs:** a range is built only from standard intraday candles whose length divides it, so a candle
  opens on its start and one closes on its end. The 5-minute range needs a 1 or 5-minute chart; the 15-minute range a
  1, 3, 5 or 15-minute chart; the 30-minute range a 1, 2, 3, 5, 10, 15 or 30-minute chart. A bigger candle would carry
  prices from after the window, so no range is drawn then, and the table says which chart it needs.
- **The first candle:** a session's ranges are built only if a candle opens exactly on the start. A candle that opens
  after the session's end (a weekend or holiday open) starts no session: the last one stays on the table.
- **The range:** a candle belongs to a range when it opens inside it (start included, end excluded). The range's high
  and low are those candles' highest high and lowest low. The candle whose close reaches the window's end sets the
  range. If no candle closed on the end (missing data), the first candle after it sets the range.
- **The lines:** the range's high and low, from the window's end to the session's end. 5 minutes dotted, 15 dashed,
  30 solid, each labelled.
- **The first close:** the first close strictly above the high and the first close strictly below the low, from the
  window's end to the session's end. One label per side per candle names every range that candle is the first close
  beyond, for example "5/15".
- **The table:** the latest session's three ranges. Points (the height), % of open (the height over the session's first
  open), x daily ATR (the height over the daily ATR(14) when the range was set) and the first close above and below,
  with its time.

## How it decides

- Every mark is made on a closed candle (`barstate.isconfirmed`), and marks don't move after the close.
- The daily ATR is read with `request.security(syminfo.tickerid, "D", ta.atr(14)[1], lookahead = barmerge.lookahead_on)`.
  The `[1]` offset with lookahead on gives the last **finished** daily candle's ATR on every bar, in history and live
  alike. It never reads the forming day. This is the finished-candle pattern house rule 3 in
  [AGENTS.md](../../AGENTS.md) allows for indicators, the same one Fractal Model uses for its higher timeframe. The ATR
  feeds only the table's "x daily ATR" column.
- No other symbol is read.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Session start and end | 0930-1600 | The ranges start at the start; their lines and the first-close watch run to the end |
| Timezone (IANA) | America/New_York | Europe/London for London, Asia/Tokyo for Tokyo |
| 5-minute range | on, orange | Switch and colour |
| 15-minute range | on, blue | Switch and colour |
| 30-minute range | on, purple | Switch and colour |
| First close above / below | green / red | The label colours |
| Label size | Small | Tiny, Small or Normal |
| Show the table | on | The table at the top right |

## Alerts

First close above the 5-minute range · First close below the 5-minute range · the same for the 15-minute and the
30-minute range. Choose **Once per bar close** in TradingView's alert dialog.

One alert on **Any alert() function call** sends one message per candle, once per bar close, naming every range the
close broke on that side: `ES1!: first close above the 5/15-minute opening range at 5012.25`.

## Install

1. Copy [`opening-range-5-15-30.pine`](opening-range-5-15-30.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**. A 1 or 5-minute chart draws all three ranges.

## What it leaves out on purpose

No entries, stops, targets, R, grades, filters, volume checks or sizing. It draws three ranges and marks a close. It
draws no trade and counts nothing.

### Its full desk

**Opening Range Desk** plans the breakout of one range: entry on the close through or on a retest, a stop and two
targets, shown inside the range before the breakout. Its checks are VWAP, EMA, volume, the gap and a range too small or
too large for the day. A strategy file is beside it. It reads one window at a time, so keep this script to see 5, 15 and
30 minutes at once. It is one of 19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source.
[See this file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=opening-range-5-15-30_compare#opening-range).

**Opening Range Desk Pro** grades each breakout setup A, B or C, shows the key levels with the room in R, adds an
8-market Radar and puts the whole plan in each alert
([see it](https://proea.app/en/premium-vault/opening-range-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=opening-range-5-15-30_pro)).
It is $49 on its own, and in the **Complete Suite, $149 once**, with Pine Pro Library and ProEA's other paid tools
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=opening-range-5-15-30_suite#suite)).
7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time.

## Related reading

- [Opening range breakout strategy: the rules, step by step](https://proea.app/en/blog/opening-range-breakout-strategy?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_opening-range-5-15-30_strategy)
- [Initial balance vs opening range](https://proea.app/en/blog/initial-balance-vs-opening-range?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_opening-range-5-15-30_ib)
- [The ORB indicators on TradingView, code-read](https://proea.app/en/blog/best-orb-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_opening-range-5-15-30_roundup)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
