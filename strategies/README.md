# Free MIT TradingView strategies: Bot Stack, a closed-bar webhook template and five classic baselines

Seven Pine Script v6 strategies under MIT. Each one decides on closed bars (`barstate.isconfirmed`), fills at the next
bar's open (`calc_on_every_tick = false`, `process_orders_on_close = false`), reads no other timeframe, and is compiled
on TradingView in CI with 0 errors and 0 warnings. A backtest is the past on the bars loaded, not a forecast.

## The strategies

| Strategy | Entry, long (short is the mirror) | Exit | Test the same rules |
|---|---|---|---|
| [Bot Stack](bot-stack/README.md) | Every switched-on role agrees: close above McGinley Dynamic(14), ADX(14) at least 25, Supertrend up, RSI(14) above 50, Bollinger width above its 20-bar average | 1.5 × ATR(14) stop, or a close below the 20 bars before | [Bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_index) |
| [Donchian Breakout](donchian-breakout/README.md) | A close above the 20-bar channel while above the 200-bar average, with ADX(14) at least 20. Turtle-style, not the original Turtle rules | 2 × ATR(14) stop, or a close through the 10-bar channel | [Preset](https://proea.app/en/tools/strategy-backtester?preset=donchian-breakout&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_index) |
| [RSI(2) Pullback](rsi2-pullback/README.md) | RSI(2) under 10 while the close is above the 200-bar average (shorts: over 90 below it) | 2 × ATR(14) stop, or RSI(2) back over 70 (shorts: under 30) | [Preset](https://proea.app/en/tools/strategy-backtester?preset=rsi2-pullback&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_index) |
| [Bollinger Reversion](bollinger-reversion/README.md) | A close crossing below the lower 20-bar, 2-deviation band while ADX(14) is under 20 | 2 × ATR(14) stop, or a cross of the middle band | [Preset](https://proea.app/en/tools/strategy-backtester?preset=bollinger-reversion&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_index) |
| [EMA Trend](ema-trend/README.md) | EMA(20) above EMA(50) (below for shorts) with ADX(14) at least 25 | 2 × ATR(14) stop, or the EMAs crossing back | [Preset](https://proea.app/en/tools/strategy-backtester?preset=ema-trend&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_index) |
| [Supertrend Strategy](supertrend-strategy/README.md) | Supertrend(10, 3) up while the close is above the 200-bar average, with ADX(14) at least 20 | 2 × ATR(14) stop, or the Supertrend flipping | [Preset](https://proea.app/en/tools/strategy-backtester?preset=supertrend-strategy&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_index) |
| [Closed-bar webhook template](closed-bar-webhook-strategy-mit.pine) | A wick below the lowest low of the 20 bars before and a close back above it | A stop at the candle's low or 1.5 × ATR(14) below the close, whichever is farther, or a 2R target | |

Bot Stack and the five classics are built the same way: one switch per role, a table that counts each role's unique
vetoes (the bars where it alone blocked an entry), 1% risk sized with the symbol's point value, and webhook alerts.
Each README gives the rules as ProEA strategy JSON, so the browser page and the free MCP server's `backtest_strategy`
run them too. The five classics are textbook baselines to beat, not recommendations.

## Webhook alerts

Every strategy here builds its own message for **TradersPost**, **PickMyTrade**, **PineConnector** or your own
endpoint. Pick the receiver in the strategy's settings, then create the alert with the strategy as the condition,
**Order fills only**, your receiver's webhook URL, and this as the whole message:

<pre>&#123;&#123;strategy.order.alert_message&#125;&#125;</pre>

TradingView replaces it with the message each order carries and sends it as `application/json` when it is valid JSON.
An exit closes its position and opens nothing: PineConnector gets `closelong` or `closeshort`, PickMyTrade
`"data": "close"`, and TradersPost the opposite action with sentiment `flat`.

Before real money follows an alert:

1. Paste the message into the free [webhook JSON checker](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_checklist), so <code>&#123;&#123;strategy.order.alert_message&#125;&#125;</code> doesn't arrive as `text/plain`.
2. Set the alert quantity. It sends a fixed number by default.
3. Read the [buyer's guide to webhook strategy source](https://proea.app/en/blog/buy-tradingview-webhook-pine-script-strategy-source-code?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_buyer-guide) if you're comparing paid options.

TradersPost code PROEA: 20% off. TradersPost's affiliate page says the discount lasts for the life of the subscription; its FAQ says promotional discounts typically last 12 months. It is an affiliate code: TradersPost pays ProEA a share. [Cost calculator](https://proea.app/en/tools/traderspost-cost-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_traderspost).

## More strategy source

[Pine Pro Library, $49 once](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_library#own): 19 desks with their full Pine v6 source, 11 of them with closed-bar strategy twins. [Complete Suite, $149 once](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_suite#suite): Pine Pro Library plus 12 tools with their source, among them Pine Evolution Lab, which tries many variants of a strategy and keeps a record of the ones that failed.

---

MIT © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.) · [All scripts](../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators). Trading involves substantial risk of loss; these are engineering tools, not financial advice.
