# Changelog

All notable changes to these indicators. Dates are UTC. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/): a change to a rule is a minor version, a change that alters past marks is a major one.

## [Unreleased]

### Added
- **ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG** (`indicators/ict-killzones-levels`). The Asia, London, New York AM and PM killzones as session boxes and coloured candles, NDOG (17:00 → 18:00 New York) and NWOG with their CE, the midnight, 08:30 and 09:30 opens, PDH/PDL and PWH/PWL, the first-presented FVG and the macro windows, each level with its state. Fifteen alerts plus one JSON `alert()`. The source of the script published on TradingView on 18 Dec 2026.

### Changed
- `indicators/ict-levels-desk-mit.pine` to ICT Levels Desk v1.3.0, the same code under MIT. What it does differently:
  - The day-close time the NDOG starts from moves from 16:00 to 17:00 New York (the CME daily break), so the gap runs 17:00 → 18:00. This is the one change that moves past marks.
  - New killzone candles (each session's candles in its colour, the rest grey) and a 24-hour session clock, both on by default and each with its own switch.
  - Macro-window shading follows the days-back setting that the markers already used (1 day by default) instead of covering the whole chart.
  - Labels sit to the right of their lines, 3 bars past the last bar by default, with a new size setting; the dashboard is restyled; the premium and discount boxes are lighter.
- Setting texts that now say what the code already did: session high and low lines stay through a sweep and fade once a close beyond breaks them (the setting used to read "until swept"); the first-presented FVG is the first imbalance whose third bar is at or after the anchor. The rules behind both are unchanged.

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

[1.0.0]: https://github.com/srarr/proea-indicators/releases/tag/v1.0.0
