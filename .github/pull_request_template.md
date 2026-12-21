## What changes

<!-- Which script, and what it now draws or does differently. -->

## Source for any rule change

<!-- The creator's own words, a paper, or a published rule, with a link and date. "N/A" for fixes that change no rule. -->

## Checklist

- [ ] Decided on closed candles; no forming-candle or lookahead reads. A strategy keeps `calc_on_every_tick = false` and `process_orders_on_close = false`.
- [ ] The license header stays: MPL-2.0 for `indicators/<name>/`, MIT with its SPDX line for the strategies, the existing MIT header for the `-mit` desks and the `.mqh`.
- [ ] Links only on `// Docs:`, `// Full desk:` or `// Full toolkit:` lines.
- [ ] The script's README (rule, settings, alerts) and CHANGELOG.md are updated. For a strategy with a JSON block, the JSON still equals the Pine defaults.
- [ ] `node scripts/compile.mjs` passes locally (no errors, no warnings).
