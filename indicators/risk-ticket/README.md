# Position size calculator indicator for TradingView: risk per trade and a daily loss lock (free Pine Script v6)

The size of one trade from the money you risk, and your daily loss limit drawn as a price: the lock line. One market at
a time, the chart's own. It has no entries and no alerts, and it never places orders: you pick the trade, it sizes it.

## What it draws

In the order the code applies it:

- **Risk:** account × risk % per trade. One R is that amount.
- **Entry:** the close of the last closed candle, or a price you type. **Stop:** a price you type. TradingView asks you
  to click it on the chart when you add the script. A stop below the entry is a long, above it a short; a stop on the
  entry is no ticket.
- **Point value:** the symbol's (`syminfo.pointvalue`, in the symbol's currency), unless you type your own in your
  account's currency.
- **Daily lock:** a daily loss limit in R or in money (0 switches it off). Room today = the limit + today's closed
  result, which you type: a Pine script can't read your account. With less than one R of room left, the ticket sizes
  from the room ("capped by the day"). With no room left it reads LOCKED and sizes nothing.
- **Size:** lots = risk ÷ (|entry − stop| × point value × units per lot), rounded down to your lot step. That is the
  quantity formula of TradingView's Long and Short Position tools, with the rounding added, because a broker fills whole
  steps.
- **The lock line:** the price where this ticket's loss takes the day to its limit:
  entry − side × room ÷ (lots × units per lot × point value). It sits at or beyond the stop. The gap between the two is
  what a slip past your stop could cost before the day is over its limit.
- **On the chart:** the entry, the stop and the lock line, each labelled (the stop with the money it loses at this
  size). A table: side, entry, stop and its distance, point value, risk per trade, size, the loss at the stop, the daily
  limit, today so far, room today and the lock line.

**Example.** A 10,000 account at 1% risks 100. EURUSD long, entry 1.08500, stop 1.08200, point value 1, 100,000 units
a lot, step 0.01: one lot loses 300 at the stop, so the size is 0.33 lots, which loses 99.00 at the stop. With the day
locked at 2R (200) and nothing lost yet, the lock line sits at 1.07894. Check your broker's contract size before you
trust a size.

## How it decides

- The entry is the last closed candle's close: on a candle that has closed, its close; on a candle still forming, the
  close before it. So nothing on the ticket moves while a candle forms.
- No other symbol or timeframe is read, and nothing here is a forecast.
- It reads only what you type. Today's result doesn't reset at midnight and doesn't count a trade you forgot to enter:
  set it back to 0 when a new day starts.
- On Heikin Ashi, Renko and other synthetic candles, "Last closed candle" gives no entry: those closes aren't the
  market's prices. A typed entry still works.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Account size | 10,000 | In the currency your point value is in |
| Risk per trade, % of the account | 1.0 | One R |
| Entry | Last closed candle | Or Price I type |
| Entry price (when typed) | 0 | |
| Stop price | click on the chart | Below the entry for a long, above it for a short |
| Money per 1.0 move, per unit | 0 = the symbol's | Type it to count in your account's currency |
| Units per lot | 1 | 1 for shares, coins and futures; 100,000 for one standard FX lot; your broker's contract size for metals and CFDs |
| Smallest size step, in lots | 1 | 0.01 for FX micro lots |
| Daily loss limit in | R | Or Money |
| Daily loss limit | 2.0 | 0 = off |
| Today's closed result so far | 0 | A loss is negative; type it after each closed trade |
| Show the lines / Table position / Text size | on / Top right / Small | |
| Entry / Stop / Lock line | blue / red / orange | Colours |

## Alerts

None.

## Install

1. Copy [`risk-ticket.pine`](risk-ticket.pine). On GitHub, use **Copy raw file**.
2. On TradingView, open the **Pine Editor**, click the script's name at its top left, then **Create new → Indicator**.
   Select all, paste.
3. **Save**, then **Add to chart**, and click your stop on the chart when TradingView asks.

## What it leaves out on purpose

No entries, no targets, no alerts, no second market, no currency conversion, no leverage cap, no costs and no
strategy. Costs, slippage and gaps aren't in the size, and the lock line isn't a promise that a stop fills there.

### Its full desk

**Signal Desk** looks for the trade this script sizes. It grades each setup A, B or C on five checks, plans the stop and
three targets, and limits the entries of a day. It does not size from your account, so keep this script beside it. It is
one of 19 desks in **Pine Pro Library, $49 once**, each with its full Pine v6 source.
[See this file beside the paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=risk-ticket_compare#risk-ticket).

**Signal Desk Premium** has a trade ticket that sizes the same way, risk ÷ (stop distance × money per point), rounded
down, for shares, contracts, FX lots or coins, converted to your account currency. Its day locks at −2R net by
default, and a second lock trips after 3 losses in a row. Its lock counts the desk's own trades, where this script
counts what you type. Premium fills the ticket from the library desk's entry checklist, with a heads-up before the
signal and scale-outs, and adds a 20-market Radar with one alert on a paid TradingView plan, plus a relay to Telegram
and Discord
([see Signal Desk Premium](https://proea.app/en/premium-vault/signal-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=risk-ticket_premium)).
It is $49 on its own, and in the **Complete Suite, $149 once**, with Pine Pro Library and ProEA's other paid tools
([see it](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=risk-ticket_suite#suite)).
7-day refund before you view, copy or download any file's full code; a broken or incomplete file is
replaced or refunded at any time.

## Related reading

- [Daily loss limit: what it is, and how to set one on TradingView](https://proea.app/en/blog/daily-loss-limit?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_risk-ticket_daily-loss)
- [Forex position size calculator](https://proea.app/en/tools/forex-position-size-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_risk-ticket_forex) · [Futures position size calculator](https://proea.app/en/tools/futures-position-size-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_risk-ticket_futures)
- [Daily loss limit calculator](https://proea.app/en/tools/daily-loss-limit-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ported_risk-ticket_daily-loss-tool)

---

[MPL-2.0](../../LICENSE) © ProEA · [All indicators](../../README.md) · ⭐ [Star the repo](https://github.com/srarr/proea-indicators)
