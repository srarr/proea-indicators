# ATR trailing stop indicator for TradingView: SuperTrend, Chandelier Exit or close-based (free Pine Script v6)

One ATR trailing stop in one of three modes, a mark on each flip, and the stop's distance from the close in price and
in ATR. Levels only: no trade plan.

## What it draws

In the order the code applies it:

- **The ATR, written out:** each candle's true range (the first candle's is its high minus its low), averaged by
  Wilder's RMA or by a simple average over the mode's ATR length. No built-in ATR or SuperTrend call.
- **Each mode's two levels:**
  - SuperTrend: the candle's midpoint (hl2) minus, or plus, the multiplier times the ATR.
  - Chandelier Exit: the highest high of the last N candles minus the multiplier times the ATR, or the lowest low plus
    it. This candle is included.
  - Close-based: the close minus, or plus, the multiplier times the ATR.
- **The ratchet:** SuperTrend and Close-based ratchet. While long, the stop never moves down; while short, never up.
  The Chandelier Exit is the plain formula on every candle, so it can step back.
- **The start:** the trail starts long on the first ready candle, without a mark. Ready means standard candles, a full
  ATR and, for the Chandelier, a full lookback.
- **The flip:** a close strictly below the long stop that stood while the candle formed flips the stop to the short
  side, at that candle's short level. A close strictly above the short stop flips it to the long side. Each flip gets a
  triangle.
- **The table:** the mode and its settings, the side, the stop, the distance from the last close in price and in ATR,
  and the time of the last flip. The distance is positive while the close is on the stop's own side. A candle that
  leaves its new stop beyond its close shows a negative distance, and the next close decides.

## How it decides

- The stop is set at a candle's close, for the next candle. While a candle forms, the line shows the stop set at the
  last close, and a flip needs that candle to close (`barstate.isconfirmed`).
- No other timeframe or symbol is read.
- Standard candles only. Heikin Ashi and other synthetic candles aren't the market's prices, so no stop is drawn on
  them and the table says "needs standard candles".

## Settings

| Setting | Default | What it does |
|---|---|---|
| Mode | SuperTrend | SuperTrend, Chandelier Exit or Close-based |
| ATR method | RMA (Wilder's) | Or SMA |
| SuperTrend: ATR length, Multiplier | 10, 3.0 | |
| Chandelier Exit: Candles for the highest high and lowest low | 22 | |
| Chandelier Exit: ATR length, Multiplier | 22, 3.0 | |
| Close-based: ATR length, Multiplier | 5, 3.5 | |
| Long stop / Short stop | green / red | Colours |
| Mark each flip | on | The triangles |
| Show the table | on | |
| Table text size | Small | Tiny, Small or Normal |

Only the inputs of the mode you pick can be edited.

## Alerts

Flip to long · Flip to short. Choose **Once per bar close** in TradingView's alert dialog.

One alert on **Any alert() function call** sends each flip once per bar close, with the close and the new stop:
`BTCUSDT: closed above the SuperTrend stop at 97120.5; the stop flips to the long side at 95310.2`.

## Install

1. Copy [`atr-trailing-stop.pine`](atr-trailing-stop.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, then **Open → New indicator**, select all, paste.
3. **Save**, then **Add to chart**.

## What it leaves out on purpose

No entries, targets, R, sizing, fees, higher-timeframe trend, pullback wait or scanner. It draws a stop and marks a
flip. It draws no trade and counts nothing.

### Its full desk

**Drift Desk** is the full desk built on a SuperTrend-style trail: an ATR band that ratchets and flips on a close, with
its centre shifted by a candle-pressure read, and entry checks and plan rules around each flip. It is one of 19 desks
in **Pine Pro Library, $49 once**, each with its full Pine v6 source
([see Drift Desk](https://proea.app/en/pine-library/drift-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_desk)).
**Drift Desk Premium** reads the bigger trend, waits for the pullback, sizes each plan with fees in R, manages it on
the chart and scans 20 symbols
([see it](https://proea.app/en/premium-vault/drift-desk?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_premium)).
It is in the **Complete Suite, $149 once**, with Pine Pro Library and ProEA's other paid tools
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_suite#suite)).
7-day refund before you view, copy or download any file's full code.

## Related reading

- [The ATR trailing stop indicators on TradingView, code-read](https://proea.app/en/blog/best-atr-trailing-stop-indicator-tradingview?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_roundup)
- [SuperTrend settings, read from the code](https://proea.app/en/blog/supertrend-indicator-settings?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_supertrend) · [Chandelier Exit settings](https://proea.app/en/blog/chandelier-exit-settings?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_chandelier)
- [UT Bot Alerts settings, read from the code](https://proea.app/en/blog/ut-bot-alerts-settings?utm_source=github&utm_medium=readme&utm_campaign=proea_indicators&utm_content=ported_atr-trailing-stop_ut-bot)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
