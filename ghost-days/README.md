# Ghost Days: play your trade on every real day you have, from this minute

Put a stop and a target on the chart. Every past day in your file runs from your entry, from the same clock time, and you
count how many reach the target first. That is what luck gives. Your entry has to do better than that.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/ghost-days-dark.svg">
    <img src="../assets/ghost-days-light.svg" width="100%" alt="The clock eats your target. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. 100 blind entries on real days are drawn for each. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8, and 1 trade in 3 gets as far as 1.8R. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22, and 1 trade in 3 gets as far as 1.5R. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69, and 1 trade in 3 gets as far as 0.7R. The textbook says 33 in 100 and 2R, at any hour.">
  </picture>
</p>

**Open it.** [In your browser](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ghost-days_open), or download [`ghost-days.html`](ghost-days.html) (GitHub: **Download raw file**)
and open it with the network off. Nothing to install, no account. The file has no code that sends anything, and its own policy blocks
background requests. The site counts that the page was used, and sends nothing from your prices.

**Give it your prices.** On TradingView, export the chart's data as CSV. MetaTrader 4 and 5, NinjaTrader and Sierra Chart files work too, and so
does most any table with a time, open, high, low and close. Bars of 1 to 60 minutes, 62 trading days or more. More days, sharper odds.
NinjaTrader and other files in UTC are put on New York or London time, so 09:30 is the same moment all year. What it did to your file, it says.

**Then test yourself.** *Beat the ghosts* deals you ten days from your own file with the date hidden. You choose long, short or pass. After ten it says
what you made, and how often luck does as well with the same tickets.

On the command line, with Node 20 or newer:

```
git clone https://github.com/srarr/proea-indicators && cd proea-indicators
node ghost-days/cli.mjs prices.csv --stop 20 --target 40              # from the last bar, long
node ghost-days/cli.mjs prices.csv --short --stop 21520 --target 21440 --cost 1 --until 15:55
node ghost-days/cli.mjs prices.csv --at "2026-12-18 10:15" --stop 20 --target 40   # any past minute
node ghost-days/cli.mjs prices.csv --stop 20 --target 40 --hours      # the same trade at every hour of your day
node ghost-days/cli.mjs prices.csv --stop 20 --target 40 --html out.html           # the page, with your prices in it
```

## The clock eats your target

The textbook says a 2R target comes first 1 time in 3. It would, if you could wait for ever. A day trade has a close.
We counted 39,960 trades on 3,330 real days of ETH, BTC and ARB, 2023 to 2026: a stop of a fifth of a usual day's range, a target of 2R, flat by midnight UTC.
Entered at 02:00, the target came first 31 times in 100. At 14:00, 24. At 21:00, 7. Same trade, same R.

| Entered at (UTC) | Textbook | Target first | The ghosts had said | Shuffled candles said | Neither by the close |
|---|--:|--:|--:|--:|--:|
| 02:00 | 33 | **31** | 31 | 33 | 8 |
| 06:00 | 33 | **29** | 29 | 32 | 11 |
| 10:00 | 33 | **28** | 27 | 31 | 15 |
| 14:00 | 33 | **24** | 25 | 29 | 22 |
| 18:00 | 33 | **14** | 15 | 19 | 46 |
| 21:00 | 33 | **7** | 8 | 8 | 69 |

**How far 1 trade in 3 still gets** before its stop: 1.8R from 02:00, 1.5R from 14:00, 0.7R from 21:00. The textbook says 2R at any hour. A tighter stop moves every row toward the
textbook, a wider one away from it.

**The other half is today.** The ghosts are stretched or squeezed to how lively the day looks at that minute. The same trade, on the quietest and the busiest third of the days:

| Entered at (UTC) | Quiet days: target first | The ghosts had said | Busy days: target first | The ghosts had said |
|---|--:|--:|--:|--:|
| 02:00 | **25** | 26 | **34** | 34 |
| 06:00 | **24** | 24 | **33** | 33 |
| 10:00 | **22** | 21 | **31** | 32 |
| 14:00 | **16** | 17 | **29** | 31 |
| 18:00 | **9** | 8 | **21** | 23 |
| 21:00 | **4** | 3 | **12** | 13 |

**Fewer hits doesn't mean less money.** Before costs the average trade came to 0.01R to 0.03R at every hour: late in the day more trades just end in between. What the clock and the day change is how
far price still gets. Most of that small plus is bookkeeping. A stop is booked at its line, and the bar that hits it often closes further on. Book it at that close, and an average of
0.02R becomes 0.01R. [`by-hour.mjs`](by-hour.mjs) counts all of this again.

These are coins that never close, and midnight UTC is our choice of an end. Your market has other hours. So the page draws the table for your file, your stop and target, and every hour of your day,
with how far 1 in 3 got under each hour. This is its example, ETH on its last 250 days:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/ghost-days-hours-dark.svg">
    <img src="../assets/ghost-days-hours-light.svg" width="100%" alt="Same trade. Target first: 32 in 100 at 01:00, 1 at 23:00. The same trade on ETH entered at every hour of the day, over 250 real days, flat by midnight UTC. At 02:00 the target came first 30 times in 100, and 1 in 3 got 1.7R or further. At 10:00 the target came first 27 times in 100, and 1 in 3 got 1.6R or further. At 14:00 the target came first 25 times in 100, and 1 in 3 got 1.5R or further. At 18:00 the target came first 12 times in 100, and 1 in 3 got 1.0R or further. At 21:00 the target came first 7 times in 100, and 1 in 3 got 0.7R or further. Before costs no hour stood out: the average stayed within 0.09R of even, as luck alone does over 23 hours. The missing hits did not turn into stops: those got rarer too, and more trades ended in between.">
  </picture>
</p>

## Does it work? One exam, taken once

The settings were fixed on ETH prices from 2021 and 2022. What would count as a pass was [written down first](PREREG.md). Then it ran once, on days no setting had seen:
359,640 forecasts, each made with only what was known at that minute, each compared with what came.

| | ETH, 2024 to 2026 | BTC, 2024 to 2026 | ARB, 2023 to 2026 |
|---|--:|--:|--:|
| How much | 1,086 days, 117,288 forecasts | 1,017 days, 109,836 forecasts | 1,227 days, 132,516 forecasts |
| Largest miss of the ghosts, in points | **2.9** | **0.9** | **1.7** |
| Largest miss of shuffled candles | 15.1 | 15.2 | 10.6 |
| Quiet days: neither came, in 100 | **54** | **54** | **51** |
| The ghosts had said | 51 | 54 | 53 |
| Shuffled candles had said | 39 | 39 | 40 |
| Error of the ghosts (Brier, lower is better) | 0.509 | 0.507 | 0.502 |
| Error of shuffled candles | 0.547 | 0.550 | 0.530 |
| Difference, with its 95% margin | −0.038 ± 0.008 | −0.043 ± 0.008 | −0.028 ± 0.006 |

A miss is how far one of the three odds was from what came, in quiet, middle or busy days. The limit we had set was 3 points. ETH's quiet days came closest to failing: the ghosts
said neither 51 times in 100, and it was 54.

[`study.mjs`](study.mjs) makes these tables again in about five minutes. The prices are in [`data/`](data): every swap of three pools, read from the public chain, as 5-minute bars.

## How a ghost is made

1. **A real day.** The rest of a past day, from the same clock time. No invented candles.
2. **Moved to your entry.** It starts at today's price.
3. **Stretched or squeezed.** By one number: how lively the rest of today looks, over how lively the rest of that day looked at that minute.
4. **Run twice.** As it was and upside down, so the odds hold no opinion about up or down.
5. **Counted.** Target first, stop first, or neither by the close. A bar that touches both counts as the stop.

A past day is used only when it was over by the minute you ask about. The same goes for the report card.

## What it can't do

- **It can't say a trade is good.** It says what luck gives. The rest has to come from you.
- **It believes your costs.** Type the whole round trip: spread, commission, slippage.
- **It fills your stop where the bar let it.** When a bar opens beyond the stop, the ghost is filled at that open. Your broker may do worse.
- **A small plus is not an edge.** Without costs the average ghost lands 0.02 to 0.07R above zero on ETH and BTC. We flipped each bar's direction at random, which leaves nothing
  to find, and 0.03R of it stayed: ghosts are mirrored in percent, and a stop fills at the line. The page calls anything within 0.05R, or within its margin, about even.
- **It knows no news.** On a day unlike every day in your file, no ghost looks like it.
- **It is for trades that end within a day or so.** Not for positions you hold for weeks.
- **Few days, rough odds.** With 60 days, 33 in 100 means somewhere between 27 and 39. The page prints the margin.

## Why not shuffle candles?

The popular way builds tomorrow from single past candles, drawn at random. It is easy and it forgets two things: a lively hour follows a lively hour, and a
move that has begun often goes on or snaps back within the same day. A real day keeps both. In the exam shuffled candles kept too much life in a quiet day: they said neither
39 times in 100 where it came 53.

## Paid, if you want the rest

Ghost Days asks about the next trade. **[Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ghost-days_desk)** opens the trades you
made: it plays each one again among its ghosts and splits your result into market, fills, direction, timing, exits and costs, so you see which part was you. It also runs every
trade you hold on the same past days at once and counts how often the book touches your limit. It comes with the
[Complete Suite](https://proea.app/en/suite?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ghost-days_suite), $149 once. This engine is the same one, and stays free.

## Who did this before

Replaying whole past days instead of single bars is an old idea in risk desks, called historical simulation. Drawing blocks of days instead of bars is Künsch (1989) and Politis and
Romano (1994). The forecast of how lively the rest of the day will be is Corsi's (2009). What we add is the clock time, the upside-down twin, the count of your own stop and target, and
the report card on your own file.

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Not financial advice.
