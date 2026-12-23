# Ghost Days: will it hit your target or your stop first?

English · [简体中文](docs/readme/README.zh-CN.md) · [日本語](docs/readme/README.ja.md) · [한국어](docs/readme/README.ko.md) · [Español](docs/readme/README.es.md) · [Português](docs/readme/README.pt-BR.md) · [Русский](docs/readme/README.ru.md) · [ไทย](docs/readme/README.th.md)

**The textbook says a 2R target comes first 33 times in 100. After a quiet morning, with 10 hours left, it was 18.** The textbook forgets that the day ends. Set your entry, stop and target, and see your own odds. Each past day in your data is a ghost: it starts at your price, at this hour, and you see which line it hits first. Those are the odds with no edge. Your setup has to beat them.

**[Put your own trade on it →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=hero_ghost-days)** Free, MIT, no account, no install. It opens with ETH and BTC, so you can drag at once. For NQ, gold or a share, drop in your chart's export, 62 days or more. Your prices stay on the page.

**Have a backtest, not a trade?** [Kill Sheet](#kill-sheet-was-your-backtest-skill-or-luck): was it skill or luck, once you count every version you tried?

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=shot_ghost-days">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="assets/ghost-days-drag-dark.webp">
      <img src="assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

This is ETH on 18 December at 14:00, after a quiet morning. Pull the target in from 2R to 1R, and it comes first 38 times in 100 instead of 18. The stop comes first about as often as before. It reads the exports of TradingView, MetaTrader, NinjaTrader and Sierra Chart. After that you type one line each morning: the price, today's high and low.

[The same trade by the hour](#the-same-trade-hour-by-hour) · [Were the odds right?](#were-the-odds-right) · [Kill Sheet](#kill-sheet-was-your-backtest-skill-or-luck) · [Ghost Desk (paid)](#did-the-trades-you-already-made-beat-luck) · [AI strategies](#did-an-ai-find-your-strategy-keep-the-count) · [Duplicate finder](#are-your-indicators-copies-of-each-other) · [19 indicators](#indicators) · [7 strategies](#strategies) · [Install](#install-in-60-seconds) · [Ask your AI](#ask-your-ai) · [Free or paid](#free-or-paid) · [FAQ](#faq)

## The same trade, hour by hour

The stop is a fifth of a usual day's range, the target 2R, and every trade is closed when the day ends. Only the hour of entry changes. These are all days, the lively ones too, so 10 hours left says 24 here and 18 above.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/ghost-days-dark.svg">
    <img src="assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**This is luck, so a good setup is one that beats it.** With 10 hours left that means more than 24 in 100, not more than 33. And 7 in 100 is no loss: most of those trades hit neither line, and before costs they all came out close to even, at every hour. So a nearer target is reached more often, but doesn't pay more by itself.

**What still fits late in the day?** With 3 hours left, 1 trade in 3 got 0.7R before its stop. With 22 hours left it was 1.8R.

**It is crypto, so that you can count it again:** `node ghost-days/study.mjs`. Its day ends at midnight UTC here. Futures prices are licensed, and we can't publish them. On your own NQ or gold file, the day ends when your market closes, or when you say.

**What else it does**

- **Every morning, one line of typing.** Press **Today**. An export from last week still does. [What that costs](ghost-days/README.md#today-by-hand).
- **How often noise alone stops you.** At 14:00, a stop of a tenth of a usual day was hit before 2R 63 times in 100, a third of a day 35 times. [Before costs both came out close to even](ghost-days/README.md#how-often-noise-alone-stops-you).
- **Your own trade at every hour of your day,** with the odds and how far 1 in 3 got.
- **How long until you know?** To tell a setup at 30 in 100 from luck at 24 takes about 400 trades. With 200 it is a coin flip.

Also: a time to be flat by, ten hidden days to play against the ghosts, and a picture of your own trade to post. Rather have it offline? Download [`ghost-days.html`](ghost-days/ghost-days.html) (GitHub: **Download raw file**) and open it with the network off.

## Were the odds right?

One exam, with the pass mark written down first. A common way to get such odds is to shuffle single past candles. We [wrote down first](ghost-days/PREREG.md) what would be a fail: a miss of more than 3 points on quiet, middle or busy days. Then we ran the ghosts and the shuffled candles, once. The formula came later, as a harder rival.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/ghost-days-exam-dark.svg">
    <img src="assets/ghost-days-exam-light.svg" width="100%" alt="The largest miss of the odds, in points of 100, on days no way had seen. ETH: ghost days 2.9, a formula told how lively today is 3.8, shuffled candles 15.1. BTC: ghost days 0.9, a formula told how lively today is 2.5, shuffled candles 15.2. ARB: ghost days 1.7, a formula told how lively today is 3.1, shuffled candles 10.6. The pass mark, written down first, was 3.">
  </picture>
</p>

A miss is how far off the odds were. At 14:00 on quiet days the ghosts said 17 in 100 and 16 came: a miss of 1. On busy days they said 31, and 29 came. ETH passed only just. The picture at the top opens with 2 for ETH, because the tool checks itself on its last 250 days. These are 1,086. The three coins often move together and share their dates, so they are not three separate proofs.

**The formula is the fair rival.** Shuffled candles know nothing about today. So we took the textbook's random walk, gave it a closing time, and told it how lively today is. The ghosts still came closer in all three markets, by more than luck allows, but by little. Knowing how lively today is does most of the work. With ghosts you choose no volatility and no model, and you can look at every day behind the number.

The page does the same exam on your file, and says so when it does badly. Here, [anyone can count again](ghost-days/README.md#does-it-work-one-exam-taken-once).

[How a ghost is made, every number, and where it stops](ghost-days/README.md). If Ghost Days keeps you out of one bad trade, a star on this repo helps the next trader find it.

## Did the trades you already made beat luck?

<p align="center">
  <a href="https://proea.app/en/ghost-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=shot_ghost-desk">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/ghost-desk-dark.webp">
      <img src="assets/ghost-desk-light.webp" width="100%" alt="Ghost Desk on a simulated trader with 480 trades. You lost 0.02R a trade. Your direction made 0.23R. Your exits cost you 0.22R. Under it, the steps from market to result: market 0.00R, fill +0.05R, direction +0.23R, timing -0.01R and could be luck, exits -0.22R, costs -0.07R, each with how far off it can be.">
    </picture>
  </a>
</p>

That is the next question, and a paid one. [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ghost-desk) plays every trade you made among its own ghosts, and splits your result into market, fills, direction, timing, exits and costs. This is a simulated trader on real prices, so we know the truth. The direction was good. The exits gave it away.

It also runs the trades you hold right now on the same past days, all at once, and counts how often they touch your daily limit.

## Kill Sheet: was your backtest skill or luck?

**Drag your backtest until it dies.** A backtest replays a trading rule on old prices and says what it would have made. Try 100 versions, keep the best, and luck alone can look like skill. Kill Sheet counts the versions and says what is left: how often luck does as well, what a trade is really worth, and when to switch it off.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/kill-sheet-dark.svg">
    <img src="assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**This backtest made $41,804 on ten years of real prices.** It is the best of 100 settings of one rule. Count them, and luck does this well about 1 time in 5, and a trade is worth about $71, not $249. In the next five years it lost $16,418.

### Try it now

No account, no API key, and your trades stay on your computer.

- **In your browser:** [open the Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=hero_kill-sheet). It starts on the backtest above, so you need no file: press **Kill it for me**. Then open your own list of trades.
- **In a terminal:** `npx github:srarr/proea-indicators` plays the example. Add `trades.csv --tries 100` to judge yours. (Node 20 or newer, and git.)
- **In your AI app:** `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`, then ask *"Judge trades.csv. I tried about 100 versions."* [Codex, Cursor, Gemini CLI and others](mcp/README.md). The app gets the numbers of the sheet. Trades that you paste into the chat go to it too, so give it the path of the file.
- **Offline:** download [`kill-sheet.html`](kill-sheet/kill-sheet.html) (**Download raw file**). It is the whole page in one file, with no code that sends anything. It speaks English and Chinese (中文). A machine wrote the Chinese, and no native reader has checked it yet.

<p align="center"><a href="https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=film_kill-sheet"><img src="assets/kill-sheet-demo.gif" width="600" alt="Ten seconds of the Kill Sheet's page. The number of versions goes from 1 to 100 and the stamp turns from ALIVE to IN DOUBT. Then a button shows the next five years: −$16.4K."></a></p>

<p align="center"><sub>Ten seconds of that page, filmed by <a href="scripts/film.mjs">a script</a>. It is one example, and we chose it because it fools people.</sub></p>

It reads TradingView's **List of trades** in any language, MetaTrader reports, broker statements, exports from Python backtesters, or one number a line. [What it reads](kill-sheet/README.md). Strategies in a repository? [A GitHub Action](docs/action.md) writes the sheet on every change.

**Only daily returns or an equity curve?** Add the prices of the market it traded: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`, or open both files on the page. The sheet counts in months, because a day is not a trade, and takes the market's own move out. Without those prices, or with one row a month, it never says ALIVE.

### What it says

- **Was it luck?** ALIVE, IN DOUBT or DEAD, after your whole search. When the file has the prices, times, side and size of the trades, and each market was traded five times or more, a market that simply rose doesn't count as skill. Options are left out of this test. ALIVE isn't a promise. It means this file didn't kill it.
- **What is a trade worth?** The backtest above showed $249. About $71 is left when the luck of picking the best of 100 comes off.
- **What kills it?** How many more versions, how much more cost, or how many missed winners. Without its 21 best trades of 168, this one made nothing.
- **When do I switch it off?** The sheet names a fall for your strategy, and it shrinks with each trade the fall lasts. When the size grows with the account, it is a mark that you raise after each trade. That line has a price: it misses 61% of the edges that go away.
- **What do I do now?** One next step after each verdict: a test to run, a line to write down, or leave it.

**It gives no score, and it is often wrong.** A real edge that took 100 unrelated tries to find reads DEAD 54.5% of the time. What it expects is still too hopeful: on real dollar rates it said 1.22% a year, and 0.24% came. [Every number, and where it stops](kill-sheet/README.md#does-it-work-we-measured-it).

<details>
<summary><b>All that we measured, also where it fails</b></summary>

- **What came next.** On real dollar rates, 115 best-of-many backtests showed 3.95% a year. The sheet expected 1.22%. The next five years gave 0.24%: closer, and still too hopeful.
- **What it condemns.** A real edge that took 100 unrelated tries to find still reads ALIVE 16.1% of the time, and DEAD 54.5%. Found on the first try: 70.2% and 1%. Searching is what costs you.
- **A rising market.** When a coin says when to buy stocks that rise 9% a year, 4.4% of the backtests are called ALIVE when the file has prices, and 6% with only five trades in each stock, the fewest that the sheet compares. The trades alone would pass 36.9%, and until version 2.5.0 that was all we looked at. Still open: with each stock traded only once it is 36.8%, because one trade doesn't show how that stock moves. With call options instead of the stock it is 35%, because each strike has a price of its own. The sheet then says so.
- **Real markets that rose.** On ten US industries since 1930, 45.4% of the best-of-many backtests that only buy passed on their trades alone. With the market's own rise taken out, 17.2% are ALIVE, most of them from before 1975. Since then it is 14 of 240, which luck gives too, and those did worse than the market's own move. [The plan was committed before the run](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/industries.md).
- **Daily returns.** On made-up days, at most 4% of the strategies without an edge came out ALIVE, over 36 kinds. The price: many real edges end IN DOUBT. One that holds half of the time and has a Sharpe ratio of 0.8 from its edge alone was ALIVE 43.8% of the time after ten years. [Both tables](kill-sheet/README.md#daily-returns-and-equity-curves).
- **When to stop.** Stopping at the backtest's worst fall switches off 64.2% of the strategies that passed the test and are fine. The kill line stops 4.6%.

</details>

## Did an AI find your strategy? Keep the count

An agent that searches tests many versions and shows you one. The best of 100 worthless strategies looks good, so the ones it threw away matter. The Kill Sheet's command writes each version down, and judges the winner by all of them:

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # judged as the best of 27
```

The count is a small CSV in the folder you work in. In an AI app, the [local MCP server](mcp/README.md) gives the agent the same thing as a tool, `log_version`. It works beside any backtester: it needs the winner's trades, not your code.

## Are your indicators copies of each other?

**RSI(14) above 50 and price above the 27 EMA are the same signal.** Not similar: the same.

Read these ten popular indicators as up or down (RSI above 50, MACD above 0) and on about half of all bars all ten say the same thing. Ten coin flips do it on 1 bar in 500.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/overlap-hero-dark.svg">
    <img src="assets/overlap-hero-light.svg" width="430" alt="Ten indicators beside ten coin flips over 120 bars. The ten indicator rows look nearly the same: all ten agree on 72 of 120 bars. The coin rows look like noise: all ten agree on 0 of 120 bars.">
  </picture>
</p>

**Which of yours are duplicates?** [Use the finder in your browser](https://proea.app/en/tools/duplicate-indicator-finder?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=overlap_top) · [paste it into TradingView](indicators/duplicate-indicator-finder/README.md) · `npx github:srarr/proea-indicators overlap rsi macd0 stoch` · [ask your AI](#ask-your-ai)

RSI + MACD above 0 + Stochastic is three indicators and casts about 1.7 votes. That is overlap, not edge: a coin flip adds votes too. [How votes are counted, and eight stacks](overlap/README.md#the-score).

<details>
<summary><b>Check RSI 50 = EMA 27 on your own chart: 18 lines of Pine Script</b></summary>

Paste into TradingView's Pine Editor, then **Add to chart**. Expect `Bars checked N, disagreements 0`.

```pine
//@version=6
indicator("RSI 50 is EMA 27 [ProEA]", "RSI 50 = EMA 27", overlay = true)
float rsi = ta.rsi(close, 14)
float ema = ta.ema(close, 27)
bool rsiYes = rsi > 50
bool emaYes = (close - ema) / syminfo.mintick > 0 // close > ema, in ticks: Pine compares only nine decimals
var int checked = 0
var int differ = 0
if barstate.isconfirmed and bar_index >= 400 // the first 400 bars are warm-up
    checked += 1
    differ += rsiYes == emaYes ? 0 : 1
plot(ema, "EMA 27", chart.fg_color, 2)
bgcolor(bar_index < 400 ? na : color.new(rsiYes ? color.blue : color.orange, 80), title = "RSI(14) above 50")
var table tbl = table.new(position.top_right, 1, 1, chart.bg_color, chart.fg_color, 1)
if barstate.islast
    string result = "Bars checked " + str.tostring(checked) + ", disagreements " + str.tostring(differ)
    string tooFew = "This chart has " + str.tostring(bar_index + 1) + " bars. The first 400 are warm-up: try a lower timeframe."
    table.cell(tbl, 0, 0, checked > 0 ? result : tooFew, text_color = chart.fg_color)
```

Our own code counted 0 disagreements in 333,653 bars of random walks and Federal Reserve rates. The script above and the finder compile on TradingView with 0 errors, but we haven't yet seen either on a live chart. If yours shows a disagreement, [tell us](https://github.com/srarr/proea-indicators/issues).

[The arithmetic takes four lines](overlap/README.md#why-rsi14-above-50-is-price-above-the-27-ema). It is about the 50 line: overbought and oversold triggers, like RSI above 70, overlap much less. Not our finding: Giorgos Siligardos, *Reverse Engineering RSI*, Stocks & Commodities V.21:6.
</details>

## What the scripts draw

<p>
  <a href="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml"><img alt="Compiles on TradingView" src="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml/badge.svg"></a>
  <a href="#license-and-disclaimer"><img alt="License: MPL-2.0 / MIT" src="https://img.shields.io/badge/license-MPL--2.0%20%2F%20MIT-2f81f7"></a>
  <img alt="Pine Script v6" src="https://img.shields.io/badge/Pine%20Script-v6-089981">
  <a href="#indicators"><img alt="19 indicators" src="https://img.shields.io/badge/indicators-19-e3b341"></a>
  <a href="#strategies"><img alt="7 strategies" src="https://img.shields.io/badge/strategies-7-e3b341"></a>
  <a href="https://github.com/srarr/proea-indicators/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/srarr/proea-indicators?label=release&color=8b949e"></a>
  <a href="https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/"><img alt="Published on TradingView" src="https://img.shields.io/badge/TradingView-published-2962ff"></a>
</p>

The top right one is a real chart, the others are drawings.

<p align="center">
  <a href="indicators/fractal-model/README.md"><img src="assets/fractal-model.png" width="49%" alt="Fractal Model: CRT + CISD. C1's range, the sweep, the CISD and C2's close back inside"></a>
  <a href="indicators/ict-killzones-levels/README.md"><img src="assets/ict-killzones-levels.png" width="49%" alt="ICT Killzones on a 5-minute gold chart, with NDOG, NWOG, PDH, PDL and session highs and lows"></a>
</p>
<p align="center">
  <a href="indicators/gold-session-pools/README.md"><img src="assets/gold-session-pools.png" width="49%" alt="Gold Session Pools: raids of Asia's, London's and yesterday's highs and lows, marked SWEPT or HELD"></a>
  <a href="indicators/ifvg/README.md"><img src="assets/ifvg.png" width="49%" alt="IFVG: a fair value gap that a later candle closes through becomes an inverse FVG"></a>
</p>

## Indicators

19 indicators by [ProEA](https://proea.app/?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=intro): 17 under MPL-2.0, 2 complete desks under MIT. Each README states the exact rule. TradingView's own compiler checks every script on every change.

| Indicator | What it does |
|---|---|
| **[Duplicate Indicator Finder](indicators/duplicate-indicator-finder/README.md)** | Tick the indicators you use: which two say the same thing, and which to drop first. Overlap, not edge |
| **[Fractal Model: CRT + CISD](indicators/fractal-model/README.md)** | The TTrades / ICT Fractal Model from C1 to C4 on closed candles, with its record beside a coin flip. 10 alerts and a JSON alert. [简体中文](indicators/fractal-model/README.zh-CN.md) |
| **[Gold Session Pools](indicators/gold-session-pools/README.md)** | XAUUSD liquidity sweeps of yesterday's, Asia's and London's highs and lows, marked SWEPT or HELD. 2 alerts |
| **[IFVG: Inverse FVG on a Close](indicators/ifvg/README.md)** | Fair value gaps that a later candle closes through. A wick is no flip. 2 alerts |
| **[Expected Move Lines](indicators/expected-move-lines/README.md)** | One and two standard deviations around yesterday's close, from the VIX (rule of 16) or an IV you type |
| **[Order Blocks & FVG](indicators/order-blocks-fvg/README.md)** | Smart money concepts (SMC) zones, with displacement in ATR and a volume ratio. 4 alerts |
| **[CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md)** | C1's range, C2's sweep and close back inside, and whether C3 got there. 3 alerts |
| **[ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](indicators/ict-killzones-levels/README.md)** | Sessions, opening gaps, daily and weekly levels, the first FVG, macro windows. 15 alerts and a JSON alert. [Also on TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/) |
| **[Prop Drawdown Lines](indicators/prop-drawdown-lines/README.md)** | Your prop firm's daily loss and drawdown floors, in dollars and as prices. 2 alerts |
| **[ETF Levels on Futures](indicators/etf-levels/README.md)** | SPY, QQQ, SPX or NDX levels on the ES or NQ chart, at the live ratio or basis |
| **[Opening Range 5/15/30](indicators/opening-range-5-15-30/README.md)** | Three opening ranges of a session and the first close beyond each. 6 alerts |
| **[ATR Trailing Stop](indicators/atr-trailing-stop/README.md)** | SuperTrend, Chandelier Exit or close-based, with a mark on each flip. 2 alerts |
| **[Donchian Breakout 20/10 in R](indicators/donchian-breakout-r/README.md)** | Each trade a 20-bar breakout would have taken on your chart, in R, before fees |
| **[Previous Hour High & Low](indicators/previous-hour-high-low/README.md)** | The last full UTC hour on 15-minute candles: closes beyond it, or a wick and a close back |
| **[Risk Ticket](indicators/risk-ticket/README.md)** | The size of one trade from the money you risk, your entry and your stop, and a daily loss lock line |
| **[Trade Log in R](indicators/trade-log-r/README.md)** | Trades you type, drawn on the chart and totalled in R |
| **[RSI 50 is EMA 27](indicators/rsi-50-is-ema-27/README.md)** | The 18 lines further up this page |
| **[ICT Levels Desk](indicators/ict-levels-desk-mit.pine)** (MIT) | A complete [Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=mit_ict-levels#sample-ict) desk: the rules of ICT Killzones above |
| **[Value Envelope](indicators/value-envelope-mit.pine)** (MIT) | A complete [Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=mit_value-envelope#sample) desk: a volume profile of the last 200 bars, drawn as its busiest price (POC) and its 70% value area. 9 alerts |

## Strategies

Seven strategies you can backtest, all under MIT. Long side shown; the last five mirror it for shorts.

| Strategy | What it does |
|---|---|
| **[Bot Stack](strategies/bot-stack/README.md)** | A trading bot built from five roles, one switch each. A table counts the bars each filter alone blocked, like our [bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=bot_stack). ATR stop, 1% risk sizing, webhook alerts |
| **[Closed-bar webhook template](strategies/closed-bar-webhook-strategy-mit.pine)** | A template with alert messages for TradersPost, PickMyTrade, PineConnector and your own endpoint |
| **[Donchian Breakout](strategies/donchian-breakout/README.md)** | Turtle-style: a close above the 20-bar channel and the 200-bar average, with ADX(14) at least 20. [Run it](https://proea.app/en/tools/strategy-backtester?preset=donchian-breakout&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table) |
| **[RSI(2) Pullback](strategies/rsi2-pullback/README.md)** | RSI(2) under 10 while price is above the 200-bar average. [Run it](https://proea.app/en/tools/strategy-backtester?preset=rsi2-pullback&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table) |
| **[Bollinger Reversion](strategies/bollinger-reversion/README.md)** | A close crossing below the 20-bar, 2-deviation band while ADX(14) is under 20. [Run it](https://proea.app/en/tools/strategy-backtester?preset=bollinger-reversion&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table) |
| **[EMA Trend](strategies/ema-trend/README.md)** | EMA(20) above EMA(50), with ADX(14) at least 25. [Run it](https://proea.app/en/tools/strategy-backtester?preset=ema-trend&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table) |
| **[Supertrend Strategy](strategies/supertrend-strategy/README.md)** | Supertrend(10, 3) up and price above the 200-bar average, with ADX(14) at least 20. [Run it](https://proea.app/en/tools/strategy-backtester?preset=supertrend-strategy&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table) |

**Run it** opens the same rules on ProEA's free backtester. The last five are textbook baselines to beat, not recommendations. Each has a 2 × ATR(14) stop, 1% risk sizing, a switch and a veto count per role, and webhook alerts whose exits only close. All seven decide on closed bars and fill at the next bar's open. A backtest is the past on the bars loaded, not a forecast. Alert setup: [strategies index](strategies/README.md).

For MetaTrader 5: [`SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) (MIT), a pre-trade check for spread, lots and margin.

## Install in 60 seconds

1. Open the script's folder and copy the `.pine` file. On GitHub: **Copy raw file**.
2. On TradingView, open a full chart and the **Pine Editor** (the pine-tree icon on the right), click the script's name at its top left, then **Create new → Indicator**. For a strategy, **Create new → Strategy**.
3. Select everything in the editor, paste, then **Save** and **Add to chart**.

No ProEA account. Screenshots and paste errors: [how to add a Pine Script to TradingView][how-to-add]. Downloaded the file? The [Pine file opener][opener] reads it in your browser. To hear when a script changes: **Watch → Custom → Releases**.

## Ask your AI

**Claude Code:** five skills and the Kill Sheet's local server, one line at a time:

```text
/plugin marketplace add srarr/proea-indicators
/plugin install proea-indicators@proea-indicators
/proea-indicators:kill-sheet trades.csv, 100 settings of one idea
/proea-indicators:ghost-days prices.csv, stop 20 points, target 40
/proea-indicators:duplicate-indicator-finder RSI, MACD, Stochastic, EMA 20
```

**Codex and other agents that take skills:** `npx skills add srarr/proea-indicators --skill kill-sheet`, or `--skill ghost-days`, or `--skill duplicate-indicator-finder`.

**Any app that takes a local MCP server:** [one line for each app](mcp/README.md).

The [Kill Sheet](https://github.com/srarr/proea-indicators/blob/main/skills/kill-sheet/SKILL.md), [Ghost Days](https://github.com/srarr/proea-indicators/blob/main/skills/ghost-days/SKILL.md) and the [finder](https://github.com/srarr/proea-indicators/blob/main/skills/duplicate-indicator-finder/SKILL.md) count on your computer with Node 20 or newer. Your AI app sees the result, and nothing goes to ProEA. The plugin's two Pine skills, [pine-script-repaint-check](https://github.com/srarr/proea-indicators/blob/main/skills/pine-script-repaint-check/SKILL.md) and [pine-script-error-fix](https://github.com/srarr/proea-indicators/blob/main/skills/pine-script-error-fix/SKILL.md), use ProEA's server instead, so the plugin connects to `proea.app/api/mcp` each time Claude Code starts. That server is read-only: 5 tool calls in 24 hours without an account.

**Build a strategy from your own rules.** Open this repo in Codex, Cursor, Claude Code or Gemini CLI. They read [`AGENTS.md`](https://github.com/srarr/proea-indicators/blob/main/AGENTS.md). Paste:

```text
Read AGENTS.md first. I want a TradingView strategy that trades my rules: start from the closest strategy in
strategies/ (Bot Stack or one of the five classics), test each filter on my price file before I keep it, and keep
every house rule in AGENTS.md. Write down every version you try, and put the winner through the Kill Sheet.
Compile it with node scripts/compile.mjs and show me what changed and why.
```

## Free or paid

The free scripts are complete for what they do. ProEA also sells full desks built on the same rules, once and with their Pine source: 19 desks for $49, or those plus 12 tools and 8 guides for $149. [See each free file beside its paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=front_compare), or read [what you get, line by line](docs/free-or-paid.md), refund terms included.

## FAQ

<details>
<summary><b>How do I know if my backtest is overfit?</b></summary>

Count what you tried. The best of 100 worthless strategies looks good, and one test on the winner can't see the other 99. The [Kill Sheet](kill-sheet/README.md) says how often luck does as well after a search of that size, how many versions your result survives, and what a trade is still worth. Then run the same rules, unchanged and once, on data the search never saw. Surviving is not a promise: it means this file didn't kill it.
</details>

<details>
<summary><b>When should I stop trading a strategy?</b></summary>

Not at the backtest's worst fall: in our tests 64.2% of the healthy strategies that had passed the luck test fell past it. The Kill Sheet's kill line is a limit on the fall that gets smaller the longer the fall lasts, so a strategy that only stands still crosses it in the end too. About 1 in 20 healthy strategies cross it over as many trades as the backtest had. Crossing it says something probably broke. Staying above it does not say all is well: it misses 61% of the edges that go away. So the sheet also says how often a strategy that still works does as badly as your live trades. Traded smaller than the backtest? It puts each trade back on the full size first.
</details>

<details>
<summary><b>Which TradingView indicators are redundant?</b></summary>

Those that ask the same question of the same bars. RSI(14) above 50 and price above the 27 EMA give the same answer on every bar once both have warmed up. RSI and Bollinger %B gave the same answer on 91% of bars, RSI and Kijun gave the same answer on 93% of bars. ADX and Bollinger width ask something else. The [Duplicate Indicator Finder](indicators/duplicate-indicator-finder/README.md) counts it for your set on your chart. It measures overlap, not edge.
</details>

<details>
<summary><b>Do these indicators repaint?</b></summary>

Every label, zone, level, alert and order is decided when a candle closes. Gold Session Pools places SWEPT or HELD on the raid candle up to three candles later, once the close back is known. These have a live part on purpose: Prop Drawdown Lines warns on the live candle, because a floor touched intrabar ends an account; ETF Levels redraws on the last bar as the ratio moves; ICT Killzones & Levels (and ICT Levels Desk, the same rules) redraws its display there, and its macro-window alert reads only the clock; Value Envelope's lines count the live candle's volume, while its marks wait for the close; RSI 50 is EMA 27 draws its line and background on the live candle, while its count reads closed ones.

No script looks ahead. Those that read a higher timeframe ask for its last finished candle, `[1]` with `lookahead_on`. The strategies read no other timeframe. CI sends every script to TradingView's own Pine compiler on each push to main, each pull request and every Monday. To check any indicator yourself: the [20-minute repaint audit][repaint].
</details>

<details>
<summary><b>Is there a free TradingView trading bot strategy with webhook alerts?</b></summary>

Yes: [Bot Stack](strategies/bot-stack/README.md), under MIT. Five roles with a switch each (baseline, trend strength, direction, momentum, volatility), a table of the bars each filter alone blocked, a 1.5 × ATR(14) stop, about 1% of equity at risk, and an exit on a close through the 20-bar channel. Its alerts carry ready messages for TradersPost, PickMyTrade, PineConnector or your own endpoint, and an exit only closes the position. Check your message with the free [webhook JSON checker](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=faq_webhook) before money follows it.
</details>

<details>
<summary><b>Is there a free Fractal Model or CRT indicator?</b></summary>

Both, open source under MPL-2.0. [Fractal Model](indicators/fractal-model/README.md) draws TTrades' model from C1 to C4 with the CISD. [CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md) marks C1's range, C2's sweep and close back inside, and whether C3 reached the other side. We're not affiliated with TTrades. These are not Bill Williams fractals. The model itself: [the Fractal Model explained][ttfm].
</details>

<details>
<summary><b>Is there a free ICT killzones indicator with NDOG, NWOG and PDH/PDL sweeps?</b></summary>

Yes: [ICT Killzones & PDH/PDL Sweeps](indicators/ict-killzones-levels/README.md), also published on TradingView. The killzones are on New York time: Asia 20:00–00:00, London 02:00–05:00, New York AM 08:30–11:00, PM 13:30–16:00. The NDOG runs from the 17:00 close to the 18:00 open, the NWOG across the weekend. A level is swept when a wick goes through and the candle closes back, and broken when a candle closes beyond it. Not affiliated with ICT.
</details>

<details>
<summary><b>Is this a smart money concepts (SMC) indicator?</b></summary>

[Order Blocks & FVG](indicators/order-blocks-fvg/README.md) draws two SMC zones: order blocks (the last opposite candle before a close breaks a confirmed swing) and fair value gaps. It prints two raw numbers instead of a score: displacement in ATR and the origin candle's volume ratio.
</details>

<details>
<summary><b>Is there a liquidity sweep indicator for gold (XAUUSD)?</b></summary>

[Gold Session Pools](indicators/gold-session-pools/README.md) marks sweeps of yesterday's high and low, the Asia range and the London range on New York time. It skips the daily 17:00–18:00 break and the weekend. The strategy around it: [gold liquidity sweep strategy][gold-strategy].
</details>

<details>
<summary><b>Do they work on MT4 or MT5?</b></summary>

No, they are Pine Script v6 for TradingView. For MetaTrader 5 there is the free [`SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh), and [`MTR FullSystemEA`](https://proea.app/en/ea/mtr-source?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=faq_mtr), paid, as a 21-file `.mq5`/`.mqh` codebase. Risk: High. Modelled max drawdown 73%, not live results.
</details>

<details>
<summary><b>Can I use the code in my own scripts?</b></summary>

Yes. The indicators in their own folders are under the [Mozilla Public License 2.0](LICENSE): use, change and ship them, publicly or privately. If you distribute a changed version of those files, keep the license notice and make those files' source available. Your own files can stay under any license.

These are MIT, where you keep only the copyright and license notice: the seven strategies, [ICT Levels Desk](indicators/ict-levels-desk-mit.pine), [Value Envelope](indicators/value-envelope-mit.pine), [`SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh), and all code outside `indicators/<name>/`.
</details>

<details>
<summary><b>Are these trading signals?</b></summary>

The indicators aren't: they mark levels by a stated rule, size a trade you pick, measure trades you type, or count overlap. Donchian Breakout 20/10 in R draws the trades its rule would have taken. The seven strategies print entries, stops and exits, as rules to test. None claims a win rate.
</details>

<details>
<summary><b>Can I get the paid desks free somewhere?</b></summary>

Two of them are here, under MIT. An earlier release of a third, Drift Desk 1.3.0, is free under MIT in [proea-free-pine](https://github.com/srarr/proea-free-pine); the library has 1.5.0 and its strategy file. The others are sold at proea.app, where each desk's page shows its manual before you buy. A copy from anywhere else gets no updates and no refund, and nobody can tell you what was changed in it.
</details>

## Research and data

- **Run every Kill Sheet number again**, with Node and nothing to install: `node kill-sheet/study.mjs` (made-up strategies whose truth is known), `settings.mjs` (coin-flipped prices), `markets.mjs` (rising markets), `curves.mjs` (daily returns), `real-prices.mjs` (dollar rates from the Federal Reserve) and `industries.mjs` (US industries that rose). With `--check` GitHub runs all but the second and the fifth on every change.
- [CISD on random prices](research/cisd-on-random-prices/README.md): setups with a CISD reached the target 50% of the time, those without one 34%. Both made nothing. A higher hit rate alone proves nothing. More in [research/](research/README.md).
- [Fractal Model backtest][fm-study]: 108 versions on seven markets, 2018–2026. Nothing passed.
- [Do order blocks work?][smc-study] 1,729 gold-futures zones: our zone score failed a shuffle test.
- [Gold liquidity sweep backtest][gold-study]: two pre-registered studies, with every candidate.
- Other authors' scripts, read line by line: [Fractal Model][fm-roundup], [IFVG][ifvg-roundup], [SMC][smc-roundup], [liquidity sweep][sweep-roundup], [gold][gold-roundup], [prop firm][prop-roundup].

<details>
<summary><b>Six CSV files behind our studies</b></summary>

| CSV | What it holds | Study |
|---|---|---|
| [`paid-tradingview-indicators-2026`](datasets/paid-tradingview-indicators-2026.csv) | 18 paid TradingView indicators: source, invite-only or subscription | [Best paid indicators](https://proea.app/en/blog/best-paid-tradingview-indicators?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`trading-software-3yr-cost-2026`](datasets/trading-software-3yr-cost-2026.csv) | 3-year cost of 29 third-party tools and 3 of ours | [Cost audit](https://proea.app/en/blog/high-ticket-trading-software-3-year-cost-2026?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`xauusd-session-killzone-playbook-2026`](datasets/xauusd-session-killzone-playbook-2026.csv) | Gold's range by session and ICT killzone, 257 days of Dukascopy prices | [XAUUSD playbook](https://proea.app/en/blog/xauusd-session-and-ict-killzone-playbook?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`tradingview-repaint-census`](datasets/tradingview-repaint-census.csv) | 334 open-source TradingView scripts; 58.9% of the timed ones decide mid-bar | [Non-repainting indicators](https://proea.app/en/blog/non-repainting-indicators-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`ai-pine-v6-benchmark`](datasets/ai-pine-v6-benchmark.csv) | 48 AI-written Pine v6 scripts, compiled | [Best AI for Pine Script](https://proea.app/en/blog/best-ai-for-pine-script?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`ai-mql5-benchmark`](datasets/ai-mql5-benchmark.csv) | 36 AI-written MQL5 files, compiled in MetaEditor | [Best AI for MQL5](https://proea.app/en/blog/best-ai-for-mql5?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |

</details>

## Help us kill more backtests

The best first job: [teach the Kill Sheet your broker's file](https://github.com/srarr/proea-indicators/blob/main/.github/CONTRIBUTING.md). [ROADMAP.md](ROADMAP.md) lists what is open, with the files to touch and the command that proves it done. A file it can't read, a script that is wrong or one you miss: [open an issue](https://github.com/srarr/proea-indicators/issues/new/choose).

**Can you break it?** Make trades with no edge that it calls ALIVE more often than 1 time in 20. [The ways we know, and which are still open](kill-sheet/README.md#break-it), and a form for yours. We measure it and publish the count, also when we can't repair it.

## More from ProEA

- Free MCP server for AI agents: `https://proea.app/api/mcp`. [How to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_mcp) · [proea-agent-kit](https://github.com/srarr/proea-agent-kit)
- [prop-firm-skill](https://github.com/srarr/prop-firm-skill): replays a backtest against a prop challenge's loss limits
- Buyer guides: [indicators sold once, with their Pine source](https://proea.app/en/blog/tradingview-indicator-source-code?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides) · [a LuxAlgo alternative](https://proea.app/en/alternatives/luxalgo?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides) · [refund policy](https://proea.app/en/legal/refunds?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_trust)

## License and disclaimer

© ProEA (FLAWLESS FRANCIUM CO., LTD.). `indicators/<name>/` is under [MPL-2.0](LICENSE). Everything else with code is under [MIT](LICENSE-MIT): `ghost-days/`, `kill-sheet/`, `cli/`, `mcp/`, `overlap/`, `skills/`, `strategies/`, `mql5/`, `research/`, `scripts/` and the two `-mit` desks. Trading involves substantial risk of loss. These are engineering tools, not financial advice.

[how-to-add]: https://proea.app/en/blog/how-to-add-pine-script-to-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=how-to-add
[opener]: https://proea.app/en/blog/open-pine-file?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=opener
[repaint]: https://proea.app/en/blog/how-to-tell-if-an-indicator-repaints?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=repaint
[fm-study]: https://proea.app/en/blog/fractal-model-what-we-measured?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=fm-study
[smc-study]: https://proea.app/en/blog/smc-zone-score-study?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=smc-study
[gold-study]: https://proea.app/en/blog/gold-sweep-desk-what-we-measured?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=gold-study
[fm-roundup]: https://proea.app/en/blog/best-fractal-model-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=fm-roundup
[ifvg-roundup]: https://proea.app/en/blog/best-ifvg-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ifvg-roundup
[smc-roundup]: https://proea.app/en/blog/best-smc-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=smc-roundup
[sweep-roundup]: https://proea.app/en/blog/best-liquidity-sweep-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=sweep-roundup
[gold-roundup]: https://proea.app/en/blog/best-gold-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=gold-roundup
[prop-roundup]: https://proea.app/en/blog/best-prop-firm-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=prop-roundup
[ttfm]: https://proea.app/en/blog/ttrades-fractal-model?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ttfm
[gold-strategy]: https://proea.app/en/blog/gold-liquidity-sweep-strategy?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=gold-strategy
