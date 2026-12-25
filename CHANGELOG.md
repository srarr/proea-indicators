# Changelog

All notable changes to these indicators. Dates are UTC. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/): a change to a rule is a minor version, a change that alters past marks is a major one.

## [2.8.1] - 2026-12-25

### Changed
- **Ghost Days asks for 64 days, not 62.** The page, the READMEs and the refusal all promised 62. But a file of 62 whole days was refused with "62 days. It needs 62.", and one of 63 days too. It needs 62 days to learn from, the day you stand on, and one more, because at a day's close the trade runs through the next day. Now every text says 64, and so does the refusal. A file that ends in the middle of a day still opens with 63. Daily bars: 73, where the refusal said 72. No odds change, and no file that opened before is refused now.
- When a moment lies too early in a file, the sentence counts the days as the engine does. With `--days 20` it no longer says that 62 days are needed and 300 are there, but that 20 are too few.

### Fixed
- "Half of the ghosts that got there first went 0.2 of the way to the stop" could be read as the ghosts that were first. It is now "Half of the ghosts that got there had first gone 0.2 of the way to the stop."
- A page saved from the example with `--html` opens on the ticket you asked for, also in a browser that keeps a file of yours. It opened on that file. The file stays kept, and the page without a ticket still opens on it.
- A page saved with `--bars` runs that many bars, also when they are more than a day: 130 bars of 15 minutes are "32 h 30 min left". It opened on the end of the day, with a note on the command line. **or midnight** (or the close) beside it lets go of the count.

## [2.8.0] - 2026-12-25

### Changed
- **Ghost Days in the evening ends tonight.** On a market that never closes, a trade ran to the end of the next day once less than a quarter of the day was left, when no other end was typed: after 18:00 UTC on a coin. At 21:00 the page said "27 h left", and that the target came first about 1 time in 4, while its own table of hours, and the picture on the front page, said 7 in 100. Now it runs to tonight's midnight while an hour is left, as the table does, and later than that to the next one. The odds for such a moment change, on the page and on the command line, and so does the stop that nobody chose: with little of the day left it is smaller than a fifth of a usual day, as it always was on a market that shuts. At 21:00 on the example's day the page now says 10 in 100, with a stop of 0.12 of a day. Type a time in **Flat by** (`--until`) for another end.
- On bars of 30 minutes and of an hour, a market that shuts keeps today's close as the end while an hour is left. Until now it needed three bars, so with two hours left on bars of an hour, or one hour left on bars of 30 minutes, it counted to tomorrow's close.
- Indian shares end at 15:30 on bars of an hour and of 30 minutes too. It was 16:15 and 15:45.
- The two examples end on 24 December instead of 21 December, so that **Today** on ETH and BTC works without a file of your own for some days more. The example is still the trade of 18 December at 14:00, with the same 18, 40 and 42 in 100.

### Added
- `ghost-days/newest.mjs`, for contributors: reads the examples' newest days from the public chain and makes everything that holds them again. Two nodes have to give the same swaps, and the files' last day has to come out the same once more. Else it writes nothing.

### Fixed
- The time left under **Flat by** counts the day's last bar as short as it is, also when the trade ends on the next day: a US share on bars of an hour said "8 h left" at 15:30, and it is 7 h.
- After **Today**, a step back to the file's last day, with days missing in between, ends that trade at that day's own end. In its last hour it ran to the typed day.
- After **Today** on a future, the page names the day on which your file ends, not the evening on which its last session began.

## [2.7.0] - 2026-12-24

### Added
- **Ghost Days in one command:** `npx github:srarr/proea-indicators ghost-days` shows the odds of our example, ETH on 18 December 2026 at 14:00, with no file and no account. Its first line says that it is our example, and `--json` says `"example": true`. Move the lines with `--stop` and `--target`. `ghost-days open` opens the page with the slider from your computer, and `ghost-days prices.csv --stop 20 --target 40` answers for your own prices. Until now it needed a clone, and without a file it only printed its help.
- The `ghost-days` skill has the example too, so it can show what it does before anybody has a file.
- [`docs/guides.md`](docs/guides.md) and [`datasets/README.md`](datasets/README.md): the guides, studies and data tables that stood on the front page.

### Changed
- README: the command stands right under the first picture, in all eight languages. The front page has 5 links to proea.app instead of 43. The others moved to the two pages above, to [free or paid](docs/free-or-paid.md), or to the page of the script that they belong to.
- The unpacked package is 2.6 MB instead of 1.3 MB, because Ghost Days, its page and its example are in it. The download is about 12 MB, as before: npm fetches the whole repository from GitHub.
- Ghost Days on the command line: a file that is not there gets a sentence on what to give it, two levels at one price share a line, `--stop 0` is refused instead of ignored, and a moment later than the file gets a note. A page saved with `--bars` ends where the terminal's count ended when the clock can say it, and says so when it can't. `--stop` or `--target` without the words `ghost-days` gets the line to type.

## [2.6.0] - 2026-12-23

### Added
- **Ghost Days** (`ghost-days/`), MIT: put a stop and a target on your chart, and every past day in your price file runs from your entry, from the same clock time, as it was and upside down. It counts how many reach the target first, the stop first, or neither by the close, how long that takes, how far it goes against you before, how many points better than luck an entry must do after costs, and how likely each level is to be touched today. It checks its own odds on your file. Under the chart it draws the same trade at every hour of your day, with how far 1 in 3 got. **Today, by hand:** type the price, today's high and low, and a file from last week still answers for now. The page keeps a file in your browser only when you ask. **Beat the ghosts** deals ten days with the date hidden. One page that opens from disk (`ghost-days.html`), a command line, and a picture to share. It reads files from TradingView, MetaTrader 4 and 5, NinjaTrader and Sierra Chart.
- **The exam behind it, with its plan, code and prices.** 359,640 forecasts on days no setting had seen, on ETH, BTC and ARB. The largest miss was 2.9 points, against 15.2 for shuffled candles. ETH's quiet days came closest to failing. A harder exam came after it (`rivals.mjs`): a formula and shuffled candles that are told how lively today is. The ghosts came closer in all three markets. The prices are read from the public chain.
- **What the clock and the day do to a target** (`ghost-days/by-hour.mjs`): the same 2R trade, entered blind 39,960 times. With 22 hours of the day left the target came first 31 times in 100, with 3 hours left 7. How far 1 in 3 gets before its stop falls from 1.8R to 0.7R. At 14:00 it is 16 on quiet days and 29 on busy ones. Before costs the average trade came to about the same at every hour, and most of its small plus is how a stop is booked. And how often noise alone reaches a tight and a wide stop first.
- **A fifth agent skill**, `ghost-days`: the odds of a stop and a target from a price file, counted on your computer.

### Changed
- README: it opens with Ghost Days, with the page in motion, the same trade at three hours, and the exam. The Kill Sheet comes second, with everything it had. The seven other languages follow the same order. A machine wrote their new part too, and no native reader has checked it yet.

## [2.5.0] - 2026-12-22

### Fixed
- **ALIVE no longer rewards a market that only rose.** Until now, a coin that says when to buy could pass on a rising market: on made-up prices that rise 9% a year, 36.9% of such backtests were called ALIVE. Now it is 4.4% when the file has prices, and 6% with only five trades in each stock, the fewest that the sheet compares. ALIVE then needs the luck test twice: on the trades as they stand, and with the market's own move taken out. Trades that ran at the same time count as one stretch, so ten stocks bought on one good day are not ten tests. The price: more real edges that only buy end IN DOUBT. This change alone can turn ALIVE into IN DOUBT, never into DEAD. Fees that now come off (below) can. Both tables: `kill-sheet/README.md`, "A market that rose".
- **A List of trades in another language is read right.** A Chinese TradingView file gave the running total as the profit, and counted each trade twice. Now the reader finds the columns by what is in them, in any language, and says which one it took as the profit. A list that is short, filtered, has a total under it or lost some columns is read right or turned away with one sentence.
- **When the market's own move can't be taken out, the sheet names the true reason:** no side or no size in the file, prices or times missing, options, or fewer than five trades in a market. It said that prices and times were missing, also when they were there. It now warns when this holds for more than a tenth of the trades and they mostly go one way. With each stock traded once, a coin that only buys on rising prices is still called ALIVE 36.8% of the time, and with call options instead of the stock 35%. Those two are open.
- **Lists that were read wrong, without a word:**
  - Myfxbook: the profit came from the column ProfitMissed.
  - Profits in dollars and in yen were added as one number. The sheet now reads those in the currency with the most trades and names the others.
  - FX Blue: open positions and pending orders counted as closed trades. IG: cash booked as DEPO or WITH did too.
  - Quantower, and other fills whose P&L is after the fee: each fill that opens a trade counted as a losing trade of its own.
  - "Net Realized P&L" beside "Realized P&L": the one before costs was read. AmiBroker: the entry date stood for the exit.
  - A year in two digits was always in this century: 86 is 1986 now. A workbook that counts its days from 1904 was four years early, whatever its columns are called.
  - Two lists with different columns in one file: the second was left out in silence. The same export twice, each with its header row, was added up twice, and so were the days that two exports share. Two journals that only share some equal rows, as two losses of the same size on one day, both keep them.
  - A forex journal with the pair under Currency is read by that market, and not cut down to one "currency". ¥ and MX$ are no dollars.
  - Interactive Brokers' activity statement has no column for the side, so its trades got no test of the rising market. The sign of the quantity says it now. In statements and flex reports, its codes say which fill opens, closes or turns a position.
  - Under Entry and Exit, prices between 20,000 and 80,000, such as the Nasdaq's or Bitcoin's, were taken for Excel's days. The trades were then sorted by price, so the worst fall and the kill line were wrong.
  - IG: a trade that closed on the day it opened got a close before its opening.
  - W and L, and Profit and Loss, say which amounts without a minus sign are losses.
  - A journal without minus signs, and a column that says Loss: the losses were read as gains.
- cTrader statements with a margin level were turned away as a list of percents. Their closing price and size are read now, as are IG's levels, a side in one letter or in Spanish, also when all are buys, dollars such as A$12, and 1.2e-05.
- "US 500" and "US 30", or "Spot Gold" and "Spot Silver", were taken for one market, and so were all of eToro's. Option contracts with different strikes made one price line, and the sheet said that the market rose. A trade of the type Credit Spread was left out as a deposit.
- One fill that closes a position and opens the other way is read as both, when its profit says so. Otherwise its entry isn't known, and the sheet says so. The average price of a contract that is paid in its coin is the exchange's own.
- A log that says "Open position" and "Close position" keeps its entries.
- A backtest in USDT can be held against live trades in USDT or in dollars.
- `--tries-from` multiplied by a column named count, and took all rows with the same version for one. Each row of a table is one version now, unless it is the sheet's own list or has only its columns idea, version and count.
- The cost as a percent of a trade's size was too high when some markets had few trades. A buyer could read that a falling market had helped. "Too few winning trades" gave the number from before the cost. A file of thousands of small tables took many seconds. Numbers that no account has gave "NaN" and ALIVE.
- **The kill line of an account that grows is a rule you can follow by hand.** "A fall of so many percent, less some for each trade it lasts" sounds simple, but percent don't add up like money: done by hand it was another line than the one that was tested, and it switched off more strategies that still worked. Now you write down the account as a mark, raise the mark a little after each trade, and compare. The sheet draws its line on the two numbers it prints. A list that is judged in money keeps its sentence.
- Prices and sizes with three decimals in every row, such as 151.204, were read as thousands. The rest of the file now settles it.
- One very long number in a file could freeze the page.
- Daily returns, an equity curve and a profit for each working day were read as one trade a day, or refused with a sentence about profit columns. A file with only a date and a profit for every working day is now turned away: the sheet asks for the trades or the equity. If the strategy did make one trade every day, add a column with its side.
- A log of entries and exits keeps its break-even trades, and each exit finds its own entry, also when a position was closed in parts. Exchange fills with the fee booked in the P&L are read this way too.
- Kill Sheet page: hiding the last third of a file whose first part made nothing left no way to show it again. The page now says that the hidden trades made all of the profit, and the way back stays.
- Live or hidden trades were called "at or above" the pace to expect when they made less than it. Now the sheet says so only when it is true, on the page and in the command.
- The server at proea.app answers 5 tool calls in 24 hours for one network without an account. The pages and skills here still said 10.
- In the command, `tried "a grid" --tries 100` wrote down one version instead of 100. An option that a command doesn't use is now an error, also `--live-size` without `--live`.
- `--tries-from` counted the lines of any file, an Excel workbook's too. It now takes plain text only.
- A file from somebody else can't send codes to your terminal any more, or put a shell command into the option that the sheet suggests.
- An Excel file that is damaged, or that lies about its size, gets a sentence. On Node before 20.12, which can't open `.xlsx`, the sentence says so. An empty profit cell in a workbook is no trade that made 0.
- The README checks compared paths in a way that fails on Windows.

### Added
- **One command:** `npx github:srarr/proea-indicators` plays the example in the terminal. With `trades.csv --tries 100` it judges yours, `overlap rsi macd0` compares indicators, and `mcp` starts the server below. Nothing else is installed.
- **The Kill Sheet as a local MCP server** (`mcp/`), MIT: six tools for Claude Code, Codex, Gemini CLI and other apps. It runs on your computer, needs no key and sends nothing. The Claude Code plugin has it in it.
- **A GitHub Action:** `uses: srarr/proea-indicators@main` writes a Kill Sheet into the job summary for each list of trades in a repository, and can turn the job red on DEAD or IN DOUBT. Without a count of versions, a file that would pass reads NOT COUNTED. It judges lists of closed trades only, and says so when it gets returns or an equity curve. It needs no install, no secret and no write permission. It doesn't run the strategy, and in a public repository everyone can read the summary. [How to use it](docs/action.md)
- **A count that an agent keeps.** `tried "RSI 14 over 50" --idea rsi`, or the server's `log_version`, writes each version down in a small CSV. The sheet then judges the winner by all of them.
- **What now:** one next step after the verdict, on the page, in the command and in its JSON: a test to run, a line to write down, or leave it.
- **MetaTrader's web pages.** Kill Sheet reads the reports that MetaTrader 4 and 5 save as `.htm` or `.html`, from the tester or the account history. Any other web page gets a sentence that says what to do.
- **A picture that tells the end.** After "Show the next five years" or "Show the last 40 trades", the saved picture and the copied text carry what came next, a gain as plainly as a loss. The buttons stand under the chart, and a phone that can share a picture gets a Share button.
- A fee in its own column comes off the profit when the prices and sizes prove that it isn't in yet, or when the file is from TopstepX or QuantConnect, and the sheet says so. Where it can't be proven, the warning stays. A rebate among the fees is added back.
- More files say which way a trade went: Tradovate, Sierra Chart, backtesting.py, Bybit, Freqtrade and vectorbt. A file that was cut off, a list with missing trade numbers and a report whose trades don't add up to its own total each get a warning.
- `--max-loss` in the command: the size at which the kill line costs what you can lose.
- **Daily returns and equity curves.** The Kill Sheet reads them on the page, in the command (`--prices`, `--column`) and in the local MCP server: a pandas Series, percent signs, a benchmark beside the strategy, several strategies in one file. It counts in calendar months, because a day is not a trade, and takes the market's own move out when you give its prices. Without prices, or with one row a month, such a file is never ALIVE. It also looks for what passes for skill: more held while the market is calm, days out, or short, that are known to be wild, more held after a loss, money that came in while the market stood still, and a split that was left in the prices. Over 36 made-up kinds without an edge, at most 4% were ALIVE. Many real edges stay IN DOUBT, most of all in weekly files. No stranger's file and no real price download was tried yet. The numbers and what it can misread: [Daily returns and equity curves](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/README.md#daily-returns-and-equity-curves)
- The sheet says how it read a column of returns, and asks when it can't tell a running return from an account, also when the file begins in the middle of a run. A % in the name counts, but when the size of the numbers says something else, you are mostly asked for a % sign behind each number. A fund's table by month is read with its months written as Feb 2012, Feb-12, 02/2012 or 2012年2月, or in a column for the year and one for the month.
- The sheet warns when an account jumps as if money was put in or taken out, when prices look like they hold a split, and when rows are double or empty. A running profit in money is no account: the sheet asks for the account it started with, in the file or as `--capital`, and says when such an account isn't used.
- Prices and equity in a workbook are read with the workbook's own dates, and the close and the benchmark also under their Chinese, Japanese, Korean, German, Spanish, Portuguese, Italian, French and Russian names. Excel's plain CSV from China, Taiwan, Japan and Korea is read in its own code page. A file with more than a dozen strategies shows them all in one list.
- **The Kill Sheet in Simplified Chinese.** The downloaded page and the `--html` report start in Chinese when the browser asks for it, and a switch at the top turns them back. The picture, the copied text, the warnings and the errors change with it, and the numbers stay the same. A machine wrote the Chinese and no native reader has checked it yet; the page says so. It covers daily returns and equity curves too. The command line answers in English. For a page of your own, `mount()` takes `language` and `chinese` (`kill-sheet/zh.mjs`); without them it stays English. A test fails when a sentence has no Chinese or when a number differs.
- **The short front page in seven more languages:** Chinese, Japanese, Korean, Spanish, Portuguese, Russian and Thai (`docs/readme/`). A machine wrote them and no native reader has checked them yet; each page says so. A test holds every number and command to the English page.
- **A second study on real prices, on markets that rose.** Ten US industries from 1930 to 2024, the best of many settings that only buy. The design was committed before the run. Of its six questions one came out for the sheet, five can't tell, and none against: where nothing can be timed, 3.8% of the picks are ALIVE. On the real prices 85 of 493 were, and 71 of those start before 1975. Since then it is 14 of 240, which luck gives too, and those lost 2.22% a year against the market's own move. `node kill-sheet/industries.mjs` downloads the prices and runs it again, and `--check` needs no network. [The design and the answers](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/industries.md)
- `kill-sheet/markets.mjs`: how often luck passes in a rising market, and how many real edges the second test costs.
- CONTRIBUTING: what to send directly, what to ask first and what is not open, and three recipes, each with the command that proves it. An issue form for a file the Kill Sheet can't read: it asks for the header row and two made-up rows, never for your trades. ROADMAP.md: what is open, by who can do it.
- A page for each script that had none: ICT Levels Desk, Value Envelope, the closed-bar webhook template and `SafePreTradeCheck.mqh`.
- GitHub runs the tests on every change: on Linux with Node 20.12, 22 and 24, and on Windows and macOS with Node 22.
- **Break it:** what we know that makes the Kill Sheet wrong more often than 1 time in 20, with the rates, and a form for a way that we don't know yet.
- An issue form to take a job from the roadmap, share a result or propose an idea.
- `scripts/hosted.mjs`: asks the page at proea.app and the file here the same questions, and says when the answers differ.
- `scripts/film.mjs` and `scripts/social.mjs`: the film on the front page and the picture that a shared link shows.

### Changed
- Kill Sheet page: one line says what the page is, until you open your own file. The cost that kills a strategy is one number, with your search counted, on the page, the picture and in the command. The kill line's panel keeps its two main sentences and folds the rest. The copied text fits in one post.
- For a page of your own: `mount()` without an example starts with one button, and `destroy()` leaves nothing behind on your page.
- Kill Sheet page: a list of 5,000 trades no longer freezes a slow phone for seconds with no sign of work. The page says that it is reading, draws the chart, and then finds the kill line. No number changed.
- The reader is faster: 20,000 TradingView trades took 0.46 seconds instead of 1.04 in our run.
- README: one product first, four ways to start it, and what the test costs beside what it finds. The prices moved to `docs/free-or-paid.md`.
- `overlap/`: plain names such as `ema 20` and `adx` work, `macd` asks which of its two rules you mean, and a wrong name gets the nearest right ones.
- The command says one clear sentence for a folder, a missing file and a file it may not read, `-h` works everywhere, and `--card` takes only a name that ends in .svg.
- SECURITY.md covers every part: what it reads, writes and sends, and how to pin the `npx` command to one commit.
- The bug form names every part, and asks for a candle only for a script on a chart.
- `LICENSE-MIT` holds the text for everything that isn't under MPL-2.0.
- The study of the Kill Sheet takes a few minutes on four cores. It said one.
- The compile check pins its two actions to a commit, as the tests do, and Dependabot asks for a newer one once a month.

## [2.4.0] - 2026-12-22

### Added
- **Kill Sheet** (`kill-sheet/`), MIT: what it takes to kill a backtest, from its list of trades. How often luck does as well after a search of your size, what a trade is still worth, how many versions, how much more cost and how many missed winners kill it, how much is only the market going your way, when to switch it off, and the size at which that costs about as much as you can lose. One page that opens from disk (`kill-sheet.html`), a command line, and a picture to share. It can hide the last third of your own trades and show it after you have judged the rest. It reads TradingView's List of trades (CSV or XLSX), MetaTrader 5 reports, Interactive Brokers statements, any table with a P&L column, or one number a line. A second file with the live trades, at whatever size you trade them and also when it changed on the way, shows how often a working strategy does that badly, and how much of the kill line is used up. It names the shape that fools every such test, a system that wins often and loses big, and the one loss that would take its profit.
- **Three studies behind it, with their code.** On strategies whose truth is known, it called luck an edge 4.3% of the time and found 70.2% of the real edges, for one version. A stop at the backtest's worst fall switched off 64.2% of the healthy strategies that had passed the luck test, the kill line 4.6%; the kill line misses 61% of the edges that go away. On coin-flipped prices, N settings of one rule were worth about √N separate tries. On 115 best-of-many picks on Federal Reserve rates, the backtests showed 3.95% a year, the sheet expected 1.22%, and the next five years made 0.24%; the kill line stopped 1 of the 30 picks that had one and lost money.
- **A fourth agent skill**, `kill-sheet`: it asks how many versions were tried, or counts the agent's own.

### Changed
- README: it opens with the Kill Sheet. The duplicate finder and its 18 lines come second.
- `AGENTS.md`: an agent that searches for a strategy counts its own tries and puts the winner through the Kill Sheet.

## [2.3.0] - 2026-12-22

### Added
- **Duplicate Indicator Finder** (`indicators/duplicate-indicator-finder`), MPL-2.0: 21 common yes/no signals and four slots for your own indicators, compared on your chart's closed bars. It names the closest pair, the one to drop first (or says that nothing repeats), how many separate votes the set casts, and what one more signal would do. It measures overlap, not edge: a coin flip adds votes too.
- **RSI 50 is EMA 27** (`indicators/rsi-50-is-ema-27`), MPL-2.0: 18 lines that count, on your own chart, the closed bars on which RSI(14) above 50 and price above the 27 EMA differ. The same 18 lines are on the front page.
- **The overlap engine** (`overlap/`), MIT: the 21 rules, the score, a command line that also reads your own price file, the numbers in `matrix.json`, and two pictures. Measured on seeded random walks and on weekly bars built from the Federal Reserve's H.10 exchange rates. No market data feed, no network call, nothing to install. Its README credits Giorgos Siligardos (*Reverse Engineering RSI*, Stocks & Commodities V.21:6) and a TradingView idea by Zeiierman.
- **Supertrend Strategy** (`strategies/supertrend-strategy`), MIT, the fifth textbook baseline, built like the other four: long while the Supertrend(10, 3) points up above the 200-bar average with ADX(14) at least 20, short on the mirror; out when the Supertrend flips on a closed bar. A 2 × ATR(14) stop from the fill, 1% risk, a switch per role, the unique-veto table and webhook alerts whose exits only close. Its README gives the same rules as ProEA strategy JSON.
- **Three agent skills** (`skills/`), MIT, and a Claude Code plugin with its marketplace (`.claude-plugin/`): `duplicate-indicator-finder`, which counts on your computer, and `pine-script-repaint-check` and `pine-script-error-fix`, which use ProEA's read-only server.
- **CISD on random prices** (`research/cisd-on-random-prices`), MIT: the study behind Fractal Model's coin line, with its code. On random prices, setups with a CISD reached the target 50% of the time and setups without one 34%. Both made nothing. This does not show the CISD is useless on a real market. It shows a higher hit rate alone proves nothing.
- A Chinese README for Fractal Model (`indicators/fractal-model/README.zh-CN.md`).
- Tests to run by hand: `overlap/test.mjs`, `overlap/test-finder.mjs`, `scripts/skills.test.mjs`, `scripts/readme.test.mjs` and `research/cisd-on-random-prices/test.mjs`. `AGENTS.md` says which one goes with which change.

### Changed
- **Fractal Model:** C3 and C4 labels; six new alerts (C3 open, C4 open and C2's swept extreme broken, both sides); C2's swept extreme as a level; the last four higher-timeframe candles beside price; an optional JSON `alert()` that places no order; and the coin line, a count of the setups beside a coin flip. The rule, the four old alert names and the old defaults are unchanged. TradingView alerts keep the version they were created with, so create yours again to get the new events.
- README: it opens with the duplicate finder, its picture and 18 lines to paste. The pictures stand two in a row, the prices come after the free scripts, and the table of full desks and the datasets are folded. 19 indicators (17 under MPL-2.0, 2 complete desks under MIT) and 7 strategies, five of them classic baselines.
- Folder READMEs link each free script to its own section of [the page that puts the free file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=changelog). Expected Move Lines and ETF Levels say that they have no paid version.
- `strategies/README.md` and `AGENTS.md` list seven strategies, five of them classic baselines. `AGENTS.md` also has the new folders and the checks to run.
- `CONTRIBUTING.md`, `SECURITY.md` and `CODE_OF_CONDUCT.md` are in `.github/`.
- The social preview picture shows ten indicators beside ten coin flips.

### Removed
- `CITATION.cff` and the old banner, `assets/banner.png`.

## [2.2.0] - 2026-12-21

### Added
- Four MIT strategies, textbook baselines to beat, not recommendations. Each is built like Bot Stack: long and short, a 2 × ATR(14) stop from the fill, 1% risk sized with the symbol's point value, a switch per role and a unique-veto table, webhook alerts whose exits only close, decided on closed bars and filled at the next open. Each README gives its rules as ProEA strategy JSON, and a link opens the same preset on ProEA's strategy backtester.
  - **Donchian Breakout** (`strategies/donchian-breakout`): Turtle-style, not the original Turtle rules. A close beyond the 20-bar channel on the same side of the 200-bar average, with ADX(14) at least 20; out on a close through the 10-bar channel.
  - **RSI(2) Pullback** (`strategies/rsi2-pullback`): RSI(2) under 10 above the 200-bar average, over 90 below it for shorts; out when RSI(2) is back over 70, or under 30 for shorts.
  - **Bollinger Reversion** (`strategies/bollinger-reversion`): a close crossing outside the 20-bar, 2-deviation band while ADX(14) is under 20; out on a cross of the middle band.
  - **EMA Trend** (`strategies/ema-trend`): long while EMA(20) is above EMA(50), short while below, when ADX(14) is at least 25; out when they cross back.
- Six MPL-2.0 indicators, ProEA's own scripts, each with a README in the house format:
  - **Opening Range 5/15/30** (`indicators/opening-range-5-15-30`): the first 5, 15 and 30 minutes of a session as three ranges, with each range's height and the first close above and below it. Marks only.
  - **ATR Trailing Stop** (`indicators/atr-trailing-stop`): SuperTrend, Chandelier Exit or Close-based, a mark on each flip, and the stop's distance from the close in price and in ATR.
  - **Donchian Breakout 20/10 in R** (`indicators/donchian-breakout-r`): each trade a 20-bar breakout with a 2 × ATR(20) stop and a 10-bar exit would have taken on your chart, measured in R from the signal close.
  - **Previous Hour High & Low** (`indicators/previous-hour-high-low`): the previous complete UTC hour's high and low on 15-minute candles, two closes in a row beyond a line, and a wick out and close back inside.
  - **Risk Ticket** (`indicators/risk-ticket`): the size of one trade from the money you risk and a stop you type, and a daily loss lock line.
  - **Trade Log in R** (`indicators/trade-log-r`): the trades you type, drawn on the chart and totalled in R.
- Issue forms: **Request a free script** (what it should mark, the symbol and the timeframe; no written source needed) and **Bot Stack or webhook problem** (the receiver, the message as sent, the properties changed and the bar time).
- README: a one-line install under the intro, and one line at the end of the install steps asking for a star and saying how to watch releases. The same star link in every folder README's footer.
- README FAQ: "Is there a free TradingView trading bot strategy with webhook alerts?", answered from Bot Stack's rules.
- `strategies/bot-stack/README.md`: headings in traders' words, a five-question FAQ, and a footer with a link back to all scripts.
- A link to the Prop Firm skill (`srarr/prop-firm-skill`) in the README and in Prop Drawdown Lines' README.

### Changed
- README: 17 indicators (15 under MPL-2.0, 2 complete desks under MIT) and 6 strategies, in the badges, the intro and the tables. The Indicators table puts the most-read folders first (Fractal Model, Gold Session Pools, IFVG). The license badge reads MPL-2.0 / MIT. "Are these trading signals?" now says the strategies print entries, as rules to test, and "Can I use the code" names the nine MIT files. The full-desk table gives CRT's line count and adds the six new indicators' desks, and "Is there a paid version?" names them.
- `strategies/README.md` is a plain index of the six strategies. The table of other sellers' prices is gone, and the TradersPost line says it is an affiliate code and quotes both of TradersPost's pages on how long the discount lasts.
- `_config.yml` no longer leaves `strategies/README.md` out of GitHub Pages (its placeholders are written as HTML entities), and the Pages title and description name the strategies. Pages itself is not switched on yet.
- `AGENTS.md`: the layout and the counts; the recipe starts from Bot Stack or the closest of the four classics.
- The bug form's script list holds all 23 scripts and the MQL5 check; the rule form is for rule changes, with the new request form for new scripts; the pull request template covers strategies.
- `CITATION.cff` to 2.2.0.

### Fixed
- Custom JSON alerts: a stop's exit carried the close of the bar the trade opened on, about one stop away from where it filled. A stop's exit now carries no price; an exit by the rules still carries its signal bar's close. The same in Bot Stack and `closed-bar-webhook-strategy-mit.pine`. TradingView alerts keep the version they were created with, so create yours again after updating.
- The compare links at the end of this file pointed at v2.0.0 and v2.1.0 tags that don't exist. They now compare commits.
- The bug form required a script from a list that left out 6 of the 13 scripts, so those couldn't be reported.

## [2.1.0] - 2026-12-21

### Added
- **Bot Stack** (`strategies/bot-stack`), a free MIT strategy built from roles, one switch each: a baseline (McGinley Dynamic(14) with k 1, or an EMA of the same length), trend strength (ADX(14) at least 25), direction (Supertrend(factor 3, ATR 10)), momentum (RSI(14) against 50) and volatility (Bollinger width(20, 2) above its 20-bar average). A 1.5 × ATR(14) stop from the fill, 1% risk sizing capped at the account's value, and an exit on a close through the 20 bars before. Decided on closed bars, filled at the next open. A veto table counts each role's unique vetoes, the closed bars where every other switched-on role agreed and this one alone said no: the same count as ProEA's bot stack test. Its README gives the same rules as ProEA strategy JSON, so the browser page and the free MCP server's `backtest_strategy` (with `remove_each`) run them too. Webhook alerts for TradersPost, PickMyTrade, PineConnector and a custom endpoint.
- `AGENTS.md`, read by coding agents such as Codex and Cursor: the layout, the house rules every script keeps, and a recipe for building a TradingView bot from your own rules with the free ProEA MCP server. `CLAUDE.md` and `GEMINI.md` import it for Claude Code and Gemini CLI.
- README: a Strategies section and a "Drop this repo into your AI" prompt.

### Changed
- `CITATION.cff` to 2.1.0; GitHub Pages leaves `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` out.
- `strategies/closed-bar-webhook-strategy-mit.pine`: the header's link moved to a `// Docs:` line, so the copy without Docs lines has no URL, as with the other MIT scripts; an SPDX line joins the MIT license line.

### Fixed
- `strategies/closed-bar-webhook-strategy-mit.pine`: exits close the position and open nothing. A long's exit used to send `sell` to PineConnector and PickMyTrade, which can open a short there; it now sends `closelong` (a short's exit `closeshort`) to PineConnector and `"data": "close"` to PickMyTrade. PickMyTrade has its own token input (and an optional `account_id`) instead of a token joined to the PineConnector License ID. PineConnector entries use `vol_lots`, `sl_price` and `tp_price` instead of the legacy `risk=`, `sl=` and `tp=`, with an optional `secret=` for Signal Authentication. TradersPost exits keep the opposite action with sentiment `flat`, without a stop or target.

## [2.0.0] - 2026-12-21

Major release: ICT Levels Desk v1.3.0 moves past marks (NDOG day-close 16:00 → 17:00 New York; an open can no longer be crossed on its birth bar), and this changelog's rule is that a change that alters past marks is a major one.

### Added
- **ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG** (`indicators/ict-killzones-levels`). The Asia, London, New York AM and PM killzones as session boxes and coloured candles, NDOG (17:00 → 18:00 New York) and NWOG with their CE, the midnight, 08:30 and 09:30 opens, PDH/PDL and PWH/PWL, the first-presented FVG and the macro windows, each level with its state. Fifteen alert conditions, and eight events through one `alert()` (JSON or plain text). The source of the script published on TradingView on 18 Dec 2026.
- **CRT: Candle Range Theory** (`indicators/crt-candle-range-theory`). C1's range from a closed higher-timeframe candle, C2's one-sided sweep of it and close back inside, and whether C3 reached C1's other side, with a count of both on the chart's loaded bars (a count, not a backtest). Three alerts.

### Changed
- README: the free scripts, their full desks and prices on one screen; folder READMEs name each script's full desk or toolkit where it has one; Fractal Model, IFVG, Gold Session Pools, Order Blocks & FVG and Prop Drawdown Lines carry Docs and Full desk / Full toolkit comment lines, and ICT Killzones & Levels, the copy published on TradingView, stays link-free.
- `indicators/ict-levels-desk-mit.pine` to ICT Levels Desk v1.3.0, the rules of ICT Killzones & Levels under MIT. What it does differently from v1.2.0:
  - Two changes move past marks. The day-close time the NDOG starts from moves from 16:00 to 17:00 New York (the CME daily break), so the gap runs 17:00 → 18:00. And an open can no longer be crossed on the bar it is born: v1.2.0 often marked the midnight open crossed, and fired "Midnight open crossed", on its first bar.
  - New killzone candles (each session's candles in its colour, the rest grey) and a 24-hour session clock, both on by default and each with its own switch.
  - Macro-window shading follows the days-back setting that the markers already used (1 day by default) instead of covering the whole chart.
  - Labels: a live level's label is a chip 3 bars past the last bar (offset setting, new size setting); labels at almost the same price share one chip instead of being staggered.
  - The Co-Pilot narrative is off by default (was Brief), and its lines are 56 characters wide (was 64).
  - Colours: the dashboard is restyled; the premium and discount boxes are lighter; the 08:30 and 09:30 opens are dimmer; the Colorblind-safe theme has its own London, New York AM and New York PM colours, and its down colour is #3A8FD6 (was #0072B2).
  - Setting texts now say what the code already did, with the rules unchanged: session high and low lines stay through a sweep and fade once a close beyond breaks them (the setting used to read "until swept"), and the first-presented FVG is the first imbalance whose third bar is at or after the anchor.

### Fixed
- `indicators/ict-levels-desk-mit.pine`: a used level's right end is set once, on the bar that used it. v1.2.0 moved it on every redraw, and moving a point far back in history can stop the script with a history-buffer runtime error.

## [1.0.0] - 2026-10-27

First public release. Every script compiles on TradingView's Pine v6 compiler with no errors and no warnings.

### Added
- **Fractal Model: CRT + CISD.** C1's range from the last closed higher-timeframe candle, the one-sided sweep, the CISD and C2's close back inside C1. Four alerts.
- **IFVG: Inverse FVG on a Close.** Fair value gaps of at least 0.05 ATR, flipped by a strict close beyond the far edge; ended by a close beyond the other edge, or after 180 candles. Two alerts.
- **Order Blocks & FVG.** Order blocks on a close through a confirmed 15-candle swing, fair value gaps of at least 0.25 ATR, each printed with displacement (ATR) and volume ratio. Four alerts.
- **Gold Session Pools.** Yesterday's, Asia's and London's highs and lows on New York time; raids in the London and New York windows marked SWEPT or HELD. Two alerts.
- **Prop Drawdown Lines.** Daily loss and drawdown floors (static or trailing with a lock) as dollars and as prices for one open position. Two alerts.
- **ETF Levels on Futures.** SPY, QQQ, SPX or NDX levels on the ES or NQ chart at the live ratio or basis.
- **Expected Move Lines.** ±1 and ±2 standard deviations around yesterday's close from the VIX or a typed IV.
- CI: every script compiled on TradingView on each push, pull request and Monday.

[2.3.0]: https://github.com/srarr/proea-indicators/compare/5947767...main
[2.2.0]: https://github.com/srarr/proea-indicators/compare/6ca8989...5947767
[2.1.0]: https://github.com/srarr/proea-indicators/compare/5b4a62c...6ca8989
[2.0.0]: https://github.com/srarr/proea-indicators/compare/v1.0.0...5b4a62c
[1.0.0]: https://github.com/srarr/proea-indicators/releases/tag/v1.0.0
