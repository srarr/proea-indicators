# Changelog

All notable changes to these indicators. Dates are UTC. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/): a change to a rule is a minor version, a change that alters past marks is a major one.

## [Unreleased]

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

[Unreleased]: https://github.com/srarr/proea-indicators/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/srarr/proea-indicators/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/srarr/proea-indicators/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/srarr/proea-indicators/releases/tag/v1.0.0
