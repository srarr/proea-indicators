# ICT Killzones indicator: PDH/PDL sweeps, NDOG/NWOG, FPFVG (free Pine Script v6)

<img src="../../assets/ict-killzones-levels.png" alt="ICT Killzones & Levels on XAUUSD 5-minute: Asia, London, New York AM and PM session boxes and candles, PDH and PDL, the midnight open, premium and discount, the dashboard with base rates and the 24-hour session clock" width="100%">

The ICT levels and sessions on one chart, each with its own state: the NDOG and NWOG opening gaps, the midnight,
08:30 and 09:30 New York opens, the previous day's, week's and month's highs and lows, the first-presented FVG, the four
killzones and the macro windows. A high or low is marked **swept** when a wick goes through it and the candle closes
back, and **broken** when a candle closes beyond it.

Published as open source on TradingView:
[ICT Killzones & PDH/PDL Sweeps, NDOG/NWOG, FPFVG \[ProEA\]](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/)
(18 Dec 2026). This file is that script's source, line for line.

## What it draws

All times are New York (the timezone is a setting).

| Level | Default | How it is built |
|---|---|---|
| **NDOG** (new-day opening gap) | on, last 3 days | The close at 17:00 to the open at 18:00, the CME daily break. For regular-hours stocks set 16:00 → 09:30. Drawn as a box with its consequent encroachment (CE, the midline). Gaps under 0.02 × the daily ATR are skipped. |
| **NWOG** (new-week opening gap) | on, last 5 | The last close before the weekend to the first open after it, with its CE. |
| **Opens** | midnight, 08:30, 09:30 | Midnight is ICT's true day open. On regular-hours charts the day's first bar stands in for it. |
| **PDH / PDL, PWH / PWL** | on | The previous day's and week's high and low. PMH / PML (month) and P4H / P4L (the last closed 4-hour bar) are switches. |
| **First-presented FVG (FPFVG)** | after 09:30 | The first three-bar imbalance whose third bar is at or after the anchor time, on the chart's timeframe, with its CE. 08:30 and midnight anchors are switches. |
| **Killzones** | Asia 20:00–00:00 · London 02:00–05:00 · New York AM 08:30–11:00 · New York PM 13:30–16:00 | Each session's high-low range as a box. When the session ends, its high and low stay as liquidity lines. |
| **Macro windows** | London 02:33–03:00, 04:03–04:30 · New York AM 08:50–09:10, 09:50–10:10, 10:50–11:10 · lunch 11:50–12:10 · New York PM 13:10–13:40, 15:15–15:45 | A soft shade across the window and dotted start and end markers (markers only, or off, are settings). The panel counts down to the next one. |
| **Premium / discount** | on | The previous day's range split at equilibrium. |

**Killzone candles:** candles inside a killzone take that session's colour and the rest turn grey. They are drawn over
the chart's own candles; switch them off to see those. **Session clock:** 24 cells, one per hour, coloured by session,
with the time to the end of the current session or the start of the next.

## Every level has a state

| Level | States |
|---|---|
| Opening gap (NDOG, NWOG) | open → entered → CE touched → filled |
| High or low (PDH, PWH, session highs …) | resting → swept (wick through, close back) → broken (close beyond); a first touch that closes exactly on the level is tested |
| Opens (midnight, 08:30, 09:30) | untested → crossed |
| First-presented FVG | fresh → touched (price traded into it) → inverted (a candle closed through its far side) |

The first bar to trade through a high or low sets its state: a close back inside is swept, a close exactly on it is
tested, a close beyond is broken. After that any close beyond breaks it, and a later wick is not a new sweep. Lows
mirror highs. A used level fades. Filled gaps and broken levels can be removed instead. A swept session line stays
until a close beyond it breaks it.

**Proximity filter:** only levels within 2 × the daily ATR of price are drawn. Everything is still tracked, and the
panel says how many levels are hidden.

**Dashboard:** the three nearest levels above and below price, in points and in ATR; the midnight open, dealing range,
gaps, FPFVG and next macro; and base rates on the loaded chart (how often the NDOG filled the same day, the NWOG the
same week, PDH and PDL were taken, the FPFVG was revisited or inverted). They are rough counts: a day ends at
midnight New York, and a fill or take of any level still tracked, an older one included, counts for that day. The
base rates describe this chart's past. They are not a forecast.

## How it decides

- Every level commits when it is born, on a closed bar or a closed period. States change on closed bars only, so a
  level never turns swept mid-candle and back.
- On the live bar the proximity filter, labels, nearest lists, panels, macro shading, countdown and killzone candles
  are recalculated. That is display, not a decision. One alert condition is set on the live bar: **Macro window
  opening**, which reads only the bar's time.
- The `alert()` messages fire once per bar close. For the `alertcondition` alerts, choose **Once per bar close** in
  TradingView's alert dialog.

## Alerts

`alertcondition` alerts: NDOG formed · NWOG formed · Price entered a gap · Gap CE touched · PDH swept · PDL swept · PWH
swept · PWL swept · First-presented FVG formed · First-presented FVG touched · First-presented FVG inverted · Macro
window opening · Midnight open crossed · Price near a level · Session high / low swept

One alert on **Any alert() function call** sends eight events: NDOG, NWOG, GAP_ENTERED, SWEEP (PDH, PDL, PWH, PWL),
FPFVG_FORMED, FPFVG_INVERTED, MACRO_OPEN and NEAR_LEVEL. Gap CE touched, First-presented FVG touched, Midnight open
crossed and Session high / low swept have no `alert()` call; use their `alertcondition` alerts. If several levels
trigger on one bar, the message names one. The message is JSON for webhooks (a switch turns it into plain text):

```json
{"src":"ICTLevels","symbol":"XAUUSD","tf":"5","event":"SWEEP","what":"PDH","price":3712.645,"nearestAbove":"…","nearestBelow":"…","macro":"…"}
```

## Main settings

| Setting | Default | What it does |
|---|---|---|
| Timezone (IANA) | America/New_York | Every time is read in it |
| Day-close / day-open time | 17:00 / 18:00 | The NDOG's two ends |
| Killzone sessions | as above | Four editable sessions; "days back" 2 |
| Session high / low lines | on | The liquidity lines left by each killzone |
| Proximity filter | on, 2 × daily ATR | Draw only what is near price |
| Labels | Short | Full, Short or Off; size and offset to the right of the last bar |
| Theme | Aurora Neon | Also Royal Gold and Colorblind-safe |
| Co-Pilot (narrative) | Off | A plain-language read of the same state: Brief, Standard or Detailed |
| Near-level alert | 0.15 × daily ATR | 0 turns it off |

The script has 60 settings in all.

## Install

1. Copy [`ict-killzones-levels.pine`](ict-killzones-levels.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**. Or open its [TradingView page](https://www.tradingview.com/script/f3iUZNp8-ICT-Killzones-PDH-PDL-Sweeps-NDOG-NWOG-FPFVG-ProEA/) and add it from there.

## What it leaves out on purpose

No signals, no bias, no entries, stops or targets, and no win rate. It marks where price has been and what happened
there. Reading that is yours.

The same rules are in this repository under MIT as [ICT Levels Desk](../ict-levels-desk-mit.pine), the desk that
Pine Pro Library ($49 once) holds with 18 other desks, so the library adds nothing to this one
([what it adds to our other free scripts](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_compare#two-desks)). What differs is
the name, the license header, the dashboard title, the alert texts and the JSON `src` field (`ICTLevels` here,
`ICTLevelsDesk` there), so a webhook that filters on `src` needs the right one.

## Related reading

- [ICT killzones explained](https://proea.app/en/blog/ict-killzones?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_killzones) · [How price behaved in each killzone](https://proea.app/en/blog/ict-killzone-statistics?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_killzone-stats)
- [NWOG, NDOG and midnight open indicators, code-read](https://proea.app/en/blog/nwog-ndog-midnight-open-indicators-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_nwog-roundup)
- [The most-boosted killzone indicators, code-read](https://proea.app/en/blog/best-killzone-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_killzone-roundup) · [ICT indicators](https://proea.app/en/blog/best-ict-indicator-tradingview?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_ict-roundup)
- [Premium and discount](https://proea.app/en/blog/premium-and-discount?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-killzones-levels_premium-discount)

Not affiliated with ICT (The Inner Circle Trader).

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
