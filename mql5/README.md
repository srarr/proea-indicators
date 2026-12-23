# SafePreTradeCheck.mqh: a pre-trade check for MetaTrader 5 (free MQL5, MIT)

Four questions before your Expert Advisor sends an order: is this a new bar, is the spread small enough, is the size one
the broker takes, and is there margin for it? It answers yes or no, and with the size. It sends no order.

One file: [`SafePreTradeCheck.mqh`](SafePreTradeCheck.mqh). It includes nothing else.

## The functions

| Function | Says yes when |
|---|---|
| `ProEA_IsNewBar(symbol, tf, lastBarTime)` | A new bar has opened since the last call. The first call only takes the time and says no, so an EA that is attached in the middle of a bar waits for the next one |
| `ProEA_IsSpreadAcceptable(symbol, maxSpreadPoints)` | The spread, in points, is at or under your limit. A limit of 0 or less, or a symbol without data, says no |
| `ProEA_NormalizeLots(symbol, rawLots)` | It gives back the size, rounded down to the broker's step and cut at its maximum. A size under the broker's minimum gives 0, never the minimum |
| `ProEA_VolumeDigits(stepLot)` | It gives back how many decimals the broker's step has |
| `ProEA_HasFreeMargin(symbol, orderType, lots)` | The free margin is more than `OrderCalcMargin` asks. Only for `ORDER_TYPE_BUY` and `ORDER_TYPE_SELL` |
| `ProEA_SafePreTradeGate(symbol, tf, orderType, rawLots, maxSpreadPoints, lastBarTime, outLots)` | The new bar, the spread, the size and the margin all pass, asked in that order. The size to send is in `outLots`, or 0 |

## How to use it

Put the file in `MQL5/Include`. Then, in your EA:

```mql5
#include <SafePreTradeCheck.mqh>

datetime lastBar = 0;

void OnTick()
{
   double lots = 0.0;
   double wanted = 0.10;   // your own size, from your own risk
   if(!ProEA_SafePreTradeGate(_Symbol, _Period, ORDER_TYPE_BUY, wanted, 30, lastBar, lots))
      return;
   // your entry rule, then your order, with lots
}
```

30 is a spread of 30 points: 3 pips on EURUSD with five decimals.

## What to know

- **It asks once a bar.** The new-bar question comes first and uses the bar up. If the spread is too wide on that first
  tick, the answer is no until the next bar opens, even when the spread comes back a second later. To try again inside the
  bar, call `ProEA_IsNewBar` yourself and the other checks after it.
- **Keep one `lastBar` for each symbol and timeframe**, outside `OnTick`.
- **It doesn't check** the distance of your stop, the trading hours, news, open positions or your daily loss. Those stay
  yours.
- **Our build does not compile it.** The compile check in this repository is TradingView's, for Pine. The example above has
  not been compiled in MetaEditor by us. A full example EA is [an open job](../ROADMAP.md#help-wanted).

---

MIT © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.) · [All scripts](../README.md). Trading involves substantial risk of loss.
This is an engineering tool, not financial advice.
