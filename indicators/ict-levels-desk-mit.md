# ICT Levels Desk: NDOG, NWOG, PDH/PDL, first-presented FVG, macros and killzones for TradingView (free, MIT)

The ICT levels and sessions on one chart, each with its own state. A high or low is **swept** when a wick goes through it
and the candle closes back, and **broken** when a candle closes beyond it.

One file: [`ict-levels-desk-mit.pine`](ict-levels-desk-mit.pine). Context, not signals.

**It has a twin.** [ICT Killzones & Levels](ict-killzones-levels/README.md) runs the same rules under MPL-2.0, with a
picture and every rule in full. Take this one for the MIT license. What differs is the header, the name, the dashboard's
title, one sentence of the Co-Pilot, the alert texts and the JSON `src` field.

## What it draws

All times are New York (a setting).

| Level | Default | How it is built |
|---|---|---|
| NDOG, new-day opening gap | on, last 3 days | The close at 17:00 to the open at 18:00, with its midline (CE). Smaller than 0.02 × the daily ATR is skipped |
| NWOG, new-week opening gap | on, last 5 | The last close before the weekend to the first open after it |
| Opens | on | Midnight, 08:30 and 09:30 |
| PDH, PDL, PWH, PWL | on | The previous day's and week's high and low. The month's and the last 4-hour candle's are switches, off |
| First-presented FVG | on, after 09:30 | The first three-candle gap whose third candle is at or after 09:30, on the chart's timeframe |
| Killzones | on | Asia 20:00–00:00, London 02:00–05:00, New York AM 08:30–11:00, PM 13:30–16:00. When one ends, its high and low stay as lines |
| Macro windows | on | Eight windows, two in London and six in New York, shaded |
| Premium and discount | on | The previous day's range, split in the middle |

## Every level has a state

| Level | States |
|---|---|
| Opening gap | open → entered → CE touched → filled |
| High or low | resting → swept → broken. A first touch that closes exactly on the level is tested |
| Open | untested → crossed |
| First-presented FVG | fresh → touched → inverted, when a candle closes through its far side |

A used level fades. Only levels within 2 × the daily ATR of price are drawn, and the panel says how many are hidden. It
also lists the three nearest levels above and below, and how often such levels were reached on the bars loaded. That is
this chart's past, not a forecast.

## How it decides

- Levels and states are set on closed candles only.
- The day, week, month, 4-hour and daily ATR values come from the last finished candle (`[1]` with `lookahead_on`).
- On the live candle it redraws the labels, the panels, the countdown, the macro shade and the coloured candles. One alert
  can fire there: **Macro window opening**, which reads only the clock.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Timezone (IANA) | America/New_York | Every time is read in it |
| Day-close time (HH:MM) | 17:00 | The NDOG's first end |
| Day-open time (HH:MM) | 18:00 | The NDOG's second end. For stocks in regular hours: 16:00 and 09:30 |
| NDOG — days back | 3 | How many stay |
| NWOG — keep the last N | 5 | How many stay |
| Session boxes: Asia · London · New York AM · New York PM | on | The four killzones |
| Session high / low lines | on | The lines each killzone leaves |
| Proximity filter: draw only levels within N × daily ATR of price | on | Off draws them all |
| N × daily ATR | 2.0 | The filter's distance |
| Killzone candles | on | Colours the candles. Off shows the chart's own |
| Labels | Short | Full, Short or Off |
| Theme | Aurora Neon | Also Royal Gold and Colorblind-safe |
| Narrative depth | Off | The Co-Pilot box |
| alert() payload as JSON (webhooks) | on | Off sends plain text |
| Alert when price comes within N × daily ATR of a live level (0 = off) | 0.15 | The near-level alert |

The script has 60 settings in all.

## Alerts

NDOG formed · NWOG formed · Price entered a gap · Gap CE touched · PDH swept · PDL swept · PWH swept · PWL swept ·
First-presented FVG formed · First-presented FVG touched · First-presented FVG inverted · Macro window opening · Midnight
open crossed · Price near a level · Session high / low swept

Choose **Once per bar close** for these. One alert on **Any alert() function call** sends eight events as JSON: `NDOG`,
`NWOG`, `GAP_ENTERED`, `SWEEP`, `FPFVG_FORMED`, `FPFVG_INVERTED`, `MACRO_OPEN` and `NEAR_LEVEL`.

```json
{"src":"ICTLevelsDesk","symbol":"XAUUSD","tf":"5","event":"SWEEP","what":"PDH","price":3712.645,"nearestAbove":"…","nearestBelow":"…","macro":"…"}
```

It tells you what happened. It is no order, and no receiver can trade from it as it stands.

## Install

1. Copy [`ict-levels-desk-mit.pine`](ict-levels-desk-mit.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**. The sessions need an intraday chart.

## What it leaves out on purpose

No bias, no entry, stop or target, and no win rate. It is a complete desk of
[Pine Pro Library, $49 once](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ict-levels-desk_library#sample-ict),
free here under MIT, so the library adds nothing to this one.

Not affiliated with ICT (The Inner Circle Trader).

---

MIT © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.) · [All indicators](../README.md) · Not financial advice
