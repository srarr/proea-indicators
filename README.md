<p align="center">
  <img src="assets/banner.png" alt="ProEA Indicators: open-source Pine Script v6 indicators for smart money, ICT, gold and prop traders" width="100%">
</p>

<p align="center">
  <a href="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml"><img alt="Compiles on TradingView" src="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MPL-2.0" src="https://img.shields.io/badge/license-MPL--2.0-2f81f7"></a>
  <img alt="Pine Script v6" src="https://img.shields.io/badge/Pine%20Script-v6-089981">
  <img alt="11 indicators" src="https://img.shields.io/badge/indicators-11-e3b341">
  <a href="https://github.com/srarr/proea-indicators/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/srarr/proea-indicators?label=release&color=8b949e"></a>
  <a href="https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/"><img alt="Published on TradingView" src="https://img.shields.io/badge/TradingView-published-2962ff"></a>
</p>

# Free TradingView indicators with Pine Script v6 source code

ICT, SMC, CRT, gold and prop firm tools by [ProEA](https://proea.app/?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=intro) (FLAWLESS FRANCIUM CO., LTD.): 11 indicators (9 under MPL-2.0, 2 complete desks under MIT), two MIT strategies (Bot Stack and a closed-bar webhook template) and an MQL5 pre-trade check. Every rule is written down, decided on closed candles and compiled on TradingView in CI.

This repository is the open core of ProEA's paid desks. Each free script here is the rule a desk is built on, and the desk adds what the free script leaves out on purpose (each folder's README lists what that is).

| | Free, in this repository | Pine Pro Library | Complete Suite |
|---|---|---|---|
| Price | $0 (MPL-2.0 and MIT) | **$49 once** | **$149 once** |
| What you get | 11 indicators with their Pine v6 source | 19 desks with their full Pine v6 source: 33 files, 11 of them backtestable strategy twins; updates included | Pine Pro Library, plus 12 tools with their source and all 8 PDF guides: the 6 Premium desks, Pine Complete Bundle, Pine Evolution Lab, MTR FullSystemEA (MT5), TradeLens, The Watch and the AI Starter Packs |
| Full desks of the scripts here | | Fractal Model Desk (Fractal Model, CRT), IFVG Desk, Gold Sweep Desk, ICT Levels Desk | All of those, plus Gold Sweep Desk Pro, and SMC AI-Scored Toolkit and Prop Firm Challenge Toolkit inside Pine Complete Bundle |
| | [Indicators](#indicators) | [See Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_library) | [See the Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_suite#suite) |

Paid columns: 7-day refund before you view, copy or download the full code; a broken or incomplete file is replaced or refunded at any time. SHA-256 checksums: [proea.app/en/verify](https://proea.app/en/verify?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ladder_verify). MTR FullSystemEA, the MT5 EA in the Complete Suite: Risk: High. Modelled max drawdown 73%, not live results.

[Indicators](#indicators) · [Strategies](#strategies) · [Drop this repo into your AI](#drop-this-repo-into-your-ai) · [Free script or full desk](#free-script-or-full-desk) · [Complete desks under MIT](#complete-desks-under-mit) · [FAQ](#faq) · [Datasets](#datasets)

---

## Indicators

| | Indicator | What it marks | Alerts |
|:-:|---|---|---|
| <a href="indicators/fractal-model/README.md"><img src="assets/fractal-model.png" width="220" alt="Fractal Model: CRT + CISD"></a> | **[Fractal Model: CRT + CISD](indicators/fractal-model/README.md)** | The TTrades / ICT Fractal Model skeleton: C1's range from the last closed higher-timeframe candle, a one-sided sweep of it, the CISD, and C2's close back inside C1 (candle range theory). Not Bill Williams fractals. | Bullish / bearish CISD, C2 back inside C1 (both sides) |
| <a href="indicators/crt-candle-range-theory/README.md"><img src="assets/crt-candle-range-theory.png" width="220" alt="CRT: Candle Range Theory"></a> | **[CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md)** | C1's range from a closed higher-timeframe candle, C2's one-sided sweep of it and close back inside, and whether C3 reached C1's other side, with a count of both on your chart (a count, not a backtest). | Bullish / bearish CRT, C3 reached C1's other side |
| <a href="indicators/ict-killzones-levels/README.md"><img src="assets/ict-killzones-levels.png" width="220" alt="ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG"></a> | **[ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](indicators/ict-killzones-levels/README.md)** | The Asia, London, New York AM and PM killzones as session boxes and coloured candles; NDOG and NWOG with their CE; the midnight, 08:30 and 09:30 opens; PDH/PDL, PWH/PWL; the first-presented FVG; the ICT macro windows. Each level carries its state (swept = wick through and close back, broken = close beyond). [Also on TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/). | 15 alerts, plus one JSON `alert()` for webhooks |
| <a href="indicators/gold-session-pools/README.md"><img src="assets/gold-session-pools.png" width="220" alt="Gold Session Pools"></a> | **[Gold Session Pools](indicators/gold-session-pools/README.md)** | XAUUSD liquidity: yesterday's, Asia's and London's highs and lows on New York time, and every raid of them in the London or New York window marked SWEPT or HELD. | Swept high, swept low |
| <a href="indicators/ifvg/README.md"><img src="assets/ifvg.png" width="220" alt="IFVG: Inverse FVG on a Close"></a> | **[IFVG: Inverse FVG on a Close](indicators/ifvg/README.md)** | Fair value gaps that a later candle closes through, flipped into inverse FVGs by one strict rule. A wick through the edge is no flip. | Bullish IFVG, bearish IFVG |
| <a href="indicators/order-blocks-fvg/README.md"><img src="assets/order-blocks-fvg.png" width="220" alt="Order Blocks & FVG"></a> | **[Order Blocks & FVG](indicators/order-blocks-fvg/README.md)** | Smart money concepts order blocks and fair value gaps, each printed with its displacement (in ATR) and its origin candle's volume ratio. | Bullish / bearish order block, bullish / bearish FVG |
| <a href="indicators/prop-drawdown-lines/README.md"><img src="assets/prop-drawdown-lines.png" width="220" alt="Prop Drawdown Lines"></a> | **[Prop Drawdown Lines](indicators/prop-drawdown-lines/README.md)** | Your prop firm's daily loss floor and drawdown floor (static or trailing), in dollars and as prices for the position you hold. | Floor touched, floor near |
| <a href="indicators/etf-levels/README.md"><img src="assets/etf-levels.png" width="220" alt="ETF Levels on Futures"></a> | **[ETF Levels on Futures](indicators/etf-levels/README.md)** | SPY, QQQ, SPX or NDX levels drawn on the ES or NQ chart at the live ratio or basis, rounded to the contract's tick. | — |
| <a href="indicators/expected-move-lines/README.md"><img src="assets/expected-move-lines.png" width="220" alt="Expected Move Lines"></a> | **[Expected Move Lines](indicators/expected-move-lines/README.md)** | One and two standard deviations of the move the options market prices around yesterday's close (VIX ÷ √252, the rule of 16, or a typed IV). | — |

## Strategies

| Strategy | What it does | License |
|---|---|---|
| **[Bot Stack](strategies/bot-stack/README.md)** | A trading bot built from roles (baseline, trend strength, direction, momentum, volatility), one switch each, with a table that counts the bars each filter alone blocked: the same count as ProEA's [bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=bot_stack), which reruns the rules without each filter. ATR stop, 1% risk sizing, an exit channel and webhook alerts. | MIT |
| **[Closed-bar webhook template](strategies/closed-bar-webhook-strategy-mit.pine)** | A `strategy()` template decided on closed bars, with `alert_message` payloads for TradersPost, PickMyTrade, PineConnector and your own endpoint that close a position on its exit and open nothing. | MIT |

Both fill at the next bar's open and are compiled on TradingView in CI. A backtest is the past on the bars loaded, not
a forecast.

## Install in 60 seconds

1. Open the indicator's folder and copy the `.pine` file. On GitHub, use **Copy raw file**.
2. On TradingView, open a full chart and the **Pine Editor** (the pine-tree icon on the right toolbar; it moved there
   from the bottom panel in 2025), then **Open → New indicator**.
3. Select everything in the editor, paste, then **Save** and **Add to chart**.

That's all. There are no libraries to import and nothing to install. A step-by-step with screenshots and the common
paste errors: [how to add a Pine Script to TradingView][how-to-add].

Downloaded the `.pine` file instead? Drop it into the [Pine file opener][opener]: it reads the file in your browser
(nothing is uploaded), flags what Pine can't read, such as curly quotes or a chat's ``` lines, and copies the script in
one tap.

## Drop this repo into your AI

Codex, Cursor and other coding agents read [`AGENTS.md`](https://github.com/srarr/proea-indicators/blob/main/AGENTS.md)
at the root of a repository, and this repo's `CLAUDE.md` and `GEMINI.md` import it for Claude Code and Gemini CLI: the layout, the house rules every script keeps, and a recipe for building a TradingView bot from your own
rules with the free ProEA MCP server. Open the repo in your agent and paste:

```text
Read AGENTS.md first. I want a TradingView strategy that trades my rules: start from strategies/bot-stack,
test each filter on my price file before I keep it, and keep every house rule in AGENTS.md.
Compile it with node scripts/compile.mjs and show me what changed and why.
```

## How every script decides

- **Structure on closed candles.** Fractal Model, CRT, IFVG, Order Blocks & FVG and Gold Session Pools decide every
  label, zone and alert when a candle closes. Nothing is printed mid-candle and then taken back.
- **Levels commit when they are born.** ICT Killzones & Levels draws each level on a closed bar or a closed period and
  changes its state (swept, broken, filled, inverted) on closed bars only. On the live bar it redraws the display
  (filter, labels, nearest lists, panels, macro shading, countdown, killzone candles) and sets one alert condition,
  Macro window opening, which reads only the bar's time.
- **Live where live is the point.** Prop Drawdown Lines warns on the live candle, because a floor touched intrabar
  ends an account. ETF Levels converts at the live ratio on the last bar. Each README says which kind it is.
- **No lookahead.** The scripts that read a higher timeframe (Fractal Model, CRT, Expected Move Lines, ICT Killzones &
  Levels) request the last
  *finished* candle, `[1]` with `lookahead_on`, so history shows only what was knowable live.
- **The rule is the documentation.** Every folder states the exact rule, in the order the code applies it, with the
  strict comparisons spelled out: a close *exactly* on an edge is no flip.
- **Honest scope.** Each README says what the script leaves out on purpose. None of the indicators prints entries,
  stops or targets; the two strategies do, as rules to test. None claims a win rate.
- **Compiled on every change.** CI sends each script to TradingView's own Pine compiler on every push, every pull
  request and every Monday. Any error or warning fails the build. That's the badge above.

To check any indicator for repainting yourself, use the [20-minute repaint audit][repaint].

## Free script or full desk

Each free script here is the rule a ProEA desk or toolkit is built on. The full desk adds the parts a rule alone can't
decide; each folder's README lists them under "What it leaves out on purpose".

| Free script here | Lines | Its full desk | Price | What the full desk adds |
|---|--:|---|---|---|
| [Fractal Model](indicators/fractal-model/README.md) | 114 | [Fractal Model Desk][fm-desk] (1,220 lines + strategy twin) | $49 once in Pine Pro Library | The delivery review (V reversal, displacement, decisive close), C3/C4 tracking, projections, history and audit, the Strategy Lab |
| [CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md) | see folder | [Fractal Model Desk][fm-desk] (1,220 lines + strategy twin) | $49 once in Pine Pro Library | The CISD, the C4 projection, the higher-timeframe candles drawn beside price, the strategy twin with its entry experiments |
| [ICT Killzones & Levels](indicators/ict-killzones-levels/README.md) | 1,203 | Free: the complete desk is here under MIT as [ICT Levels Desk](indicators/ict-levels-desk-mit.pine); Pine Pro Library carries the same desk with 18 others | $0 (MIT) | Nothing: the same rules; only the name, license header, dashboard title, alert texts and webhook `src` field differ |
| [Gold Session Pools](indicators/gold-session-pools/README.md) | 166 | [Gold Sweep Desk][gold-desk] (1,054 lines + strategy twin) and [Gold Sweep Desk Pro][gold-pro] | Gold Sweep Desk: $49 once in Pine Pro Library. Gold Sweep Desk Pro: $49 on its own. Bought separately the two are $98; both are in the Complete Suite, $149 once | Flip through the opposing FVG, the plan (entry, stop, target, 16:45 exit), the record; Pro: SMT with silver, 8-market Radar |
| [IFVG](indicators/ifvg/README.md) | 66 | [IFVG Desk][ifvg-desk] (1,258 lines + strategy twin) | $49 once in Pine Pro Library | The entry model (inversion close or retest), the New York window, optional checks, stop, target and size, the setup history |
| [Order Blocks & FVG](indicators/order-blocks-fvg/README.md) | 115 | [SMC AI-Scored Toolkit][smc] | $39 once | The 0–100 score with regime weights, sweep, higher-timeframe and time-of-day factors, resolution tracking, the trade-plan ticket |
| [Prop Drawdown Lines](indicators/prop-drawdown-lines/README.md) | 86 | [Prop Firm Challenge Toolkit][prop] | $29 once | Firm presets, the verdict (ON TRACK, AT RISK, FAILED) and health score, the profit target and dashboard, several positions |

All of these full desks are in the [Complete Suite, $149 once][suite-full], with Pine Pro Library and 12 tools with their source.

## Complete desks under MIT

Two complete desks, two strategies and an MQL5 utility under MIT: read them in full before you buy anything.

| File | Size | License | What it shows | Read more |
|---|---|---|---|---|
| [`indicators/value-envelope-mit.pine`](indicators/value-envelope-mit.pine) | 688 lines | MIT | Volume-profile value area envelopes, with strict closed-bar signal logic (`barstate.isconfirmed`) | [Value Envelope in Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=mit_value-envelope#sample) |
| [`indicators/ict-levels-desk-mit.pine`](indicators/ict-levels-desk-mit.pine) | 1,203 lines (v1.3.0) | MIT | NDOG/NWOG, session opens, killzones, prior day/week/month highs and lows with closed-bar sweep detection. The same rules as [ICT Killzones & Levels](indicators/ict-killzones-levels/README.md), which is published on [TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/) | [ICT Levels Desk in Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=mit_ict-levels#sample-ict) |
| [`strategies/closed-bar-webhook-strategy-mit.pine`](strategies/closed-bar-webhook-strategy-mit.pine) | Strategy, Pine v6 | MIT | A non-repainting `strategy()` template (`barstate.isconfirmed`) with JSON `alert_message` payloads for TradersPost, PickMyTrade and PineConnector | [`strategies/README.md`](https://github.com/srarr/proea-indicators/blob/main/strategies/README.md) |
| [`strategies/bot-stack/bot-stack.pine`](strategies/bot-stack/bot-stack.pine) | Strategy, Pine v6 | MIT | Roles with one switch each (McGinley Dynamic or EMA baseline, ADX, Supertrend, RSI, Bollinger width), an ATR stop, risk sizing and a unique-veto table | [`strategies/bot-stack/README.md`](strategies/bot-stack/README.md) |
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
<summary><b>Is there a free CRT indicator for TradingView?</b></summary>

Yes. [CRT: Candle Range Theory](indicators/crt-candle-range-theory/README.md) marks C1's range, C2's one-sided sweep and close back inside, and whether C3 reached C1's other side, all on closed candles. [Fractal Model](indicators/fractal-model/README.md) adds the CISD.
</details>

<details>
<summary><b>Is there a paid version?</b></summary>

Each free script except the two utilities (ETF Levels and Expected Move Lines) has a full desk built on the same rule. Fractal Model, CRT, IFVG and Gold Session Pools have theirs in Pine Pro Library ($49 once, 19 desks with their Pine v6 source). Order Blocks & FVG has SMC AI-Scored Toolkit ($39) and Prop Drawdown Lines has Prop Firm Challenge Toolkit ($29). The Complete Suite ($149 once) holds Pine Pro Library plus 12 tools with their source and all 8 PDF guides. See [Free script or full desk](#free-script-or-full-desk).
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

The structure scripts don't: Fractal Model, IFVG, Order Blocks & FVG and Gold Session Pools decide nothing on a
forming candle. Gold Session Pools places its SWEPT or HELD label on the raid candle once the close back (or its
absence) is known, up to three candles later. Two scripts are live on purpose: Prop Drawdown Lines warns on the live
candle, and ETF Levels redraws on the last bar as the ratio moves. Each folder states its own behaviour.
</details>

<details>
<summary><b>Do they work on MT4 or MT5?</b></summary>

The TradingView indicators in [`indicators/`](#indicators) are Pine Script v6 only. For MetaTrader 5, [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) provides a standalone MIT pre-trade risk and bar-close guard (`ProEA_IsNewBar`, `ProEA_IsSpreadAcceptable`, `ProEA_NormalizeLots`, `ProEA_HasFreeMargin`), and [`proea.app/en/ea/mtr-source`](https://proea.app/en/ea/mtr-source?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=faq_mtr) ships the full 21-file `.mq5`/`.mqh` codebase of `MTR FullSystemEA`. Risk: High. Modelled max drawdown 73%, not live results.
</details>

<details>
<summary><b>Can I use the code in my own scripts?</b></summary>

Yes. The code is under the [Mozilla Public License 2.0](LICENSE): use it, modify it and ship it, publicly or
privately. If you distribute a modified version of these files, keep the license notice and make those files'
source available. Your own files can stay under any license.
</details>

<details>
<summary><b>Are these trading signals?</b></summary>

No. They mark structure (ranges, sweeps, gaps, zones, floors) by a stated rule. None prints entries, stops or
targets, and none claims a win rate. Context and risk are yours to decide.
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

## More from ProEA

- **Free MCP server for AI agents:** `https://proea.app/api/mcp`, read-only trading and quant tools, 10 calls in 24 hours without an account · [how to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_mcp) · [`github.com/srarr/proea-agent-kit`](https://github.com/srarr/proea-agent-kit)
- **Buyer guides:** [Buy TradingView indicators once, with the full Pine source](https://proea.app/en/blog/tradingview-indicator-source-code?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides) · [LuxAlgo alternative: Pine source, $49 once](https://proea.app/en/alternatives/luxalgo?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_guides)
- **Refunds:** [Refund Policy §1 and §4](https://proea.app/en/legal/refunds?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=more_trust): a 7-day refund before your first view, copy or download of the full code (§1), and a broken, incomplete or wrong file replaced or refunded at any time (§4).

## License and disclaimer

The indicators in their own folders (`indicators/<name>/`) are licensed under [MPL-2.0](LICENSE) © ProEA (`FLAWLESS FRANCIUM CO., LTD.`); [`indicators/value-envelope-mit.pine`](indicators/value-envelope-mit.pine), [`indicators/ict-levels-desk-mit.pine`](indicators/ict-levels-desk-mit.pine), [`strategies/closed-bar-webhook-strategy-mit.pine`](strategies/closed-bar-webhook-strategy-mit.pine), [`strategies/bot-stack/bot-stack.pine`](strategies/bot-stack/bot-stack.pine) and [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) carry their explicit MIT license headers. Trading involves substantial risk of loss. These scripts and datasets are engineering tools, not financial advice.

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
