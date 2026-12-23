# Value Envelope: volume profile bands for TradingView, POC and 70% value area on every bar (free, MIT)

Bands made from a market profile instead of an average. On every bar the script builds a profile of the last 200 bars
and draws its busiest price (the POC) and the band that holds 70% of the volume (the value area). It marks where price
is pushed back at the edge of that band, and where it stays outside.

One file: [`value-envelope-mit.pine`](value-envelope-mit.pine). Context, not signals.

## What it draws

In the order the code applies it:

- **The rows:** price is cut into rows of 0.15 × ATR(50), rounded to the symbol's tick. In Rolling mode the
  height is set again every 1,500 bars, in Anchored mode with each new period. In between it stays fixed.
- **The profile:** each bar's volume is spread over the rows between its high and its low, in proportion to how much of
  each row it covers. In **Rolling** mode the bar that leaves the window is taken out again. In **Anchored** mode the
  profile starts over with each new day, week or month.
- **No volume on the feed?** Then every bar weighs the same: a time profile (TPO) instead of a volume profile.
- **The POC:** the middle of the row with the most volume. On a tie, the row nearest to the middle of the profile. The
  line turns bull or bear when the POC has moved, over 10 bars, by more than a quarter of the ATR and more than half a row.
- **The value area (VAH and VAL):** from the POC outward, two rows at a time, always the side with more volume and the
  upper side on a tie, until 70% is covered.
- **The wider band and the full range:** the same count at 90%, and the profile's own high and low. The **Pro** view adds
  the band, the **Full** view adds both.

## The marks

| Mark | The rule, on a closed candle |
|---|---|
| Triangle, rejection | The high is above the VAH and the close is at or below it, and the candle before did not go above its own VAH. The mirror at the VAL. Only while no acceptance holds |
| `ACC`, accepted outside value | The third close in a row above the VAH, or below the VAL |
| `80%`, back inside | After an acceptance, the second close in a row inside the value area. The old rule of thumb says that price then tends to cross to the other side. It is a rule of thumb, not something we measured |

An acceptance holds until that return, or until price is accepted on the other side. In Anchored mode it also ends with the
period.

The dashboard says where the close stands, the POC, the value area, its width in ATR, the profile's shape and the last
mark. The width reads **TIGHT** when it is among the narrowest 20% of its last 100 values. The **Co-Pilot** box says the
same in sentences. It adds no signal.

## How it decides

- Marks and alerts wait for the close (`barstate.isconfirmed`), so a mark never comes and goes inside a candle.
- The lines are live on purpose: they count the forming candle's volume, so on the last bar they can still move until it
  closes.
- No other timeframe or symbol is read, and nothing looks ahead.
- In Rolling mode the first bands appear once the chart has 200 bars before them. In Anchored mode a new profile needs 10
  bars.
- An anchor that isn't longer than the chart's own timeframe falls back to Rolling, and the dashboard says so.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Profile mode | Rolling | Rolling, or Anchored to a period |
| Rolling window (bars) | 200 | The bars in the profile |
| Anchor period | D | Where an anchored profile starts over |
| Value Area % | 70 | The share of the volume inside the band |
| Extended band % | 90 | The wider band, always at least 5 points more than the value area |
| Row height (× ATR) | 0.15 | Finer or coarser rows |
| Weighting | Auto | Volume, Time (TPO), or volume where the feed has it |
| Acceptance = N closes outside value | 3 | Closes in a row for `ACC` |
| 80% rule = N closes back inside | 2 | Closes in a row for `80%` |
| POC migration lookback (bars) | 10 | How far back the POC is compared |
| Compressed = width rank below % | 20 | When the width reads TIGHT |
| View preset | Clean | Minimal, Clean, Pro or Full |
| Theme | Aurora Neon | Also Royal Gold and Colorblind-safe |
| Narrative depth | Standard | The Co-Pilot box: Off, Brief, Standard or Detailed |

The script has 28 settings in all. The rest are the marks' switch, looks, positions and sizes.

## Alerts

Rejection at VAH · Rejection at VAL · Accepted above value · Accepted below value · 80% rule · rotation up · 80% rule ·
rotation down · POC cross up · POC cross down · Value compressed

All nine fire on a closed candle. One alert on **Any alert() function call** sends the first six as plain text, with the
symbol, the timeframe and one sentence. It is not JSON and it is no order.

## Install

1. Copy [`value-envelope-mit.pine`](value-envelope-mit.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**.

## What it leaves out on purpose

No entry, stop, target or size, and no win rate. This repository holds no test of these marks. It is a complete desk of
[Pine Pro Library, $49 once](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=value-envelope_library#sample),
free here under MIT, so the library adds nothing to this one.

---

MIT © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.) · [All indicators](../README.md) · Not financial advice
