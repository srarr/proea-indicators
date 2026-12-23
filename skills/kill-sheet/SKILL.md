---
name: kill-sheet
description: "Finds what kills a trading backtest, from its list of trades: how often luck does as well after a search of that size, what a trade is still worth, what size fits the most you can lose, and when to switch it off. Counts the versions you or the agent tried, and holds live trades to the kill line. Runs on this computer with Node, no account and no network. Use when someone shares a TradingView List of trades (CSV or XLSX), a MetaTrader 5 export, any trade list, or daily returns or an equity curve from Python, asks whether a backtest is overfit, lucky or real, asks for a Monte Carlo test, asks when to stop a live strategy, or after an optimization. Not a forecast and not a way to find a strategy."
argument-hint: "[trades.csv, and how many versions of how many ideas were tried]"
license: MIT
---

# Find what kills a backtest

A backtest says what it made. This says what it takes to kill it, and what is left after the search, with a script that runs on this
computer and sends nothing.

**The human's file:** $ARGUMENTS (or the trades they shared, when this loaded on its own)

Nothing shared yet? Offer the example first, so that they see an answer now: `node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" example`. Say
that it is ours, not theirs. Then ask for the path of their own list, and give them this line:

> In TradingView, open the Strategy Report, the List of trades tab, and press Download.

A report that MetaTrader 4 or 5 saved (HTML or XLSX) works too, and so does any table with a P&L column, or one number a line. Don't ask them to paste a long file
into the chat. You will see the script's output, so your app's provider does too. The file stays where it is.

## 1. Count the versions

The count decides the answer, so get it before you run anything. It has two parts: how many versions, and how many different ideas they came from.

- **You are about to search?** Write each version down as you test it, before you look at its result. Memory forgets the losers:

  ```bash
  node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
  node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
  ```

  They stand in `kill-sheet-tries.csv` in the folder you work in. A run there without `--tries` uses that count and says so. A new
  search on another strategy needs a new file: `--tries-from other-tries.csv`. If the tool `log_version` is there, it writes to the same file.
- **You ran the search and wrote nothing down?** Count every version you tested in this conversation, the ones you threw away too. Say both numbers.
- **The human did?** Ask once: "How many versions did you try before this one, and of how many different ideas? Count every run, also
  the ones you didn't save." An optimizer run counts as every combination it ran.
- **They don't know?** Don't guess for them. Leave `--tries` out. The script then says NOT COUNTED, and so do you: never say ALIVE. Answer with the number of versions it survives.
- **The file marks out-of-sample trades?** The script says so. Judge those alone with `--unseen`: they are one version, if this is the first look.

A new number in the same rule on the same market is a setting: a hundred of them count for about ten tries. Another market, another
reason to enter is another idea, and a filter counts as one too, to be careful, so 20 settings on 5 markets are `--tries 100 --ideas 5`. If a program wrote the rules,
or you did, each rule is an idea: give both the same number.

## 2. Run it

```bash
node "${CLAUDE_SKILL_DIR}/scripts/cli.mjs" trades.csv --tries 100 --ideas 1
```

`${CLAUDE_SKILL_DIR}` is the folder this file is in. If your app doesn't fill it in, write that folder's path yourself.

- `--tries-from optimizer.csv`: instead of `--tries`, one version for each row of that table.
- `--live live.csv`: the trades since it went live. Says how far they are from the kill line.
- `--live-size 17%`: the share of the backtest's size they trade, when the script asks. Write the % sign: a tenth is `10%`. `read` takes the size that the files show.
- `--live-capital 10000`: the account when it went live, when the size grows with it.
- `--live-symbol ES`: only that market, when the live file holds several. `--symbol ES` does the same for the backtest.
- `--unseen`: only the trades that the file marks as out of sample.
- `--max-loss 5000`: the size that keeps the most they can lose under that sum. When the size grows with the account, write a share of it: `20%`.
- `--prices spy.csv`: only for a file of daily returns or an equity curve, as Python backtests save it: the market it traded, a date and a close in each row.
  Such a file is counted in months, and it is never ALIVE without those prices, or with only one row a month. Ask for them, and for a row for each day. `--column "RSI"` picks one strategy when the file holds several.
- `--html report.html`: one page they can open and drag. Offer it: it shows more than you can say.
- `--card card.svg`: a picture of the result, as SVG. For a PNG, open the page and press "Save the picture".
- `--json`: every number, for your own checks.
- `--capital 100000`: the account it started with, when the size grows with the account and the file doesn't say.

It needs Node 20 or newer. No Node? Say so, and point to `kill-sheet.html` in the repository below, which does the same in a browser.

## 3. Answer

1. The state and its line, as the script prints them, for example "IN DOUBT: with 100 versions, luck does this well 1 time in 5".
2. What to expect from a trade now, with its "give or take", next to what the backtest said.
3. What kills it: versions, cost, best trades. Is one of them close to their real life, such as their own cost per trade? Say that first.
4. The kill line, and how often it would catch a dead edge in this file. When the size grows with the account, the rule is a mark that rises: give that
   sentence whole. "A fall of so many percent, less some for each trade" is another line, and it switches off more strategies that still work. When the script says not to count on it, say that. If the limit is
   more than they can lose, the size is too big: ask what the most is, and `--max-loss` turns it into a size. That size is about right, not a guarantee: a loss larger than any in the file costs more.
5. With live trades: when the script asks for the size, the account or the market, ask the human and run it again. Don't fill in a guess, and give no verdict before that.
   When it says what the files read as, show the human that number and ask if it is what they trade. Use `--live-size read` only after a yes.
   Then the size it used, how often a strategy that still works does this badly, then how much of the kill line is used up.
   "That is rare" is a reason to check fills, costs and rules, not to stop. Only the kill line says to switch it off.
6. When the script says it wins often and loses big: say it first. The loss that matters may not be in the file.
7. Every warning the script printed, and what this can't see: a fall inside an open trade, fills, repainting.

Take every number from the output. Three rules for the words:

- **ALIVE is not "it works".** It means that this file didn't kill it. Never call a strategy profitable, safe or proven from this.
- **DEAD is not "it can't work".** It means luck does as well more often than not after that search, or that no profit is left.
- **The kill line** rarely stops a healthy strategy (about 1 in 20 in our tests, over as many trades as the backtest had), and it misses
  61% of the edges that go away. Not crossing it proves nothing. Say both when you give it. It doesn't hold for a strategy that doubles its size after a
  loss: there it stopped 40% of the healthy ones. For one that wins often and loses big it stopped 2 to 9 in 100, and 43% when a loss as large as 100 wins was still to come.

Don't shuffle the order of the trades to test for luck. Shuffling keeps the average trade, so it can't tell. It only answers how deep
the falls could have been.

If you change the strategy and test it again, that is one more version. Add it to the count, and say so.

## A worked example

The example is the best of 100 settings on ten years of the Australian dollar, and then the five years after them. `cli.mjs example` runs
`cli.mjs aud-usd-best-of-100.csv --tries 100 --live aud-usd-the-next-five-years.csv`, on the files in `example/`:

```text
IN DOUBT  With 100 versions, luck does this well 1 time in 5.
Expect about $71 a trade, not $249. Give or take $111.

✕ 35 unrelated ideas, or about 1,186 settings of one, and luck usually does as well
✕ $71 more cost a trade, and luck does as well. At $249 the profit is gone
✕ Without its 21 best trades of 168, it made nothing
✕ One loss of $41,804 that isn't in the file. The biggest in it is $5,018

Kill line: switch it off after a fall of $49,620, less $35.51 for each trade it lasts. So a slow fall of $43,653 over 168 trades crosses it too. It holds for the next 168 trades.
If the edge were gone today, this line would catch it 2 times in 100 within the next 168 trades, and miss it the other 98. Don't count on it here: the backtest is too thin for a sharp line. Compare the average live trade with $71 too, and trade smaller. It wins often and loses big. The line stopped 2 to 9 in 100 healthy ones like that in our tests, and 43 in 100 when a loss as large as 100 wins was still to come. This file can't say which yours is.
Its worst fall in the backtest was $10,526. A strategy that still works falls past that at least 81 times in 100.

LIVE  68 trades since: −$16,418, or −$241 a trade. Expect $71. A strategy that still works, after a backtest like this one, does this badly about 1 time in 15. It has used up 40% of the kill line.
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
