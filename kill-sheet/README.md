# Kill Sheet: drag your backtest until it dies

A backtest tells you what it made. This tells you what it takes to kill it, what a trade is still worth after your search,
and when to switch it off. No score.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/kill-sheet-dark.svg">
    <img src="../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Open it.** [In your browser](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=kill-sheet_open), or download [`kill-sheet.html`](kill-sheet.html) (GitHub: **Download raw file**)
and open it with the network off. Nothing to install, no account. The file has no code that sends anything, and its own policy blocks
background requests. The site counts that the sheet was used, and sends nothing from your trades.

**In Chinese.** The downloaded page starts in Chinese (简体中文) when your browser asks for it, and a switch at the top changes the language. The
numbers are the same in both. A machine wrote the Chinese and no native reader has checked it yet. If a sentence is wrong,
[tell us](https://github.com/srarr/proea-indicators/issues/new/choose). The command line answers in English.

**Give it your trades.** On TradingView, open the strategy's report and download the **List of trades** as CSV, or the
whole report as XLSX. Its names can be in any language. MetaTrader 4 and 5 save a report as a web page (`.htm` or `.html`), from the
tester or the account history: drop it in as it is. An Interactive Brokers statement, a NinjaTrader export and most journals work too, and so does one
number a line. It tells you about every guess it makes. Fees in a column of their own come off only when the numbers show that the profit
is before them, or when the file is from TopstepX or QuantConnect, which write it that way. It says so each time. When StrategyQuant marks trades as out of sample, it can judge those alone.

**In a repository.** A [GitHub Action](../docs/action.md) writes this sheet into the summary of each run. It reads the list you
commit and doesn't run your strategy. In a public repository everyone can read it.

**Only daily returns or an equity curve?** Many Python backtests save that and no trades: a date and a return, or a date and the account, in each
row. The sheet reads it, by the hour, day, week or month, and counts in months, because a day is not a trade. Add a second file with the prices
of the market it traded, a date and a close in each row. Without them, or with only one row a month, such a file is never ALIVE. [What that is worth](#daily-returns-and-equity-curves).

**Test yourself.** With 90 trades or more, press **Hide my last third**. It judges the first two thirds, asks whether you
would trade them, and then shows the rest. It is a fair test only when those trades had no part in choosing the strategy. If you picked it on
the whole file, they were picked too: the best of 10 versions with no edge at all still made money in its last third 85% of the time.

**Already live?** Add a second file with the trades since then. It says how often a strategy that still works does that badly,
and how much of the kill line is used up. You don't have to trade the backtest's size: each trade is put back on the full size before it is judged.

**It never guesses your size.** If both files show the backtest's own size, it judges at once. If they show another one, it says which, and you confirm it with one click. If they can't
show it (no prices, a stop that sets the size, several markets), it asks. It also asks for the account when the strategy sizes from it, and for the market when a
statement holds several. Until you answer there is no verdict, because a wrong size switches off a healthy strategy or hides a dead one.

On the command line, with Node 20 or newer (20.12 for an Excel file):

```
git clone https://github.com/srarr/proea-indicators && cd proea-indicators
node kill-sheet/cli.mjs example                                     # no file yet? our own list, and the five years after it
node kill-sheet/cli.mjs trades.csv --tries 100                      # the sheet, in the terminal
node kill-sheet/cli.mjs trades.csv --tries 300 --ideas 3            # 300 versions of 3 different ideas
node kill-sheet/cli.mjs trades.csv --tries 100 --live live.csv      # how the live trades stand
node kill-sheet/cli.mjs trades.csv --tries 100 --live live.csv --live-size 17%   # you trade 17% of the size ("read" takes what the files show)
node kill-sheet/cli.mjs trades.csv --tries 100 --live statement.csv --live-symbol ES   # only the ES trades of a statement
node kill-sheet/cli.mjs trades.csv --unseen                         # only the trades marked as out of sample
node kill-sheet/cli.mjs trades.csv --tries 100 --max-loss 5000      # the size that fits the most you can lose (20% when the size grows with the account)
node kill-sheet/cli.mjs trades.csv --tries 100 --html report.html   # the page above, with your trades in it
node kill-sheet/cli.mjs trades.csv --card card.svg --json           # the picture, and every number
node kill-sheet/cli.mjs equity.csv --prices spy.csv --tries 100     # daily returns or an equity curve, and the market it traded
node kill-sheet/cli.mjs returns.csv --column "RSI"                  # one strategy of a file that holds several
```

## What it says

This is the example in the picture: the best of 100 settings of one rule, $100,000 in each trade, interest not counted.

| | The example | What it means |
|---|--:|---|
| **After the search** | 1 time in 5 | The best of 100 settings with no edge does this well that often. For one version it is 1 time in 50. The sheet counts the 100 settings as 10 tries. Measured on this very rule it is 24 times in 100, and then a trade is worth about $52 |
| **Expect** | about $71 a trade | Not the $249 of the backtest. The rest is what picking the best of 100 adds. Give or take $111 |
| **Versions** | 35 | That many unrelated ideas, or about 1,186 settings of one, and luck usually does as well. In doubt from 3, or 7 |
| **Cost** | $71 | That much more cost on the average trade, after 100 versions, and luck does as well. At $249 the profit is gone |
| **Best trades** | 21 of 168 | Without its 21 best trades it made nothing |
| **Kill line** | $49,620 | Switch it off after a fall of $49,620, less $35.51 for each trade it lasts. So a slow fall of $43,653 over 168 trades crosses it too. The backtest's own worst fall was $10,526 |

That kill line is more than the whole backtest made, and the sheet says so: 168 trades are too few for a sharp line. If the edge
were gone today, it would catch it 2 times in 100 and miss it the rest. So the sheet also turns the most you can lose into a size: for about $10,000, what fits is 18% of it.
That leaves room for the trade that crosses the line, as large as the biggest loss in the file, $5,018. A larger one costs more.

If the file has entry and exit prices, it also says how much of the result is only the market going your way.

**ALIVE**: luck does this well less than 1 time in 20, after your search. **IN DOUBT**: more often than that, or the
file has too few trades to tell. **DEAD**: luck does as well more often than not, or no profit is left. ALIVE is not a
promise. It means this file didn't kill it. DEAD means not proven. It doesn't mean worthless.

**We picked this example because it fools people.** On this pair and decade we looked at 256 settings of three rules.
Counted as 256 versions of 3 ideas, luck does this well 43 times in 100. On all pairs and decades we looked at 11,008,
and with those, even as only 3 ideas, it is DEAD: 97 times in 100. And the kill line did not stop it. It lost $16,418 in 68 trades, which used up 40% of the line. A strategy
that still works, after a backtest like this one, does that badly about 1 time in 15.

## How to count your versions

Count every run you looked at, also the ones you didn't save. An optimizer run counts as every combination it ran. Then say how
many different ideas they came from:

- **A new number in the same rule, on the same market, is a setting.** 100 of them are 100 versions of 1 idea.
- **Another market or another reason to enter is another idea.** 20 settings on 5 markets are 100 versions of 5 ideas.
- **Another filter: count it as an idea.** That is the careful choice. Many filters of one rule resemble each other as much as its settings do.
- **Trades from data that the search never saw**: run them alone, with 1 version (`--unseen`, when the file marks them). If you look twice, count 2.
- **A builder that writes the rules** makes each one an idea. Type the same number in both boxes.

Settings of one idea resemble each other, so 100 of them are not 100 tries. We measured how many they are worth on coin-flipped
prices, where nothing can have an edge ([`settings.mjs`](settings.mjs)). The sheet uses the square root:

| The best of | The square root | Worth, at 1 in 20 | At 1 in 5 | At 1 in 2 | Called ALIVE |
|---|--:|--:|--:|--:|--:|
| 20 settings, channel breakout | 4.5 | 4.9 | 3.7 | 3.1 | 5.4% |
| 68 settings, channel breakout | 8.2 | 7.6 | 5.8 | 4.3 | 4.7% |
| 20 settings, moving average cross | 4.5 | 5.5 | 5.2 | 4.6 | 5.9% |
| 88 settings, moving average cross | 9.4 | 13 | 11.6 | 9.5 | 6.8% |
| 20 settings, Bollinger reversion | 4.5 | 12.6 | 6.2 | 4.1 | 9.6% |
| 100 settings, Bollinger reversion | 10 | 50 | 15.2 | 8.6 | 11.4% |
| All 256 settings of the 3 rules, as 3 ideas | 27.7 | 78 | 40.4 | 28 | 10.1% |

The last column should be 5%. For the Bollinger rule it is about twice that: the square root is too kind to it. Other markets
are less alike than settings. With no edge, the best of six pairs was called ALIVE 2.8% to 6.2% of the time when each
pair counts as an idea, and 7.8% to 12.7% when they count as settings. For the best of 93 filters it was 0.1% to 5.7% against 1.6% to 16.7%:
for two of the three rules, filters were as alike as settings, so counting each as an idea is stricter than it has to be.

Read the large counts as rough. The sheet says that it takes about 1,186 settings before luck does as well as the example half of the
time. The best of 1,196 Bollinger settings on coin-flipped prices did as well 40 times in 100.

## Does it work? We measured it

**On strategies we made up**, where the truth is known: seven kinds (wild, streaky, trend, scalper, grid and so on), four sizes,
6,000 of each with no edge and 6,000 with one (600 for the two rows that redraw or shuffle). The edges are sized so that a z-test on
bell-curve trades would find 80%. [`study.mjs`](study.mjs) makes these tables again in a few minutes.

| Test, one version | Calls luck an edge | Its worst kind | Finds a real edge |
|---|--:|--:|--:|
| **Kill Sheet** | 4.3% | 6.1% | 70.2% |
| Plain t-test | 6.7% | 16.3% | 78.9% |
| Redrawing the trades with replacement | 6.4% | 14.7% | 77.6% |
| Shuffling the trades, comparing the Sharpe | 5.2% | 11.2% | 5.8% |

A plain t-test finds more than this sheet does, and also calls more luck an edge, most of all with few trades or few losses. For
one version that is the whole difference. What a t-test doesn't do is count your search.

Shuffling the order of your trades, which some tools call Monte Carlo, keeps every trade, so the average never moves. Asked
whether the result was luck, it found real edges about as often as it "found" luck. It is a fair way to see how deep the same trades
could have fallen, and nothing more. The sheet has a blind spot of its own: at 60 trades it found none of the grid strategies that had an edge, because a
grid has too few losses to judge.

**The search is what costs you.** The same real edges, judged as the pick of a longer and longer search of unrelated versions:

| Versions | Still ALIVE | DEAD |
|--:|--:|--:|
| 1 | 70.2% | 1% |
| 10 | 37.2% | 20.9% |
| 100 | 16.1% | 54.5% |

A real edge of this size, charged for 100 unrelated tries, looks like luck about half of the time. That is the price of searching,
not a fault in the edge: test it on data the search never saw. With no edge at all, the best of 100 was called ALIVE 5.2% of the
time (20.3% in the worst case, a list of 30 trades).

**What to expect.** We gave 10 or 100 versions the same real edge, 0.12 standard deviations a trade over 150 trades, and kept the best:

| Versions | Its backtest showed, times its real edge | The sheet said | It gave a number |
|--:|--:|--:|--:|
| 10 | 2.0 | 0.93 | 89 in 100 |
| 100 | 2.7 | 0.97 | 86 in 100 |

With a weaker edge, 0.03, the best of 10 showed 6.1 times what it had, and the sheet still said 1.8 times: closer, and too much. It gave a number 62 times in 100.

**When do you switch a strategy off?** The strategies that the sheet called ALIVE as the only version, traded on for as many
trades as the backtest had. The edges behind this table, in standard deviations a trade: 0.2 at 80 trades, 0.12 at 150 trades, 0.12 at 300 trades, 0.2 at 300 trades.

| Switch it off at | Still fine, stopped | Edge gone, caught | Edge turned against you, caught | Slow fade, caught |
|---|--:|--:|--:|--:|
| The backtest's worst fall | 64.2% | 91.4% | 99.3% | 80% |
| 2 times that | 15.9% | 55.1% | 92.4% | 31.9% |
| The 95% line of shuffled trades | 29.6% | 75.3% | 97.7% | 52.3% |
| A flat line that is as patient | 5.9% | 35.3% | 83.9% | 16% |
| One look at the average, at the end | 2.8% | 30.2% | 71.3% | 11.7% |
| A look at the average after every trade | 12.7% | 47.5% | 81.9% | 21.3% |
| **The kill line** | 4.6% | 39.5% | 85.9% | 16.6% |

A line at the backtest's worst fall stops two in three of the strategies that are fine. The kill line stops 1 in 20 (10.9% for its
worst kind) and catches a little more than a flat line that is as patient. Those are the strategies people trade. They passed a test, so they were a little
lucky, and what comes next looks worse than the backtest. Over all healthy strategies, passed or not, the worst fall stops 51% and the kill line 2.5%. **It misses 61% of the edges that go away**, and most of those that
fade slowly. The other way to look is at the average live trade. The sheet says how often a strategy that still works does that badly, and those odds
hold: after sheets that said ALIVE, live results that it calls 1 in 10, 1 in 15 and 1 in 50 came 10.8%, 7.5% and 2.8% of the time. But that is one look. Somebody who
looks after every trade, and stops at the first result rarer than 1 in 50, stops 12.7% of the healthy ones (24.4% of the worst kind), so
the sheet calls such a result rare and never says to stop on it. Crossing the line says that something probably broke. Staying above it doesn't say that all is well.

**With a weak edge it stops more.** When the edge was only one standard error of its own backtest, the strategies that still came out ALIVE were mostly lucky ones: the
line stopped 9.5% of them while the edge was still there.

**A search doesn't blind it, if you count.** On strategies of 150 trades with an edge of 0.12 that passed the test, it caught 30.9% of the edges that went away for one version,
29.4% for the best of 10 and 29.6% for the best of 100, and it stopped 6.4%, 5.3% and 4.9% of the healthy ones. That is less than in the table, because the
edge is thinner and the backtest shorter than most of it. Don't count, and hold the best of 100 to its backtest's own pace, and 41.1% of the healthy ones
cross the line. The sheet says for your own file how often its line would catch a dead edge, and how often it would miss it.

It holds for as many trades again as the backtest had. After twice that, 12% of the healthy ones have crossed it: draw a new sheet with
all the trades before you get there. With 30 or 50 trades it stops 6.9% of the healthy ones instead of 1 in 20.

**On real prices**: the best of 68 to 100 settings on ten years of the Federal Reserve's daily dollar rates, then the next five
years. The rules, the settings and the years were fixed before the first run. The history can't prove that: the code and its result came
in one commit, so you have our word for it, and the code to try other years with. The square root came later: it was measured on
the coin-flipped prices above, not on these results. [`real-prices.mjs`](real-prices.mjs)

| | Picks | The backtest, a year | The sheet expects | The next five years, a year | Made money |
|---|--:|--:|--:|--:|--:|
| All the picks | 115 | 3.95% | 1.22% | 0.24% | 56 of 115 |
| ALIVE | 22 | 7.95% | 4.31% | 2.79% | 17 of 22 |
| IN DOUBT | 46 | 4.16% | 0.98% | −0.28% | 21 of 46 |
| DEAD | 47 | 1.86% | 0% | −0.45% | 18 of 47 |

The backtests promised 16 times what came. The sheet promised 5 times: better, and still too much. **Don't read ALIVE as proof.** 17
of those 22 picks start in 1975 or 1980, when dollar trends were strong, and compared only with picks from the same years they
didn't clearly beat the rest (p = 0.105). The table shows the luck test on the trades, which was all there was before version 2.5.0. With the market's own move taken out
as well, today's sheet calls 21 of them ALIVE and moves one, a EURUSD breakout from 2000, to IN DOUBT. From 1985 on, all 94 picks together lost 0.33% a year. There are six pairs, they move together, and the
rates carry no interest.

**The kill line stopped 1 of the losers there, and it could not have done much more.** 68 picks had a line, and 30 of them lost money in the next five years. In five years they
made only half as many trades as the backtest, and the edges were thin. Had every edge been gone from the first day, the line would have stopped about 1 of the 30. It stopped
none of the 38 that made money. The average trade told a little more: 6 of the 30 losers did so badly
that a working strategy would do it less than 1 time in 10, and none of the 38 others did. We picked that 1 in 10 after we saw
the results, so it still needs a test of its own.

### A market that rose

Buy anything often enough in a rising market and the trades look like skill. So when the file has prices, ALIVE needs two
passes: the luck test on the trades as they stand, and the same test with the market's own move taken out. Trades that
ran at the same time count as one, because ten stocks bought on one good day are not ten tests. Here a coin says when to
buy, on prices we made up:

| The coin knows nothing | The trades alone pass | ALIVE |
|---|--:|--:|
| A market that goes nowhere | 6.4% | 2.9% |
| Rises 9% a year, like a stock index | 36.9% | 4.4% |
| The same, holding five days in six | 52.1% | 4.3% |
| Rises 9% a year, like gold | 41.7% | 3.9% |
| Rises 50% a year, like bitcoin | 34.5% | 5.3% |
| Rises 9% a year, long and short | 4.9% | 4.5% |
| Ten stocks at once, going nowhere | 11.4% | 0.2% |
| Ten stocks at once, rising 9% a year | 33.9% | 0.1% |
| Rises 9% a year, each stock traded once | 37.1% | 36.8% |
| Rises 9% a year, each stock traded five times | 36.5% | 6% |
| Rises 9% a year, bought with call options | 35% | 35% |

**Two rows are open: each stock traded once, and options.** Both are the second row's coin again. One trade doesn't show
how its stock moves the rest of the time, so nothing is taken out for a market that was traded fewer than five times, in a
file of several. From five trades on it is, and luck then passes a little more often than in one market. The calls run for
60 days and are bought at a fair price, so nobody pays for the rise. Each strike has a price of its own, so options are
left as they are. In both cases the sheet says so, and that the rise can be all there is.

The second pass has a price. A strategy that only buys leaves little to compare with when it is hardly ever out of the
market, so more real edges end IN DOUBT. All of these have one, of a size that the first test finds about 80% of the time:

| The edge is real | The trades alone pass | ALIVE |
|---|--:|--:|
| Long and short | 82.9% | 82.2% |
| Holds one day in five | 82% | 71.7% |
| Holds half of the time | 80.6% | 51.8% |
| Holds five days in six | 81.4% | 26.1% |
| Ten stocks at once | 84% | 33.8% |

These prices are made up. On real S&P 500 closes, which we can't put here, a coin that buys was called ALIVE 4% to 8% of the
time, by two simulations written apart from each other.

So IN DOUBT on such a file doesn't mean that the strategy is bad. It means that holding at random times would have done
about as well. `node kill-sheet/markets.mjs` makes both tables in about a minute. We found this hole ourselves in
December 2026: until version 2.5.0 the sheet looked at the first column only.

**On real markets that rose**: the best of 68 to 100 settings that only buy, on ten US industries from 1930 to 2024. The
design and its six questions were committed before the first run: [the design and every
answer](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/industries.md), [`industries.mjs`](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/industries.mjs)

| | Picks | The backtest, a year | The sheet expects | The next five years, a year | The same, less the market's own move |
|---|--:|--:|--:|--:|--:|
| Every pick | 493 | 8.38% | 3.61% | 5.76% | 0.26% |
| ALIVE until version 2.5.0 | 224 | 11.09% | 6.27% | 7.02% | 1.17% |
| ALIVE now | 85 | 11.38% | 7.02% | 7.65% | 2.3% |

**One of the six answers is for the sheet, five can't tell, and none is against.** Where nothing can be timed, 3.8% of the best-of-many picks were ALIVE. A coin that
only buys was ALIVE 4% to 4.8% of the time, and its trades alone passed 46.9% to 61.4%. The 2.3% proves no edge: the interval counts start years, not picks, and holds zero (−0.15% to
4.74%). It is old, too: 71 of the 85 start before 1975, when nobody could buy a whole industry for the 0.1% we charge. From 1975 on 14 of 240 picks were ALIVE, which luck
gives too, and those 14 lost 2.22% a year against the market's own move.

### Daily returns and equity curves

A plain test on daily returns calls a coin that buys in a rising market an edge about 4 times in 10. So a file of returns gets the same two passes as a list
of trades: luck on its results as they stand, and luck with the market's own move taken out. For the second one you give the market's prices.
A coin says when to hold here too, on made-up days, 1,000 histories of each kind:

| The coin knows nothing | A plain test on its days passes | ALIVE, with the prices |
|---|--:|--:|
| A market that goes nowhere | 5.6% | 1% |
| Rises 9% a year, like a stock index | 36.4% | 4% |
| The same, holding five days in six | 52.8% | 2.6% |
| Rises 50% a year, like bitcoin | 33.6% | 1.8% |
| Rises 9% a year, long and short | 4.9% | 2.4% |
| Rises 9% a year, always in, with a random size | 49.9% | 3.1% |
| Rises 9% a year, with wild and calm spells | 38.3% | 2.4% |
| Rises 50% a year, with wild and calm spells | 29% | 2.2% |
| Good and bad years, holding for months | 41.4% | 2.8% |
| Gets in and out in the middle of a day | 30.2% | 1% |
| The file has one row a week | 37.5% | 0.1% |
| Buys once and holds | 60.6% | 0% |
| With the prices of another market | 38.1% | 0% |
| Holds five days in six, with prices that are only 70% like it | 52.9% | 0% |

Other strategies follow a rule and still know nothing about tomorrow. Most of them look better than the coin:

| The rule knows nothing | A plain test on its days passes | ALIVE, with the prices |
|---|--:|--:|
| Holds more while the market is calm | 73.8% | 0.9% |
| Holds while the last 200 days rose | 46.3% | 2.1% |
| Holds more the deeper the market fell | 57.7% | 0.5% |
| Doubles up after a loss | 30.2% | 0% |
| Sells puts at a fair price, and the crash is not in the file | 71.5% | 0% |
| Its dividends are missing in the prices | 70.6% | 3.6% |
| Its idle money earns 3% a year | 55.1% | 3% |
| Holds 60% of this market and 40% of another | 77.2% | 0% |
| Out on one weekday, which swings twice as much | 49.6% | 1.5% |
| Out on the days of news, one in eight, which swing twice as much | 56.2% | 1.3% |
| Buys at random in a stock that rises 25% a year, with two splits left in its prices | 45.3% | 2.2% |
| Long, but short on one weekday, which swings three times as much, rising 14% a year | 18.1% | 1.3% |
| Eight times the market's size in a calm market, out on one weekday, which swings twice as much | 97.1% | 3.9% |
| Doubles up after a loss, from half a percent of the account to 16% | 30.3% | 0% |

[`curves.json`](curves.json) has 36 such kinds. The highest of them was 4%. The rule was set on other random numbers than these.

**What it costs: many real edges end IN DOUBT.** These have one, over ten years in a market that rises 9% a year. The strength is what the edge
alone makes in a year, over its swings (a Sharpe ratio):

| ALIVE, with the prices | 0.5 | 0.8 | 1.2 |
|---|--:|--:|--:|
| Long and short | 39.7% | 68.4% | 96.8% |
| Holds one day in five | 29% | 62.5% | 93.8% |
| Holds half of the time | 18.8% | 43.8% | 77.3% |
| Always in, the size changes | 15.3% | 27.7% | 49.8% |
| Gets in and out in the middle of a day, holding a week | 6.7% | 20.6% | 44.1% |
| Holds half of the time, and the file has one row a week | 2.6% | 5.8% | 15.1% |

A strategy that is always in the market leaves little to compare with, so even a strong edge often doesn't show. One row a week hides most of them, and
with one row a month the sheet never says ALIVE: there, good timing looks the same as interest or a second market. So give a row for each day. If you have
the list of trades, give that: it says more.

**How the market is taken out.** In each stretch of 20 rows the sheet measures how much the strategy moved with its market. The average of those stretches
is its exposure, and that much of the market's move comes off each month. Wild days weigh most in such a stretch, so a strategy that stays out on days that are
known to be wild would look as if it held little. The sheet also measures it row by row, each row alike, and takes the larger of the two. One row counts for at most five times what the strategy usually holds.
A strategy that goes short on such days can look short in the first way and long in the second. Then the one that the market paid counts. Then the sheet looks at the rows
in which the market stood still. With a row for each day, a strategy that only gets in and out of this market makes nothing in them. What yours made there comes off
too, because interest, dividends, a second market or insurance that it sold can have paid it. In a file with one row a week it can also have got in and out within
the week, and the sheet says that. What is left has to pass the luck test by months and by the file's own rows. And it is never ALIVE when the prices
explain less than 40% of its days, or when it holds more than 1.5 times as much after 20 days that lost as after 20 that gained. When the rest without the market hardly ever loses, there are too few
losses to test it, and it stays IN DOUBT.

**A split that was left in the prices** hides what the market made. A day whose move has the size of a split and stands far out from the days around it is taken for one. A real crash can look
the same, so the market comes off both ways, with that day and without it, and the harder one counts. Give adjusted prices and the question is gone.

**Why so many steps.** Each one stops something that the one before lets through, and the second one lets late prices in until the last one stops them. This is how often a strategy that knows nothing passes:

| | One slope through all months | Stretch by stretch | And by days too | ALIVE |
|---|--:|--:|--:|--:|
| Buys at random | 5.6% | 4.7% | 4.7% | 4% |
| Holds more while the market is calm | 24.5% | 1.5% | 1% | 0.9% |
| Each day is spread over five | 11.5% | 44.1% | 27.8% | 0% |
| Doubles up after a loss | 17.9% | 12.8% | 8% | 0% |
| Its idle money earns 3% a year | 13.8% | 13.3% | 12.5% | 3% |
| Sells puts, and the crash is not in the file | 42.1% | 38.9% | 38.1% | 0% |
| The account moves only when a trade closes | 29.9% | 36.5% | 36.5% | 0% |
| Two splits are left in the prices | 26.9% | 15.5% | 14.7% | 2.2% |

**The kill line** is followed at month ends. Write down the account as a mark. After each month raise the mark by the small percent that the sheet names, or to the account when that is
higher. When the account is further under the mark than the large percent, switch the strategy off. In these tests, over as many months again, it stopped 2 to 5 in 100 strategies that still worked.
It counts the kinds that were ALIVE 100 times or more.
When the edge was gone and the market stood still, it caught 30 to 95 in 100. When the market rose on, that hid some of it: 26 to 76 in 100.

**Where it stops.** It can't tell skill in picking between markets from a second market that rose, so such a strategy mostly stays IN DOUBT. One that gets in
and out within the day hardly moves with closing prices, so it mostly stays there too. So does an account that is written down only when a trade closes, and
one whose day ends hours before or after the day of the prices. A split is only seen when its size is a usual one, from 3 for 2 up, when the day's own move beside it was less than 5%, and when the
days around it were calm enough for it to stand out. Money put into the account looks like a gain. The sheet warns when the account jumps, and small sums slip through.
A cost for each trade and the best trades aren't in such a file, so the sheet doesn't speak of them. Fewer than 30 months can't be ALIVE. And [the traps
below](#where-it-stops) hold here too: a script that looks ahead passes, and a big loss that hasn't happened yet can still hide. The checks above stop the ways
to hide one that we made up, and there are others.

**Files it can misread.** A date and a profit for every working day is a profit for each day, so the sheet asks for the trades or the equity instead. When days are missing,
or when there is one row a week or a month, such a file can be a list of trades too. Then it is read as trades, and the sheet warns that its test is worth nothing if they aren't. A
list of small numbers without dates gets the same warning.

Returns are percent or fractions by their size, and the sheet says each time how it read them. A % in the name of the column counts too: 0.08 is 0.08% under `Return (%)`, and 8% under a name
without it. When days move by about 0.015 to 0.06 under such a name (months by 0.08 to 0.2), it can be a calm fund or a wild coin, and the sheet asks. Below that it goes by the size, and says so. Small numbers that never lose under `Daily Return`, `Weekly Return` or `Monthly Return` can be a money fund's percent or a bot's fractions: the sheet asks about them, reads larger ones as percent and smaller ones as fractions, and says so. In a workbook, and under `pct`, only the size
counts, because there a fraction can stand under such a name.
A % sign behind each number settles it. For a workbook, save the sheet as CSV first.

A running return begins near 0, and an account at 1, at 100 or at its money, so the first row mostly tells them apart. Where it can be both, the moves tell. When they don't, a first row near 1, or a whole number, is an account
when it is large beside one move, and otherwise the sheet asks. It asks about a first row of 26.09 under a name that says return too, because a file can begin in the middle of a run. With a % that is a return, unless it stands within a few of its own moves of 100: then it can be an account that began there, and the sheet takes it for one or asks.
A running return is percent or fractions, whichever makes its moves steadier and more usual. When its name has a % and its moves say fractions, the sheet asks: also about very calm funds, and about one in five accounts that traded ten
times as large at the end as at the start. Above 3% a day the name can win. Without a % that can go wrong when it ran at a very small size for its first years.

The sheet says how it read each of these. It still goes wrong under names that don't say enough. A small account's profit under `Total` or `Cumulative Net` is read as percent. What begins in the middle under `Strategy`, `Benchmark` or
`Portfolio Value ($)` is read as an account: call it `Cumulative Return (%)` or `Cumulative PnL`, and the market `Benchmark Cumulative Return (%)`. A fund that never loses looks like a running return. A name such as `Monthly Return` or `Weekly Return` with % signs behind the numbers says that each row is its own return, and a running return under such a name can be read wrong. Log returns in a column that doesn't say `log` are read as
plain returns, and the total comes out too low. A strategy that is called like a side column, such as `Low Vol` or `Cash and Carry`, isn't offered when others stand beside it: pick it with `--column`, or give
it another name.

The prices and the strategies are made up. The reader was checked on files that pandas, backtesting.py and bt wrote here, and on files made here in the shapes that
exchanges and brokers use, on made-up prices too, and on no stranger's file yet. `node kill-sheet/curves.mjs` makes the tables again in some minutes.

## How it counts

- **Luck.** A one-sided test on the average trade: Student's t, corrected for skew (Hall, 1992) because a few large
  winners or losers bend it, and for trades that lean on the one before. It needs 30 trades, 5 wins and 5 losses.
- **The search.** N versions of k ideas count as √(N × k) tries. The chance that the best of m tries is this good is 1 − (1 − p)ᵐ. Dead
  is where that reaches 50%.
- **What to expect.** The average trade, less what the best of that many tries makes half of the time with no edge. The "give or
  take" is one standard error of the average.
- **Size.** If the size grows with the account, each trade counts as its share of the account, or the late years would
  decide everything. If not, it counts in money.
- **One position in pieces.** Entries that close at the same moment in the same direction count as one trade. In a broker's list, which has fills and
  tickets, that means the same market and side, closed within five seconds, both open at once, or opened at the same time and nearly the same price: an order filled
  in pieces, or a position sold in parts. TradingView's list keeps those parts as two trades. When the live file has whole positions, the backtest is read that way too.
- **The kill line.** The backtest is redrawn 2,000 times in short blocks, so streaks survive, with the average trade
  that the sheet expects. The limit on a fall gets smaller by half of that average with every trade the fall lasts (Page's
  CUSUM, with the textbook half), so an account that only stands still crosses it too, later. When the size grows with the account, percent don't add up like money.
  So there the rule is a mark that starts at the account and rises by that half with each trade, or to the account when that is higher, and the line is a distance under the mark. The sheet rounds
  both numbers first and draws the line on what it prints, so the rule that you write down is the one that was tested. For one version it sits where 99% of the redraws stay above it, and from three tries on
  where 97% do: after a search the sheet has already taken the luck of the pick off the average. Both let about 1 healthy strategy in 20 cross. If the limit is more than you can lose, trade smaller.
- **Which trades are live.** A trade is the backtest's own when it closed at the same time with the same result. Every other one counts as live, also inside the
  backtest's dates. The sheet says how many of those there are, because a backtest that has already seen those days draws a softer line. A live
  file that holds the whole backtest on another clock, some hours apart, is found by its results.
- **Live size.** The quantities in both files, times what one contract is worth in one beside the other, or else what a trade made for each point the price went. It compares units or money, whichever the
  backtest kept steadier, so a market that doubled doesn't look like a position that doubled. Anything but the backtest's own size is a question first. `--live-size` answers it, and the sheet says so when the files show something else.
- **Live odds.** One z-test between the live average and what the sheet expects, with the doubt in both. A backtest that passed as the only version was a little lucky,
  a narrow pass more than a wide one, so its usual overshoot comes off first.
- **How often the line catches.** The same redraws with the edge taken out, or turned around.
- **The market's own move.** Each trade is compared with holding the same position for the same time at its market's
  average pace, and ALIVE has to stand without it. What the market cost you is not given back. It takes ALIVE away and
  never says DEAD: money that came from the market is still money. It takes both prices, both times, the side and the
  size of a trade, and in a file of several markets five trades in that one. Options are left as they are, because each
  strike has a price of its own. When more than a tenth of the trades stay out of it, and they mostly go one way, the sheet names what was missing.
- **Trades at the same time.** When trades overlap, or the file holds several markets, those that closed in the same
  stretch of time (as long as the average trade, a day at least for several markets) are added up and counted as one.

Every number is seeded: the same file gives the same sheet.

## Where it stops

- It reads closed trades. It can't see a fall inside an open trade, a fill you wouldn't have got, repainting or lookahead.
- It doesn't know how many versions you tried. If you type 1, it believes you.
- It judges the past on the trades in the file. A market that changes is not in it.
- **Without prices it can't see a rising market.** From a list of results alone, "I bought and it went up" looks like
  skill. The sheet warns you, and [the table above](#a-market-that-rose) shows how often luck passes then. The same goes for
  options, and for markets that were traded fewer than five times.
- **Profits in several currencies** can't be added up without the rates of each day. It reads those in the currency with the most trades, and names the others.
  A dollar and the coins that stand for one (USDT, USDC, FDUSD, BUSD, DAI) are added up. ¥ can be yen or yuan, so the sheet leaves it as it is.
  A column that is only called Currency is taken for the money of the profit, as in a broker's statement. In a journal it can be what the market is quoted in. If the sheet
  leaves trades out for it and your profit is in one currency, write that behind the name of the profit, like `P&L (USD)`.
- **The same trades twice in one file.** When two lists stand one under the other, each with its header row, it leaves out what both hold only if those rows follow each other in both and
  are too rare to be chance. So an overlap of a few rows stays in. The sheet says how many rows look alike when they are more than 1 in 20, or when they agree in both times. Rows pasted without
  the second header are read as parts of one position, and their profits are added up. Two accounts that copy each other look like one list twice: give each a file of its own.
- **A list of fills that starts in the middle of a position.** The file doesn't say what was held. A close that is larger than what the file shows has no known
  entry then, but until the position is closed for the first time, an entry price can be wrong. Export from a day on which nothing was open. A fill that turns a position has no known entry
  either when the profit is after fees that the file doesn't show, unless a column says which fill opens and which closes.
- **A big loss that hasn't happened yet.** Systems that win often and lose big look fine until it comes. With one that wins 9 times in 10 and has no edge, the sheet said ALIVE up to 25.7% of the
  time. The kill line stopped 2 to 9 in 100 healthy ones that win often, and it stops 43% of the healthy ones when a loss as large as 100 wins is still to come. No test can see a loss that isn't in the file. For such a file the sheet names the one loss that would take the whole profit, beside the biggest it has seen.
- **Doubling up after a loss** breaks both halves. It calls luck an edge up to 12.2% of the time, and its kill line stops 39.8% of the healthy
  ones. The sheet warns when the size goes up after losses. With long good and bad spells it is 15.3% and 17.2%.
- **Wild and calm weather that lasts** hardly touches the luck test (5%), but the kill line stops 11.8% of the healthy ones.
- **Ten entries of one position, listed one by one with only the day of the close**, can't be joined when they were bought at different prices. Then the kill line stops 34.9% of the healthy ones.
- The reader was checked on real files that other people published: 11 lists from TradingView (Chinese, Japanese, French and English), 13 statements and 8 tester
  reports from MetaTrader 4, 5 reports from MetaTrader 5 and 3 lists of fills from Hyperliquid. In each of these MetaTrader files the trades add up to the total the report states, to
  within 0.15 of rounding. In one more, with rows cut out of it, they don't, and the reader says so. For backtesting.py, vectorbt and backtrader it read files that their own code wrote.
  For NinjaTrader, TopstepX, Tradovate, Sierra Chart, QuantConnect, Binance, Bybit, Freqtrade, Interactive Brokers, StrategyQuant,
  cTrader, IG, eToro, Myfxbook, FX Blue, Tradervue, AmiBroker and Quantower it was tested on files we made in their layouts. None of that is your export.
  If yours doesn't open or the total is wrong, open an issue and take the names and account numbers out of it first.

## Break it

Make lists of trades that you know have no edge, and see how often the sheet says ALIVE. It means to be wrong 1 time in 20.
Each of these is a way to make it wrong more often. We found them ourselves, and nobody outside has checked us yet:

| The way | ALIVE without an edge | Now |
|---|--:|---|
| Buy at random on prices that rise 9% a year | 36.9% | 4.4% since version 2.5.0, when the file has prices. With only five trades in each stock, the fewest that are compared, 6% |
| The same, with each stock traded once | 36.8% | **Open.** One trade doesn't show how its stock moves. The sheet warns you |
| The same, with call options instead of the stock | 35% | **Open.** Each strike has a price of its own. The sheet warns you |
| Buy ten stocks at once, each time | 11.4% | 0.2% since version 2.5.0, when the file has the times |
| Any of these, in a file of results alone | as before | **Open.** It can't be seen from there. The sheet warns you |
| Win often and lose big, before the big loss came | up to 25.7% | **Open.** The sheet names that loss |
| Double up after a loss | up to 12.2% | **Open.** The sheet warns you |
| Long good and bad spells | up to 15.3% | **Open** |
| The best of 100 versions, with few trades | up to 20.3% | **Open** |
| Settings that are less alike than the square root says | up to 11.4% on the luck test | **Open** |

Found another one, or a strategy with a real edge that it kills? [Tell us how you made it](https://github.com/srarr/proea-indicators/issues/new?template=break_it.yml).
One file proves nothing, because 1 in 20 passes by design. We make 1,000 your way and publish the count here, with your
name if you like, also when we can't repair it.

## Who did this before

The ideas are old, and we build on them: White's *Reality Check* (2000), Bailey and López de Prado's *Deflated Sharpe Ratio* (2014), Harvey and Liu's
*Backtesting* (2015), Page's *Continuous Inspection Schemes* (1954), Politis and Romano's block bootstrap (1994), Hall's *On the Removal of
Skewness by Transformation* (1992). In code: [pypbo](https://github.com/esvhd/pypbo)
measures the odds that a backtest is overfit from all of its versions, and [Tokio-ai](https://github.com/Kuzi-DEV/tokio-ai) counts trials and break-even cost for strategies
and has a Pine block. Use pypbo when you kept the results of every version: it can use more than a list of trades holds.

## The files

| File | What it is |
|---|---|
| `kill-sheet.html` | The page. `node kill-sheet/build.mjs` packs it |
| `reader.mjs` | Reads the trade list: CSV, XLSX, MetaTrader's web pages and others, with a warning for each guess it makes |
| `kill-sheet.mjs` | The engine: `killSheet(parseTrades(text), { tries: 100 })`. No dependencies, no Node imports |
| `cli.mjs` | The command line |
| `zh.mjs` | The Chinese for each sentence of the page. A page of your own gets it with `mount(root, { language: null, chinese })`; without the two options it stays English |
| `study.mjs`, `settings.mjs`, `real-prices.mjs`, `markets.mjs`, `curves.mjs`, `industries.mjs` | The six studies, and their numbers in `.json`. The last one downloads its prices, and `industries.md` has its design |
| `returns.mjs`, `returns-page.mjs` | The same for daily returns and equity curves: the reader, the months, the market taken out, and their part of the page |
| `example/` | The picture's trades, and the five years after. `node kill-sheet/demo.mjs` writes them |
| `test.mjs`, `lists.test.mjs`, `zh.test.mjs` | `npm test` checks all of it, this page's numbers too. `node kill-sheet/test.mjs` checks the engine and most of this page, and `markets.test.mjs`, `curves.test.mjs` and `industries.test.mjs` hold the tables of their studies. `node kill-sheet/lists.test.mjs` reads made-up lists in the layouts of other platforms. `node kill-sheet/zh.test.mjs` checks that no sentence is left in English and that both languages show the same numbers |

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Trading involves substantial risk of loss. This is a test of a file, not financial advice.
