# Ghost Days: will it hit your target or your stop first?

**The textbook says a 2R target comes first 33 times in 100. After a quiet morning, with 10 hours left, it was 18.** The textbook forgets that the day ends. Set your entry, stop and target, and see your own odds. Each past day in your data is a ghost: it starts at your price, at this hour, and you see which line it hits first. Those are the odds with no edge. Your setup has to beat them.

**[Put your own trade on it →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=hero_ghost-days)** Free, MIT, no account, no install. It opens with ETH and BTC, so you can drag at once. For NQ, gold or a share, drop in your chart's export, 62 days or more. Your prices stay on the page.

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

Also: a time to be flat by, ten hidden days to play against the ghosts, and a picture of your own trade to post.

## Were the odds right?

A common way to get such odds is to shuffle single past candles. We [wrote down first](ghost-days/PREREG.md) what would be a fail: a miss of 3 points on quiet, middle or busy days. Then we ran the ghosts and the shuffled candles, once. The formula came later, as a harder rival.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/ghost-days-exam-dark.svg">
    <img src="assets/ghost-days-exam-light.svg" width="100%" alt="The largest miss of the odds, in points of 100, on days no way had seen. ETH: ghost days 2.9, a formula told how lively today is 3.8, shuffled candles 15.1. BTC: ghost days 0.9, a formula told how lively today is 2.5, shuffled candles 15.2. ARB: ghost days 1.7, a formula told how lively today is 3.1, shuffled candles 10.6. The pass mark, written down first, was 3.">
  </picture>
</p>

A miss is how far off the odds were. At 14:00 on quiet days the ghosts said 17 in 100 and 16 came: a miss of 1. On busy days they said 31, and 29 came. ETH passed only just. The page at the top says 2 for ETH, because it checks itself on its last 250 days. These are 1,086. The three coins often move together and share their dates, so they are not three separate proofs.

**The formula is the fair rival.** Shuffled candles know nothing about today. So we took the textbook's random walk, gave it a closing time, and told it how lively today is. The ghosts still came closer in all three markets, by more than luck allows, but by little. Knowing how lively today is does most of the work. With ghosts you choose no volatility and no model, and you can look at every day behind the number.

The page does the same exam on your file, and says so when it does badly. Here, [anyone can count again](ghost-days/README.md#does-it-work-one-exam-taken-once).

[How a ghost is made, every number, and where it stops](ghost-days/README.md). Rather have it offline? Download [`ghost-days.html`](ghost-days/ghost-days.html) (GitHub: **Download raw file**) and open it with the network off.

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

## Also in this repository

- **[Kill Sheet](#drag-your-backtest-until-it-dies):** drag your backtest until it dies. How often does luck do as well, and when do you switch it off?
- **[Duplicate finder](#are-your-indicators-copies-of-each-other):** which of your indicators are copies of each other?
- **[19 free TradingView indicators](#indicators)** in Pine Script v6, and [7 strategies](#strategies).

If one of these keeps your money out of a bad trade, a star on this repo helps the next trader find it.

<p>
  <a href="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml"><img alt="Compiles on TradingView" src="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml/badge.svg"></a>
  <a href="#license-and-disclaimer"><img alt="License: MPL-2.0 / MIT" src="https://img.shields.io/badge/license-MPL--2.0%20%2F%20MIT-2f81f7"></a>
  <img alt="Pine Script v6" src="https://img.shields.io/badge/Pine%20Script-v6-089981">
  <a href="#indicators"><img alt="19 indicators" src="https://img.shields.io/badge/indicators-19-e3b341"></a>
  <a href="#strategies"><img alt="7 strategies" src="https://img.shields.io/badge/strategies-7-e3b341"></a>
  <a href="https://github.com/srarr/proea-indicators/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/srarr/proea-indicators?label=release&color=8b949e"></a>
  <a href="https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/"><img alt="Published on TradingView" src="https://img.shields.io/badge/TradingView-published-2962ff"></a>
</p>

[Ghost Days](ghost-days/README.md) · [Kill Sheet](kill-sheet/README.md) · [Duplicate finder](#are-your-indicators-copies-of-each-other) · [Indicators](#indicators) · [Strategies](#strategies) · [Free or paid](#free-or-paid) · [Install](#install-in-60-seconds) · [Ask your AI](#ask-your-ai) · [FAQ](#faq) · [Datasets](#datasets)

## Drag your backtest until it dies

**This backtest made $41,804 on ten years of real prices.** It is the best of 100 settings of one rule. Count them, and luck does this well about 1 time in 5, and a trade is worth about $71, not $249. In the next five years it lost $16,418.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/kill-sheet-dark.svg">
    <img src="assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Now kill yours.** [Open it in your browser](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=hero_kill-sheet) and drop in your **List of trades** from TradingView (CSV or XLSX), a MetaTrader 5 report or a journal. No install, no account, and your trades stay on the page. Rather have it offline? Download [`kill-sheet.html`](kill-sheet/kill-sheet.html) (**Download raw file**): the same sheet in one file, with no code that sends anything. Or [ask your AI](#ask-your-ai).

Then press **Hide my last third**: it judges the rest, asks if you would trade it, and shows you what came next. (Fair only if those trades had no part in picking the strategy.)

<details>
<summary><b>What the sheet says about this backtest, and what we measured</b></summary>

No score. What it takes to kill it, and what is left. For the backtest above:

| | | |
|---|--:|---|
| **Expect** | about $71 a trade | Not the $249 of the backtest. The rest is what picking the best of 100 adds |
| **Versions** | 35 | That many unrelated ideas, or about 1,186 settings of one, and luck usually does as well |
| **Cost** | $71 | That much more cost a trade, after 100 versions, and luck does as well. At $249 the profit is gone |
| **Best trades** | 21 of 168 | Without those 21, it made nothing |
| **Kill line** | $49,620 | Switch it off after a fall that deep, less $35.51 for each trade it lasts. That is more than the whole backtest made: 168 trades are too few for a sharp line, and the sheet says so. To lose about $10,000 at most, trade 18% of the size |

What we measured, on strategies whose truth we knew and then on real prices:

- **Stopping at the backtest's worst fall switches off 64.2% of the strategies that passed the test and are fine.** The kill line stops 4.6%. It has a price: it misses 61% of the edges that go away.
- **The best of 10 equal strategies showed 2.0 times the edge it had.** What the sheet said to expect was 0.93 of it.
- **Shuffling the order of your trades, which some tools call Monte Carlo, can't tell luck from skill.** It found 5.8% of the real edges. This sheet found 70.2%, for one version. A plain t-test does that part as well. It doesn't count your search.
- **On real dollar rates it was still too hopeful.** 115 best-of-many backtests showed 3.95% a year. The sheet expected 1.22%. The next five years gave 0.24%.

</details>

[Every number, and where it stops](kill-sheet/README.md).

## Are your indicators copies of each other?

**RSI(14) above 50 and price above the 27 EMA are the same signal.** Not similar: the same.

Read these ten popular indicators as up or down (RSI above 50, MACD above 0) and on about half of all bars all ten say the same thing. Ten coin flips do it on 1 bar in 500.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/overlap-hero-dark.svg">
    <img src="assets/overlap-hero-light.svg" width="430" alt="Ten indicators beside ten coin flips over 120 bars. The ten indicator rows look nearly the same: all ten agree on 72 of 120 bars. The coin rows look like noise: all ten agree on 0 of 120 bars.">
  </picture>
</p>

**Check it on your own chart.** Paste into TradingView's Pine Editor, then **Add to chart**. Expect `Bars checked N, disagreements 0`.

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

**Which of yours are duplicates?** Find out, free: [paste the finder into TradingView](indicators/duplicate-indicator-finder/README.md) · [use it in your browser](https://proea.app/en/tools/duplicate-indicator-finder?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=overlap_top) · [ask your AI](#ask-your-ai)

Our own code counted 0 disagreements in 333,653 bars of random walks and Federal Reserve rates. The script above and the finder compile on TradingView with 0 errors, but we haven't yet seen either on a live chart. If yours shows a disagreement, [tell us](https://github.com/srarr/proea-indicators/issues).

## How many votes these stacks cast

Each indicator says yes or no on every closed bar. A stack of copies casts 1 vote, a stack of unrelated ones one each. A mix lands between: copies outvote the rest, so one more copy can lower the score, as in row three. Other ways to count give the ten 1.4 to 4.5, so read 1.90 as "about 2". It counts overlap, not edge. [The formula and its limits](overlap/README.md#limits).

| Stack | Signals | Votes | All agree |
|---|--:|--:|--:|
| The ten in the picture | 10 | 1.90 | 57% |
| RSI + Stochastic + CCI + Bollinger %B | 4 | 1.32 | 83% |
| RSI + Stochastic + CCI + Bollinger %B + EMA 20 | 5 | 1.31 | 83% |
| RSI + MACD above 0 + Stochastic | 3 | 1.68 | 71% |
| EMA 20 + EMA 50 + SMA 200 | 3 | 1.84 | 66% |
| Supertrend + Kijun + Parabolic SAR | 3 | 1.97 | 62% |
| RSI + MACD over signal + EMA 20 over 50 | 3 | 2.34 | 47% |
| [Bot Stack, our own](strategies/bot-stack/README.md): McGinley + ADX 25 + Supertrend + RSI + Bollinger width | 5 | 2.98 | 21% |

Measured on 320,000 bars of seeded random walks. On 13,653 weekly bars built from Federal Reserve H.10 rates every score is within 0.2 votes of these. The code, each rule and a map of 21 signals: [overlap/](overlap/README.md).

Why RSI 50 is EMA 27: [the arithmetic takes four lines](overlap/README.md#why-rsi14-above-50-is-price-above-the-27-ema). It is about the 50 line: overbought and oversold triggers, like RSI above 70, overlap much less. Not our finding: Giorgos Siligardos, *Reverse Engineering RSI*, Stocks & Commodities V.21:6. A TradingView idea by Zeiierman (2 February 2023) tested it on charts: RSI crossing 50 matches price crossing an EMA of 2 × the RSI length − 1.

## Overlap is not edge

A coin flip adds votes and knows nothing: RSI plus a coin scores 2.0. More votes means less overlap, not a better stack. A low score does not show that an indicator is useless.

Next, also free: [does your smaller stack still take the same trades?](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=overlap_stacks) Use your own price file.

## What the scripts draw

The top right one is a real chart, the others are drawings.

<p align="center">
  <a href="indicators/fractal-model/README.md"><img src="assets/fractal-model.png" width="49%" alt="Fractal Model: CRT + CISD. C1's range, the sweep, the CISD and C2's close back inside"></a>
  <a href="indicators/ict-killzones-levels/README.md"><img src="assets/ict-killzones-levels.png" width="49%" alt="ICT Killzones on a 5-minute gold chart, with NDOG, NWOG, PDH, PDL and session highs and lows"></a>
</p>
<p align="center">
  <a href="indicators/gold-session-pools/README.md"><img src="assets/gold-session-pools.png" width="49%" alt="Gold Session Pools: raids of Asia's, London's and yesterday's highs and lows, marked SWEPT or HELD"></a>
  <a href="indicators/ifvg/README.md"><img src="assets/ifvg.png" width="49%" alt="IFVG: a fair value gap that a later candle closes through becomes an inverse FVG"></a>
</p>
<p align="center">
  <a href="indicators/crt-candle-range-theory/README.md"><img src="assets/crt-candle-range-theory.png" width="49%" alt="CRT: Candle Range Theory. C2 sweeps one side of C1 and closes back inside, C3 reaches the other side"></a>
  <a href="indicators/order-blocks-fvg/README.md"><img src="assets/order-blocks-fvg.png" width="49%" alt="Order Blocks and FVG, each zone with its displacement in ATR and its volume ratio"></a>
</p>
<p align="center">
  <a href="indicators/prop-drawdown-lines/README.md"><img src="assets/prop-drawdown-lines.png" width="49%" alt="Prop Drawdown Lines: a prop firm's daily loss floor and drawdown floor as prices"></a>
  <a href="indicators/expected-move-lines/README.md"><img src="assets/expected-move-lines.png" width="49%" alt="Expected Move Lines: one and two standard deviations around yesterday's close"></a>
</p>

## Indicators

19 indicators by [ProEA](https://proea.app/?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=intro): 17 under MPL-2.0, 2 complete desks under MIT. Each README states the exact rule. TradingView's own compiler checks every script on every change.

| Indicator | What it does |
|---|---|
| **[Duplicate Indicator Finder](indicators/duplicate-indicator-finder/README.md)** | Tick the indicators you use, or add your own. It shows which two say the same thing, which to drop first, and how many separate votes the set casts. Overlap, not edge |
| **[Fractal Model: CRT + CISD](indicators/fractal-model/README.md)** | The TTrades / ICT Fractal Model from C1 to C4, on closed candles: the one-sided sweep, the CISD, C2's close back inside C1, C3 and C4 as they open, and the last four higher-timeframe candles beside price. A table counts how often its setups reach the target, beside a coin flip. 10 alerts and a JSON alert. [简体中文](indicators/fractal-model/README.zh-CN.md) |
| **[Gold Session Pools](indicators/gold-session-pools/README.md)** | XAUUSD liquidity sweeps: raids of yesterday's, Asia's and London's highs and lows on New York time, marked SWEPT or HELD. 2 alerts |
| **[IFVG: Inverse FVG on a Close](indicators/ifvg/README.md)** | Fair value gaps that a later candle closes through. A wick through the edge is no flip. 2 alerts |
| **[Expected Move Lines](indicators/expected-move-lines/README.md)** | One and two standard deviations around yesterday's close, from the VIX (rule of 16) or an IV you type |
| **[Order Blocks & FVG](indicators/order-blocks-fvg/README.md)** | Smart money concepts (SMC) zones, each with its displacement in ATR and its volume ratio. 4 alerts |
| **[CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md)** | C1's range, C2's sweep and close back inside, and whether C3 reached the other side, with a count of both. 3 alerts |
| **[ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](indicators/ict-killzones-levels/README.md)** | Session boxes, NDOG and NWOG, the midnight, 08:30 and 09:30 opens, PDH/PDL, PWH/PWL, the first-presented FVG and macro windows. 15 alerts and a JSON alert. [Also on TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/) |
| **[Prop Drawdown Lines](indicators/prop-drawdown-lines/README.md)** | Your prop firm's daily loss and drawdown floors, in dollars and as prices for the position you hold. 2 alerts |
| **[ETF Levels on Futures](indicators/etf-levels/README.md)** | SPY, QQQ, SPX or NDX levels on the ES or NQ chart, at the live ratio or basis |
| **[Opening Range 5/15/30](indicators/opening-range-5-15-30/README.md)** | Three opening ranges of a session, their height, and the first close above and below each. 6 alerts |
| **[ATR Trailing Stop](indicators/atr-trailing-stop/README.md)** | SuperTrend, Chandelier Exit or close-based, with a mark on each flip and the distance in ATR. 2 alerts |
| **[Donchian Breakout 20/10 in R](indicators/donchian-breakout-r/README.md)** | Each trade a 20-bar breakout would have taken on your chart, in R, before fees |
| **[Previous Hour High & Low](indicators/previous-hour-high-low/README.md)** | The last full UTC hour on 15-minute candles: two closes beyond a line, or a wick out and a close back |
| **[Risk Ticket](indicators/risk-ticket/README.md)** | The size of one trade from the money you risk, your entry and your stop, and a daily loss lock line |
| **[Trade Log in R](indicators/trade-log-r/README.md)** | Trades you type, drawn on the chart and totalled in R |
| **[RSI 50 is EMA 27](indicators/rsi-50-is-ema-27/README.md)** | The 18 lines near the top of this page |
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

## Free or paid

The free scripts are complete for what they do. Most are the rule a paid desk is built on. [See each free file beside its paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=front_compare).

| | Free, in this repository | Pine Pro Library | Complete Suite |
|---|---|---|---|
| Price | $0 (MPL-2.0 and MIT) | **$49 once** | **$149 once** |
| What you get | 19 indicators and 7 strategies with their Pine v6 source | 19 desks with their full Pine v6 source: 33 files, 11 of them backtestable strategy twins; updates included | Pine Pro Library, plus 12 tools with their source and all 8 PDF guides: 6 Premium desks, Pine Complete Bundle, Pine Evolution Lab, MTR FullSystemEA (MT5), TradeLens, The Watch and the AI Starter Packs |
| Strategies | The strategy, its code and the veto count | | Tools that try to break it: Pine Evolution Lab and Pine Quant Studio |
| Full desks of the scripts here | | Fractal Model Desk (Fractal Model, CRT), IFVG Desk, Gold Sweep Desk, ICT Levels Desk, Opening Range Desk, Drift Desk (ATR Trailing Stop), Range Verdict Desk (Previous Hour High & Low), Breakaway Desk (Donchian), Signal Desk (Risk Ticket), Supply & Demand Desk (Order Blocks & FVG) | All of the list below |
| | [Indicators](#indicators) | [See Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_library) | [See the Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_suite#suite) |

Paid columns: 7-day refund before you view, copy or download the full code; a broken or incomplete file is replaced or refunded at any time. SHA-256 checksums: [proea.app/en/verify](https://proea.app/en/verify?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_verify). MTR FullSystemEA, the MT5 EA in the Complete Suite: Risk: High. Modelled max drawdown 73%, not live results.

Two of the 19 desks are complete here under MIT: [ICT Levels Desk](indicators/ict-levels-desk-mit.pine) and [Value Envelope](indicators/value-envelope-mit.pine). An earlier release of Drift Desk, 1.3.0, is in [proea-free-pine](https://github.com/srarr/proea-free-pine), also MIT. If one is all you need, take it free.

<details>
<summary><b>Which full desk goes with which free script</b></summary>

Everything in this table is in the [Complete Suite, $149 once][suite-full].

| Free script (lines) | In Pine Pro Library, $49 once | Sold on its own | What the paid file adds |
|---|---|---|---|
| Fractal Model (359) | [Fractal Model Desk][fm-desk], 1,220 lines + strategy twin | | The delivery review (V reversal, displacement, decisive close), projections, 24 setups kept, the latest five listed with the reason each one passed or ended, a strategy version, and a lab with the 108 settings we tested. None of the 108 held up |
| CRT (97) | The same Fractal Model Desk | | The same. The CISD, C3 and C4 are free in Fractal Model |
| Gold Session Pools (166) | [Gold Sweep Desk][gold-desk], 1,054 lines + strategy twin | [Gold Sweep Desk Pro][gold-pro], $49 | The flip through the opposite gap, the plan and its record; Pro: SMT with silver, an 8-market Radar |
| IFVG (66) | [IFVG Desk][ifvg-desk], 1,258 lines + strategy twin | | Entry model, New York window, checks, stop, target, size and history |
| Opening Range 5/15/30 (227) | [Opening Range Desk][orb-desk], 951 lines + strategy twin | [Opening Range Desk Pro][orb-pro], $49 | Targets before the breakout, a plan, filters and a volume check; Pro: a grade for each setup, an 8-market Radar |
| ATR Trailing Stop (122) | [Drift Desk][drift-desk], 1,200 lines + strategy twin | [Drift Desk Premium][drift-pro], $49 | A trail that leans with candle pressure, entry checks and a plan at each flip. An earlier release, 1.3.0, is [free under MIT](https://github.com/srarr/proea-free-pine); the library's 1.5.0 adds a long-only switch, markets without volume and the strategy file. Premium: the bigger trend, fees in R, a 20-symbol scan |
| Previous Hour High & Low (100) | [Range Verdict Desk][rv-desk], 442 lines | [Range Verdict Pro][rv-pro], $49 | One frozen plan an hour in a New York window; Pro: sizing, eight markets and a strategy |
| Donchian Breakout 20/10 in R (158) | [Breakaway Desk][breakaway-desk], 1,211 lines + strategy twin | [Breakaway Desk Premium][breakaway-pro], $49 | A different breakout: a close through the last swing, then a limit order in the gap it left; Premium: the same rule as this script across six crypto perpetuals, a strategy twin and a Research Lab with costs |
| Risk Ticket (145) | [Signal Desk][signal-desk], 866 lines + strategy twin | [Signal Desk Premium][signal-pro], $49 | It finds and grades the trade, and doesn't size it; Premium: sizing for shares, contracts, lots or coins, an entry checklist, day locks, a 20-market Radar |
| Order Blocks & FVG (115) | [Supply & Demand Desk][supply-demand], 615 lines + strategy twin | [SMC AI-Scored Toolkit][smc], $39 | Its own supply and demand zones, followed to a plan, with no score; Toolkit: a 0–100 score, resolution tracking and a trade-plan ticket |
| Prop Drawdown Lines (86) | | [Prop Firm Challenge Toolkit][prop], $29 | Firm presets, a verdict and health score, several positions |
| Trade Log in R (262) | | [TradeLens][tradelens], a journal (price on its page) | Reads MT4, MT5 and broker CSV files instead of typed trades |
| ICT Killzones (1,203) | ICT Levels Desk, free here under MIT | | Nothing: the same rules |

</details>

## Install in 60 seconds

1. Open the script's folder and copy the `.pine` file. On GitHub: **Copy raw file**.
2. On TradingView, open a full chart and the **Pine Editor** (the pine-tree icon on the right), click the script's name at its top left, then **Create new → Indicator**. For a strategy, **Create new → Strategy**.
3. Select everything in the editor, paste, then **Save** and **Add to chart**.

No ProEA account. Screenshots and paste errors: [how to add a Pine Script to TradingView][how-to-add]. Downloaded the file? The [Pine file opener][opener] reads it in your browser. To hear when a script changes: **Watch → Custom → Releases**.

## Ask your AI

**Kill a backtest.** Your AI asks how many versions were tried, or counts its own when it ran the search, and then gives you what kills it and a page to drag. In Claude Code, one line at a time:

```text
/plugin marketplace add srarr/proea-indicators
/plugin install proea-indicators@proea-indicators
/proea-indicators:kill-sheet trades.csv, 100 settings of one idea
```

In Codex and other agents that take skills:

```bash
npx skills add srarr/proea-indicators --skill kill-sheet
```

It counts on your computer with Node 20 or newer, and your AI app sees the result: [the skill](https://github.com/srarr/proea-indicators/blob/main/skills/kill-sheet/SKILL.md).

**Find the duplicates in your script or your list.** Your AI says which conditions repeat, which to drop first, and which it could not measure. With the plugin above:

```text
/proea-indicators:duplicate-indicator-finder RSI, MACD, Stochastic, EMA 20
```

In Codex and other agents that take skills:

```bash
npx skills add srarr/proea-indicators --skill duplicate-indicator-finder
```

The [finder skill](https://github.com/srarr/proea-indicators/blob/main/skills/duplicate-indicator-finder/SKILL.md) counts on your computer with Node 20 or newer: no account, and nothing you type is sent to ProEA. It still goes to your AI app. The `npx` line installs that skill alone and connects to nothing of ours. The Claude Code plugin also connects to ProEA's server, `proea.app/api/mcp`, each time Claude Code starts, for its two Pine skills, [pine-script-repaint-check](https://github.com/srarr/proea-indicators/blob/main/skills/pine-script-repaint-check/SKILL.md) and [pine-script-error-fix](https://github.com/srarr/proea-indicators/blob/main/skills/pine-script-error-fix/SKILL.md). The server is read-only: 10 tool calls in 24 hours without an account.

**Build a strategy from your own rules.** Open this repo in Codex, Cursor, Claude Code or Gemini CLI. They read [`AGENTS.md`](https://github.com/srarr/proea-indicators/blob/main/AGENTS.md). Paste:

```text
Read AGENTS.md first. I want a TradingView strategy that trades my rules: start from the closest strategy in
strategies/ (Bot Stack or one of the five classics), test each filter on my price file before I keep it, and keep
every house rule in AGENTS.md. Compile it with node scripts/compile.mjs and show me what changed and why.
```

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

These are MIT, where you keep only the copyright and license notice: the seven strategies, [ICT Levels Desk](indicators/ict-levels-desk-mit.pine), [Value Envelope](indicators/value-envelope-mit.pine), [`SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh), and the code in `overlap/`, `kill-sheet/`, `research/` and `skills/`.
</details>

<details>
<summary><b>Are these trading signals?</b></summary>

The indicators aren't: they mark levels by a stated rule, size a trade you pick, measure trades you type, or count overlap. Donchian Breakout 20/10 in R draws the trades its rule would have taken. The seven strategies print entries, stops and exits, as rules to test. None claims a win rate.
</details>

<details>
<summary><b>Can I get the paid desks free somewhere?</b></summary>

Two of them are here, under MIT. An earlier release of a third, Drift Desk 1.3.0, is free under MIT in [proea-free-pine](https://github.com/srarr/proea-free-pine); the library has 1.5.0 and its strategy file. The others are sold at proea.app, where each desk's page shows its manual before you buy. A copy from anywhere else gets no updates and no refund, and nobody can tell you what was changed in it.
</details>

## Research

- [CISD on random prices](research/cisd-on-random-prices/README.md): setups with a CISD reached the target 50% of the time, those without one 34%. Both made nothing. This does not show the CISD is useless on a real market. It shows a higher hit rate alone proves nothing. More in [research/](research/README.md).
- [Fractal Model backtest][fm-study]: 108 versions on seven markets, 2018–2026. Nothing passed.
- [Do order blocks work?][smc-study] 1,729 gold-futures zones: our zone score failed a shuffle test.
- [Gold liquidity sweep backtest][gold-study]: two pre-registered studies, with every candidate.
- Other authors' scripts, read line by line: [Fractal Model][fm-roundup], [IFVG][ifvg-roundup], [SMC][smc-roundup], [liquidity sweep][sweep-roundup], [gold][gold-roundup], [prop firm][prop-roundup].

## Datasets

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

## Contributing

A useful bug report has the symbol, timeframe and date. Before a rule change: [CONTRIBUTING.md](https://github.com/srarr/proea-indicators/blob/main/.github/CONTRIBUTING.md). Missing a script? [Request it](https://github.com/srarr/proea-indicators/issues/new?template=script_request.yml). Webhook problem? [This form](https://github.com/srarr/proea-indicators/issues/new?template=strategy_webhook.yml).

## More from ProEA

- Free MCP server for AI agents: `https://proea.app/api/mcp`. [How to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_mcp) · [proea-agent-kit](https://github.com/srarr/proea-agent-kit)
- [prop-firm-skill](https://github.com/srarr/prop-firm-skill): replays a backtest against a prop challenge's loss limits
- Buyer guides: [indicators sold once, with their Pine source](https://proea.app/en/blog/tradingview-indicator-source-code?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides) · [a LuxAlgo alternative](https://proea.app/en/alternatives/luxalgo?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides) · [refund policy](https://proea.app/en/legal/refunds?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_trust)

## License and disclaimer

© ProEA (FLAWLESS FRANCIUM CO., LTD.). `indicators/<name>/` is under [MPL-2.0](LICENSE). The two `-mit` desks, `strategies/`, `mql5/`, `overlap/`, `kill-sheet/`, `research/` and `skills/` are MIT. Trading involves substantial risk of loss. These are engineering tools, not financial advice.

[how-to-add]: https://proea.app/en/blog/how-to-add-pine-script-to-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=how-to-add
[opener]: https://proea.app/en/blog/open-pine-file?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=opener
[repaint]: https://proea.app/en/blog/how-to-tell-if-an-indicator-repaints?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=repaint
[fm-desk]: https://proea.app/en/pine-library/fractal-model-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_fractal-model
[ifvg-desk]: https://proea.app/en/pine-library/ifvg-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_ifvg
[gold-desk]: https://proea.app/en/pine-library/gold-sweep-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_gold
[gold-pro]: https://proea.app/en/premium-vault/gold-sweep-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_gold-pro
[smc]: https://proea.app/en/indicators/smc?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_smc
[prop]: https://proea.app/en/indicators/prop?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_prop
[suite-full]: https://proea.app/en/pricing?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_suite#suite
[orb-desk]: https://proea.app/en/pine-library/opening-range-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_opening-range
[orb-pro]: https://proea.app/en/premium-vault/opening-range-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_opening-range-pro
[rv-desk]: https://proea.app/en/pine-library/range-verdict?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_range-verdict
[rv-pro]: https://proea.app/en/premium-vault/range-verdict?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_range-verdict-pro
[tradelens]: https://proea.app/en/tradelens?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_tradelens
[breakaway-desk]: https://proea.app/en/pine-library/breakaway-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_breakaway-desk
[signal-desk]: https://proea.app/en/pine-library/signal-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_signal-desk
[supply-demand]: https://proea.app/en/pine-library/supply-demand-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_supply-demand
[drift-desk]: https://proea.app/en/pine-library/drift-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_drift
[drift-pro]: https://proea.app/en/premium-vault/drift-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_drift-premium
[breakaway-pro]: https://proea.app/en/premium-vault/breakaway-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_breakaway-premium
[signal-pro]: https://proea.app/en/premium-vault/signal-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=full_signal-premium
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
