# The plan, written before the exam

This is the plan for the study in [README.md](README.md), as it was written on 22 December 2026 before any forecast was scored on the held-back days. Below it: what was changed after that, and why.

## The plan

- **Question.** How often does price reach a target before a stop, from this minute to the end of the day, when the entry knows nothing?
- **Prices.** The last swap price of every block in three Uniswap v3 pools: ETH (Ethereum, WETH/USDC 0.05%), BTC (Arbitrum, WBTC/USDC 0.05%), ARB (Arbitrum, ARB/USDC 0.05%). 5-minute bars, UTC days.
- **Practice days.** ETH, May 2021 to December 2023. Only May 2021 to April 2022 was ever looked at.
- **Held-back days, one run with frozen settings.** ETH from January 2024, all of BTC, all of ARB.
- **Trades.** Stop 0.10, 0.20 and 0.35 of the 14-day average range. Target 1, 2 and 3 times the stop. Long and short. Entry at the close of the bar that ends at 02:00, 06:00, 10:00, 14:00, 18:00 and 21:00 UTC. A bar that touches both lines counts as the stop, in forecasts and in outcomes.
- **Forecasts.** (A) Shuffled candles: each coming bar drawn from the last 59 days, at the same clock time give or take two bars. (B) Whole past days, scaled by the 14-day range. (C) Whole past days, scaled by a forecast of how lively the rest of the day will be. (D) 1 ÷ (1 + R), no clock.
- **Score.** The Brier score over the three outcomes. 95% margins from whole weeks.
- **What counts as a pass.**
  1. The ghosts beat shuffled candles, with the margin clear of zero, in both halves of every held-back market.
  2. The average miss of each of the three odds is within 3 points in quiet, middle and busy days.
  3. If (C) doesn't beat (B) clearly, (B) ships.

## Changes before the exam

- The engine was made faster and learned the average result of a trade. The practice days gave the same forecasts.
- 53 days of the ETH download were empty although the pool had traded. They were downloaded again.
- A price of one block that jumps away and comes straight back is a swap that moved this one pool for a moment, not a market price. A price more than 2% outside the second lowest and second highest of its six neighbours is dropped. That is 593 of 4,915,095 prices in ARB, 57 of 6,433,085 in BTC, 153 in ETH. On the practice days this left the ghosts' error as it was and made shuffled candles a little better.

## Result

One run, 22 December 2026. All three passed.

| Ghosts minus shuffled candles | First half | Second half |
|---|--:|--:|
| ETH | −0.038 ± 0.011 | −0.038 ± 0.012 |
| BTC | −0.045 ± 0.012 | −0.041 ± 0.012 |
| ARB | −0.031 ± 0.008 | −0.025 ± 0.008 |

The largest miss was 2.9 points in ETH, 0.9 in BTC and 1.7 in ARB, so ETH passed only just. Against plain days (B) the ghosts were better by 0.018 ± 0.005, 0.022 ± 0.006 and 0.015 ± 0.004.

## Changes after the exam

People who tested the page found faults in reading files in UTC, in fills beyond a target, in files with missing hours and in daily bars. They were repaired. The exam was then run again and gave the same 359,640 forecasts.
