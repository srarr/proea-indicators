# What is open

These are the gaps we know of in this repository. No dates and no promises: a job is done when somebody does it. Before you
start, look through the [open pull requests](https://github.com/srarr/proea-indicators/pulls). If the job is more than an
evening, [say that you take it](https://github.com/srarr/proea-indicators/issues/new?template=roadmap_job.yml). The steps
stand in [CONTRIBUTING.md](https://github.com/srarr/proea-indicators/blob/main/.github/CONTRIBUTING.md).

- **Good first job:** one or two files, and a command or a picture that proves it.
- **Help wanted:** bigger, or it needs something that we don't have.
- **Needs the maintainer:** it changes what the tools say, so a study has to run again. [Ideas are welcome](https://github.com/srarr/proea-indicators/issues/new?template=roadmap_job.yml).

## Good first job

### Teach the Kill Sheet your broker's file

The readers were checked on real files that other people published for TradingView, MetaTrader and Hyperliquid, and on files
we made for the other platforms. None of that is your export. If yours doesn't open, its header and two made-up rows are all we need. No code? [Send those](https://github.com/srarr/proea-indicators/issues/new?template=kill_sheet_file.yml).

- **Files:** `kill-sheet/reader.mjs`, `kill-sheet/test.mjs`, and the copies that recipe 1 makes.
- **Done when:** `node --test kill-sheet/test.mjs scripts/skills.test.mjs` passes, with your test in it.

### A chart picture for a script that has none

One script is one job. Take the picture on your own chart and say in it which symbol and timeframe it is.

- **Files:** `assets/<name>.png`, the script's page, and its name in this list.
- **Done when:** `node --test scripts/readme.test.mjs` passes, and the picture shows what the README says.
- **Still without one:** `atr-trailing-stop`, `donchian-breakout-r`, `opening-range-5-15-30`, `previous-hour-high-low`,
  `risk-ticket`, `rsi-50-is-ema-27`, `trade-log-r`, `bollinger-reversion`, `donchian-breakout`, `ema-trend`,
  `rsi2-pullback`, `supertrend-strategy`, `value-envelope-mit`, `ict-levels-desk-mit`, `closed-bar-webhook-strategy-mit`.

### Look at one of our scripts on a live chart

Three scripts compile with no error, and their pages still say that we haven't seen them on a live chart. Put one on
yours, let 20 candles close, and compare it with its page.

- **Files:** a picture in `assets/`, and the page it belongs to: `indicators/duplicate-indicator-finder/README.md`,
  `indicators/fractal-model/README.md` or `indicators/rsi-50-is-ema-27/README.md`. RSI 50 has no picture yet, so take it out
  of the list above too. Leave the sentence that says we haven't seen it: we take it out when we have looked at yours.
- **Done when:** `node --test scripts/readme.test.mjs` passes, and the picture shows the script, the symbol and the
  timeframe. For the 18 lines of RSI 50 it also shows the count of disagreements. If something is wrong, that is a bug
  report, and just as useful.

### The RSI 50 page in your language

It is one of the shortest pages here, and a reader can check its claim on any chart.

- **Files:** `indicators/rsi-50-is-ema-27/README.<code>.md`, and a link to it in `indicators/rsi-50-is-ema-27/README.md`.
- **Done when:** `node --test scripts/readme.test.mjs` passes, and every number is the English page's.

### Read our page in your language as a native speaker

The short front page exists in Chinese, Japanese, Korean, Spanish, Portuguese, Russian and Thai, and the Kill Sheet's own page
in Chinese. No native speaker has checked them yet. Someone who trades in that language every day will find words that nobody uses. Fix them. A language that
is missing is just as welcome.

- **Files:** `docs/readme/README.<code>.md`, `indicators/fractal-model/README.zh-CN.md`, or `kill-sheet/zh.mjs` (one row a
  sentence, English and then Chinese), with the page and the copies that recipe 1 makes.
- **Done when:** `node --test scripts/translations.test.mjs scripts/readme.test.mjs kill-sheet/zh.test.mjs` passes (it holds every
  number and command to the English page), and your pull request says why each word is better.

## Help wanted

- **An example Expert Advisor for MetaTrader 5.** `mql5/SafePreTradeCheck.mqh` has a page and no EA that uses it. Wanted: a
  small one in `mql5/` that asks the gate first and then sends one order, with MetaEditor's log showing 0 errors and 0
  warnings. Our own build can't compile MQL5.
- **Overlap on real intraday charts.** [Our numbers](overlap/README.md) come from random walks and weekly rates. A real
  intraday chart can sit outside them, and we don't know how far. Run
  `node overlap/overlap.mjs rsi macd0 adx25 --csv your-chart.csv` and [tell us](https://github.com/srarr/proea-indicators/issues/new?template=roadmap_job.yml) the symbol, the
  timeframe, the number of bars and what it printed. Keep the price file to yourself: your data provider may not allow you to share it.
- **A test for "1 time in 10".** The Kill Sheet says how often a strategy that still works does as badly as your live trades.
  On real prices, "less than 1 time in 10" was true of 6 of the 30 picks that lost money, and of none of the 38 others. We
  picked that limit after we saw the results, so [it still needs a test of its own](kill-sheet/README.md), on strategies and
  prices that we didn't use.
  [Send your plan](https://github.com/srarr/proea-indicators/issues/new?template=roadmap_job.yml) before you run it.

## Needs the maintainer

- **A kill line that misses less.** It misses 61% of the edges that go away, and most of those that fade slowly. A tighter
  line stops more healthy strategies: any new one has to show both numbers.
- **Systems that win often and lose big.** One without any edge read ALIVE up to 25.7% of the time, because the big loss
  isn't in the file yet. The sheet names that loss. We have no better answer.
- **Doubling up after a loss.** It breaks both halves of the sheet: luck passes up to 12.2% of the time, and the kill line
  stops 39.8% of the healthy ones. The sheet warns about such a file. It can't judge it yet.
- **The Kill Sheet's page in a third language.** It speaks English and Chinese. `kill-sheet/zh.mjs` and its test show how,
  but the switch knows two languages, so this needs a plan first.
- **A new signal in the overlap engine.** The number 21, the ranks and the pictures are fixed in many files.
