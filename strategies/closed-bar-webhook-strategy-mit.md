# Closed-bar webhook strategy template for TradingView (free Pine Script v6, MIT)

A small strategy to put your own rules in. It decides on closed bars, fills at the next bar's open, and builds the alert
message for TradersPost, PickMyTrade, PineConnector or your own endpoint. The rule inside is an example, not a
recommendation.

One file: [`closed-bar-webhook-strategy-mit.pine`](closed-bar-webhook-strategy-mit.pine).

## The example rule

On each closed bar, and only while no position is open:

| Part | Long | Short |
|---|---|---|
| Entry | The low is below the lowest low of the 20 bars before, and the close is back above it | The high is above the highest high of the 20 bars before, and the close is back below it |
| Stop | The bar's low, or 1.5 × ATR(14) below the close, whichever is farther | The bar's high, or 1.5 × ATR(14) above the close, whichever is farther |
| Target | 2 × the distance from the close to the stop | The mirror |

- Strict comparisons: a close exactly on the level is no entry.
- A bar that does both goes long. **Long signals only** switches the shorts off.
- The stop is never closer than five ticks.
- The stop and the target are measured from the signal bar's close. The order fills at the next open, so after a gap the
  real distance differs.
- Nothing else closes a trade: no exit signal, no time stop, no reversal. One position at a time.

It reads no other timeframe or symbol.

## Before you read a backtest

- **It has no costs.** The template sets no commission and no slippage. Set your own under **Properties**.
- **Its size is 1% of the equity as position value, not 1% at risk.** With the default 100,000 that is 1,000 in each trade.
  One futures contract is worth far more, so on a futures chart there are no trades and no alerts until you set **Order
  size** to 1 contract and **Initial capital** above that contract's full value (price × point value).
- **The alert has its own size.** **Alert quantity / lots** is what your receiver gets, whatever the tester trades.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Swing pool lookback (bars) | 20 | The bars before the signal bar |
| ATR length | 14 | |
| Stop multiplier (× ATR) | 1.5 | |
| Reward-to-Risk target (R) | 2.0 | |
| Long signals only | off | |
| Webhook receiver | TradersPost | TradersPost, Custom JSON, PickMyTrade or PineConnector |
| Symbol override (blank = syminfo.ticker) | blank | PineConnector needs your broker's exact symbol, PickMyTrade the Tradovate symbol: NQ, not NQ1! |
| Alert quantity / lots | 1.0 | The size in the message |
| PineConnector License ID | LICENSE_ID | |
| PineConnector secret= key (blank = Signal Authentication off) | blank | |
| PickMyTrade token | REPLACE_WITH_TOKEN | |
| PickMyTrade account_id (blank = your default account) | blank | |
| Custom endpoint token | REPLACE_WITH_TOKEN | |

Your token stands in the script's settings and in every alert. Don't share a chart, a screenshot or an issue that shows it.

## The alert

Create the alert with this strategy as the condition, **Order fills only**, your receiver's webhook URL, and this as the
whole message:

<!-- Written with HTML entities so GitHub Pages (Liquid) keeps the double braces; GitHub shows them as typed. -->
<pre>&#123;&#123;strategy.order.alert_message&#125;&#125;</pre>

What a long on a 60-minute AAPL chart sends, with the default settings. XXX stands for your own token or License ID:

| Receiver | Entry | Exit |
|---|---|---|
| TradersPost | `{"ticker":"AAPL","action":"buy","sentiment":"bullish","quantity":1,"price":187.25,"stopLoss":{"type":"stop","stopPrice":185.05},"takeProfit":{"limitPrice":191.65}}` | `{"ticker":"AAPL","action":"sell","sentiment":"flat"}` |
| PickMyTrade | `{"symbol":"AAPL","data":"buy","quantity":1,"sl":185.05,"tp":191.65,"token":"XXX"}` | `{"symbol":"AAPL","data":"close","token":"XXX"}` |
| PineConnector | `XXX,buy,AAPL,vol_lots=1,sl_price=185.05,tp_price=191.65` | `XXX,closelong,AAPL` |
| Custom JSON | `{"token":"XXX","ticker":"AAPL","tf":"60","action":"buy","sentiment":"bullish","qty":1,"close":187.25,"stop":185.05,"target":191.65}` | `{"token":"XXX","ticker":"AAPL","tf":"60","action":"sell","sentiment":"flat"}` |

An exit closes its position and opens nothing. The message goes out when the order fills, at the next bar's
open, so `price` and `close` are the signal bar's close and not your fill. Test it on a paper account first.

## Put your own rule in

1. Change `bullSweepClose` and `bearSweepClose`. Keep `barstate.isconfirmed` in both.
2. Keep every `ta.*` call at the top level, never inside an `if`.
3. Set your stop and target where `longStop`, `longTarget`, `shortStop` and `shortTarget` are set. The messages read them.

[Bot Stack](bot-stack/README.md) and the five classics have what this template leaves out: a switch for each filter, a
count of what each one stops, and 1% risk sizing. [All the strategies](README.md).

## Install

1. Copy [`closed-bar-webhook-strategy-mit.pine`](closed-bar-webhook-strategy-mit.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Strategy**.
   Select all, paste.
3. **Save**, then **Add to chart**.

---

MIT © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.) · [All scripts](../README.md). Trading involves substantial risk of loss.
This is an engineering tool, not financial advice.
