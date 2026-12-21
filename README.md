<p align="center">
  <img src="assets/banner.png" alt="ProEA Indicators: open-source Pine Script v6 indicators for smart money, ICT, gold and prop traders" width="100%">
</p>

<p align="center">
  <a href="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml"><img alt="Compiles on TradingView" src="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml/badge.svg"></a>
  <a href="#license-and-disclaimer"><img alt="License: MPL-2.0 / MIT" src="https://img.shields.io/badge/license-MPL--2.0%20%2F%20MIT-2f81f7"></a>
  <img alt="Pine Script v6" src="https://img.shields.io/badge/Pine%20Script-v6-089981">
  <img alt="17 indicators" src="https://img.shields.io/badge/indicators-17-e3b341">
  <img alt="6 strategies" src="https://img.shields.io/badge/strategies-6-e3b341">
  <a href="https://github.com/srarr/proea-indicators/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/srarr/proea-indicators?label=release&color=8b949e"></a>
  <a href="https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/"><img alt="Published on TradingView" src="https://img.shields.io/badge/TradingView-published-2962ff"></a>
</p>

# Free TradingView indicators and strategies with Pine Script v6 source code

ICT, SMC, CRT, gold, opening range and prop firm tools by [ProEA](https://proea.app/?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=intro) (FLAWLESS FRANCIUM CO., LTD.): 17 indicators (15 under MPL-2.0, 2 complete desks under MIT), six MIT strategies (Bot Stack, a closed-bar webhook template and four textbook baselines) and an MQL5 pre-trade check. Every rule is written down, decided on closed candles and compiled on TradingView in CI.

**Use one in 60 seconds:** open a script's folder → **Copy raw file** → TradingView **Pine Editor → Open → New indicator** (or **New strategy**) → paste → **Add to chart**. No libraries to import, no ProEA account. [Step by step](#install-in-60-seconds).

This repository is the open core of ProEA's paid desks. Most free scripts here are the rule a desk is built on, and the desk adds what the free script leaves out on purpose (each folder's README lists what that is).

| | Free, in this repository | Pine Pro Library | Complete Suite |
|---|---|---|---|
| Price | $0 (MPL-2.0 and MIT) | **$49 once** | **$149 once** |
| What you get | 17 indicators and 6 strategies with their Pine v6 source | 19 desks with their full Pine v6 source: 33 files, 11 of them backtestable strategy twins; updates included | Pine Pro Library, plus 12 tools with their source and all 8 PDF guides: the 6 Premium desks, Pine Complete Bundle, Pine Evolution Lab, MTR FullSystemEA (MT5), TradeLens, The Watch and the AI Starter Packs |
| Full desks of the scripts here | | Fractal Model Desk (Fractal Model, CRT), IFVG Desk, Gold Sweep Desk, ICT Levels Desk, Opening Range Desk, Drift Desk (ATR Trailing Stop), Range Verdict Desk (Previous Hour High & Low) | All of those, plus Gold Sweep Desk Pro, Opening Range Desk Pro, Drift Desk Premium, Range Verdict Pro, Breakaway Desk Premium (Donchian 20/10 in R), Signal Desk Premium (Risk Ticket), TradeLens (Trade Log in R), and SMC AI-Scored Toolkit and Prop Firm Challenge Toolkit inside Pine Complete Bundle. [Which desk for which script](#free-script-or-full-desk) |
| | [Indicators](#indicators) | [See Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_library) | [See the Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_suite#suite) |

Paid columns: 7-day refund before you view, copy or download the full code; a broken or incomplete file is replaced or refunded at any time. SHA-256 checksums: [proea.app/en/verify](https://proea.app/en/verify?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_verify). MTR FullSystemEA, the MT5 EA in the Complete Suite: Risk: High. Modelled max drawdown 73%, not live results.

[Indicators](#indicators) · [Strategies](#strategies) · [Install](#install-in-60-seconds) · [Drop this repo into your AI](#drop-this-repo-into-your-ai) · [Free script or full desk](#free-script-or-full-desk) · [Complete desks under MIT](#complete-desks-under-mit) · [FAQ](#faq) · [Datasets](#datasets)

---

## Indicators

| | Indicator | What it marks | Alerts |
|:-:|---|---|---|
| <a href="indicators/fractal-model/README.md"><img src="assets/fractal-model.png" width="220" alt="Fractal Model: CRT + CISD"></a> | **[Fractal Model: CRT + CISD](indicators/fractal-model/README.md)** | The TTrades / ICT Fractal Model skeleton: C1's range from the last closed higher-timeframe candle, a one-sided sweep of it, the CISD, and C2's close back inside C1 (candle range theory). Not Bill Williams fractals. | Bullish / bearish CISD, C2 back inside C1 (both sides) |
| <a href="indicators/gold-session-pools/README.md"><img src="assets/gold-session-pools.png" width="220" alt="Gold Session Pools"></a> | **[Gold Session Pools](indicators/gold-session-pools/README.md)** | XAUUSD liquidity: yesterday's, Asia's and London's highs and lows on New York time, and every raid of them in the London or New York window marked SWEPT or HELD. | Swept high, swept low |
| <a href="indicators/ifvg/README.md"><img src="assets/ifvg.png" width="220" alt="IFVG: Inverse FVG on a Close"></a> | **[IFVG: Inverse FVG on a Close](indicators/ifvg/README.md)** | Fair value gaps that a later candle closes through, flipped into inverse FVGs by one strict rule. A wick through the edge is no flip. | Bullish IFVG, bearish IFVG |
| <a href="indicators/expected-move-lines/README.md"><img src="assets/expected-move-lines.png" width="220" alt="Expected Move Lines"></a> | **[Expected Move Lines](indicators/expected-move-lines/README.md)** | One and two standard deviations of the move the options market prices around yesterday's close (VIX ÷ √252, the rule of 16, or a typed IV). | — |
| <a href="indicators/order-blocks-fvg/README.md"><img src="assets/order-blocks-fvg.png" width="220" alt="Order Blocks & FVG"></a> | **[Order Blocks & FVG](indicators/order-blocks-fvg/README.md)** | Smart money concepts order blocks and fair value gaps, each printed with its displacement (in ATR) and its origin candle's volume ratio. | Bullish / bearish order block, bullish / bearish FVG |
| <a href="indicators/crt-candle-range-theory/README.md"><img src="assets/crt-candle-range-theory.png" width="220" alt="CRT: Candle Range Theory"></a> | **[CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md)** | C1's range from a closed higher-timeframe candle, C2's one-sided sweep of it and close back inside, and whether C3 reached C1's other side, with a count of both on your chart (a count, not a backtest). | Bullish / bearish CRT, C3 reached C1's other side |
| <a href="indicators/ict-killzones-levels/README.md"><img src="assets/ict-killzones-levels.png" width="220" alt="ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG"></a> | **[ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](indicators/ict-killzones-levels/README.md)** | The Asia, London, New York AM and PM killzones as session boxes and coloured candles; NDOG and NWOG with their CE; the midnight, 08:30 and 09:30 opens; PDH/PDL, PWH/PWL; the first-presented FVG; the ICT macro windows. Each level carries its state (swept = wick through and close back, broken = close beyond). [Also on TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/). | 15 alerts, plus one JSON `alert()` for webhooks |
| <a href="indicators/prop-drawdown-lines/README.md"><img src="assets/prop-drawdown-lines.png" width="220" alt="Prop Drawdown Lines"></a> | **[Prop Drawdown Lines](indicators/prop-drawdown-lines/README.md)** | Your prop firm's daily loss floor and drawdown floor (static or trailing), in dollars and as prices for the position you hold. | Floor touched, floor near |
| <a href="indicators/etf-levels/README.md"><img src="assets/etf-levels.png" width="220" alt="ETF Levels on Futures"></a> | **[ETF Levels on Futures](indicators/etf-levels/README.md)** | SPY, QQQ, SPX or NDX levels drawn on the ES or NQ chart at the live ratio or basis, rounded to the contract's tick. | — |
| | **[Opening Range 5/15/30](indicators/opening-range-5-15-30/README.md)** | The first 5, 15 and 30 minutes of a session as three opening ranges, drawn to the session's end, with each range's height and the first close above and below it. Marks only, no trade plan. | First close above / below each range, plus one `alert()` for any of them |
| | **[ATR Trailing Stop](indicators/atr-trailing-stop/README.md)** | An ATR trailing stop in one of three modes (SuperTrend, Chandelier Exit or Close-based), a mark on each flip, and the stop's distance from the close in price and in ATR. Levels only, no trade plan. | Flip to long, flip to short, plus one `alert()` for either |
| | **[Donchian Breakout 20/10 in R](indicators/donchian-breakout-r/README.md)** | A close through the 20-bar channel, a 2 × ATR(20) stop and an exit on the 10-bar channel: each trade the rule would have taken on your chart, measured in R from the signal close, with a running table. No fees taken off. | — |
| | **[Previous Hour High & Low](indicators/previous-hour-high-low/README.md)** | The high and low of the previous complete UTC hour on 15-minute candles, a mark where two closes in a row hold beyond a line, and one where a candle wicks out one side and closes back inside. | — |
| | **[Risk Ticket](indicators/risk-ticket/README.md)** | The size of one trade from the money you risk, the entry and a stop you type, rounded down to your lot step, and a daily loss lock line. It sizes the trade you pick and places nothing. | — |
| | **[Trade Log in R](indicators/trade-log-r/README.md)** | The trades you type into its settings, drawn on the chart, each measured in R and totalled in a table. It reads only what you type, never your account. | — |

## Strategies

| Strategy | What it does | License |
|---|---|---|
| **[Bot Stack](strategies/bot-stack/README.md)** | A trading bot built from roles (baseline, trend strength, direction, momentum, volatility), one switch each, with a table that counts the bars each filter alone blocked: the same count as ProEA's [bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=bot_stack), which reruns the rules without each filter. ATR stop, 1% risk sizing, an exit channel and webhook alerts. | MIT |
| **[Closed-bar webhook template](strategies/closed-bar-webhook-strategy-mit.pine)** | A `strategy()` template decided on closed bars, with `alert_message` payloads for TradersPost, PickMyTrade, PineConnector and your own endpoint that close a position on its exit and open nothing. | MIT |
| **[Donchian Breakout](strategies/donchian-breakout/README.md)** | Turtle-style channel breakout, not the original Turtle rules: a close above the 20-bar channel while above the 200-bar average (below both, for shorts), with ADX(14) at least 20; out on a close through the 10-bar channel. [Same rules on ProEA's engine](https://proea.app/en/tools/strategy-backtester?preset=donchian-breakout&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table). | MIT |
| **[RSI(2) Pullback](strategies/rsi2-pullback/README.md)** | RSI(2) under 10 while the close is above the 200-bar average (over 90 below it, for shorts); out when RSI(2) is back over 70 (under 30). [Same rules on ProEA's engine](https://proea.app/en/tools/strategy-backtester?preset=rsi2-pullback&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table). | MIT |
| **[Bollinger Reversion](strategies/bollinger-reversion/README.md)** | A close crossing outside the 20-bar, 2-deviation band while ADX(14) is under 20; out on a cross of the middle band. [Same rules on ProEA's engine](https://proea.app/en/tools/strategy-backtester?preset=bollinger-reversion&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table). | MIT |
| **[EMA Trend](strategies/ema-trend/README.md)** | Long while EMA(20) is above EMA(50), short while below, when ADX(14) is at least 25; out when they cross back. [Same rules on ProEA's engine](https://proea.app/en/tools/strategy-backtester?preset=ema-trend&utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=classics_table). | MIT |

The four classics are built like Bot Stack, with their own rules: long and short, a 2 × ATR(14) stop from the fill,
1% risk sized with the symbol's point value, a switch per role, the unique-veto table, and webhook alerts whose exits
only close. They are textbook baselines to beat, not recommendations. All six decide on closed bars, fill at the next
bar's open and are compiled on TradingView in CI. A backtest is the past on the bars loaded, not a forecast. The
[strategies index](strategies/README.md) has the receivers and the alert message.

## Install in 60 seconds

1. Open the script's folder and copy the `.pine` file. On GitHub, use **Copy raw file**.
2. On TradingView, open a full chart and the **Pine Editor** (the pine-tree icon on the right toolbar; it moved there
   from the bottom panel in 2025), then **Open → New indicator** (for a strategy, **New strategy**).
3. Select everything in the editor, paste, then **Save** and **Add to chart**.

That's all. There are no libraries to import and nothing to install. A step-by-step with screenshots and the common
paste errors: [how to add a Pine Script to TradingView][how-to-add].

Downloaded the `.pine` file instead? Drop it into the [Pine file opener][opener]: it reads the file in your browser
(nothing is uploaded), flags what Pine can't read, such as curly quotes or a chat's ``` lines, and copies the script in
one tap.

If a script here saved you time, a ⭐ on the repo is how other traders find it. To hear when a script changes: Watch → Custom → Releases.

## Drop this repo into your AI

Codex, Cursor and other coding agents read [`AGENTS.md`](https://github.com/srarr/proea-indicators/blob/main/AGENTS.md)
at the root of a repository, and this repo's `CLAUDE.md` and `GEMINI.md` import it for Claude Code and Gemini CLI: the layout, the house rules every script keeps, and a recipe for building a TradingView bot from your own
rules with the free ProEA MCP server. Open the repo in your agent and paste:

```text
Read AGENTS.md first. I want a TradingView strategy that trades my rules: start from the closest strategy in
strategies/ (Bot Stack or one of the four classics), test each filter on my price file before I keep it, and keep
every house rule in AGENTS.md. Compile it with node scripts/compile.mjs and show me what changed and why.
```

## How every script decides

- **Structure on closed candles.** Fractal Model, CRT, IFVG, Order Blocks & FVG, Gold Session Pools, Opening Range
  5/15/30, ATR Trailing Stop, Donchian Breakout 20/10 in R and Previous Hour High & Low decide every label, zone, level
  and alert when a candle closes, and the six strategies decide every order there. Nothing is printed mid-candle and
  then taken back.
- **Levels commit when they are born.** ICT Killzones & Levels draws each level on a closed bar or a closed period and
  changes its state (swept, broken, filled, inverted) on closed bars only. On the live bar it redraws the display
  (filter, labels, nearest lists, panels, macro shading, countdown, killzone candles) and sets one alert condition,
  Macro window opening, which reads only the bar's time.
- **Live where live is the point.** Prop Drawdown Lines warns on the live candle, because a floor touched intrabar
  ends an account. ETF Levels converts at the live ratio on the last bar. Each README says which kind it is.
- **No lookahead.** The scripts that read a higher timeframe (Fractal Model, CRT, Expected Move Lines, ICT Killzones &
  Levels, and Opening Range 5/15/30 for its daily ATR) request the last *finished* candle, `[1]` with `lookahead_on`, so
  history shows only what was knowable live. The strategies read no other timeframe.
- **The rule is the documentation.** Every folder states the exact rule, in the order the code applies it, with the
  strict comparisons spelled out: a close *exactly* on an edge is no flip.
- **Honest scope.** Each README says what the script leaves out on purpose. The indicators mark levels and structure,
  size a trade you pick or measure trades you type; none places an order. Donchian Breakout 20/10 in R draws the trades
  its rule would have taken, and the six strategies place entries, stops and exits in the Strategy Tester, as rules to
  test. None claims a win rate.
- **Compiled on every change.** CI sends each script to TradingView's own Pine compiler on every push, every pull
  request and every Monday. Any error or warning fails the build. That's the badge above.

To check any indicator for repainting yourself, use the [20-minute repaint audit][repaint].

## Free script or full desk

Each free script below is the rule a ProEA desk or toolkit is built on. The full desk adds the parts a rule alone can't
decide; each folder's README lists them under "What it leaves out on purpose".

| Free script here | Lines | Its full desk | Price | What the full desk adds |
|---|--:|---|---|---|
| [Fractal Model](indicators/fractal-model/README.md) | 114 | [Fractal Model Desk][fm-desk] (1,220 lines + strategy twin) | $49 once in Pine Pro Library | The delivery review (V reversal, displacement, decisive close), C3/C4 tracking, projections, history and audit, the Strategy Lab |
| [CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md) | 97 | [Fractal Model Desk][fm-desk] (1,220 lines + strategy twin) | $49 once in Pine Pro Library | The CISD, the C4 projection, the higher-timeframe candles drawn beside price, the strategy twin with its entry experiments |
| [ICT Killzones & Levels](indicators/ict-killzones-levels/README.md) | 1,203 | Free: the complete desk is here under MIT as [ICT Levels Desk](indicators/ict-levels-desk-mit.pine); Pine Pro Library carries the same desk with 18 others | $0 (MIT) | Nothing: the same rules; only the name, license header, dashboard title, alert texts and webhook `src` field differ |
| [Gold Session Pools](indicators/gold-session-pools/README.md) | 166 | [Gold Sweep Desk][gold-desk] (1,054 lines + strategy twin) and [Gold Sweep Desk Pro][gold-pro] | Gold Sweep Desk: $49 once in Pine Pro Library. Gold Sweep Desk Pro: $49 on its own. Bought separately the two are $98; both are in the Complete Suite, $149 once | Flip through the opposing FVG, the plan (entry, stop, target, 16:45 exit), the record; Pro: SMT with silver, 8-market Radar |
| [IFVG](indicators/ifvg/README.md) | 66 | [IFVG Desk][ifvg-desk] (1,258 lines + strategy twin) | $49 once in Pine Pro Library | The entry model (inversion close or retest), the New York window, optional checks, stop, target and size, the setup history |
| [Order Blocks & FVG](indicators/order-blocks-fvg/README.md) | 115 | [SMC AI-Scored Toolkit][smc] | $39 once | The 0–100 score with regime weights, sweep, higher-timeframe and time-of-day factors, resolution tracking, the trade-plan ticket |
| [Prop Drawdown Lines](indicators/prop-drawdown-lines/README.md) | 86 | [Prop Firm Challenge Toolkit][prop] | $29 once | Firm presets, the verdict (ON TRACK, AT RISK, FAILED) and health score, the profit target and dashboard, several positions |
| [Opening Range 5/15/30](indicators/opening-range-5-15-30/README.md) | 227 | [Opening Range Desk][orb-desk] (951 lines + strategy twin) and [Opening Range Desk Pro][orb-pro] | Opening Range Desk: $49 once in Pine Pro Library. Opening Range Desk Pro: $49 on its own. Both are in the Complete Suite, $149 once | Targets inside the range before the breakout, the range's size in points and percent, a plan, filters and a volume check; Pro: an A, B or C grade for each setup, the key levels with the room in R, an 8-market Radar, the whole plan in each alert |
| [ATR Trailing Stop](indicators/atr-trailing-stop/README.md) | 122 | [Drift Desk][drift-desk] (1,200 lines + strategy twin) and [Drift Desk Premium][drift-pro] | Drift Desk: $49 once in Pine Pro Library. Drift Desk Premium: $49 on its own. Both are in the Complete Suite, $149 once | A SuperTrend-style band shifted by a candle-pressure read, with entry checks and plan rules around each flip; Premium: the bigger trend, the wait for a pullback, each plan sized with fees in R, a 20-symbol scan |
| [Donchian Breakout 20/10 in R](indicators/donchian-breakout-r/README.md) | 158 | [Breakaway Desk Premium][breakaway-pro] | $49 on its own, or in the Complete Suite, $149 once | The same entry, stop and exit in a Trend Radar across six crypto perpetuals with one alert, a strategy twin with an R table and trade log, and a Research Lab that reproduces its pre-registered test with costs |
| [Previous Hour High & Low](indicators/previous-hour-high-low/README.md) | 100 | [Range Verdict Desk][rv-desk] (442 lines) and [Range Verdict Pro][rv-pro] | Range Verdict Desk: $49 once in Pine Pro Library. Range Verdict Pro: $49 on its own. Both are in the Complete Suite, $149 once | One attempt an hour inside a New York window, one reading at a time, a plan frozen at the signal close (a stop at least 1 ATR away, a 2R objective), a panel and plan alerts; Pro: the game plan before the window, each plan sized for your risk, a board of eight markets and a strategy |
| [Risk Ticket](indicators/risk-ticket/README.md) | 145 | [Signal Desk Premium][signal-pro] | $49 on its own, or in the Complete Suite, $149 once | A trade ticket that sizes the same way for shares, contracts, FX lots or coins in your account currency, filled from the desk's entry checklist, day and losing-streak locks on the desk's own trades, and a 20-market Radar |
| [Trade Log in R](indicators/trade-log-r/README.md) | 262 | [TradeLens][tradelens] (a journal, not a Pine desk) | On its own (see its page for the price), or in the Complete Suite, $149 once | It runs on your own computer, imports MT4 and MT5 history and broker CSV files instead of typed trades, puts every trade in R and in money, and shows your biggest leak first |

All of these full desks are in the [Complete Suite, $149 once][suite-full], with Pine Pro Library and 12 tools with their source.

## Complete desks under MIT

Two complete desks, six strategies and an MQL5 utility under MIT: read them in full before you buy anything.

| File | Size | License | What it shows | Read more |
|---|---|---|---|---|
| [`indicators/value-envelope-mit.pine`](indicators/value-envelope-mit.pine) | 688 lines | MIT | Volume-profile value area envelopes, with strict closed-bar signal logic (`barstate.isconfirmed`) | [Value Envelope in Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=mit_value-envelope#sample) |
| [`indicators/ict-levels-desk-mit.pine`](indicators/ict-levels-desk-mit.pine) | 1,203 lines (v1.3.0) | MIT | NDOG/NWOG, session opens, killzones, prior day/week/month highs and lows with closed-bar sweep detection. The same rules as [ICT Killzones & Levels](indicators/ict-killzones-levels/README.md), which is published on [TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/) | [ICT Levels Desk in Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=mit_ict-levels#sample-ict) |
| [`strategies/closed-bar-webhook-strategy-mit.pine`](strategies/closed-bar-webhook-strategy-mit.pine) | Strategy, Pine v6 | MIT | A non-repainting `strategy()` template (`barstate.isconfirmed`) with JSON `alert_message` payloads for TradersPost, PickMyTrade and PineConnector | [`strategies/README.md`](strategies/README.md) |
| [`strategies/bot-stack/bot-stack.pine`](strategies/bot-stack/bot-stack.pine) | Strategy, Pine v6 | MIT | Roles with one switch each (McGinley Dynamic or EMA baseline, ADX, Supertrend, RSI, Bollinger width), an ATR stop, risk sizing and a unique-veto table | [`strategies/bot-stack/README.md`](strategies/bot-stack/README.md) |
| [`strategies/donchian-breakout`](strategies/donchian-breakout/README.md), [`rsi2-pullback`](strategies/rsi2-pullback/README.md), [`bollinger-reversion`](strategies/bollinger-reversion/README.md), [`ema-trend`](strategies/ema-trend/README.md) | Four strategies, Pine v6 | MIT | Textbook baselines to beat, each with a switch per role, the unique-veto table, a 2 × ATR(14) stop, 1% risk sizing and webhook alerts | [`strategies/README.md`](strategies/README.md) |
| [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) | 133 lines | MIT | A standalone MQL5 new-bar guard, spread gate, lot-step normalization and margin check | [`SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) |

## The research behind the rules

We publish what our tests found, including when nothing passed.

- [Fractal Model backtest][fm-study]: 108 versions of the rule on seven markets, 2018–2026. Before costs, a coin flip; nothing passed.
- [Do order blocks work?][smc-study] 1,729 gold-futures zones: our zone score failed a shuffle test; displacement and volume showed exploratory links.
- [Gold liquidity sweep backtest][gold-study]: two pre-registered studies, every candidate, the check period.
- Code-read roundups, where we read the most-boosted open-source scripts line by line:
  - [Fractal Model][fm-roundup] and [IFVG][ifvg-roundup] indicators;
  - [SMC][smc-roundup] and [liquidity sweep][sweep-roundup] indicators;
  - [gold][gold-roundup] and [prop firm][prop-roundup] indicators.

## FAQ

<details>
<summary><b>Is there a free TradingView trading bot strategy with webhook alerts?</b></summary>

Yes: [Bot Stack](strategies/bot-stack/README.md), under MIT. It is built from roles (a baseline, trend strength,
direction, momentum and volatility), each with its own switch, and a table on the chart counts the bars where each
filter alone blocked an entry. It sets a 1.5 × ATR(14) stop from the fill, sizes each trade so a stop-out costs about
1% of equity, and exits on a close through the 20-bar channel. It decides on closed bars and fills at the next open.
Its alerts carry ready messages for TradersPost, PickMyTrade, PineConnector or your own endpoint, and an exit only
closes the position. For simpler starting points, the four classics in [Strategies](#strategies) are built the same
way. Check your alert message with the free [webhook JSON checker](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=faq_webhook)
before money follows it.
</details>

<details>
<summary><b>Is there a free CRT indicator for TradingView?</b></summary>

Yes. [CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md) marks C1's range, C2's one-sided sweep and close back inside, and whether C3 reached C1's other side, all on closed candles. [Fractal Model](indicators/fractal-model/README.md) adds the CISD.
</details>

<details>
<summary><b>Is there a paid version?</b></summary>

Each indicator folder except ETF Levels and Expected Move Lines has a full desk built on the same rule; the strategies are complete as they are. Fractal Model, CRT, IFVG, Gold Session Pools, Opening Range 5/15/30, ATR Trailing Stop and Previous Hour High & Low have theirs in Pine Pro Library ($49 once, 19 desks with their Pine v6 source). Order Blocks & FVG has SMC AI-Scored Toolkit ($39) and Prop Drawdown Lines has Prop Firm Challenge Toolkit ($29). The Complete Suite ($149 once) holds Pine Pro Library plus 12 tools with their source and all 8 PDF guides, among them the Premium desks behind Donchian Breakout 20/10 in R and Risk Ticket, and TradeLens, the journal behind Trade Log in R. Opening Range Desk Pro, Drift Desk Premium, Range Verdict Pro, Breakaway Desk Premium and Signal Desk Premium are also sold on their own, $49 each. See [Free script or full desk](#free-script-or-full-desk).
</details>

<details>
<summary><b>Can I get the paid desks free somewhere?</b></summary>

The free part is here, complete for what each script does. The desks are sold at proea.app, where each desk's page shows its manual before you buy. A copy from anywhere else gets no updates and no refund, and nobody can tell you what was changed in it.
</details>

<details>
<summary><b>Is there a Fractal Model indicator on GitHub?</b></summary>

Yes: [`indicators/fractal-model`](indicators/fractal-model/README.md), open source under MPL-2.0. It draws TTrades' model
skeleton (C1, the sweep, the CISD, C2's close back inside), decided on closed candles. We're not affiliated with
TTrades. For the model itself, see [the Fractal Model explained][ttfm].
</details>

<details>
<summary><b>Is there a free ICT killzones indicator with NDOG, NWOG and PDH/PDL sweeps?</b></summary>

Yes: [`indicators/ict-killzones-levels`](indicators/ict-killzones-levels/README.md), open source under MPL-2.0 and published on
TradingView as [ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/). It draws the four killzones on New York
time (Asia 20:00–00:00, London 02:00–05:00, New York AM 08:30–11:00, PM 13:30–16:00), the NDOG from the 17:00 close to
the 18:00 open (the CME daily break), the NWOG across the weekend, the midnight open, the previous day's and week's
highs and lows, the first-presented FVG and the macro windows. A level is swept when a wick goes through and the
candle closes back, and broken when a candle closes beyond it. Not affiliated with ICT.
</details>

<details>
<summary><b>Is this a smart money concepts (SMC) indicator?</b></summary>

[Order Blocks & FVG](indicators/order-blocks-fvg/README.md) draws two SMC zones: order blocks (the last opposite candle before a
close breaks a confirmed swing) and fair value gaps. Instead of a score, it prints the two raw numbers most SMC tools
hide: displacement in ATR and the origin candle's volume ratio. [IFVG](indicators/ifvg/README.md) and
[Fractal Model](indicators/fractal-model/README.md) cover the ICT side: inverse FVG, CRT and CISD.
</details>

<details>
<summary><b>Is there a liquidity sweep indicator for gold (XAUUSD)?</b></summary>

[Gold Session Pools](indicators/gold-session-pools/README.md) marks sweeps of gold's three session pools on New York time:
yesterday's high and low, the Asia range and the London range. It skips the daily 17:00–18:00 break and the weekend,
so spot and 24-hour feeds mark the same raids. The strategy around it: [gold liquidity sweep strategy][gold-strategy].
</details>

<details>
<summary><b>Do these indicators repaint?</b></summary>

The structure scripts don't: Fractal Model, CRT, IFVG, Order Blocks & FVG, Gold Session Pools, Opening Range
5/15/30, ATR Trailing Stop, Donchian Breakout 20/10 in R and Previous Hour High & Low decide nothing on a forming
candle, and neither do the six strategies. Gold Session Pools places its SWEPT or HELD label on the raid candle once
the close back (or its absence) is known, up to three candles later. Two scripts are live on purpose: Prop Drawdown
Lines warns on the live candle, and ETF Levels redraws on the last bar as the ratio moves. Each folder states its own
behaviour.
</details>

<details>
<summary><b>Do they work on MT4 or MT5?</b></summary>

The TradingView indicators in [`indicators/`](#indicators) are Pine Script v6 only. For MetaTrader 5, [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) provides a standalone MIT pre-trade risk and bar-close guard (`ProEA_IsNewBar`, `ProEA_IsSpreadAcceptable`, `ProEA_NormalizeLots`, `ProEA_HasFreeMargin`), and [`proea.app/en/ea/mtr-source`](https://proea.app/en/ea/mtr-source?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=faq_mtr) ships the full 21-file `.mq5`/`.mqh` codebase of `MTR FullSystemEA`. Risk: High. Modelled max drawdown 73%, not live results.
</details>

<details>
<summary><b>Can I use the code in my own scripts?</b></summary>

Yes. The indicators in their own folders are under the [Mozilla Public License 2.0](LICENSE): use them, modify them
and ship them, publicly or privately. If you distribute a modified version of those files, keep the license notice
and make those files' source available. Your own files can stay under any license.

Nine files are MIT, where you keep only the copyright and license notice: the six strategies (Bot Stack, the
closed-bar webhook template, Donchian Breakout, RSI(2) Pullback, Bollinger Reversion and EMA Trend),
[ICT Levels Desk](indicators/ict-levels-desk-mit.pine), [Value Envelope](indicators/value-envelope-mit.pine) and
[`SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh).
</details>

<details>
<summary><b>Are these trading signals?</b></summary>

The indicators aren't. They mark structure and levels (ranges, sweeps, gaps, zones, floors, trailing stops) by a
stated rule, size a trade you pick, or measure trades you type. Donchian Breakout 20/10 in R draws the trades its rule
would have taken on your chart. The six strategies do print entries, stops and exits, as rules to test in the Strategy
Tester, not as calls to follow. A backtest is the past on the bars loaded, not a forecast, and none of these claims a
win rate. Context and risk are yours to decide.
</details>

## Datasets

Six CSV files from our research, in this repository, each beside the study it came from.

| CSV Dataset | Coverage | Primary Study on `proea.app` |
|---|---|---|
| [`datasets/paid-tradingview-indicators-2026.csv`](datasets/paid-tradingview-indicators-2026.csv) | 18 paid TradingView indicators (`.pine` source vs invite-only vs subscriptions) | [Best Paid TradingView Indicators 2026](https://proea.app/en/blog/best-paid-tradingview-indicators?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`datasets/trading-software-3yr-cost-2026.csv`](datasets/trading-software-3yr-cost-2026.csv) | 29 third-party trading tools + 3 ProEA benchmarks (`$359.64–$18,264` 3-yr TCO) | [High-Ticket Trading Software 3-Year Cost Audit](https://proea.app/en/blog/high-ticket-trading-software-3-year-cost-2026?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`datasets/xauusd-session-killzone-playbook-2026.csv`](datasets/xauusd-session-killzone-playbook-2026.csv) | 257 Dukascopy XAUUSD days + 163d–1,476d ICT killzone distributions | [XAUUSD Session & ICT Killzone Playbook](https://proea.app/en/blog/xauusd-session-and-ict-killzone-playbook?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`datasets/tradingview-repaint-census.csv`](datasets/tradingview-repaint-census.csv) | 357 roundup rows across 334 unique open-source TradingView scripts (`58.9%` of timed scripts decide mid-bar) | [Non-Repainting Indicators on TradingView](https://proea.app/en/blog/non-repainting-indicators-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`datasets/ai-pine-v6-benchmark.csv`](datasets/ai-pine-v6-benchmark.csv) | 48-script Pine Script v6 compiler pass/error benchmark | [Best AI for Pine Script v6](https://proea.app/en/blog/best-ai-for-pine-script?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |
| [`datasets/ai-mql5-benchmark.csv`](datasets/ai-mql5-benchmark.csv) | 36-run MetaEditor `.mq5` compilation benchmark | [Best AI for MQL5](https://proea.app/en/blog/best-ai-for-mql5?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=datasets) |

## Contributing

Bug reports with a symbol, timeframe and date are the most useful thing you can send. A rule change needs its
source (the paper, the creator's own words, or the desk's published rule). See [CONTRIBUTING.md](CONTRIBUTING.md).

Want a script that isn't here? [Request a free script](https://github.com/srarr/proea-indicators/issues/new?template=script_request.yml):
what it should mark, the symbol and the timeframe are enough. A Bot Stack or webhook problem has
[its own form](https://github.com/srarr/proea-indicators/issues/new?template=strategy_webhook.yml).

## More from ProEA

- **Free MCP server for AI agents:** `https://proea.app/api/mcp`, read-only trading and quant tools, 10 calls in 24 hours without an account · [how to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_mcp) · [`github.com/srarr/proea-agent-kit`](https://github.com/srarr/proea-agent-kit)
- **Prop firm skill for AI agents:** [`github.com/srarr/prop-firm-skill`](https://github.com/srarr/prop-firm-skill) replays a backtest's trades against a prop challenge's daily loss and drawdown floors, firm by firm
- **Buyer guides:** [Buy TradingView indicators once, with the full Pine source](https://proea.app/en/blog/tradingview-indicator-source-code?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides) · [LuxAlgo alternative: Pine source, $49 once](https://proea.app/en/alternatives/luxalgo?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides)
- **Refunds:** [Refund Policy §1 and §4](https://proea.app/en/legal/refunds?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_trust): a 7-day refund before your first view, copy or download of the full code (§1), and a broken, incomplete or wrong file replaced or refunded at any time (§4).

## License and disclaimer

The indicators in their own folders (`indicators/<name>/`) are licensed under [MPL-2.0](LICENSE) © ProEA (`FLAWLESS FRANCIUM CO., LTD.`); [`indicators/value-envelope-mit.pine`](indicators/value-envelope-mit.pine), [`indicators/ict-levels-desk-mit.pine`](indicators/ict-levels-desk-mit.pine), [`strategies/closed-bar-webhook-strategy-mit.pine`](strategies/closed-bar-webhook-strategy-mit.pine), [`strategies/bot-stack/bot-stack.pine`](strategies/bot-stack/bot-stack.pine), the four classics in `strategies/` ([`donchian-breakout`](strategies/donchian-breakout/donchian-breakout.pine), [`rsi2-pullback`](strategies/rsi2-pullback/rsi2-pullback.pine), [`bollinger-reversion`](strategies/bollinger-reversion/bollinger-reversion.pine), [`ema-trend`](strategies/ema-trend/ema-trend.pine)) and [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) carry their explicit MIT license headers. Trading involves substantial risk of loss. These scripts and datasets are engineering tools, not financial advice.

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
