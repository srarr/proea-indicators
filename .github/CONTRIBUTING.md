# Contributing

Thanks for helping. These scripts stay useful because their rules are exact, so contributions are held to that.

## Reporting a bug

Open a [bug report](https://github.com/srarr/proea-indicators/issues/new?template=bug_report.yml). The fastest fix
comes from four facts:

- the **symbol and exchange** (for example `OANDA:XAUUSD`);
- the **timeframe**;
- the **date and time** of the candle, with your chart's time zone;
- **what the script drew**, against **what its README's rule says it should**.

A screenshot helps. "It repaints" needs the candle where a mark appeared or moved after the close.

A webhook message a receiver rejected, or an exit that did something other than close, goes in the
[Bot Stack or webhook problem](https://github.com/srarr/proea-indicators/issues/new?template=strategy_webhook.yml)
form. Replace your tokens, License ID and `secret=` key with XXX before you paste a message.

## Asking for a script

[Request a free script](https://github.com/srarr/proea-indicators/issues/new?template=script_request.yml): what it
should mark, the symbol and the timeframe are enough. No written source is needed for a request.

## Changing a rule

A rule change needs a source: the concept creator's own words, a paper, or the published rule of the ProEA desk the
script follows. Open an issue first, quoting the source, before you write code.

## Pull requests

- Pine Script **v6**, under the header the file already carries: MPL-2.0 in `indicators/<name>/`, MIT with its SPDX
  line in the strategies; the two `-mit` desks and `mql5/SafePreTradeCheck.mqh` keep their MIT header as it is.
- Decide structure on **closed candles**. Use `barstate.isconfirmed` or closed-candle values. A higher timeframe is
  read with `[1]` and `lookahead_on`, never a forming candle.
- Comparisons stay **strict** where the README says so: a close exactly on an edge isn't through it.
- Update the indicator's `README.md` (its rule, settings and alerts) in the same pull request, plus `CHANGELOG.md`.
- The **compile check** must pass. It sends each script to TradingView's compiler, and any error or warning fails it.
  Run it locally with `node scripts/compile.mjs` (Node 20+).
- Changed a number, a link, a rule in `overlap/`, a skill or a study? Run the matching test from
  [AGENTS.md](../AGENTS.md#checks-to-run). The workflow runs the compile check only.

## Publishing a script on TradingView

1. TradingView's House Rules keep links out of published code and descriptions. The MPL scripts in this repository
   carry two header lines with links (`// Docs:` and `// Full desk:` or `// Full toolkit:`), so remove them first:

   ```sh
   grep -vE '^// (Docs|Full desk|Full toolkit): ' <file>.pine > <file>-tv.pine
   ```

   Publish `<file>-tv.pine`, not the file in this repository.
2. Publish it as **Open-source** under MPL-2.0. The description names no paid product and carries no link.
3. [`indicators/ict-killzones-levels/ict-killzones-levels.pine`](../indicators/ict-killzones-levels/ict-killzones-levels.pine)
   is the published copy and stays link-free: don't add the header lines to it.

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).
