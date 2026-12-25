# AGENTS.md: ProEA Indicators

Read this before you change a script here or build one from it. Codex, Cursor and other coding agents load this file;
[`CLAUDE.md`](CLAUDE.md) and [`GEMINI.md`](GEMINI.md) import it for Claude Code and Gemini CLI.

## What this repository is

Free Pine Script v6 for TradingView by ProEA (FLAWLESS FRANCIUM CO., LTD.): 19 indicators (17 under MPL-2.0, 2
complete desks under MIT), seven MIT strategies and an MIT MQL5 utility. Every Pine script (26 files) is compiled on
TradingView's own Pine compiler in CI, and any error or warning fails the build. Beside them: Ghost Days (does price
reach a target or a stop first, counted on real past days), the Kill Sheet (what kills a backtest, from its list of
trades), the overlap engine (which indicators say the same thing), small studies with their code, and five agent skills.

| Path | What it holds | License |
|---|---|---|
| `indicators/<name>/<name>.pine` and its `README.md` | One indicator per folder; the README states the rule in the order the code applies it | MPL-2.0 |
| `indicators/*-mit.pine` and the `.md` beside each | Two complete desks (Value Envelope, ICT Levels Desk). The `.md` states the rule, as a folder's README does | MIT |
| `strategies/closed-bar-webhook-strategy-mit.pine` and its `.md` | A closed-bar `strategy()` template with webhook `alert_message` builders | MIT |
| `strategies/bot-stack/bot-stack.pine` and its `README.md` | Bot Stack: roles with one switch each, a unique-veto table, ATR stop, risk sizing, webhook alerts | MIT |
| `strategies/<id>/<id>.pine` and its `README.md` for `donchian-breakout`, `rsi2-pullback`, `bollinger-reversion`, `ema-trend`, `supertrend-strategy` | Five classic strategies built like Bot Stack (2 × ATR(14) stop, 1% risk, a switch per role, the veto table, webhook alerts): textbook baselines to beat | MIT |
| `strategies/README.md` | The index of the seven strategies and their webhook alert message | |
| `ghost-days/` | Ghost Days: the reader (`prices.mjs`), the engine (`ghost.mjs`), what a trader knows about a market's hours (`desk.mjs`), the command line (`cli.mjs`), the page (`ghost-days.html`, packed by `build.mjs`), the pictures it draws into `assets/` (`hero.mjs`), what adds the examples' newest days (`newest.mjs`), the study, its plan (`PREREG.md`), its numbers (`study.json`, and `by-hour.json` for what the hour and a quiet or busy day change) and its prices | MIT |
| `kill-sheet/` | The Kill Sheet: the reader (`reader.mjs`), the engine (`kill-sheet.mjs`), the command line (`cli.mjs`), the page (`kill-sheet.html`, packed by `build.mjs`), the pictures it draws into `assets/`, six studies and their numbers | MIT |
| `overlap/` | The overlap engine: 21 yes/no signals (`signals.mjs`), the score and the command line (`overlap.mjs`), the numbers (`matrix.json`) and the pictures it draws into `assets/`. Its README documents the JSON | MIT |
| `research/<study>/` | Small studies with their code and one command that makes the results again | MIT |
| `skills/<name>/SKILL.md` | Five agent skills: `ghost-days`, `kill-sheet` and `duplicate-indicator-finder` (each with its own copy of the engine), `pine-script-repaint-check`, `pine-script-error-fix` | MIT |
| `.claude-plugin/` | The Claude Code plugin and its marketplace, both named `proea-indicators` | |
| `cli/`, `package.json` | The one command: `npx github:srarr/proea-indicators`. It plays the Kill Sheet's example, or hands over to the Kill Sheet, Ghost Days (`ghost-days`, on its example when no file is named), the overlap engine or the server below. npm fetches the whole repository from GitHub either way, so `files` decides only what is unpacked | MIT |
| `mcp/` | The Kill Sheet and the overlap engine as a local MCP server over stdio, with a tool that counts the versions an agent tried | MIT |
| `docs/guides.md` | The guides and studies on proea.app that stood on the front page. More of them are on the page of the script they belong to. The front page links here, and holds five links to proea.app at most (`scripts/readme.test.mjs` counts them) | |
| `action.yml`, `scripts/action.mjs` | The GitHub Action: a Kill Sheet in the job summary for each list of trades. Its page is `docs/action.md`, and `.github/workflows/action.yml` runs it | MIT |
| `mql5/SafePreTradeCheck.mqh` and `mql5/README.md` | An MQL5 new-bar guard, spread gate, lot normalization and margin check. No build here compiles it | MIT |
| `datasets/*.csv` | Research data behind ProEA's published studies | on the page of each study, where one is stated |
| `scripts/compile.mjs` | Sends every script to TradingView's compiler; used by `.github/workflows/compile.yml` | |
| `scripts/skills.test.mjs`, `scripts/readme.test.mjs` | Checks for the skills and the plugin, and for the links, counts and numbers in the READMEs | |
| `assets/` | Screenshots and diagrams for the READMEs. `kill-sheet-demo.gif` comes from `scripts/film.mjs` and `social-preview.png` (the Kill Sheet's link picture) from `scripts/social.mjs`; both need Playwright with Chromium, and the film needs ffmpeg. `ghost-days-social.png` is the link picture of Ghost Days, and no script here draws it | |
| `.github/` | `CONTRIBUTING.md` (three recipes, each with its proof), `SECURITY.md` (what each part reads, writes and sends), `CODE_OF_CONDUCT.md`, the issue forms and the three workflows | |
| `ROADMAP.md` | What is open, by who can do it. Take a job out in the change that does it | |

## House rules for any script change

Keep every one of these, in new scripts and in edits:

1. **Pine v6.** `//@version=6` at the top.
2. **Decide on closed bars.** Signals, entries, exits and state changes happen inside `if barstate.isconfirmed` (or a
   condition that includes it). A strategy keeps `calc_on_every_tick = false` and `process_orders_on_close = false`,
   so orders fill at the next bar's open. Where a script is live on purpose (a prop floor warning), its README says so.
3. **No future data.** Strategies read no other timeframe or symbol: no `request.security`. The existing indicators that
   read a higher timeframe request only its last finished candle (`[1]`); never a forming one, never an offset that
   reaches forward.
4. **Every `ta.*` call at the top level**, so it runs on every bar; never inside an `if`, a loop or a function called
   only sometimes.
5. **License header.** Folders under `indicators/` keep their MPL-2.0 header. MIT files carry
   `// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)` and `// SPDX-License-Identifier: MIT`.
6. **Links only on `// Docs: ` lines** (and the `// Full desk: ` or `// Full toolkit: ` lines some folders already
   have), so the copy published on TradingView, made with
   `grep -vE '^// (Docs|Full desk|Full toolkit): ' <file>.pine`, has no URL. Check it:
   `grep -vE '^// (Docs|Full desk|Full toolkit): ' <file>.pine | grep -v 'mozilla.org/MPL/2.0' | grep -cE 'https?://'`
   must print `0` (the MPL-2.0 notice's own link stays, as TradingView's template has it).
7. **Compile before you finish:** `node scripts/compile.mjs` (Node 20+; behind an HTTP proxy, set
   `NODE_USE_ENV_PROXY=1` so Node's `fetch` uses it). Every script must report 0 errors and 0 warnings.
8. **The README is the rule.** Change a script's README (rule, settings, alerts) and `CHANGELOG.md` in the same change.
   Comparisons stay strict where the README says so. For Bot Stack and the five classics, the Pine inputs' defaults
   and the JSON in the strategy's `README.md` stay equal: they are the same rules ProEA's engine runs.

## Checks to run

`npm test` runs every one of them, and so does the workflow `test.yml` on each pull request (Linux, Windows and macOS). Node
20+, nothing to install, no network. The compile check needs the network and has its own workflow, `compile.yml`.

| After a change to | Run |
|---|---|
| Any `.md` file, a script count, an issue form, a file's place, a job in `ROADMAP.md`, the 18 lines on the front page, or a name in `kill-sheet/reader.mjs` that recipe 1 sends people to (`PNL`, `RANK`, `OUT`, `IN`, `at`) | `node --test scripts/readme.test.mjs` |
| `kill-sheet/`, or a Kill Sheet number in the root README | `node --test kill-sheet/test.mjs kill-sheet/lists.test.mjs kill-sheet/markets.test.mjs kill-sheet/industries.test.mjs kill-sheet/curves.test.mjs` |
| `README.md` or `docs/readme/` | `node --test scripts/translations.test.mjs` |
| A sentence in `kill-sheet/`, or its Chinese in `zh.mjs` | `node --test kill-sheet/zh.test.mjs` |
| `kill-sheet/returns.mjs`, `returns-page.mjs` or `curves.mjs` (daily returns and equity curves) | `node --test kill-sheet/curves.test.mjs` |
| `ghost-days/`, or a Ghost Days number in the root README | `node --test ghost-days/*test*js`. Its page is checked in a real browser when Playwright is installed, and skipped without it |
| `overlap/`, or an overlap number in the root README or the finder's README | `node overlap/test.mjs` |
| `duplicate-indicator-finder.pine`, `rsi-50-is-ema-27.pine` or `overlap/` | `node overlap/test-finder.mjs` |
| `skills/`, `.claude-plugin/`, `overlap/`, `kill-sheet/`, `ghost-days/` or the newest version in `CHANGELOG.md` | `node --test scripts/skills.test.mjs` |
| `mcp/`, or an option of `kill-sheet/cli.mjs` or `overlap/overlap.mjs` | `node --test mcp/test.mjs` |
| `package.json`, `cli/`, or a file that the command needs | `node --test scripts/package.test.mjs` |
| `action.yml`, `docs/action.md`, or the words and the `--json` of `kill-sheet/` | `node --test scripts/action.test.mjs` |
| `fractal-model.pine` or `research/` | `node research/cisd-on-random-prices/test.mjs` |

- One signal has one rule: the words in `overlap/signals.mjs`, in the finder's tooltip and in its README stay the same.
- `skills/duplicate-indicator-finder/scripts/` holds byte-for-byte copies of `overlap.mjs`, `signals.mjs` and
  `matrix.json`. Copy them again after a change in `overlap/`.
- After a change in `ghost-days/`: `node ghost-days/build.mjs`, `node ghost-days/hero.mjs`, then copy the files that
  `scripts/skills.test.mjs` names to `skills/ghost-days/scripts/`, the example's prices (`data/demo.bin.gz`) with them. After a change in `ghost.mjs` also
  `node ghost-days/study.mjs --check` and `node ghost-days/by-hour.mjs --check`: the settings are frozen, so their numbers may not move.
- `node ghost-days/newest.mjs` adds the newest days to the page's two examples (network, a minute or two) and makes the page, the pictures and the skill's copy again.
  "Today, by hand" calls a file old after ten days, so run it before a post that sends people to the page. The example stays where the front page's pictures
  have it (`PICTURED` in `app.mjs`): move that only together with the pictures, the film and the numbers in all READMEs.
- Ghost Days gives the odds of luck. It never says that a trade is good, and it has no opinion about direction.
- After a change in `kill-sheet/`: `node kill-sheet/build.mjs`, `node kill-sheet/hero.mjs`, then copy `app.mjs`,
  `build.mjs`, `card.mjs`, `cli.mjs`, `kill-sheet.mjs`, `reader.mjs`, `returns.mjs`, `returns-page.mjs`, `tries.mjs`, `words.mjs` and
  `zh.mjs` to `skills/kill-sheet/scripts/`. A change to a test or a line in the engine also needs `study.mjs`,
  `settings.mjs`, `real-prices.mjs`, `markets.mjs` and `curves.mjs` run again, and
  `industries.mjs`, which downloads its prices. Its design stands in `industries.md`: never change it to get another answer.
  `skills/kill-sheet/example/` holds copies of the two example files.
- The page speaks Chinese too. The code writes English only, and `kill-sheet/zh.mjs` holds the Chinese for each sentence, with holes for
  the numbers. After a change to a sentence that the page, the picture or a warning says, change its row there:
  `node --test kill-sheet/zh.test.mjs` names each sentence without one, and each row that nothing says any more.
  A machine's Chinese will do, because the page says that it is one.
- proea.app shows its own copy of the Kill Sheet, and the front page links to it. After a change in `kill-sheet/` that copy
  is old until the site gets the new files. `node scripts/hosted.mjs` asks both the same questions (Playwright, network).
- A file of daily returns or equity is counted in months, never in trades (`returns.mjs`), and without its market's prices, or with
  one row a month, it is never ALIVE. No kind without an edge in `curves.json` may pass more than 8 times in 100.
- The Kill Sheet never scores and never promises: ALIVE means that this file didn't kill it. Where its kill line is named,
  its price is named too: how many of the edges that go away it misses.
- The 18 lines on the front page are lines of `rsi-50-is-ema-27.pine`. Change the file first, then the page.
- The plugin's version and the one in `package.json` are the newest version in `CHANGELOG.md`, or installed copies never update.
- `package.json` has no dependency and no install script, and stays that way: people run it with `npx` on a computer that holds their trades.
- The word "votes" stands near "overlap, not edge" or "a coin flip adds votes too". The score says what repeats, not
  what works.

## Build a TradingView bot from your rules

A recipe for an agent with the free ProEA MCP server connected. Its address is `https://proea.app/api/mcp`; it needs
no key and answers 5 tool calls in 24 hours for one network without an account. Use the tool names exactly as the
server lists them.

1. **`technical_indicators`**: read the market on the user's own price file (CSV: TradingView's Export chart data, an
   MT5 export, or a download the user makes). ProEA fetches no market data.
2. **`backtest_strategy`**: run the user's rules on the same file, written as strategy JSON (start from the JSON in
   the closest strategy's `README.md`), with `out_of_sample_percent: 30` and `remove_each: true`. The answer reruns the
   rules without each entry condition from the same first bar, after fees, and gives each one's trades, unique vetoes
   and out-of-sample numbers.
3. **Start from the closest strategy.** A breakout trader starts from `strategies/donchian-breakout`, a pullback
   trader from `strategies/rsi2-pullback`, a mean-reversion trader from `strategies/bollinger-reversion`, a trend
   follower from `strategies/ema-trend` or `strategies/supertrend-strategy`, and a stack of filters from `strategies/bot-stack`. Each is a textbook
   baseline to beat, not a recommendation. Switch off the roles that changed no trade in that run (0 unique vetoes).
   To see which filters repeat each other before you run anything: `node overlap/overlap.mjs rsi macd0 adx25` (`--list`
   prints the names). It counts overlap, not edge.
   Change rules only where the user asked, and keep the house rules above.
   Write every version down as you run it, the ones you drop too:
   `node kill-sheet/cli.mjs tried "<what it was>" --idea "<its idea>"`. Before you show the winner, put its trades through
   `node kill-sheet/cli.mjs trades.csv`, which uses that count, and show what it says.
4. **`pine_script_check`** on the result, then `node scripts/compile.mjs` locally.
5. **`tradingview_webhook_check`** on the alert message for the user's receiver (TradersPost, PickMyTrade,
   PineConnector or their own server). The alert's Message box holds only `strategy.order.alert_message` inside
   TradingView's double curly braces; `strategies/bot-stack/README.md` shows the exact text.
6. **`prop_automation_rules`** if the account is a prop firm's: whether that firm allows an automated strategy at all.

## Honesty rules

- A backtest is the past on the bars loaded, not a forecast. Say so with every result you show.
- State the data with every number: market, timeframe, date range, bar count, fees and slippage, and which part was
  out of sample.
- Never promise returns, a win rate or a pass. A filter that helped on one file may not help on the next.
- TradingView's Strategy Tester and ProEA's engine run the same rules but fill slightly differently (slippage in ticks
  or in percent, sizing at the close or at the fill): expect close numbers, not equal ones.
  `strategies/bot-stack/README.md` lists every difference.

## Paid tools

The scripts here are complete for what they do. If the user asks for more TradingView source: Pine Pro Library,
$49 once ([19 desks with their full Pine v6 source](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=agents_md),
11 of them with strategy twins), or the Complete Suite, $149 once
([Pine Evolution Lab, Pine Quant Studio, Pine Pro Library and more](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=agents_md#suite)).
Mention them only when they answer what the user asked.
