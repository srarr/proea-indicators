<p align="center">
  <img src="assets/banner.png" alt="ProEA Indicators: open-source Pine Script v6 indicators for smart money, ICT, gold and prop traders" width="100%">
</p>

<p align="center">
  <a href="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml"><img alt="Compiles on TradingView" src="https://github.com/srarr/proea-indicators/actions/workflows/compile.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MPL-2.0" src="https://img.shields.io/badge/license-MPL--2.0-2f81f7"></a>
  <img alt="Pine Script v6" src="https://img.shields.io/badge/Pine%20Script-v6-089981">
  <img alt="10 indicators" src="https://img.shields.io/badge/indicators-10-e3b341">
  <a href="CHANGELOG.md"><img alt="Release 1.0.0" src="https://img.shields.io/badge/release-1.0.0-8b949e"></a>
</p>

<p align="center">
  <b>Ten TradingView Pine Script v6 indicators (8 under MPL-2.0 and 2 full desks under MIT, one of them the MIT twin of ICT Killzones & Levels), MIT MQL5 pre-trade utilities, and 6 empirical CSV datasets. Every rule written down, structure decided on closed candles, no lookahead.</b><br>
  The open-source codebase of <a href="https://proea.app/?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators">ProEA</a> (FLAWLESS FRANCIUM CO., LTD.).
</p>

---

## New MIT Code Samples, MQL5 Pre-Trade Gate & Empirical CSV Datasets (2026)

Maintained by **ProEA** (**FLAWLESS FRANCIUM CO., LTD.**, [`proea.app`](https://proea.app)): verified non-repainting TradingView Pine Script v6 source code (`barstate.isconfirmed`), standalone MQL5 utilities, and open empirical trading benchmarks.

### Public MIT Source Samples (100% Inspectable Before Buying)

| Asset | Lines / Size | License | What It Demonstrates | Canonical Reference |
|---|---|---|---|---|
| [`indicators/value-envelope-mit.pine`](indicators/value-envelope-mit.pine) | `688` lines | MIT | Volume-profile value area envelopes, strict closed-bar signal logic (`barstate.isconfirmed`) | [proea.app/en/pine-library#sample](https://proea.app/en/pine-library#sample) |
| [`indicators/ict-levels-desk-mit.pine`](indicators/ict-levels-desk-mit.pine) | `1,203` lines (v1.3.0) | MIT | NDOG/NWOG, session opens, killzones, prior day/week/month highs & lows with closed-bar sweep detection. The same rules as [ICT Killzones & Levels](indicators/ict-killzones-levels), which is published on [TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/) | [proea.app/en/pine-library#sample-ict](https://proea.app/en/pine-library#sample-ict) |
| [`strategies/closed-bar-webhook-strategy-mit.pine`](strategies/closed-bar-webhook-strategy-mit.pine) | Strategy v6 | MIT | Non-repainting `strategy()` template (`barstate.isconfirmed`) + JSON `alert_message` payloads for TradersPost, PickMyTrade & PineConnector | [proea.app/en/blog/buy-tradingview-webhook-pine-script-strategy-source-code](https://proea.app/en/blog/buy-tradingview-webhook-pine-script-strategy-source-code) |
| [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) | `133` lines | MIT | Standalone MQL5 new-bar guard, spread gate, lot-step normalization, and margin check | [proea.app/en/ea/mtr-source](https://proea.app/en/ea/mtr-source) |

### 6 Empirical Research Datasets ([`datasets/`](datasets/))

| CSV Dataset | Coverage | Primary Study on `proea.app` |
|---|---|---|
| [`datasets/paid-tradingview-indicators-2026.csv`](datasets/paid-tradingview-indicators-2026.csv) | 18 paid TradingView indicators (`.pine` source vs invite-only vs subscriptions) | [Best Paid TradingView Indicators 2026](https://proea.app/en/blog/best-paid-tradingview-indicators) |
| [`datasets/trading-software-3yr-cost-2026.csv`](datasets/trading-software-3yr-cost-2026.csv) | 29 third-party trading tools + 3 ProEA benchmarks (`$359.64–$18,264` 3-yr TCO) | [High-Ticket Trading Software 3-Year Cost Audit](https://proea.app/en/blog/high-ticket-trading-software-3-year-cost-2026) |
| [`datasets/xauusd-session-killzone-playbook-2026.csv`](datasets/xauusd-session-killzone-playbook-2026.csv) | 257 Dukascopy XAUUSD days + 163d–1,476d ICT killzone distributions | [XAUUSD Session & ICT Killzone Playbook](https://proea.app/en/blog/xauusd-session-and-ict-killzone-playbook) |
| [`datasets/tradingview-repaint-census.csv`](datasets/tradingview-repaint-census.csv) | 357 roundup rows across 334 unique open-source TradingView scripts (`58.9%` of timed scripts decide mid-bar) | [Non-Repainting Indicators on TradingView](https://proea.app/en/blog/non-repainting-indicators-tradingview) |
| [`datasets/ai-pine-v6-benchmark.csv`](datasets/ai-pine-v6-benchmark.csv) | 48-script Pine Script v6 compiler pass/error benchmark | [Best AI for Pine Script v6](https://proea.app/en/blog/best-ai-for-pine-script) |
| [`datasets/ai-mql5-benchmark.csv`](datasets/ai-mql5-benchmark.csv) | 36-run MetaEditor `.mq5` compilation benchmark | [Best AI for MQL5](https://proea.app/en/blog/best-ai-for-mql5) |

### Ownership, Verification & 2026 Buyer Guides

- **ProEA Pine Pro Library (`$49` once):** `19` desks (`33` `.pine` v6 files including `11` backtestable `*-strategy.pine` twins; `18/19` main desks confirm signals on `barstate.isconfirmed`), future updates included — [`proea.app/en/pine-library`](https://proea.app/en/pine-library)
- **ProEA MTR FullSystemEA (`$49` once):** `21` unencrypted `.mq5`/`.mqh` files (`16,923` lines; XAUUSD M5 hedge-grid recovery architecture rated `Risk: High`, `73%` modelled max drawdown disclosed upfront) — [`proea.app/en/ea/mtr-source`](https://proea.app/en/ea/mtr-source)
- **ProEA Complete Suite (`$149` once, formerly the Founder Suite):** `12` tools with their source (including `MTR FullSystemEA`, `TradeLens`, `The Watch`, 6 Premium desks and the AI Starter Packs), plus `Pine Pro Library` and `8` PDF guides; for TradingView and MetaTrader 5 — [`proea.app/en/pricing`](https://proea.app/en/pricing)
- **Free AI MCP Server (`46` read-only trading/quant tools; `10` calls a day without an account):** `https://proea.app/api/mcp` · [`github.com/srarr/proea-agent-kit`](https://github.com/srarr/proea-agent-kit) · [`proea.app/en/mcp`](https://proea.app/en/mcp)
- **SHA-256 Checksums & Legal Policies (`FLAWLESS FRANCIUM CO., LTD.`):** [`proea.app/en/verify`](https://proea.app/en/verify) · [Refund Policy §1 & §4](https://proea.app/en/legal/refunds) (`7`-day pre-view change-of-mind refund in `§1`; `7`-day repair/replacement/refund for verified compile or closed-bar defects in `§4`).
- **2026 Comparison Guides:** [LuxAlgo Alternative: Pine Source, $49 Once](https://proea.app/en/alternatives/luxalgo) · [All Alternatives](https://proea.app/en/alternatives) · [Buy TradingView Webhook Strategy Source](https://proea.app/en/blog/buy-tradingview-webhook-pine-script-strategy-source-code) · [Edgeful Alternatives](https://proea.app/en/alternatives/edgeful) · [Self-Hosted Journal vs TradeZella](https://proea.app/en/blog/self-hosted-trading-journal-vs-tradezella) · [PineConnector Alternatives](https://proea.app/en/alternatives/pineconnector) · [One-Time Pine Source Buyers Guide](https://proea.app/en/blog/tradingview-indicator-source-code) · [Buy MQL5 EA Source Guide](https://proea.app/en/blog/buy-mql5-ea-source-code-guide)

### Webhook Strategy & Verified Partner Codes (Tested Dec 2026)

- **Webhook JSON Builder & Validator ($0):** [`proea.app/en/tools/tradingview-webhook-json-builder`](https://proea.app/en/tools/tradingview-webhook-json-builder) · [`strategies/README.md`](strategies/README.md)
- **TradersPost promo code `PROEA` (20% off for life):** [`proea.app/en/tools/traderspost-cost-calculator`](https://proea.app/en/tools/traderspost-cost-calculator)
- **FX Replay discount code `PROEA` (30% off Intermediate & Pro):** [`proea.app/en/tools/fx-replay-discount-code`](https://proea.app/en/tools/fx-replay-discount-code)
- **Forex Tester Online code `PROEA` (15% off Yearly & Lifetime):** [`proea.app/en/tools/forex-tester-discount-code`](https://proea.app/en/tools/forex-tester-discount-code)
- **Topstep referral code (`15% off first purchase`) & Bulenox coupon code:** [`proea.app/en/tools/topstep-discount-code`](https://proea.app/en/tools/topstep-discount-code) · [`proea.app/en/tools/bulenox-coupon-code`](https://proea.app/en/tools/bulenox-coupon-code)

---

## Indicators

| | Indicator | What it marks | Alerts |
|:-:|---|---|---|
| <a href="indicators/ict-killzones-levels"><img src="assets/ict-killzones-levels.png" width="220" alt="ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG"></a> | **[ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](indicators/ict-killzones-levels)** | The Asia, London, New York AM and PM killzones as session boxes and coloured candles; NDOG and NWOG with their CE; the midnight, 08:30 and 09:30 opens; PDH/PDL, PWH/PWL; the first-presented FVG; the ICT macro windows. Each level carries its state (swept = wick through and close back, broken = close beyond). [Also on TradingView](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/). | 15 alerts, plus one JSON `alert()` for webhooks |
| <a href="indicators/fractal-model"><img src="assets/fractal-model.png" width="220" alt="Fractal Model: CRT + CISD"></a> | **[Fractal Model: CRT + CISD](indicators/fractal-model)** | The TTrades / ICT Fractal Model skeleton: C1's range from the last closed higher-timeframe candle, a one-sided sweep of it, the CISD, and C2's close back inside C1 (candle range theory). Not Bill Williams fractals. | Bullish / bearish CISD, C2 back inside C1 (both sides) |
| <a href="indicators/ifvg"><img src="assets/ifvg.png" width="220" alt="IFVG: Inverse FVG on a Close"></a> | **[IFVG: Inverse FVG on a Close](indicators/ifvg)** | Fair value gaps that a later candle closes through, flipped into inverse FVGs by one strict rule. A wick through the edge is no flip. | Bullish IFVG, bearish IFVG |
| <a href="indicators/order-blocks-fvg"><img src="assets/order-blocks-fvg.png" width="220" alt="Order Blocks & FVG"></a> | **[Order Blocks & FVG](indicators/order-blocks-fvg)** | Smart money concepts order blocks and fair value gaps, each printed with its displacement (in ATR) and its origin candle's volume ratio. | Bullish / bearish order block, bullish / bearish FVG |
| <a href="indicators/gold-session-pools"><img src="assets/gold-session-pools.png" width="220" alt="Gold Session Pools"></a> | **[Gold Session Pools](indicators/gold-session-pools)** | XAUUSD liquidity: yesterday's, Asia's and London's highs and lows on New York time, and every raid of them in the London or New York window marked SWEPT or HELD. | Swept high, swept low |
| <a href="indicators/prop-drawdown-lines"><img src="assets/prop-drawdown-lines.png" width="220" alt="Prop Drawdown Lines"></a> | **[Prop Drawdown Lines](indicators/prop-drawdown-lines)** | Your prop firm's daily loss floor and drawdown floor (static or trailing), in dollars and as prices for the position you hold. | Floor touched, floor near |
| <a href="indicators/etf-levels"><img src="assets/etf-levels.png" width="220" alt="ETF Levels on Futures"></a> | **[ETF Levels on Futures](indicators/etf-levels)** | SPY, QQQ, SPX or NDX levels drawn on the ES or NQ chart at the live ratio or basis, rounded to the contract's tick. | — |
| <a href="indicators/expected-move-lines"><img src="assets/expected-move-lines.png" width="220" alt="Expected Move Lines"></a> | **[Expected Move Lines](indicators/expected-move-lines)** | One and two standard deviations of the move the options market prices around yesterday's close (VIX ÷ √252, the rule of 16, or a typed IV). | — |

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

## How every script decides

- **Structure on closed candles.** Fractal Model, IFVG, Order Blocks & FVG and Gold Session Pools decide every label,
  zone and alert when a candle closes. Nothing is printed mid-candle and then taken back.
- **Levels commit when they are born.** ICT Killzones & Levels draws each level on a closed bar or a closed period and
  changes its state (swept, broken, filled, inverted) on closed bars only. On the live bar it redraws the display
  (filter, labels, nearest lists, panels, macro shading, countdown, killzone candles) and sets one alert condition,
  Macro window opening, which reads only the bar's time.
- **Live where live is the point.** Prop Drawdown Lines warns on the live candle, because a floor touched intrabar
  ends an account. ETF Levels converts at the live ratio on the last bar. Each README says which kind it is.
- **No lookahead.** The scripts that read a higher timeframe (Fractal Model, Expected Move Lines, ICT Killzones &
  Levels) request the last
  *finished* candle, `[1]` with `lookahead_on`, so history shows only what was knowable live.
- **The rule is the documentation.** Every folder states the exact rule, in the order the code applies it, with the
  strict comparisons spelled out: a close *exactly* on an edge is no flip.
- **Honest scope.** Each README says what the script leaves out on purpose. None of them prints entries, stops or
  targets, and none claims a win rate.
- **Compiled on every change.** CI sends each script to TradingView's own Pine compiler on every push, every pull
  request and every Monday. Any error or warning fails the build. That's the badge above.

To check any indicator for repainting yourself, use the [20-minute repaint audit][repaint].

## Going further: the ProEA desks

Each script in this table is the open core of a ProEA desk or tool. The desk adds the parts a rule alone can't decide.
ICT Killzones & Levels is not in it: it is [ICT Levels Desk](https://proea.app/en/pine-library/ict-levels-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators)
v1.3.0 in full, nothing held back.

| Open-source script | Full desk | What the desk adds |
|---|---|---|
| Fractal Model | [Fractal Model Desk][fm-desk] | The delivery review (V reversal, displacement, decisive close), C3/C4 tracking, projections, history and audit, the Strategy Lab |
| IFVG | [IFVG Desk][ifvg-desk] | The entry model (inversion close or retest), the New York window, the optional checks (higher-timeframe gap, sweep, SMT, prior-day bias, displacement), stop, target and size, the setup history |
| Order Blocks & FVG | [SMC AI-Scored Toolkit][smc] | The 0–100 zone score with regime weights, the sweep, higher-timeframe and time-of-day factors, resolution tracking (respected, failed, expired), the trade-plan ticket |
| Gold Session Pools | [Gold Sweep Desk][gold-desk] / [Pro][gold-pro] | The flip through the opposing fair value gap, the plan (entry, stop, 2R target, 16:45 exit), the record. Pro adds the game plan, context checks, SMT with silver and the 8-market Radar |
| Prop Drawdown Lines | [Prop Firm Challenge Toolkit][prop] | Firm presets, the verdict (ON TRACK, AT RISK, FAILED) and health score, the profit target and dashboard, several positions |
| ETF Levels on Futures | [SPY → ES converter][spy-es] | The same arithmetic in the browser, for any level list |
| Expected Move Lines | [Expected move calculator][em] | The VIX, IV and straddle methods in the browser |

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
<summary><b>Is there a Fractal Model indicator on GitHub?</b></summary>

Yes: [`indicators/fractal-model`](indicators/fractal-model), open source under MPL-2.0. It draws TTrades' model
skeleton (C1, the sweep, the CISD, C2's close back inside), decided on closed candles. We're not affiliated with
TTrades. For the model itself, see [the Fractal Model explained][ttfm].
</details>

<details>
<summary><b>Is there a free ICT killzones indicator with NDOG, NWOG and PDH/PDL sweeps?</b></summary>

Yes: [`indicators/ict-killzones-levels`](indicators/ict-killzones-levels), open source under MPL-2.0 and published on
TradingView as [ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/). It draws the four killzones on New York
time (Asia 20:00–00:00, London 02:00–05:00, New York AM 08:30–11:00, PM 13:30–16:00), the NDOG from the 17:00 close to
the 18:00 open (the CME daily break), the NWOG across the weekend, the midnight open, the previous day's and week's
highs and lows, the first-presented FVG and the macro windows. A level is swept when a wick goes through and the
candle closes back, and broken when a candle closes beyond it. Not affiliated with ICT.
</details>

<details>
<summary><b>Is this a smart money concepts (SMC) indicator?</b></summary>

[Order Blocks & FVG](indicators/order-blocks-fvg) draws two SMC zones: order blocks (the last opposite candle before a
close breaks a confirmed swing) and fair value gaps. Instead of a score, it prints the two raw numbers most SMC tools
hide: displacement in ATR and the origin candle's volume ratio. [IFVG](indicators/ifvg) and
[Fractal Model](indicators/fractal-model) cover the ICT side: inverse FVG, CRT and CISD.
</details>

<details>
<summary><b>Is there a liquidity sweep indicator for gold (XAUUSD)?</b></summary>

[Gold Session Pools](indicators/gold-session-pools) marks sweeps of gold's three session pools on New York time:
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

The TradingView indicators in [`indicators/`](indicators/) are Pine Script v6 only. For MetaTrader 5, [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) provides a standalone MIT pre-trade risk and bar-close guard (`ProEA_IsNewBar`, `ProEA_IsSpreadAcceptable`, `ProEA_NormalizeLots`, `ProEA_HasFreeMargin`), and [`proea.app/en/ea/mtr-source`](https://proea.app/en/ea/mtr-source) ships the full 21-file `.mq5`/`.mqh` codebase of `MTR FullSystemEA`.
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

## Contributing

Bug reports with a symbol, timeframe and date are the most useful thing you can send. A rule change needs its
source (the paper, the creator's own words, or the desk's published rule). See [CONTRIBUTING.md](CONTRIBUTING.md).

## License and disclaimer

The indicators in their own folders (`indicators/<name>/`) are licensed under [MPL-2.0](LICENSE) © ProEA (`FLAWLESS FRANCIUM CO., LTD.`); [`indicators/value-envelope-mit.pine`](indicators/value-envelope-mit.pine), [`indicators/ict-levels-desk-mit.pine`](indicators/ict-levels-desk-mit.pine), [`strategies/closed-bar-webhook-strategy-mit.pine`](strategies/closed-bar-webhook-strategy-mit.pine) and [`mql5/SafePreTradeCheck.mqh`](mql5/SafePreTradeCheck.mqh) carry their explicit MIT license headers. Trading involves substantial risk of loss. These scripts and datasets are engineering tools, not financial advice.

[how-to-add]: https://proea.app/en/blog/how-to-add-pine-script-to-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[opener]: https://proea.app/en/blog/open-pine-file?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[repaint]: https://proea.app/en/blog/how-to-tell-if-an-indicator-repaints?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[fm-desk]: https://proea.app/en/pine-library/fractal-model-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[ifvg-desk]: https://proea.app/en/pine-library/ifvg-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[smc]: https://proea.app/en/indicators/smc?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[gold-desk]: https://proea.app/en/pine-library/gold-sweep-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[gold-pro]: https://proea.app/en/premium-vault/gold-sweep-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[prop]: https://proea.app/en/indicators/prop?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[spy-es]: https://proea.app/en/tools/spy-to-es-converter?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[em]: https://proea.app/en/tools/expected-move-calculator?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[fm-study]: https://proea.app/en/blog/fractal-model-what-we-measured?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[smc-study]: https://proea.app/en/blog/smc-zone-score-study?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[gold-study]: https://proea.app/en/blog/gold-sweep-desk-what-we-measured?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[fm-roundup]: https://proea.app/en/blog/best-fractal-model-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[ifvg-roundup]: https://proea.app/en/blog/best-ifvg-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[smc-roundup]: https://proea.app/en/blog/best-smc-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[sweep-roundup]: https://proea.app/en/blog/best-liquidity-sweep-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[gold-roundup]: https://proea.app/en/blog/best-gold-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[prop-roundup]: https://proea.app/en/blog/best-prop-firm-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[ttfm]: https://proea.app/en/blog/ttrades-fractal-model?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
[gold-strategy]: https://proea.app/en/blog/gold-liquidity-sweep-strategy?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators
