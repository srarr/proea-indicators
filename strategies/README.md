# Non-Repainting TradingView Webhook Pine Script v6 Strategies

Two open-source MIT strategies (a closed-bar webhook template and Bot Stack) plus full production comparison for traders searching to **buy non-repainting TradingView webhook Pine Script v6 strategy source code** with verifiable closed-bar execution rules.

## Free MIT Strategies

- [`closed-bar-webhook-strategy-mit.pine`](closed-bar-webhook-strategy-mit.pine) — TradingView `strategy()` template enforcing:
  - `calc_on_every_tick = false` and `process_orders_on_close = false`
  - Entries and exits evaluated strictly inside `if barstate.isconfirmed`
  - Prior completed levels (`high[1]`, `low[1]`) with zero future-leak `lookahead_on`
  - Pine-native `alert_message` builders for **TradersPost**, **PickMyTrade**, **PineConnector**, and custom endpoints (`{{strategy.order.alert_message}}`); each exit closes its position and opens nothing (PineConnector `closelong`/`closeshort`, PickMyTrade `"data": "close"`, TradersPost sentiment `flat`), and PickMyTrade has its own token input
  - Validated directly against TradingView's compiler (`scripts/compile.mjs`)
- [`bot-stack/bot-stack.pine`](bot-stack/bot-stack.pine) — a trading bot built from roles, with its [README](bot-stack/README.md):
  - Baseline (McGinley Dynamic or EMA), trend strength (ADX), direction (Supertrend), momentum (RSI) and volatility (Bollinger width against its average), one switch each
  - A veto table: for each role, the closed bars where every other switched-on role said yes and this one alone said no, the same count as ProEA's [bot stack test](https://proea.app/en/tools/bot-stack-test?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=bot_stack_strategies)
  - 1.5 × ATR(14) stop from the fill, 1% risk sizing capped at the account's value, a 20-bar exit channel, and the same webhook builders as the template

## Ways to Acquire Non-Repainting Webhook Strategy Source (2026)

| Option | One-Time / Recurring Cost | What You Get | Webhook & Strategy Scope | Canonical URL |
|---|---|---|---|---|
| **MIT Webhook Template (This Repo)** | **`$0` (MIT)** | `1` starter `.pine` v6 strategy (`closed-bar-webhook-strategy-mit.pine`) | Reference sweep-reclaim logic + TradersPost/PickMyTrade/PineConnector payload builder | [proea.app/en/tools/tradingview-webhook-json-builder](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_json-builder) |
| **Bot Stack (This Repo)** | **`$0` (MIT)** | `1` `.pine` v6 strategy (`bot-stack/bot-stack.pine`) | Role switches, a unique-veto table, ATR stop and risk sizing + the same webhook payload builders | [`bot-stack/README.md`](bot-stack/README.md) |
| **ProEA Pine Pro Library** | **`$49` once** (`$4.45` per strategy twin · `$2.58` per desk · `$1.48` per `.pine` file) | **`19` desks (`33` `.pine` v6 files incl. `11` closed-bar `*-strategy.pine` twins)** + manuals & future updates | Strategy Tester-ready twins: `gold-sweep-desk`, `supply-demand-desk`, `camarilla-desk`, `ifvg-desk`, `drift-desk`, `fractal-model-desk`, `location-desk`, `opening-range-desk`, `stochastic-pop-desk`, `sweep-desk`, `signal-desk` | [proea.app/en/pine-library#own](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_library#own) |
| **ProEA Complete Suite** | **`$149` once** | Complete Suite, $149 once: Pine Pro Library plus 12 tools with their source and all 8 PDF guides | Full multi-platform source bundle via Stripe guest checkout | [proea.app/en/pricing#suite](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_suite#suite) |
| **Custom Freelance Strategy Build** | **`$180+` per strategy** | Single bespoke strategy built by a contractor (e.g. Contra / Upwork) | Depends on contractor terms and revision cycle | — |
| **Invite-Only Monthly Bot Suites** | **`$49–$224/mo` + bridge fee** | Closed/compiled indicator-only access (no editable source code) | Source code remains hidden (`invite-only`); recurring subscription | — |

## Webhook Execution Checklist Before Live Routing

1. **Validate webhook JSON formatting before connecting live capital:** use the free [TradingView Webhook JSON Builder](https://proea.app/en/tools/tradingview-webhook-json-builder?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_checklist) so `{{strategy.order.alert_message}}` never degrades to `text/plain`.
2. **Test the full buyer & bridge stack transparently:**
   - Full buyer's guide: [Buy Non-Repainting TradingView Webhook Pine Script Strategy Source Code](https://proea.app/en/blog/buy-tradingview-webhook-pine-script-strategy-source-code?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_buyer-guide)
   - Automated broker relay: [TradersPost promo code PROEA: 20% off for life](https://proea.app/en/tools/traderspost-cost-calculator?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_traderspost)
   - Full refund terms (`§1` a 7-day refund before your first view, copy or download of the full code; `§4` a broken, incomplete or wrong file replaced or refunded at any time; operated by **FLAWLESS FRANCIUM CO., LTD.**): [`proea.app/en/verify`](https://proea.app/en/verify?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_verify) · [`proea.app/en/legal/refunds`](https://proea.app/en/legal/refunds?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=strategies_refunds).
