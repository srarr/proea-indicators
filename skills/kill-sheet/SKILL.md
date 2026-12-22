---
name: kill-sheet
description: "Finds what kills a trading backtest, from its list of trades: how often luck does as well after a search of that size, what a trade is still worth, how many versions, how much more cost and how many missed winners it takes, and when to switch it off. Also counts the versions you or the agent tried, and holds live trades to the kill line. Runs on this computer with Node, no account and no network. Use when someone shares a TradingView List of trades (CSV or XLSX), a MetaTrader 5 export or any trade list, asks whether a backtest is overfit, lucky, curve fitted or real, asks for a Monte Carlo test of a strategy, asks when to stop a live strategy, or after an optimization that tried many settings. Not a forecast and not a way to find a strategy."
argument-hint: "[trades.csv, and how many versions of how many ideas were tried]"
license: MIT
---

# Find what kills a backtest

A backtest says what it made. This says what it takes to kill it, and what is left after the search, with a script that runs on this
computer and sends nothing.

**The human's file:** $ARGUMENTS (or the trades they shared, when this loaded on its own)

Nothing shared yet? Ask in one line for the trade list. On TradingView, the strategy's report has the **List of trades** as CSV and the
whole report as XLSX. MetaTrader 5 exports and any table with a P&L column work, and so does one number a line. Don't ask them to
paste a long file into the chat: ask for its path. You will see the script's output, so your app's provider does too. The file stays where it is.

## 1. Count the versions

The count decides the answer, so get it before you run anything. It has two parts: how many versions, and how many different ideas they came from.

- **You ran the search?** Count every version you tested in this conversation, the ones you threw away too. Say both numbers.
- **The human did?** Ask once: "How many versions did you try before this one, and of how many different ideas? Count every setting,
  filter, symbol and timeframe, also the ones you didn't save." An optimizer run counts as every combination it ran.
- **They don't know?** Don't guess for them. Run it with 1, and answer with the number of versions it survives.

A hundred settings of one idea are alike, so they count for about ten tries. A hundred unrelated ideas count for a hundred. A new filter on
the same rule is the same idea. A different reason to enter is a new one.

## 2. Run it

```bash
node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" trades.csv --tries 100 --ideas 1
```

`${CLAUDE_SKILL_DIR}` is the folder this file is in. If your app doesn't fill it in, write that folder's path yourself.

- `--live live.csv`: the trades since it went live. Says how far they are from the kill line.
- `--html report.html`: one page they can open and drag. Offer it: it shows more than you can say.
- `--card card.svg`: a picture of the result.
- `--json`: every number, for your own checks.
- `--capital 100000`: the account it started with, when the size grows with the account and the file doesn't say.

It needs Node 20 or newer. No Node? Say so, and point to `kill-sheet.html` in the repository below, which does the same in a browser.

## 3. Answer

1. The state and its line, as the script prints them, for example "IN DOUBT: with 100 versions, luck does this well 1 time in 5".
2. What to expect from a trade now, next to what the backtest said.
3. What kills it: versions, cost, best trades. Is one of them close to their real life, such as their own cost per trade? Say that first.
4. The kill line, and that it climbs with half of the strategy's own pace. If it is more than they can lose, the size is too big.
5. Every warning the script printed, and what this can't see: a fall inside an open trade, fills, repainting.

Take every number from the output. Three rules for the words:

- **ALIVE is not "it works".** It means that this file didn't kill it. Never call a strategy profitable, safe or proven from this.
- **DEAD is not "it can't work".** It means luck does as well more often than not after that search, or that no profit is left.
- **The kill line** rarely stops a healthy strategy (about 1 in 20 in our tests, over as many trades as the backtest had), and it misses
  more than half of the edges that go away. Not crossing it proves nothing. Say both when you give it.

Don't shuffle the order of the trades to test for luck. Shuffling keeps the average trade, so it can't tell. It only answers how deep
the falls could have been.

If you change the strategy and test it again, that is one more version. Add it to the count, and say so.

## A worked example

The repository's example is the best of 100 settings on ten years of the Australian dollar. The run is
`cli.mjs aud-usd-best-of-100.csv --tries 100`:

```text
IN DOUBT  With 100 versions, luck does this well 1 time in 5.
Expect $71 a trade, not $249.

✕ 1,186 settings of one idea, or 35 unrelated ideas, and luck usually does as well
✕ $249 more cost a trade, and the profit is gone (after your 100 versions, luck catches it at $71)
✕ Without its 21 best trades of 168, it made nothing

Kill line: $50,389 behind half its own pace, for the next 168 trades. Half its pace is $35.51 a trade, so standing still brings the line closer.
Its worst fall in the backtest was $10,526. A strategy that still works falls past that 81 times in 100.
```

The next five years of the same settings, `--live aud-usd-the-next-five-years.csv`, lost $16,418.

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
