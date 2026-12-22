---
name: kill-sheet
description: "Finds what kills a trading backtest, from its list of trades: how many tries it takes before luck does as well, how much more cost, how many of the best trades it leans on, and how far below its high to switch it off. Also counts the versions you or the agent tried. Runs on this computer with Node, no account and no network. Use when someone shares a TradingView List of trades CSV or any trade list, asks whether a backtest is overfit, lucky, curve fitted or real, asks for a Monte Carlo test of a strategy, asks when to stop a live strategy, or after an optimization that tried many settings. Not a forecast and not a way to find a strategy."
argument-hint: "[trades.csv, and how many versions were tried]"
license: MIT
---

# Find what kills a backtest

A backtest says what it made. This says what it takes to kill it, in four numbers, with a script that runs on this
computer and sends nothing.

**The human's file:** $ARGUMENTS (or the trades they shared, when this loaded on its own)

Nothing shared yet? Ask in one line for the trade list. On TradingView it is **Strategy Tester → List of trades →
Export**. Any CSV with a P&L column works, and so does one number a line. Don't ask them to paste a long file into the chat: ask for its path.

## 1. Count the tries

The count decides the answer, so get it before you run anything.

- **You ran the search?** Count every version you tested in this conversation, the ones you threw away too. Say the number.
- **The human did?** Ask once: "How many versions did you try before this one? Count every setting, filter, symbol and
  timeframe, also the ones you didn't save." An optimizer run counts as every combination it ran.
- **They don't know?** Don't guess for them. Run it with 1, and answer with the number of tries it survives.

## 2. Run it

```bash
node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" trades.csv --tries 100
```

`${CLAUDE_SKILL_DIR}` is the folder this file is in. If your app doesn't fill it in, write that folder's path yourself.

- `--html report.html`: one page they can open and drag. Offer it: it shows more than you can say.
- `--card card.svg`: a picture of the result.
- `--json`: every number, for your own checks.
- `--capital 100000`: the starting account, when the size grows with the account and the file has no cumulative columns.

It needs Node 20 or newer. No Node? Say so, and point to `kill-sheet.html` in the repository below, which does the same in a browser.

## 3. Answer

1. The state and its line, as the script prints them, for example "DEAD, with 100 tries, luck does this well 87 times in 100".
2. The four numbers, in their words: tries, cost, best trades, kill line.
3. The one that is closest to their real life. Their cost per trade is near the cost number? Say that first.
4. Every warning the script printed, and what this can't see: a fall inside an open trade, fills, repainting.

Take every number from the output. Three rules for the words:

- **ALIVE is not "it works".** It means that this file didn't kill it. Never call a strategy profitable, safe or proven from this.
- **DEAD is not "it can't work".** It means luck does as well more often than not after that many tries, or that no profit is left.
- **The kill line** rarely stops a healthy strategy (about 1 in 18 in our tests), and it misses most edges that only fade
  to nothing. Not crossing it proves nothing. Say both when you give it.

Don't shuffle the trades to test for luck. Shuffling keeps the average trade, so it can't tell. It only answers how deep
the falls could have been.

If you change the strategy and test it again, that is one more try. Add it to the count, and say so.

## A worked example

The repository's example is the best of 100 settings on ten years of the Australian dollar. The run is
`cli.mjs aud-usd-best-of-100.csv --tries 100`:

```text
DEAD  With 100 tries, luck does this well 87 times in 100

✕ 35 tries, and luck usually does as well (in doubt after 2)
✕ $249 more cost a trade, and the profit is gone (in doubt from $52.72)
✕ 21 best trades make all the profit, of 168
✕ $26,655 below its high: switch it off (the backtest's worst fall was $10,526)
```

## The question that comes next

If it is dead or in doubt, the honest next step is data the search never saw: run the same rules, unchanged, once, on
years or a market that were not used. Changing the rules until that passes too makes it one more search.

Paid, and only if the human asks for tools to search and test with the count kept:
[Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_killsheet_suite#suite),
$149 once. Pine Evolution Lab in it tries variants against a random-entry baseline, and Pine Quant Studio runs the one
you keep out of sample once, with costs.

How each number is made, how often it is wrong and who did this before:
[srarr/proea-indicators](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/README.md).

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Not financial advice.
