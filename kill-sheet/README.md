# Kill Sheet: drag your backtest until it dies

A backtest tells you what it made. This tells you what it takes to kill it, what a trade is still worth after your search,
and when to switch it off. No score.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/kill-sheet-dark.svg">
    <img src="../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Open it.** Download [`kill-sheet.html`](kill-sheet.html) (GitHub: **Download raw file**) and open it in a browser. One
file, nothing to install, no account. The page has no code that sends anything, and its own policy blocks background requests.

**Give it your trades.** On TradingView, open the strategy's report and download the **List of trades** as CSV, or the
whole report as XLSX. Exports from MetaTrader 5 and most journals work too, and so does one number a line.

**Already live?** Add a second file with the trades since then. It shows how far they are from the kill line.

On the command line, with Node 20 or newer:

```
node kill-sheet/cli.mjs trades.csv --tries 100                      # the sheet, in the terminal
node kill-sheet/cli.mjs trades.csv --tries 300 --ideas 3            # 300 versions of 3 different ideas
node kill-sheet/cli.mjs trades.csv --tries 100 --live live.csv      # how the live trades stand
node kill-sheet/cli.mjs trades.csv --tries 100 --html report.html   # the page above, with your trades in it
node kill-sheet/cli.mjs trades.csv --card card.svg --json           # the picture, and every number
```

## What it says

This is the example in the picture: $100,000 in each trade, interest not counted.

| | The example | What it means |
|---|--:|---|
| **After the search** | 1 time in 5 | The best of 100 settings with no edge does this well that often. For one version it is 1 time in 50 |
| **Expect** | $71 a trade | Not the $249 of the backtest. The rest is what picking the best of 100 adds |
| **Versions** | 1,186 | That many settings of one idea, or 35 unrelated ideas, and luck usually does as well. In doubt from 7, or 3 |
| **Cost** | $249 | That much more cost on the average trade, and the profit is gone. After 100 versions, luck catches it at $71 |
| **Best trades** | 21 of 168 | Without its 21 best trades it made nothing |
| **Kill line** | $50,389 | Switch it off that far behind half its own pace. The backtest's own worst fall was $10,526 |

If the file has entry and exit prices, it also says how much of the result is only the market going your way.

**ALIVE**: luck does this well less than 1 time in 20, after your search. **IN DOUBT**: more often than that, or the
file has too few trades to tell. **DEAD**: luck does as well more often than not, or no profit is left. ALIVE is not a
promise. It means this file didn't kill it.

**We picked this example because it fools people.** On this pair and decade we looked at 256 settings of three rules, and
at 11,008 settings on all pairs and decades. Counted as 256 versions of 3 ideas, luck does this well 43 times in 100. And the
kill line did not stop it: $16,418 lost in 68 trades is bad, but a strategy worth $71 a trade can do that and be fine.

## How to count your versions

Count every setting, filter, symbol and timeframe you looked at, also the ones you didn't save. An optimizer run counts as every
combination it ran. Then say how many different ideas they came from.

Settings of one idea resemble each other, so 100 of them are not 100 tries. We measured how many they are worth on coin-flipped
prices, where nothing can have an edge ([`settings.mjs`](settings.mjs)). The sheet uses the square root:

| The best of | The square root | Worth, at 1 in 20 | At 1 in 5 | At 1 in 2 |
|---|--:|--:|--:|--:|
| 20 settings, channel breakout | 4.5 | 3.6 | 2.9 | 2.6 |
| 68 settings, channel breakout | 8.2 | 5.5 | 4.5 | 3.6 |
| 20 settings, moving average cross | 4.5 | 4.1 | 4.2 | 3.9 |
| 88 settings, moving average cross | 9.4 | 9.4 | 9 | 7.7 |
| 20 settings, Bollinger reversion | 4.5 | 7.5 | 4.2 | 3.1 |
| 100 settings, Bollinger reversion | 10 | 29.2 | 9.9 | 6.3 |
| All 256 settings of the 3 rules | 27.7 | 46.5 | 28 | 20.5 |

The middle column of the three is close. The square root is too kind to the Bollinger rule at 1 in 20 and too strict to the
others. For unrelated ideas, each one is a full try.

## Does it work? We measured it

**On strategies we made up**, where the truth is known: seven kinds (wild, streaky, trend, scalper, grid and so on), four sizes,
6,000 of each with no edge and 6,000 with one. The edges are sized so that a perfect test would find 80%. [`study.mjs`](study.mjs)
makes these tables again in about a minute.

| Test, one version | Calls luck an edge | Its worst kind | Finds a real edge |
|---|--:|--:|--:|
| **Kill Sheet** | 4.3% | 6.1% | 70.8% |
| Plain t-test | 6.7% | 16.3% | 79.7% |
| Redrawing the trades with replacement | 6.4% | 14.7% | 78.4% |
| Shuffling the trades, comparing the Sharpe | 5.2% | 11.2% | **5.8%** |

Shuffling the order of your trades, which some tools call Monte Carlo, keeps every trade, so the average never
moves. Asked whether the result was luck, it found real edges as often as it "found" luck. It is a fair way to see how deep the
same trades could have fallen. Redrawing the trades with replacement does test for luck, and finds more than this sheet does. It also
calls more luck an edge, most of all with few trades or few losses.

**The search is what costs you.** The same real edges, judged as the pick of a longer and longer search of unrelated versions:

| Versions | Still ALIVE | DEAD |
|--:|--:|--:|
| 1 | 70.8% | 1% |
| 10 | 38.6% | 20.4% |
| 100 | 17.6% | 53.2% |

A real edge that you needed 100 unrelated tries to find looks like luck half of the time. That is the price of searching, not a
fault in the edge: test it on data the search never saw. With no edge at all, the best of 100 was called ALIVE 4.5% of the time
(15.8% in the worst kind: 60 streaky trades).

**What to expect.** We gave ten versions the same real edge and kept the best. Its backtest showed 2.0 times the edge it had. The sheet's
number was 0.93 of it, in the 89 of 100 cases where it still gave one.

**When do you switch a strategy off?** The same strategies, traded on after the backtest for as many trades again:

| Switch it off at | Still fine, stopped | Edge gone, caught | Edge turned against you, caught | Slow fade, caught |
|---|--:|--:|--:|--:|
| The backtest's worst fall | **51.9%** | 83.9% | 97.2% | 70.7% |
| 2 times that | 10.5% | 45% | 84.8% | 24.8% |
| The 95% line of shuffled trades | 21.1% | 64.6% | 93.6% | 42.3% |
| A flat line that is as patient | 5% | 31.4% | 73.5% | 14.7% |
| **The kill line** | 5.2% | 38.4% | 78.1% | 17.8% |

A line at the backtest's worst fall stops half of the strategies that are fine. The kill line stops 1 in 20 (8.4% for its
worst kind) and catches more than a flat line that is as patient. **It still misses more than half** of the edges that go away, and most of those that fade
slowly. Crossing it says that something probably broke. Staying above it doesn't say that all is well.

For a searched strategy the pace matters most. When the best of 10 is held to half of its backtest's pace, 20.1% of the healthy ones
cross the line. Held to half of what the sheet expects, 3.3%.

It holds for as many trades again as the backtest had. After twice that, 12.1% of the healthy ones have crossed it: draw a new sheet with
all the trades before you get there.

**On real prices**: the best of 68 to 100 settings on ten years of the Federal Reserve's daily dollar rates, then the next five
years. The rules, the settings and the years were fixed before the first run. The square root came later: it was measured on the
coin-flipped prices above, not on these results. [`real-prices.mjs`](real-prices.mjs)

| | Picks | The backtest, a year | The sheet expects | The next five years, a year | Made money |
|---|--:|--:|--:|--:|--:|
| All the picks | 115 | 3.95% | 1.22% | 0.24% | 56 of 115 |
| ALIVE | 22 | 7.95% | 4.31% | 2.79% | 17 of 22 |
| IN DOUBT | 46 | 4.16% | 0.98% | −0.28% | 21 of 46 |
| DEAD | 47 | 1.86% | 0% | −0.45% | 18 of 47 |

The backtests promised 16 times what came. The sheet promised 5 times: better, and still too much. **Don't read ALIVE as proof.** 17
of those 22 picks start in 1975 or 1980, when dollar trends were strong, and compared only with picks from the same years they
didn't clearly beat the rest (p = 0.105). There are six pairs, they move together, and the rates carry no interest.

## How it counts

- **Luck.** A one-sided test on the average trade: Student's t, corrected for skew (Hall, 1992) because a few large
  winners or losers bend it, and for trades that lean on the one before. It needs 30 trades, 5 wins and 5 losses.
- **The search.** N versions of k ideas count as √(N × k) tries. The chance that the best of m tries is this good is 1 − (1 − p)ᵐ. Dead
  is where that reaches 50%.
- **What to expect.** The average trade, less what the best of that many tries makes half of the time with no edge.
- **Size.** If the size grows with the account, each trade counts as its share of the account, or the late years would
  decide everything. If not, it counts in money.
- **The kill line.** The backtest is redrawn 2,000 times in short blocks, so streaks survive, with the average trade
  that the sheet expects. The line climbs by half of that average with every trade, so a strategy that stands still runs into it (Page's
  CUSUM, with the textbook half). It sits where 97.4% of the redraws stay above it. On healthy strategies about 1 in 20 cross it,
  because a backtest is itself a sample. If the line is more than you can lose, trade smaller.
- **The market's own move.** Each trade is compared with holding the same position for the same time at the market's
  average pace.

Every number is seeded: the same file gives the same sheet.

## Where it stops

- It reads closed trades. It can't see a fall inside an open trade, a fill you wouldn't have got, repainting or lookahead.
- It doesn't know how many versions you tried. If you type 1, it believes you.
- It judges the past on the trades in the file. A market that changes is not in it.
- Two designs fool it more often. With a size that doubles after a loss it calls luck an edge up to 12.2% of the time, and with long good and bad
  spells up to 15.3%. When the trades of one position are listed one by one, that is up to 8.3%.
- The XLSX reader was tested on workbooks we made in TradingView's layout. If yours doesn't open, use the CSV and tell us.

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
| `reader.mjs` | Reads the trade list: CSV, XLSX, MetaTrader 5 and others, with a warning for each guess it makes |
| `kill-sheet.mjs` | The engine: `killSheet(parseTrades(text), { tries: 100 })`. No dependencies, no Node imports |
| `cli.mjs` | The command line |
| `study.mjs`, `settings.mjs`, `real-prices.mjs` | The three studies, and their numbers in `.json` |
| `example/` | The picture's trades, and the five years after. `node kill-sheet/demo.mjs` writes them |
| `test.mjs` | `node kill-sheet/test.mjs` checks all of it, this page's numbers too |

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Trading involves substantial risk of loss. This is a test of a file, not financial advice.
