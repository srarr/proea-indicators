# Kill Sheet: drag your backtest until it dies

A backtest tells you what it made. This tells you what it takes to kill it: how many tries, how much more cost, how many
missed winners, and how far below its high you should switch it off. No score.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../assets/kill-sheet-dark.svg">
    <img src="../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 real trades that made $41,804. As the number of tries goes from 1 to 100, the best result of pure luck climbs past it, and the stamp turns from ALIVE to DEAD. Then the next five years, never seen before: a loss of $16,418.">
  </picture>
</p>

**Open it.** Download [`kill-sheet.html`](kill-sheet.html) (GitHub: **Download raw file**) and open it in a browser. One
file, nothing to install, no account. The page forbids itself every network request, so your trades can't leave it.

**Give it your trades.** On TradingView: **Strategy Tester → List of trades → Export** (CSV). Any CSV with a P&L column
works too, and so does one number a line.

Or on the command line, with Node 20 or newer:

```
node kill-sheet/cli.mjs trades.csv --tries 100                      # the sheet, in the terminal
node kill-sheet/cli.mjs trades.csv --tries 100 --html report.html   # the page above, with your trades in it
node kill-sheet/cli.mjs trades.csv --card card.svg --json           # the picture, and every number
```

## What kills it

This is the example in the picture. Six dollar pairs, three textbook rules and up to 100 settings each gave 115 winners;
we chose this one because it fools people: on its own it looks real.

| | The example | What it means |
|---|--:|---|
| **Tries** | 35 | The best of 35 strategies with no edge does this well more often than not. In doubt after 2. We tried 100 |
| **Cost** | $249 | That much more cost on the average trade, and the profit is gone. In doubt from $52.72 |
| **Best trades** | 21 of 168 | Without its 21 best trades it made nothing |
| **Kill line** | $26,655 | Switch it off that far below its high. The backtest's own worst fall was $10,526 |

And if the file has entry and exit prices: how much of the result is only the market going your way.

**ALIVE** means luck does this well less than 1 time in 20, after your tries. **IN DOUBT**: more often than that, or the
file has too few trades to tell. **DEAD**: luck does as well more often than not, or no profit is left. Alive is not a
promise. It means this file didn't kill it.

**Count every try.** Each setting, filter, symbol and timeframe you looked at is one, also the ones you didn't save. Tries that
resemble each other count for less than one each, so a full count is on the strict side.

## Does it work? We measured it

**On strategies we made up**, where the truth is known: seven kinds (wild, streaky, trend, scalper, grid and so on), four sizes,
6,000 of each with no edge and 6,000 with one. [`study.mjs`](study.mjs) makes the tables again in half a minute.

| Test | Calls luck an edge | Its worst kind | Finds a real edge |
|---|--:|--:|--:|
| **Kill Sheet** | 4.3% | 6.2% | 71% |
| Plain t-test | 6.7% | 16.2% | 79.9% |
| Shuffling the trades, comparing the Sharpe | 5.2% | 10.2% | **5.7%** |

The last row is worth a second look. Many tools shuffle your trades, call it Monte Carlo, and report how often the
shuffled Sharpe was as good. Shuffling changes the order and keeps the trades, so the average trade never moves. It found
real edges as often as it "found" luck. Shuffling does answer another question, how deep a fall the same trades could have made,
and that is worth asking. It says nothing about luck.

The price of being strict: with few losses the sheet refuses to answer. A grid that wins 95% of 60 trades is refused 82
times in 100, where the plain t-test calls a worthless one real 16 times in 100.

**When do you switch a strategy off?** The same strategies, traded on after the backtest:

| Switch it off at | Healthy ones switched off | Edge gone, caught | Edge turned against you, caught |
|---|--:|--:|--:|
| The backtest's worst fall | **43.7%** | 73.1% | 90.6% |
| 1.5 times that | 18.8% | 51.9% | 80.4% |
| 2 times that | 8.4% | 35.3% | 69.8% |
| The 95% line of shuffled trades | 16.8% | 52.7% | 82% |
| **The kill line** | 5.7% | 30.3% | 66.7% |

A line at the backtest's worst fall stops nearly half of the strategies that are fine. The kill line rarely does (12.2% for its
worst kind). It pays for that: when an edge only fades to nothing, it catches 30 in 100 within the next 80 to 300 trades.
No line on the equity curve does both. Passing it says something broke. Not passing it does not say all is well.

**On real prices**, with the design fixed before the first run: the best of 68 to 100 settings on ten years of the Federal
Reserve's daily dollar rates, then the next five years. [`real-prices.mjs`](real-prices.mjs)

| | Picks | Ten years, a year | The next five, a year | Made money |
|---|--:|--:|--:|--:|
| All the picks | 115 | 3.95% | 0.24% | 48.7% |
| Luck usually matches it | 88 | 2.8% | −0.42% | 42% |
| In between | 15 | 6.92% | 1.91% | 60% |
| Still under 5% after the real number of tries | 12 | 8.63% | 2.97% | 83.3% |

The best of many settings kept 6% of its profit. **Don't read the last row as proof.** Eleven of those 12 picks start in 1975 or 1980,
when dollar trends were strong. Compared only with picks from the same years, the sheet didn't tell winners from losers. There are
six pairs, they move together, and the rates carry no interest.

## How it counts

- **Luck.** A one-sided test on the average trade: Student's t, corrected for skew (Hall, 1992) because a few large
  winners or losers bend it, and for trades that lean on the one before. It needs 30 trades, 5 wins and 5 losses.
- **Tries.** The chance that the best of N is this good is 1 − (1 − p)ᴺ. Dead is where that reaches 50%.
- **Size.** If every trade has the same size, it counts in money. If the size grows with the account, each trade counts as its share of the
  account, or the late years would decide everything.
- **The kill line.** The backtest is redrawn 2,000 times in short blocks, so streaks survive, and each redraw is traded on for as many trades again.
  The line is the fall that 97.5% of them stay above. On healthy strategies about 1 in 20 pass it, because a backtest is
  itself a sample.
- **The market's own move.** Each trade is compared with holding the same position for the same time at the market's
  average pace.

Every number is seeded: the same file gives the same sheet.

## Where it stops

- It reads closed trades. It can't see a fall inside an open trade, a fill you wouldn't have got, repainting or lookahead.
- It doesn't know how many settings you tried. If you type 1, it believes you.
- It judges the past on the trades in the file. A market that changes is not in it.
- If the size changes for reasons of its own, such as a martingale, the test is weaker than the table says.

## Who did this before

The ideas are old, and we build on them: White's *Reality Check* (2000), Bailey and López de Prado's *Deflated Sharpe Ratio* (2014), Politis and
Romano's block bootstrap (1994), Hall's *On the Removal of Skewness by Transformation* (1992). In code: [pypbo](https://github.com/esvhd/pypbo)
measures the odds that a backtest is overfit from all of its versions, and [Tokio-ai](https://github.com/Kuzi-DEV/tokio-ai) counts trials and break-even cost for strategies
and has a Pine block. Use pypbo when you kept the results of every version: it can use more than a list of trades holds.

## The files

| File | What it is |
|---|---|
| `kill-sheet.html` | The page. `node kill-sheet/build.mjs` packs it |
| `kill-sheet.mjs` | The engine: `killSheet(parseTrades(text))`. No dependencies, no Node imports |
| `cli.mjs` | The command line |
| `study.mjs`, `real-prices.mjs` | The two studies, and their numbers in `.json` |
| `example/` | The picture's trades, and the five years after. `node kill-sheet/demo.mjs` writes them |
| `test.mjs` | `node kill-sheet/test.mjs` checks all of it, this page's numbers too |

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Trading involves substantial risk of loss. This is a test of a file, not financial advice.
