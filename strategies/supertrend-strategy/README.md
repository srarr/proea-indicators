# Supertrend Strategy (Pine Script v6)

A free Supertrend strategy for TradingView, MIT. It is a real `strategy()`, not an indicator, so you can backtest it: it
has entries, exits, costs, a stop, position sizing and webhook alerts. It is long while the Supertrend(10, 3) points up,
price is above its 200-bar average and ADX(14) is at least 20, short on the mirror, and gets out when the Supertrend
flips.

It is a textbook baseline to beat, not a recommendation; a backtest is the past on the bars loaded, not a forecast.

- File: [`supertrend-strategy.pine`](supertrend-strategy.pine), compiled on TradingView in CI with
  0 errors and 0 warnings
- Decisions on closed bars (`barstate.isconfirmed`), orders filled at the next bar's open: a Supertrend that flips inside
  a bar and flips back before the close changes nothing
- No other timeframe or symbol is read; every `ta.*` call runs on every bar
- A switch for each filter, and a table on the chart that counts what each filter stops
- The same rules run on ProEA's engine, from the JSON below
- JSON or text alerts for TradersPost, PickMyTrade, PineConnector and your own endpoint

The five classic baselines: [Donchian Breakout](../donchian-breakout/README.md) ·
[RSI(2) Pullback](../rsi2-pullback/README.md) ·
[Bollinger Reversion](../bollinger-reversion/README.md) ·
[EMA Trend](../ema-trend/README.md) ·
**Supertrend Strategy**

## Add it to TradingView

1. Copy [`supertrend-strategy.pine`](supertrend-strategy.pine) (on GitHub: **Copy raw file**).
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Strategy**.
   Select everything, paste, **Save** and **Add to chart**.
3. Open the **Strategy Tester** for the trades, and read the veto table in the chart's corner.

## The rules

Each role asks one question of the closed bar. A long needs every switched-on role to say long; a short needs every
one to say short.

| Role (switch) | The question | Long | Short |
|---|---|---|---|
| Direction | Which way does the Supertrend point? | Supertrend(10, 3) up | Supertrend(10, 3) down |
| Trend filter | Is price on the side of its long average? | close above SMA(200) | close below SMA(200) |
| Trend strength | Is there a trend at all? | ADX(14) at least 20 | ADX(14) at least 20 |

The Supertrend is a line set 3 × ATR(10) from the middle of the candle. It only moves in the trend's direction, and it
flips to the other side of price when a candle closes through it.

Around the roles, the parts no switch touches:

| Part | Rule |
|---|---|
| Exit | Long: the Supertrend flips down on a closed bar. Short: it flips up. |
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
    {"left": {"ind": "supertrend", "period": 10, "mult": 3, "line": "direction"}, "op": ">", "right": 0},
    {"left": {"price": "close"}, "op": ">", "right": {"ind": "sma", "period": 200}},
    {"left": {"ind": "adx", "period": 14}, "op": ">=", "right": 20}
  ]},
  "exit": { "any": [
    {"left": {"ind": "supertrend", "period": 10, "mult": 3, "line": "direction"}, "op": "crosses_below", "right": 0}
  ]},
  "short_entry": { "all": [
    {"left": {"ind": "supertrend", "period": 10, "mult": 3, "line": "direction"}, "op": "<", "right": 0},
    {"left": {"price": "close"}, "op": "<", "right": {"ind": "sma", "period": 200}},
    {"left": {"ind": "adx", "period": 14}, "op": ">=", "right": 20}
  ]},
  "short_exit": { "any": [
    {"left": {"ind": "supertrend", "period": 10, "mult": 3, "line": "direction"}, "op": "crosses_above", "right": 0}
  ]},
  "stop": {"atr": 2},
  "atr_period": 14,
  "position_size": {"risk_percent": 1},
  "fee_percent": 0.1,
  "slippage_percent": 0.05
}
```

**The sign is the other way round in Pine.** TradingView's `ta.supertrend` gives direction −1 while it points up;
ProEA's engine gives +1. So `direction > 0` here is `stDir < 0` in the script, and `crosses_below 0` is the flip down.

**The entry reads which way the Supertrend points, not the flip.** A trade can start on any closed bar where all three
roles agree: on a flip, when ADX(14) climbs to 20, or on the next bar after a stop-out while the trend holds. Most flips
come while another role says no: on seeded random walks about 1 flip in 5 had a yes from both others. On the 2,000
made-up bars we test with (a random walk, not a market), an entry on the flip took 9 trades and this one 48.

## How to test it

1. **TradingView's Strategy Tester.** Add the script as above. The properties are set: 10,000 initial capital, 0.1%
   commission a fill, 2 ticks of slippage.
2. **ProEA's strategy backtester, in your browser.** [Open it with these rules loaded](https://proea.app/en/tools/strategy-backtester?preset=supertrend-strategy&utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_supertrend-strategy).
   Open your own price file (TradingView's **Export chart data**, an MT5 export, or an exchange download you make)
   and keep 30% out of sample. The file is read in your browser and isn't uploaded.
3. **Your AI agent, with ProEA's free MCP server.** Connect `https://proea.app/api/mcp` (no key; 10 calls in 24 hours
   for one network; [how to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_supertrend-strategy_mcp)).
   Call `backtest_strategy` with the JSON above, your bars, `out_of_sample_percent: 30` and `remove_each: true`. The
   answer runs the rules again without each entry condition, from the same first bar, after fees, and gives each
   run's trades, unique vetoes and out-of-sample numbers.

Attach your price file as CSV, then paste this to your AI:

```text
Backtest the Supertrend Strategy rules (the JSON I paste below) on my attached price file with backtest_strategy,
out_of_sample_percent 30 and remove_each true. For each filter removed, tell me the trades, the change against the
full rules, the unique vetoes, and the in-sample and out-of-sample numbers. Say plainly which filter changed no
trade. State the bars, the date range, the fees and the slippage you used.
```

## Read the veto table

For each switched-on role and each side, on every tested closed bar, whatever the position:

> **Unique veto:** every *other* switched-on role says yes for that side, and this role alone says no.

The table sums long and short for each role. The tested bars start on the first closed bar where every switched-on role,
the stop's ATR, and the Supertrend's direction on that bar and the bar before all have a value: the 200th bar with the
defaults, for the SMA(200). The table prints the date of the first tested bar.

| Column | What it says |
|---|---|
| True, long / True, short | The share of tested bars on which the role said yes for that side |
| Unique vetoes | The bars on which this role alone blocked an entry signal |
| All switched-on roles | The bars on which every switched-on role said yes: the entry signals |

- **0 unique vetoes:** switching that role off adds no entry signal on these bars, so the trades don't change.
- **Many unique vetoes:** the role cuts signals the rest would have taken. Whether those were worth cutting is what
  the run without it tells you.
- **Direction and Trend filter show the same number when Side is Both.** Each time they point opposite ways while ADX
  says yes, one blocks the long and the other blocks the short. (A close exactly on the average is the one exception.)
  Set Side to Long or Short to see what each one blocks on its own.
- **Switching Direction off keeps the exit.** A trade still gets out on the Supertrend's flip. One opened against the
  Supertrend stays open until the Supertrend turns its way and flips back, unless the stop or a reversal comes first.

This is the same count, by the same definition, as the `unique_vetoes` that ProEA's engine reports for each removed
condition. One difference: in TradingView, switching a role off can move the first tested bar earlier (that role no
longer has to warm up), while the engine's test keeps the full rules' first bar for every run.

## Where TradingView and the engine differ

The rules are the same. The Supertrend is TradingView's own `ta.supertrend`; ADX(14) and ATR(14) are written out in the
script with the engine's own math and seeds (TA-Lib's), so they give the same values from their first one. We checked the
rules in code, not on a live chart: a line-by-line copy of the script's logic and the engine gave the same first tested
bar, the same vetoes and the same trades on 300 random walks and on weekly bars of six exchange rates from the Federal
Reserve's H.10 release, with the engine's fills in both. What can differ:

- **The Supertrend's first bars:** `ta.supertrend` starts its ATR one bar earlier than the engine and points down until
  its first flip. In our code check the two pointed the same way on all of 1.6 million random-walk bars from the 200th
  bar on. With Trend filter off the script starts testing sooner, and inside the first 100 bars they can still disagree.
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

## What it leaves out

- **The Supertrend line as a resting stop.** The flip is read when the bar closes, so price can trade through the line
  inside a bar. The only stop resting in the market is the 2 × ATR(14) one.
- **A pause after a stop.** A trade stopped out can start again on the next closed bar while all three roles agree; there
  is no cool-down.
- **A trailing stop or a target.** The flip and the fixed stop are the only ways out.
- **Time and news.** No session filter, no news filter, no day-of-week rule.
- **More than one position.** One trade at a time, on one symbol.
- **An edge.** Nothing here says these rules make money on your market. That is what the tests above are for.

## Free, Library or Suite

The next question after a run is whether the version that survives beats chance out of sample, after costs. That is
what the paid tools do:

| | What you get | Price |
|---|---|---|
| Free, here | This strategy, the four other classics, Bot Stack and the indicators in this repo, with their Pine v6 source | $0 (MIT and MPL-2.0) |
| [Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_supertrend-strategy_library) | 19 desks with their full Pine v6 source, among them 11 strategy twins of ICT, SMC and price-action desks | $49 once |
| [Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_supertrend-strategy_suite#suite) | Pine Evolution Lab (tries many variants of a strategy against a random-entry baseline and keeps a record of the ones that failed) and Pine Quant Studio (runs the one you keep out of sample once, with costs and Monte Carlo; inside Pine Complete Bundle), plus Pine Pro Library and more | $149 once |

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
free [webhook JSON checker](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=classics_supertrend-strategy_webhook)
before real money follows it.

## License

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). The header of
[`supertrend-strategy.pine`](supertrend-strategy.pine) carries it. Trading involves substantial risk of loss; this is an
engineering tool, not financial advice.

[← ProEA Indicators: every free script in this repo](https://github.com/srarr/proea-indicators)

If this helped, star the repo so other traders can find it.
