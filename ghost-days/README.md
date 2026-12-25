# Ghost Days: play your trade on every real day you have, from this minute

A ghost is a real past day, run on from your price, from the same time of day. Put a stop and a target on the chart, and
count which line the ghosts reach first. That is what luck gives. Your entry has to do better than that.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/ghost-days-dark.svg">
    <img src="../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**Open it.** [In your browser](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ghost-days_open), or download [`ghost-days.html`](ghost-days.html) (GitHub: **Download raw file**)
and open it with the network off. Nothing to install, no account. The file has no code that sends anything, and its own policy blocks
background requests. The site counts that the page was used, and sends nothing from your prices.

**Give it your prices.** On TradingView, export the chart's data as CSV. MetaTrader 4 and 5, NinjaTrader and Sierra Chart files work too, and so
does most any table with a time, open, high, low and close. Bars of 1 to 60 minutes, 62 trading days or more. More days, sharper odds.
NinjaTrader and other files in UTC are put on New York or London time, so 09:30 is the same moment all year. What it did to your file, it says.
Tomorrow the same file still does: press **Today** and [type where price is](#today-by-hand).

**Then test yourself.** *Beat the ghosts* deals you ten days from your own file with the date hidden. You choose long, short or pass. After ten it says
what you made, and how often luck does as well with the same tickets.

On the command line, with Node 20 or newer and git. One line plays our example, ETH on 18 December at 14:00, with no file and no account:

```
npx github:srarr/proea-indicators ghost-days
```

Put `open` behind it for the page, or `prices.csv --stop 20 --target 40` for your own prices. Every option below works behind
that line too. From a clone it looks like this:

```
git clone https://github.com/srarr/proea-indicators && cd proea-indicators
node ghost-days/cli.mjs prices.csv --stop 20 --target 40              # from the last bar, long
node ghost-days/cli.mjs prices.csv --short --stop 21520 --target 21440 --cost 1 --until 15:55
node ghost-days/cli.mjs prices.csv --at "2026-12-18 10:15" --stop 20 --target 40   # any past minute
node ghost-days/cli.mjs prices.csv --price 21480 --high 21530 --low 21410 --stop 20 --target 40   # now, with a file from last week
node ghost-days/cli.mjs prices.csv --stop 20 --target 40 --hours      # the same trade at every hour of your day
node ghost-days/cli.mjs prices.csv --stop 20 --target 40 --html out.html           # the page, with your prices in it
```

## The clock eats your target

The textbook says a 2R target comes first 1 time in 3. It would, if you could wait for ever. A day trade has a close.
We counted 39,960 blind entries on 3,330 real days of ETH, BTC and ARB, 2023 to 2026, a long and a short every day at six hours: a stop of a fifth of a usual day's range, a target of 2R, flat by midnight UTC.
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

### How often noise alone stops you

Blind entries again, at 14:00, with a target of 2R. Only the size of the stop changes:

| The stop | Stop first | The ghosts had said | Target first | The ghosts had said | Neither by the close | Average, before costs |
|---|--:|--:|--:|--:|--:|--:|
| A tenth of a usual day | **63** | 64 | **33** | 33 | 3 | 0.04R ± 0.02 |
| A fifth | **54** | 53 | **24** | 25 | 22 | 0.02R ± 0.02 |
| A third (0.35) | **35** | 36 | **12** | 12 | 53 | 0.02R ± 0.01 |

A wide stop is hit less often, and its target is further away and comes less often too. Before costs all three came out within 0.05R of even. But the same costs take twice as many R
from a stop half the size.

**Fewer hits doesn't mean less money.** Before costs the average trade came to 0.01R to 0.03R at every hour: late in the day more trades just end in between. What the clock and the day change is how
far price still gets. Most of that small plus is bookkeeping. A stop is booked at its line, and the bar that hits it often closes further on. Book it at that close, and an average of
0.02R becomes 0.01R. [`by-hour.mjs`](by-hour.mjs) counts all of this again.

These are coins that never close, and midnight UTC is our choice of an end. With less than an hour left, the page counts to the next midnight. Your market has other hours. So the page draws the table for your file, your stop and target, and every hour of your day,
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

### Was the rival too easy?

Shuffled candles know nothing about today, so beating them says little about whole days. This test was not in the plan. It came after the result, on the same days: two rivals get the
ghosts' own forecast of how lively the rest of the day is. One is the plain formula for a random walk between two lines and a clock. The other shuffles candles that are stretched the
way the ghosts are.

| | ETH | BTC | ARB |
|---|--:|--:|--:|
| Largest miss of the ghosts, in points | **2.9** ± 1.6 | **0.9** ± 1.3 | **1.7** ± 1.4 |
| Largest miss of a plain formula, told how lively today is | 3.8 ± 1.2 | 2.5 ± 0.8 | 3.1 ± 1.4 |
| Largest miss of shuffled candles, told the same | 7.3 ± 1.6 | 5.5 ± 1.4 | 4.0 ± 1.4 |
| Error of the ghosts less that of the formula, with its 95% margin | −0.0052 ± 0.0008 | −0.0043 ± 0.0009 | −0.0024 ± 0.0006 |
| Error of the ghosts less that of those candles | −0.0098 ± 0.0022 | −0.0075 ± 0.0021 | −0.0042 ± 0.0020 |

The ghosts came closer in every market, by more than luck allows. But the gap to the formula is a small part of the gap to shuffled candles. So **knowing how lively today is does most of the
work, and keeping whole days does the rest.** [`rivals.mjs`](rivals.mjs) grades them again in about a minute.

## Today, by hand

You need not export every morning. Press **Today** on the page, or give the command line `--price`, `--high` and `--low`. The past days come from the file, and today is what you typed. How lively
today has been is read from its range: your file says how the two go together at that time of day. The page keeps a file in your browser only when you press Keep.

How much does that lose? On every fourth day of the exam we took all of today's bars away but the price, the high and the low:

| What the page knew of today | ETH | BTC | ARB |
|---|--:|--:|--:|
| Every bar: largest miss, in points | 1.9 | 1.7 | 3.2 |
| Price, high and low, typed: largest miss | 2.1 | 2.4 | 3.4 |
| The same, and the file ends ten trading days ago | 3.4 | 3.1 | 2.5 |
| Error added by typing, with its 95% margin | +0.0026 ± 0.0032 | +0.0015 ± 0.0044 | +0.0045 ± 0.0031 |
| Error added by typing on the old file | +0.0081 ± 0.0059 | +0.0058 ± 0.0053 | +0.0095 ± 0.0041 |

Typing costs about a tenth of what the ghosts are ahead of shuffled candles, and a file that is ten days old about a quarter. [`by-hand.mjs`](by-hand.mjs) counts it again in three minutes.

The two examples answer for ETH and BTC today in the same way, without a file of your own, until they are ten days old. [`newest.mjs`](newest.mjs) reads the days since then from the
public chain. The example stays the trade of 18 December 2026, and the study keeps its own prices.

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
- **A small plus is not an edge.** Without costs the average ghost lands 0.02 to 0.07R above zero on ETH and BTC, and 0.09R, give or take 0.04, on the trade the page opens with. We flipped each bar's direction at random, which leaves nothing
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
