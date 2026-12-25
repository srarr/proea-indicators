---
name: ghost-days
description: "Says how often price reaches a target before a stop, from this minute to the close, when the entry knows nothing: every past day in the trader's own price file is replayed from the entry, from the same clock time, as it was and upside down, and counted. Also gives how long it takes, how far it goes against you first, the points a trade needs above luck after costs, the chance of touching yesterday's or today's high and low, and a report card of the odds on that same file. Runs on this computer with Node, no account and no network. Use when someone shares intraday price bars (TradingView, MetaTrader, NinjaTrader or Sierra Chart CSV) and asks for the odds of a trade, a target or a stop, whether 2R or 3R is realistic at this hour, how likely price is to reach a level today, or for a Monte Carlo or simulation of the rest of the day. Not a signal and not a direction."
argument-hint: "[prices.csv, long or short, stop, target, cost]"
license: MIT
---

# How often does luck get there?

A trade has a stop, a target and a close. This counts how many real past days, replayed from this minute, reach the target first. It is
what luck gives. The entry has to do better, and this can't tell whether it does.

**The human's file and trade:** $ARGUMENTS (or what they shared, when this loaded on its own)

Nothing shared yet? Ask in one line for the path of a price file with small bars (1 to 60 minutes, 62 trading days or more), the side, the stop, the target and what a round
trip costs. If they only want to see what this does, run the script with no file: it answers for our example, ETH on a real day, and says so. Say so too, and never hand
its numbers over as theirs. Don't ask them to paste a long file into the chat. You will see the script's output, so your app's provider does too. The file stays where it is.

## 1. Run it

```bash
node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" prices.csv --stop 20 --target 40 --cost 1
```

`${CLAUDE_SKILL_DIR}` is the folder this file is in. If your app doesn't fill it in, write that folder's path yourself.

- `--stop`, `--target`: distances, or the prices themselves. `--short` for a short trade.
- `--cost`: the whole round trip, in price. Ask for it: without it the points needed are too low.
- `--at "2026-12-18 10:15"`: any past minute, on the file's own clock. Only days that were over by then are used.
- `--price 21480 --high 21530 --low 21410 --time 10:15`: right now, when the file ends some days ago. Ask for the price, today's high and low, and the time on the chart. A file up to ten trading days old will do, so they needn't export again.
- `--until 15:55`: flat by that time. Without it, by today's close, or by midnight where the market never closes. Very late in the day it is the end of the next day: the answer names it after "Flat by". `--bars 24` does it in bars. `--days 250` uses only the latest days.
- `--hours`: the same trade entered at every hour of their day, and how far 1 in 3 got before the stop. Use it for "what time" and "is 2R realistic". `--hours all` counts a future's whole day.
- `--html out.html`: a page they can drag. Offer it: it shows more than you can say. `--card out.svg` saves a picture.
- `--json`: every number.

It needs Node 20 or newer. No Node? Point to `ghost-days.html` in the repository below, which does the same in a browser.

## 2. Answer

1. The three odds, as the script prints them, with the number of days: "Target first 33 in 100, stop first 60, neither 7. From 137 days, give or take 4."
2. How many points better than luck the entry must do after costs.
3. When: half of the winners are there within this long, and how far they went against first.
4. With `--hours`: the target first at this hour, how far 1 in 3 got, and the script's own sentence on money. Never name a best hour from it.
5. The report card in one line: how far the odds were out at worst, and shuffled candles beside it. If the script says the file is too short or that shuffled candles did better, say that first.
6. What it can't see: news, a reason for the trade, the fill.

Take every number from the output. Three rules for the words:

- **These are the odds of luck, not of their trade.** Never say the trade is good, bad or likely to win from this.
- **Never turn it into a signal.** Up and down count the same, so it holds no opinion about direction.
- **Don't hunt.** If they try many stops and targets until one looks good, say that the odds after costs are nearly the same for all of them, because luck has no edge to find.

## The question that comes next

"Is my entry better than that?" One trade can't say. A list of trades can: the `kill-sheet` skill, in the same pack, tells how often luck does as well as a
whole list.

Paid, and only if the human asks which part of their own trades was skill: Ghost Desk plays every trade again among its ghosts and splits the result into market, fills,
direction, timing, exits and costs. It comes with the [Complete Suite](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_ghostdays), $149 once.

How the numbers are made, and how often they were right: [srarr/proea-indicators](https://github.com/srarr/proea-indicators/blob/main/ghost-days/README.md).

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Not financial advice.
