# Free or paid

The free scripts are complete for what they do. Most are the rule a paid desk is built on. [See each free file beside its paid one](https://proea.app/en/from-github?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=front_compare).

| | Free, in this repository | Pine Pro Library | Complete Suite |
|---|---|---|---|
| Price | $0 (MPL-2.0 and MIT) | **$49 once** | **$149 once** |
| What you get | 19 indicators and 7 strategies with their Pine v6 source | 19 desks with their full Pine v6 source: 33 files, 11 of them backtestable strategy twins; updates included | Pine Pro Library, plus 12 tools with their source and all 8 PDF guides: 6 Premium desks, Pine Complete Bundle, Pine Evolution Lab, MTR FullSystemEA (MT5), TradeLens, The Watch and the AI Starter Packs. [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ladder_ghost-desk) comes with it: which part of your trades was you |
| Strategies | The strategy, its code and the veto count | | Tools that try to break it: Pine Evolution Lab and Pine Quant Studio |
| Full desks of the scripts here | | Fractal Model Desk (Fractal Model, CRT), IFVG Desk, Gold Sweep Desk, ICT Levels Desk, Opening Range Desk, Drift Desk (ATR Trailing Stop), Range Verdict Desk (Previous Hour High & Low), Breakaway Desk (Donchian), Signal Desk (Risk Ticket), Supply & Demand Desk (Order Blocks & FVG) | All of the list below |
| | [Indicators](../README.md#indicators) | [See Pine Pro Library](https://proea.app/en/pine-library?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ladder_library) | [See the Complete Suite](https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ladder_suite#suite) |

Paid columns: 7-day refund before you view, copy or download the full code; a broken or incomplete file is replaced or refunded at any time. SHA-256 checksums: [proea.app/en/verify](https://proea.app/en/verify?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ladder_verify). MTR FullSystemEA, the MT5 EA in the Complete Suite: Risk: High. Modelled max drawdown 73%, not live results. It is also [sold on its own](https://proea.app/en/ea/mtr-source?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=ladder_mtr).

Two of the 19 desks are complete here under MIT: [ICT Levels Desk](../indicators/ict-levels-desk-mit.pine) and [Value Envelope](../indicators/value-envelope-mit.pine). An earlier release of Drift Desk, 1.3.0, is in [proea-free-pine](https://github.com/srarr/proea-free-pine), also MIT. If one is all you need, take it free.

<details>
<summary><b>Which full desk goes with which free script</b></summary>

Everything in this table is in the [Complete Suite, $149 once][suite-full].

| Free script (lines) | In Pine Pro Library, $49 once | Sold on its own | What the paid file adds |
|---|---|---|---|
| Fractal Model (359) | [Fractal Model Desk][fm-desk], 1,220 lines + strategy twin | | The delivery review (V reversal, displacement, decisive close), projections, 24 setups kept, the latest five listed with the reason each one passed or ended, a strategy version, and a lab with the 108 settings we tested. None of the 108 held up |
| CRT (97) | The same Fractal Model Desk | | The same. The CISD, C3 and C4 are free in Fractal Model |
| Gold Session Pools (166) | [Gold Sweep Desk][gold-desk], 1,054 lines + strategy twin | [Gold Sweep Desk Pro][gold-pro], $49 | The flip through the opposite gap, the plan and its record; Pro: SMT with silver, an 8-market Radar |
| IFVG (66) | [IFVG Desk][ifvg-desk], 1,258 lines + strategy twin | | Entry model, New York window, checks, stop, target, size and history |
| Opening Range 5/15/30 (227) | [Opening Range Desk][orb-desk], 951 lines + strategy twin | [Opening Range Desk Pro][orb-pro], $49 | Targets before the breakout, a plan, filters and a volume check; Pro: a grade for each setup, an 8-market Radar |
| ATR Trailing Stop (122) | [Drift Desk][drift-desk], 1,200 lines + strategy twin | [Drift Desk Premium][drift-pro], $49 | A trail that leans with candle pressure, entry checks and a plan at each flip. An earlier release, 1.3.0, is [free under MIT](https://github.com/srarr/proea-free-pine); the library's 1.5.0 adds a long-only switch, markets without volume and the strategy file. Premium: the bigger trend, fees in R, a 20-symbol scan |
| Previous Hour High & Low (100) | [Range Verdict Desk][rv-desk], 442 lines | [Range Verdict Pro][rv-pro], $49 | One frozen plan an hour in a New York window; Pro: sizing, eight markets and a strategy |
| Donchian Breakout 20/10 in R (158) | [Breakaway Desk][breakaway-desk], 1,211 lines + strategy twin | [Breakaway Desk Premium][breakaway-pro], $49 | A different breakout: a close through the last swing, then a limit order in the gap it left; Premium: the same rule as this script across six crypto perpetuals, a strategy twin and a Research Lab with costs |
| Risk Ticket (145) | [Signal Desk][signal-desk], 866 lines + strategy twin | [Signal Desk Premium][signal-pro], $49 | It finds and grades the trade, and doesn't size it; Premium: sizing for shares, contracts, lots or coins, an entry checklist, day locks, a 20-market Radar |
| Order Blocks & FVG (115) | [Supply & Demand Desk][supply-demand], 615 lines + strategy twin | [SMC AI-Scored Toolkit][smc], $39 | Its own supply and demand zones, followed to a plan, with no score; Toolkit: a 0–100 score, resolution tracking and a trade-plan ticket |
| Prop Drawdown Lines (86) | | [Prop Firm Challenge Toolkit][prop], $29 | Firm presets, a verdict and health score, several positions |
| Trade Log in R (262) | | [TradeLens][tradelens], a journal (price on its page) | Reads MT4, MT5 and broker CSV files instead of typed trades |
| ICT Killzones (1,203) | ICT Levels Desk, free here under MIT | | Nothing: the same rules |

</details>

Trading involves substantial risk of loss. These are engineering tools, not financial advice.

[fm-desk]: https://proea.app/en/pine-library/fractal-model-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_fractal-model
[ifvg-desk]: https://proea.app/en/pine-library/ifvg-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_ifvg
[gold-desk]: https://proea.app/en/pine-library/gold-sweep-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_gold
[gold-pro]: https://proea.app/en/premium-vault/gold-sweep-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_gold-pro
[smc]: https://proea.app/en/indicators/smc?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_smc
[prop]: https://proea.app/en/indicators/prop?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_prop
[suite-full]: https://proea.app/en/pricing?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_suite#suite
[orb-desk]: https://proea.app/en/pine-library/opening-range-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_opening-range
[orb-pro]: https://proea.app/en/premium-vault/opening-range-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_opening-range-pro
[rv-desk]: https://proea.app/en/pine-library/range-verdict?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_range-verdict
[rv-pro]: https://proea.app/en/premium-vault/range-verdict?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_range-verdict-pro
[tradelens]: https://proea.app/en/tradelens?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_tradelens
[breakaway-desk]: https://proea.app/en/pine-library/breakaway-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_breakaway-desk
[signal-desk]: https://proea.app/en/pine-library/signal-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_signal-desk
[supply-demand]: https://proea.app/en/pine-library/supply-demand-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_supply-demand
[drift-desk]: https://proea.app/en/pine-library/drift-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_drift
[drift-pro]: https://proea.app/en/premium-vault/drift-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_drift-premium
[breakaway-pro]: https://proea.app/en/premium-vault/breakaway-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_breakaway-premium
[signal-pro]: https://proea.app/en/premium-vault/signal-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=full_signal-premium
