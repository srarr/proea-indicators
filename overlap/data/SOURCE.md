# Where h10-daily.csv comes from

Source: Board of Governors of the Federal Reserve System (US), H.10 Foreign Exchange Rates.

| | |
|---|---|
| Read once | 22 December 2026, from `https://www.federalreserve.gov/datadownload/Output.aspx?rel=H10&filetype=zip` (file prepared by the Board on 21 December 2026) |
| Zip, SHA-256 | `e7a5608c4c897921dad9f97d1cc4449d180f6853c986ee92ceb3a399696690de` (2,084,645 bytes) |
| `H10_data.xml` inside it, SHA-256 | `1bc922f233f589c0e6337ece433b6e1ac1faf8dc16a39afe470a26f929aabff1` |
| `h10-daily.csv`, SHA-256 | `ca695d90afb584277d3d9a65b1e9f2a7addc1280d54c2489f42b3ef48cc14ac4` |

## The six columns

Daily noon buying rates in New York, copied digit for digit. Days the Board marks as "no data" are left empty.

| Column | Series in the Board's file | Unit | Rates | From | To |
|---|---|---|---|---|---|
| EURUSD | `RXI$US_N.B.EU` | US dollars for 1 euro | 7,012 | 1999-01-04 | 2026-12-18 |
| GBPUSD | `RXI$US_N.B.UK` | US dollars for 1 pound | 14,033 | 1971-01-04 | 2026-12-18 |
| USDJPY | `RXI_N.B.JA` | yen for 1 US dollar | 14,027 | 1971-01-04 | 2026-12-18 |
| AUDUSD | `RXI$US_N.B.AL` | US dollars for 1 Australian dollar | 14,026 | 1971-01-04 | 2026-12-18 |
| USDCAD | `RXI_N.B.CA` | Canadian dollars for 1 US dollar | 14,039 | 1971-01-04 | 2026-12-18 |
| USDCHF | `RXI_N.B.SZ` | Swiss francs for 1 US dollar | 14,033 | 1971-01-04 | 2026-12-18 |

## The right to copy it

The Board's [disclaimer](https://www.federalreserve.gov/disclaimer.htm), read on 22 December 2026, says:

> Unless otherwise indicated, information on Board's website is in the public domain and may be copied and distributed
> without permission. Please cite to the Board as the source of the information.

The Board has no part in this project and does not endorse it.

## What we make of it

`build.mjs` turns the daily rates into weekly bars. A week needs 3 rates or more. The open is the week's first daily rate
and the close is its last. **The high and the low are the week's highest and lowest daily rate, not the highest and lowest
traded price**, so indicators that read highs and lows (Supertrend, Parabolic SAR, ADX) see calmer bars than on a chart.

The file is not refreshed on a schedule. A later download holds more rows and moves the numbers slightly.
