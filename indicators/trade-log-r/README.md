# Trading journal on TradingView: your trades in R on the chart (free Pine Script v6)

Type or paste your trades into the script's settings. It draws each one on the chart, measures it in R (the result over
the distance from entry to stop) and totals them in a table. It reads only what you type. It doesn't connect to a
broker, to Paper Trading or to your TradingView account, and it can't see your fills.

## What it draws

In the order the code applies it:

- **The log:** one trade per line, the fields separated by commas (a tab or a semicolon counts as a comma):

  ```text
  # entry time, side, entry, stop, exit, tag
  2026-10-01 08:15, long, 1.1700, 1.1680, 1.1740, london break
  ```

  - entry time: `YYYY-MM-DD HH:MM`, seconds optional, a `T` between date and time allowed, in the timezone you pick;
  - side: long or short (L, S, buy and sell are read too);
  - entry, stop and exit: with a decimal point and no thousands separators;
  - tag: optional, free text. Tags are grouped without regard to case.

  Blank lines and lines that start with `#` or `//` are ignored. Any other line that doesn't read is counted as a line
  skipped. The first 500 trade lines are read; lines after them are counted, not read.
- **R of one trade:** long (exit − entry) ÷ (entry − stop); short (entry − exit) ÷ (stop − entry). Then the cost per
  trade in R is subtracted (0 by default). A stop on the wrong side of the entry, or at the entry, gives no R: the trade
  is labelled on the chart and left out of the totals.
- **The table:** trades, wins, losses, trades at 0R, win rate, average win, average loss, expectancy (win rate × average
  win − loss rate × |average loss|), total R ÷ trades beside it as a check, total R and the largest loss. Then the five
  tags with the most trades, each with its total R, and a line for each kind of trade it couldn't read or count.
- **On the chart:** for each trade, a box from the entry price to the exit price, the stop as a short dashed line, and
  the R in a label at the box's right end. The tooltip repeats the trade. A trade dated outside this chart's bars is
  counted in the table and not drawn.

## How it decides

- The log is an input, the same on every bar, so everything is read and drawn once, on the last bar of history.
- It reads only what you type. Paste only the chart symbol's trades: every line is drawn on the chart you open.
- No other symbol or timeframe is read.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Trades, one per line | a commented example | Your log |
| Timezone of your times | Exchange | The clock your times are written in: the symbol's own, UTC or one of 15 cities |
| Cost per trade, in R | 0 | Taken off every trade's R; 0.05 takes 5% of the risk off each |
| Box width, in bars | 8 | How far right of the entry each box and stop line reach: the log has no exit time |
| Show the table / Table position / Text size | on / Top right / Small | |
| Trade above 0R / below 0R / Stop line | green / red / orange | Colours |

## Alerts

None.

## Install

1. Copy [`trade-log-r.pine`](trade-log-r.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**. Open its settings and paste your trades into **Trades, one per line**.

## What it leaves out on purpose

No position size, money or fees beyond the cost in R. No exit time, no pairing of partial fills, no alerts, and no
import of TradingView's Trading Panel CSV. It totals what you typed, not your account.

### Its full journal

**TradeLens** is a trading journal you run on your own computer, with its full source. It imports MT4 statements, MT5
history and broker CSV files, with a CSV mapper that has a TradingView template, so you don't type each trade. It puts
every trade in R and in money, ranks the sessions, symbols and setups that pay by expectancy, shows your biggest leak
first with what it cost, and measures what revenge trades and tilt cost. A local AI coach answers from your own trades,
offline ([see TradeLens](https://proea.app/en/tradelens?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=trade-log-r_tradelens)).
It is in the **Complete Suite, $149 once**, with Pine Pro Library and ProEA's other paid tools
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=trade-log-r_suite#suite)).
7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time. Pine Pro Library on its own has no desk for this script
([what it adds to our other free scripts](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=trade-log-r_compare#trade-log)).

## Related reading

- [Trading journal on TradingView: what it saves, how to export it, and three ways to keep one](https://proea.app/en/blog/tradingview-trading-journal?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_trade-log-r_journal)
- [Trading journal examples: six filled-in entries](https://proea.app/en/blog/trading-journal-examples?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_trade-log-r_examples)
- [Trading expectancy calculator](https://proea.app/en/tools/trading-expectancy-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_trade-log-r_expectancy)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
