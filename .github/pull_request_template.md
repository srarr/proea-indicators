## What changes

<!-- One or two sentences. For a chart script: the symbol, the timeframe and the candle where one can see it. -->

## How I checked it

<!-- The command you ran and its last lines. CONTRIBUTING.md names the one for each kind of change; `npm test` runs all of them. -->

## Source, for a rule or a count that changes

<!-- The creator's own words, a paper or a published rule, with a link and a date. Delete this part if nothing of that kind changes. -->

## Checklist

- [ ] No real trades, names, account numbers or tokens are in the change.
- [ ] The README of what I changed says what the code now does.
- [ ] If an AI wrote part of this, I ran the checks and can explain each line.

Only for a Pine script:

- [ ] It decides on closed candles, and reads no forming candle of a higher timeframe. A strategy keeps `calc_on_every_tick = false` and `process_orders_on_close = false`, and any JSON in its README equals the Pine defaults.
- [ ] The license header is the folder's, and links stand only on `// Docs:`, `// Full desk:` or `// Full toolkit:` lines.
- [ ] `node scripts/compile.mjs` says 0 errors and 0 warnings.

My contribution goes under the license of the files it changes. I keep my copyright.
