# EMA Trend: a free moving-average trend strategy for TradingView, with a switch per filter

A free TradingView strategy (Pine Script v6, MIT) that is long while the EMA(20) is above the EMA(50) and short
while it is below, only when ADX(14) is at least 25, and gets out when the EMA(20) crosses back through the EMA(50).

It is a textbook baseline to beat, not a recommendation; a backtest is the past on the bars loaded, not a forecast.

- File: [`ema-trend.pine`](ema-trend.pine), compiled on TradingView in CI with 0 errors and
  0 warnings
- Decisions on closed bars (`barstate.isconfirmed`), orders filled at the next bar's open
- No other timeframe or symbol is read; every `ta.*` call runs on every bar
- A switch for each filter, and a table on the chart that counts what each filter stops
- The same rules run on ProEA's engine, from the JSON below
- JSON or text alerts for TradersPost, PickMyTrade, PineConnector and your own endpoint

The five classic baselines: [Donchian Breakout](../donchian-breakout/README.md) ·
[RSI(2) Pullback](../rsi2-pullback/README.md) ·
[Bollinger Reversion](../bollinger-reversion/README.md) ·
**EMA Trend** ·
[Supertrend Strategy](../supertrend-strategy/README.md)

## Add it to TradingView

1. Copy [`ema-trend.pine`](ema-trend.pine) (on GitHub: **Copy raw file**).
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Strategy**.
   Select everything, paste, **Save** and **Add to chart**.
3. Open the **Strategy Tester** for the trades, and read the veto table in the chart's corner.

## The rules

Each role asks one question of the closed bar. A long needs every switched-on role to say long; a short needs every
one to say short.

| Role (switch) | The question | Long | Short |
|---|---|---|---|
| Direction | Which side of the slow average is the fast one? | EMA(20) above EMA(50) | EMA(20) below EMA(50) |
| Trend strength | Is there a trend worth trading? | ADX(14) at least 25 | ADX(14) at least 25 |

Around the roles, the parts no switch touches:

| Part | Rule |
|---|---|
| Exit | Long: the EMA(20) crosses below the EMA(50). Short: the EMA(20) crosses above the EMA(50). |
| Stop | 2 × ATR(14) from the fill. |
| Size | 1% of equity at risk to the stop, capped so the position is never worth more than the account. **On futures, raise Initial capital first** (the strategy's settings, Properties). At 10,000 the cap is under one contract, for example 0.25 MNQ at 20,000, and TradingView doesn't fill less than one: the veto table counts signals, but there are no trades and no alerts, even with a fixed alert quantity. The capital must cover price × point value of one contract, and 1% of it must cover one contract's stop. |
| Reversal | With Side set to Both, a short signal while long closes the long and opens the short at the next open (and the other way round). The reversal is tested before the exit. |
| Costs | 0.1% commission a fill on both. Slippage: 0.05% of price in the engine, 2 ticks in the script. |

## The same rules as JSON

These are the script's defaults, written as ProEA's strategy JSON. The engine runs exactly this:

```json
{
  "side": "both",
  "entry": { "all": [
    {"left": {"ind": "ema", "period": 20}, "op": ">", "right": {"ind": "ema", "period": 50}},
    {"left": {"ind": "adx", "period": 14}, "op": ">=", "right": 25}
  ]},
  "exit": { "any": [
    {"left": {"ind": "ema", "period": 20}, "op": "crosses_below", "right": {"ind": "ema", "period": 50}}
  ]},
  "short_entry": { "all": [
    {"left": {"ind": "ema", "period": 20}, "op": "<", "right": {"ind": "ema", "period": 50}},
    {"left": {"ind": "adx", "period": 14}, "op": ">=", "right": 25}
  ]},
  "short_exit": { "any": [
    {"left": {"ind": "ema", "period": 20}, "op": "crosses_above", "right": {"ind": "ema", "period": 50}}
  ]},
  "stop": {"atr": 2},
  "atr_period": 14,
  "position_size": {"risk_percent": 1},
  "fee_percent": 0.1,
  "slippage_percent": 0.05
}
```

The exit's cross is tested as the engine tests it: on this bar the EMA(20) is past the EMA(50), and on the bar
before it was not (above: fast > slow and the fast before ≤ the slow before; below: the mirror). The entry reads a state,
not a cross, so a trade can start on any closed bar where the EMAs are in order and ADX(14) is at least 25: the first
such bar after a cross, or the next one after a stop-out while the trend holds.

## How to test it

1. **TradingView's Strategy Tester.** Add the script as above. The properties are set: 10,000 initial capital, 0.1%
   commission a fill, 2 ticks of slippage.
2. **ProEA's strategy backtester, in your browser.** [Open it with these rules loaded](https://proea.app/en/tools/strategy-backtester?preset=ema-trend&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_ema-trend).
   Open your own price file (TradingView's **Export chart data**, an MT5 export, or an exchange download you make)
   and keep 30% out of sample. The file is read in your browser and isn't uploaded.
3. **Your AI agent, with ProEA's free MCP server.** Connect `https://proea.app/api/mcp` (no key; 10 calls in 24 hours
   for one network; [how to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_ema-trend_mcp)).
   Call `backtest_strategy` with the JSON above, your bars, `out_of_sample_percent: 30` and `remove_each: true`. The
   answer runs the rules again without each entry condition, from the same first bar, after fees, and gives each
   run's trades, unique vetoes and out-of-sample numbers.

Attach your price file as CSV, then paste this to your AI:

```text
Backtest the EMA Trend rules (the JSON I paste below) on my attached price file with backtest_strategy,
out_of_sample_percent 30 and remove_each true. For each filter removed, tell me the trades, the change against the
full rules, the unique vetoes, and the in-sample and out-of-sample numbers. Say plainly which filter changed no
trade. State the bars, the date range, the fees and the slippage you used.
```

## Read the veto table

For each switched-on role and each side, on every tested closed bar, whatever the position:

> **Unique veto:** every *other* switched-on role says yes for that side, and this role alone says no.

The table sums long and short for each role. The tested bars start on the first closed bar where both EMAs (on that
bar and the bar before, which the exit's cross reads), every switched-on role and the stop's ATR have a value: the
51st bar with the defaults, for the EMA(50) one bar back. The table prints the date of the first tested bar.

| Column | What it says |
|---|---|
| True, long / True, short | The share of tested bars on which the role said yes for that side |
| Unique vetoes | The bars on which this role alone blocked an entry signal |
| All switched-on roles | The bars on which every switched-on role said yes: the entry signals |

- **0 unique vetoes:** switching that role off adds no entry signal on these bars, so the trades don't change.
- **Many unique vetoes:** the role cuts signals the rest would have taken. Whether those were worth cutting is what
  the run without it tells you.
- **Direction is the only role that picks the side.** ADX(14) says the same for long and short. With Direction off
  and Side on Both, long and short fire on the same bars, and the strategy reverses at every open while ADX holds.
  Read that run, here or in remove_each, as "no side rule", not as what Direction is worth. Set Side to Long or Short
  to see ADX alone.

This is the same count, by the same definition, as the `unique_vetoes` that ProEA's engine reports for each removed
condition. One difference: in TradingView, switching a role off can move the first tested bar earlier (that role no
longer has to warm up), while the engine's test keeps the full rules' first bar for every run.

## Where TradingView and the engine differ

The rules are the same. Both EMAs, ADX(14) and ATR(14) are written out in the script with the engine's own math and
seeds (TA-Lib's: an EMA starts from the simple average of its first closes), so the same bars give the same values
from their first one. The fills are not quite the same:

- **Slippage:** the engine moves each market fill by 0.05% of price; the script by 2 ticks. To bring them close, set
  the ticks to about 0.0005 × price ÷ the symbol's tick size.
- **Size:** TradingView sizes on the signal bar's close and its equity (open profit or loss included); the engine
  sizes on the fill at the next open, from the account's cash, and leaves room for the entry fee.
- **Stop distance:** TradingView rounds it to whole ticks; the engine uses it as computed.
- **Stop fills inside a bar:** the engine checks the stop from each bar's open: a bar that opens past the stop fills
  at that open, any other bar that reaches it fills at the stop. TradingView's broker emulator walks its own path
  inside the bar and adds its slippage in ticks, so on gap bars and wide bars the stop's fill price can differ.
  Compare the two trade lists on those bars.
- **The last bar:** the engine closes a position still open on the last bar at its close; TradingView leaves it open.
- **Margin:** `margin_long` and `margin_short` are 0, so TradingView simulates no margin calls, as the engine doesn't.
- **Point value:** the engine has none, so on a futures chart its units are the script's contracts × the point value.
  TradingView then rounds down to whole contracts, and the engine doesn't, so futures sizes differ.
- **Data:** export the bars from the same chart you test on, so both start on the same first bar. Your file and the
  chart can still differ in session, adjustments and history.
- **Side:** the JSON trades both sides. Set Side to Both to compare.
- **The first trade:** the strategy backtester's plain run can read the entry on the first bar the EMA(50) has a
  value (the 50th). The script starts on the 51st, because the exit's cross reads the EMA(50) one bar back. When the
  EMAs are already in order there with ADX(14) at least 25, the backtester's first trade starts one bar earlier.
  The remove_each test starts on the 51st, like the script.

## What it leaves out

- **A pause after a stop.** A trade stopped out can start again on the next closed bar while the EMAs stay in order
  and ADX(14) stays at least 25; there is no cool-down.
- **A trailing stop or a target.** The opposite cross and the fixed stop are the only ways out.
- **Time and news.** No session filter, no news filter, no day-of-week rule.
- **More than one position.** One trade at a time, on one symbol.
- **An edge.** Nothing here says these rules make money on your market. That is what the tests above are for.

## Free, Library or Suite

The next question after a run is whether the version that survives beats chance out of sample, after costs. That is
what the paid tools do:

| | What you get | Price |
|---|---|---|
| Free, here | This strategy, the four other classics, Bot Stack and the indicators in this repo, with their Pine v6 source | $0 (MIT and MPL-2.0) |
| [Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_ema-trend_library) | 19 desks with their full Pine v6 source, among them 11 strategy twins of ICT, SMC and price-action desks | $49 once |
| [Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_ema-trend_suite#suite) | Pine Evolution Lab (tries many variants of a strategy against a random-entry baseline and keeps a record of the ones that failed) and Pine Quant Studio (runs the one you keep out of sample once, with costs and Monte Carlo; inside Pine Complete Bundle), plus Pine Pro Library and more | $149 once |

## Alerts for your bot

Pick the receiver in **Webhook alerts**, then create the alert with this strategy as the condition, **Order fills
only**, your receiver's webhook URL, and this as the whole message:

<!-- Written with HTML entities so GitHub Pages (Liquid) keeps the double braces; GitHub shows them as typed. -->
<pre>&#123;&#123;strategy.order.alert_message&#125;&#125;</pre>

| Receiver | Entry | Exit |
|---|---|---|
| TradersPost | `buy` or `sell` with sentiment `bullish` or `bearish`, quantity, price and `stopLoss.stopPrice` | the opposite action with sentiment `flat`: closes, opens nothing |
| PickMyTrade | `"data": "buy"` or `"sell"`, quantity, `sl` (a price), its own `token`, `account_id` if you set one | `"data": "close"` |
| PineConnector | `LicenseID,buy,SYMBOL,vol_lots=…,sl_price=…` as text (`secret=` added if you set one) | `closelong` or `closeshort` |
| Custom JSON | your token, ticker, timeframe, action, sentiment, quantity, close and stop | action with sentiment `flat`, and `close` on a rule exit (a stop's exit carries no price: it is set when the trade opens) |

Exits only close: they never open the other side. A reversal sends the close and the new entry as two alerts. The
alert's stop price is set from the signal bar's close (the fill isn't known yet); the strategy's own stop is set from
the fill. **Alert quantity** sends a fixed number by default: set it before you go live. Check any message with the
free [webhook JSON checker](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_ema-trend_webhook)
before real money follows it.

## License

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). The header of [`ema-trend.pine`](ema-trend.pine) carries it. Trading
involves substantial risk of loss; this is an engineering tool, not financial advice.

[← ProEA Indicators: every free script in this repo](https://github.com/srarr/proea-indicators)

If this helped, star the repo so other traders can find it.
