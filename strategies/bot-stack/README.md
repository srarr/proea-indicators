# Bot Stack: which filter in your trading bot does the work?

<p align="center">
  <img src="../../assets/bot-stack-roles.svg" width="100%" alt="Bot Stack's five roles (baseline, trend strength, direction, momentum, volatility), each with a switch, feeding one entry gate, then the ATR stop, risk sizing and exit channel, and the unique-veto definition">
</p>

A free TradingView strategy (Pine Script v6, MIT) built from roles, with one switch per role, and a table on the chart
that counts what each filter actually stops. Switch a role off and you see what it was doing; the table tells you
before you switch.

The same rules run on ProEA's engine, in the browser on the [bot stack test page](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_page)
or from your AI agent through the free MCP server, with each filter removed in turn from the same first bar, after
fees, with an out-of-sample part. The veto table here counts the way that test does.

- File: [`bot-stack.pine`](bot-stack.pine), compiled on TradingView in CI with 0 errors and 0 warnings
- Decisions on closed bars (`barstate.isconfirmed`), orders filled at the next bar's open
- No other timeframe or symbol is read; every `ta.*` call runs on every bar
- JSON or text alerts for TradersPost, PickMyTrade, PineConnector and your own endpoint

## Add it to TradingView

1. Copy [`bot-stack.pine`](bot-stack.pine) (on GitHub: **Copy raw file**).
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Strategy**.
   Select everything, paste, **Save** and **Add to chart**.
3. Open the **Strategy Tester** for the trades, and read the veto table in the chart's corner.

## Which indicators should a trading bot use?

One per job, not five that answer the same question. A trading bot built this way asks a few questions of every
closed bar, and each question has one job. A long needs every switched-on role to say long; a short needs every one
to say short.

| Role (engine id) | The question | Default rule, long / short |
|---|---|---|
| Baseline (`baseline`) | Which side of its average is price on? | close above / below McGinley Dynamic(14), k 1; or an EMA of the same length |
| Trend strength (`trend_strength`) | Is there a trend worth trading? | ADX(14) at least 25, both sides |
| Direction (`direction`) | Which way is the trend pointing? | Supertrend(factor 3, ATR 10) up / down |
| Momentum (`momentum`) | Is the push on this side? | RSI(14) above / below 50 |
| Volatility (`volatility`) | Is the market moving more than usual? | Bollinger band width(20, 2) above its own 20-bar average, both sides |

Around the roles, the parts every bot needs and none of the switches touch:

- **Stop:** 1.5 × ATR(14) from the fill, set with `strategy.exit` as a loss in ticks.
- **Size:** 1% of equity ÷ (the stop distance × the symbol's point value), so a stop-out costs about 1% of equity,
  capped at equity ÷ (close × point value), so the position is never worth more than the account (no leverage). On a
  futures chart that cap is a fraction of a contract unless the account covers one contract's full value, and
  TradingView doesn't fill less than one: raise the initial capital in the strategy's properties first, or there are no
  trades and no alerts.
- **Exit:** a close below the lowest low of the 20 bars before (long), or above the highest high of the 20 bars
  before (short).
- **Reversal:** with Side set to Both, a short signal while long closes the long and opens the short at the next open,
  as the engine does. Each order sends its own alert.

Notes on two of the roles:

- **McGinley Dynamic** is an average whose pace depends on where price sits against it: the (close ÷ line)⁴
  term makes it catch up faster when price falls below it than when price rises above it. ProEA seeds it with the simple average of its first 14 closes, then
  `md = md[1] + (close − md[1]) / (k × 14 × (close / md[1])^4)`. The engine and this script use the same seed and
  k = 1 (McGinley suggested 0.6; the input takes either). TradingView's built-in McGinley may be seeded differently, so
  its first bars can differ from this one.
- **Supertrend's sign:** TradingView's `ta.supertrend` gives direction −1 in an uptrend; ProEA's engine gives +1. So
  the engine's `direction > 0` is `dir < 0` in the script. The comment in the code says so.

## How do I know which filter is doing the work?

Read the veto table. For each switched-on role and each side, on every tested closed bar, whatever the position:

> **Unique veto:** every *other* switched-on role says yes for that side, and this role alone says no.

The table sums long and short for each role. The tested bars start at the first closed bar where every switched-on
role, the stop's ATR and the exit channel have a value, and the table prints that date.

| Column | What it says |
|---|---|
| True, long / True, short | The share of tested bars on which the role said yes for that side |
| Unique vetoes | The bars on which this role alone blocked an entry signal |
| All switched-on roles | The bars on which every switched-on role said yes: the entry signals |

How to read it:

- **0 unique vetoes:** switching that role off adds no entry signal on these bars. With the same first bar, the trades
  don't change: the role is doing nothing the others don't already do here.
- **Many unique vetoes:** the role is cutting signals the rest of the stack would have taken. Whether those were good
  signals to cut is what the run without it tells you (below).
- **True almost always:** a role that says yes on nearly every bar can't filter much, whatever its name.

This is the same count, by the same definition, as the `unique_vetoes` that ProEA's engine reports for each removed
filter. One difference: in TradingView, switching a role off can move the first tested bar earlier (that role no
longer has to warm up), while the engine's test keeps the full stack's first bar for every run.

## An NNFX-style algorithm in Pine Script v6

NNFX (No Nonsense Forex) is a public way of building a trading algorithm from parts: a baseline, confirmation
indicators, a volume filter that asks whether the market moves enough to trade, an exit, and a stop and size set from
the ATR. Bot Stack keeps that shape. Not affiliated with NNFX.

| NNFX part | Bot Stack role |
|---|---|
| Baseline | Baseline: McGinley Dynamic(14), or an EMA of the same length |
| Confirmation | Direction (Supertrend) and momentum (RSI(14) against 50) |
| Volume | Trend strength (ADX(14) at least 25) and volatility (Bollinger width above its 20-bar average) |
| Exit | A close through the 20 bars before |
| Stop and size | 1.5 × ATR(14) from the fill, 1% of equity at risk |

NNFX also has rules this script leaves out, such as how late an entry may come after a baseline cross, taking part
off at a first target, and what to do around news. Swap any role for the indicator you trust and keep the veto table:
it tells you whether the swap changed a trade.

## Run the same rules on ProEA's engine

These are the script's defaults, written as ProEA's strategy JSON. The page and the free MCP server's
`backtest_strategy` run exactly this:

```json
{
  "side": "both",
  "entry": { "all": [
    {"left": {"price": "close"}, "op": ">", "right": {"ind": "mcginley", "period": 14}},
    {"left": {"ind": "adx", "period": 14}, "op": ">=", "right": 25},
    {"left": {"ind": "supertrend", "period": 10, "mult": 3, "line": "direction"}, "op": ">", "right": 0},
    {"left": {"ind": "rsi", "period": 14}, "op": ">", "right": 50},
    {"left": {"ind": "bbw", "period": 20, "mult": 2, "signal": 20, "line": "ratio"}, "op": ">", "right": 1}
  ]},
  "exit": { "any": [
    {"left": {"price": "close"}, "op": "<", "right": {"ind": "lowest", "period": 20, "offset": 1}}
  ]},
  "short_entry": { "all": [
    {"left": {"price": "close"}, "op": "<", "right": {"ind": "mcginley", "period": 14}},
    {"left": {"ind": "adx", "period": 14}, "op": ">=", "right": 25},
    {"left": {"ind": "supertrend", "period": 10, "mult": 3, "line": "direction"}, "op": "<", "right": 0},
    {"left": {"ind": "rsi", "period": 14}, "op": "<", "right": 50},
    {"left": {"ind": "bbw", "period": 20, "mult": 2, "signal": 20, "line": "ratio"}, "op": ">", "right": 1}
  ]},
  "short_exit": { "any": [
    {"left": {"price": "close"}, "op": ">", "right": {"ind": "highest", "period": 20, "offset": 1}}
  ]},
  "stop": {"atr": 1.5},
  "atr_period": 14,
  "position_size": {"risk_percent": 1},
  "fee_percent": 0.1,
  "slippage_percent": 0.05
}
```

- **In the browser:** the [bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_test)
  takes your own price file (TradingView's **Export chart data**, an MT5 export, or an exchange download you make) and
  runs the full stack and each role removed. Nothing is uploaded.
- **From your AI agent:** connect the free MCP server at `https://proea.app/api/mcp` (no key; 10 calls in 24 hours for
  one network; [how to connect it](https://proea.app/en/mcp?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_mcp)), then call
  `backtest_strategy` with the JSON above, your bars, `out_of_sample_percent: 30` and `remove_each: true`.
  The [worked agent run](https://proea.app/en/agents/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_agent) shows the
  three calls.

### Ask your AI (ProEA MCP connected)

Attach your price file as CSV, then paste one of these:

```text
Read my attached price file with technical_indicators: McGinley Dynamic(14), ADX(14), Supertrend(10, 3), RSI(14) and
the Bollinger band width(20, 2) ratio to its 20-bar average. Tell me, role by role, whether the last closed bar says
long, short or neither under the Bot Stack rules.
```

```text
Backtest the Bot Stack rules (the JSON I paste below) on my attached price file with backtest_strategy,
out_of_sample_percent 30 and remove_each true. For each filter removed, tell me the trades, the change against the
full stack, the unique vetoes, and the in-sample and out-of-sample numbers, and say plainly which filter changed no
trade. State the bars, the date range, the fees and the slippage you used.
```

```text
Start from strategies/bot-stack/bot-stack.pine, switch off the roles that changed no trade in my run, and check the
result with pine_script_check. Then check my alert message for PineConnector with tradingview_webhook_check.
```

### Check yourself

Your table shows a role with 0 unique vetoes on the bars you loaded. You switch it off. What happens to the trades, and
what does that *not* tell you about next month?

<details>
<summary>Answer</summary>

The trades stay the same, since no bar gains an entry signal (as long as the first tested bar stays where it was). It
doesn't tell you the role is useless on other bars, other markets or other settings, and it doesn't tell you the rest
of the stack has an edge: it only says that, on these bars, the other roles already blocked everything this one
blocked.
</details>

## Honesty rules

- **A backtest is the past on the bars loaded, not a forecast.** Say which market, timeframe, date range, fees and
  slippage a result comes from, every time you quote it.
- **The random-walk test.** ProEA also runs this stack, and each role removed, on seeded random walks: prices with no
  edge by design, costs counted. It is there to show what chance and costs do to a stack like this. A filter that
  seems to help on random walks is helping by luck, so a result on your market has to beat that before it means
  anything. It says nothing about any real market. The [bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_null)
  page shows the run and its method.
- **Out of sample.** Run the engine with `out_of_sample_percent: 30`: the last 30% of the bars are a part the rules
  never had a say in choosing. A role that only helps in-sample is fitted, not found.
- **Why TradingView's numbers and the engine's differ.** The rules are the same; the fills are not quite:
  - Slippage: the engine moves each market fill by 0.05% of price; this script by 2 ticks
    (`slippage = 2` in `strategy()`). To bring them close, set the ticks to about 0.0005 × price ÷ the symbol's tick
    size.
  - Size: TradingView sizes on the signal bar's close and its equity (open profit or loss included); the engine sizes
    on the fill at the next open, from the account's cash, and leaves room for the entry fee.
  - Stop: TradingView rounds the stop distance to whole ticks; the engine uses it as computed.
  - Warm-up: ADX, ATR, Supertrend and the EMA baseline option are seeded differently in their first bars
    (TradingView's own seeds against TA-Lib's), and Supertrend's first direction too; they converge after the warm-up.
  - The last bar: the engine closes a position still open on the last bar at its close; TradingView leaves it open.
  - Margin: `margin_long` and `margin_short` are 0, so TradingView simulates no margin calls, as the engine doesn't;
    the size cap keeps the position within the account's value.
  - Point value: the engine has none, so on a futures chart its units are this script's contracts × the point value.
    TradingView then rounds down to whole contracts, and the engine doesn't, so futures sizes differ.
  - Data: your exported file and TradingView's chart can differ in session, adjustments and the first bar.
- **Commission:** 0.1% a fill on both. Initial capital: 10,000 in the script.

## Sending strategy alerts to TradersPost, PineConnector or PickMyTrade

The builders are the same as the [closed-bar webhook template](../closed-bar-webhook-strategy-mit.pine). Pick the
receiver in **Webhook alerts**, then create the alert with this strategy as the condition, **Order fills only**, your
receiver's webhook URL, and this as the whole message:

<!-- Written with HTML entities so GitHub Pages (Liquid) keeps the double braces; GitHub shows them as typed. -->
<pre>&#123;&#123;strategy.order.alert_message&#125;&#125;</pre>

TradingView then replaces it with the message each order carries, and sends it as `application/json` when it is
valid JSON.

| Receiver | Entry | Exit |
|---|---|---|
| TradersPost | `buy` or `sell` with sentiment `bullish` or `bearish`, quantity, price and `stopLoss.stopPrice` | the opposite action with sentiment `flat`: closes, opens nothing |
| PickMyTrade | `"data": "buy"` or `"sell"`, quantity, `sl` (a price), its own `token`, `account_id` if you set one | `"data": "close"` |
| PineConnector | `LicenseID,buy,SYMBOL,vol_lots=…,sl_price=…` as text (`secret=` added if you set one) | `closelong` or `closeshort` |
| Custom JSON | your token, ticker, timeframe, action, sentiment, quantity, close and stop | action with sentiment `flat`, and `close` on a rule exit (a stop's exit carries no price: it is set when the trade opens) |

The alert's stop price is set from the signal bar's close (the fill isn't known yet), while the strategy's own stop is
set from the fill. **Alert quantity** sends a fixed number by default (lots for PineConnector, whole contracts for PickMyTrade);
set it before you go live. "Strategy's size" sends the computed size, in units of the chart's symbol, to TradersPost
and Custom JSON only; PineConnector and PickMyTrade always get the fixed number. Check any message with the free [webhook JSON checker](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_webhook)
before real money follows it.

## FAQ

<details>
<summary><b>Does Bot Stack repaint?</b></summary>

No. Every role, entry and exit is decided inside `barstate.isconfirmed`, orders fill at the next bar's open, and no
other timeframe or symbol is read. The stop is a resting order, so it can fill inside a bar, as a stop at a broker
would.
</details>

<details>
<summary><b>Which markets and timeframes does it work on?</b></summary>

Any symbol and timeframe TradingView charts: forex, futures, crypto, stocks. Size comes from the symbol's point value,
so a stop-out costs about 1% of equity on each, or less where the size cap applies. On futures, the cap at the
account's value means a fraction of a contract, which TradingView doesn't fill, unless the initial capital covers one
contract's full value. Whether a
market suits these rules is what the veto table and the out-of-sample run are for.
</details>

<details>
<summary><b>Can I swap an indicator for my own?</b></summary>

Yes. Replace a role's rule in the code and keep its switch and its row in the veto table, so you can still see what it
blocks. The file is MIT: keep the copyright and license notice. If ProEA's engine has your indicator, change the JSON
too, so the two keep running the same rules.
</details>

<details>
<summary><b>Can I run it on a prop firm account?</b></summary>

Check the firm's own rules first: some firms limit automated strategies, copiers or VPS use. The free MCP server's
`prop_automation_rules` says whether a firm allows an automated strategy, and the
[Prop Firm skill](https://github.com/srarr/prop-firm-skill) replays a backtest's trades against a challenge's daily
loss and drawdown rules. A backtest doesn't tell you a challenge would pass.
</details>

<details>
<summary><b>How is it different from the five classic strategies?</b></summary>

The [classics](../README.md) each test one textbook idea (a channel breakout, an RSI(2) pullback, a Bollinger
reversion, an EMA trend, a Supertrend) with a 2 × ATR(14) stop and their own exit. Bot Stack stacks five roles with a
1.5 × ATR(14) stop and a 20-bar exit channel. All six have a switch per role, the veto table and the same webhook
alerts. Start from the one closest to how you trade, and treat it as a baseline to beat.
</details>

## Free, Library or Suite

| | What you get | Price |
|---|---|---|
| Free, here | This strategy, six more MIT strategies (the closed-bar webhook template and five classics) and 19 indicators with their Pine v6 source | $0 (MIT and MPL-2.0) |
| [Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_library) | 19 desks with their full Pine v6 source, among them 11 strategy twins of ICT, SMC and price-action desks, 8 of them with JSON alerts | $49 once |
| [Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_suite#suite) | Pine Evolution Lab (tries many variants of a strategy and keeps a record of the ones that failed), Pine Quant Studio (one out-of-sample run with costs and Monte Carlo, inside Pine Complete Bundle), Pine Pro Library and more | $149 once |

## License

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). The header of [`bot-stack.pine`](bot-stack.pine) carries it. Trading
involves substantial risk of loss; this is an engineering tool, not financial advice.

---

MIT © ProEA · [All scripts](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
