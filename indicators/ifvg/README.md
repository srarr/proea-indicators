# IFVG indicator: inverse fair value gap on a close (free Pine Script v6)

<img src="../../assets/ifvg.png" alt="IFVG: Inverse FVG on a Close: illustration of the rule" width="100%">

The inverse fair value gap (IFVG, inversion FVG) by one strict rule, decided on closed candles.

## What it draws

- **The gap:** candle 3's low strictly above candle 1's high (bullish), or its high strictly below candle 1's low
  (bearish), at least 0.05 × ATR(14) wide. Grey while it waits.
- **The flip:** a later candle closes strictly beyond the far edge. A bullish gap closed below its bottom becomes a
  bearish IFVG; a bearish gap closed above its top becomes a bullish IFVG. A wick through the edge, or a close exactly
  on it, is no flip.
- **The end:** a close strictly beyond the IFVG's other edge ends it. A gap still live 180 candles after it formed
  expires. Each gap flips once.

## How it decides

- Every decision is made on a closed candle, and the script reads no other timeframe.
- Nothing decided on a closed candle is changed later; a live gap's box only extends to the right.

## Settings

| Setting | Default | What it does |
|---|---|---|
| ATR length | 14 | The ATR the gap width is measured in |
| Smallest gap to keep, in ATR | 0.05 | Narrower gaps are ignored |
| A gap still live after this many candles expires | 180 | Age limit |
| Most gaps kept on the chart | 40 | Older ones are removed (up to 100) |
| Colours | grey / teal / red | Waiting gap, bullish IFVG, bearish IFVG |

## Alerts

Bullish IFVG · Bearish IFVG

## Install

1. Copy [`ifvg.pine`](ifvg.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**.

## What it leaves out on purpose

No entries, stops or targets: an inverted gap is a zone, not a signal.

### Its full desk

**IFVG Desk** turns the flip into a plan: entry at the inversion close or on a retest, a stop past the last swing, a
target in R and a size from your cash risk. You switch its checks on or off: a gap on a higher timeframe, a recent sweep,
SMT with a second symbol, the prior day's candle, displacement and New York hours. It keeps the setup history, and a
strategy file is beside it. It is one of 19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source.
[See this file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ifvg_compare#ifvg).

The **Complete Suite, $149 once**, holds Pine Pro Library plus 12 tools with their source and all 8 PDF guides
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ifvg_suite#suite)). 7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time.

## Related reading

- [Inverse fair value gap: the rule and the strategy](https://proea.app/en/blog/inverse-fair-value-gap?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ifvg_guide)
- [The most-boosted IFVG indicators, code-read](https://proea.app/en/blog/best-ifvg-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ifvg_roundup)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
