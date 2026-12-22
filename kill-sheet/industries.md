# On markets that rose: ten US industries, 1930 to 2024

The Kill Sheet's [first study on real
prices](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/README.md#does-it-work-we-measured-it) used
dollar rates, which hardly rise over the years. Until version 2.5.0 the sheet had a hole that such prices can't show:
on a market that rises, buying at random times often came out ALIVE. We closed it, and measured that [on prices we
made up](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/README.md#a-market-that-rose). This study asks
what happens on real ones. The code is
[`industries.mjs`](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/industries.mjs).

**The order.** The design below was committed before the first run on the real prices, and the results in a commit of
their own after it. `git log --stat -- kill-sheet/industries.md kill-sheet/industries.json` shows both. It can't show
that nobody looked at an earlier run: for that you have our word.

## The design

**The prices.** "10 Industry Portfolios [Daily]" from [Kenneth French's data
library](https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html): what the shares of ten US
industries returned each day, dividends included, large companies counting for more. We use the 25,921 days from July
1, 1926 to January 31, 2025, and turn each industry's returns into one price that starts at 100. The file belongs to
its authors, so it isn't here: the script downloads it. The library adds days each month, so the script checks the
days up to that date and stops if any of them was revised.

**The rules.** The three of the first study, with the same settings: channel breakout (68), moving average cross (88)
and Bollinger reversion (100). They only buy: where the first study sold short, this one is out of the market. A rule
decides on one day's close and trades at the next. A trade pays 0.1% of its size for the round trip, and money that is
out of the market earns nothing.

**The picks.** For each industry and rule, every setting trades ten years, starting in 1930, 1935 and so on to 2010.
These are the start years of the first study, carried back as far as the file goes. The pick is the setting with the
largest t-statistic among those with at least 30 trades, if it made money. That is up to 510 picks: 10 industries, 3
rules, 17 start years. The sheet gets each pick as the best of 68, 88 or 100 versions of one idea. Then the pick
trades the next five years.

**Before and after.** "The trades alone pass" is what ALIVE meant until version 2.5.0: luck does this well less than 1
time in 20, after the search. ALIVE now needs a second pass, with the market's own move taken out.

**The next five years, less the market's own move.** Each trade is compared with holding the industry for as many days
at the average day of those same five years. What is left is timing, less the cost. This measure leans a little: a
rule that follows a rise looks somewhat worse than it is, one that buys a fall somewhat better. The worlds below show
by how much.

**The coin.** For each industry and start year, 40 coins that are in the market half of the time and 40 that are in it
five days in six. They only buy, know nothing, are the only version, and pay no cost, which makes it harder for the
sheet.

**What is independent.** Not 510 picks. Industries rise and fall together, and so do three rules on one industry.
There are 17 separate stretches of five years after a pick, and only 9 separate stretches of ten years to pick from,
because neighbouring start years share half of theirs. So:

- Every 95% interval counts start years, not picks. When neighbours lean the same way it gets wider and counts half as
  many. On made-up numbers with this overlap it held the truth 92 to 96 times in 100. Counting picks held it 24 to 86
  times in 100.
- The whole study runs again on 300 worlds in which nothing can be timed. They have the same days in the same order,
  and one coin a day turns every industry's distance from its own average day up or down. So the rise, the wild days
  and the way industries move together stay. "p" is how often such a world is as far from the usual one as the real
  prices are, on either side.

**Six questions, and what counts against the sheet.** Each can end as against, for, or can't tell.

1. *Does it call a coin ALIVE?* Against, if for either coin the whole interval lies above 5%.
2. *Does it call the best of many ALIVE in worlds where nothing can be timed?* Against, if it is more than 5% of the
   picks, by more than twice the noise of 300 worlds.
3. *Did the ALIVE picks earn anything in the next five years, less the market's own move?* Against, if the average is
   zero or less. Can't tell, if the interval holds zero.
4. *Did they do better than the other picks from the same start year?* Judged like 3, on the same number.
5. *Does it promise too much?* Against, if what came, less what the sheet expected, lies below zero with its whole
   interval: for all the picks or for ALIVE, as the trades stand or less the market's own move. If more came than
   expected, that is no point for the sheet: a rising market pays everybody who is in it.
6. *Did the second pass take ALIVE away from the right ones?* Against, if the picks that lost it did as well in the
   next five years as those that kept it, less the market's own move.

Everything else on this page is description, also the numbers for each rule and for the picks before and after 1975.
Six questions with a 1 in 20 error each give at least one wrong answer about 1 time in 4 by luck, if they were
separate.

**What it can't show.** We tried the code on made-up prices with nothing to time. There 13 of 503 picks came out
ALIVE, from 8 start years, and the interval on their next five years was about 2% a year to each side. So an edge
smaller than that will end as "can't tell". Questions 4 and 5 ended as against, which is right on such prices: there
is nothing to find. The kill line is not in this study.

**What we knew before.** That US shares rose over the century. The results on dollar rates and on made-up prices,
which are in the README. And that a coin that buys the S&P 500 is called ALIVE 4% to 8% of the time: that index is
made of the same shares, so question 1 is not new. We had looked at this file's headings, dates and number of rows,
and at none of its results.

**What to keep in mind.** Nobody could buy a whole industry for 0.1% in 1930, or for most of this time. It cost far
more. In the early decades many shares didn't trade every day, so an index of them follows its own last days more than
anybody could have used. The trade at the next close takes out some of that, not all.

## What came out

Run on December 22, 2026, with the file of that month. **Of the six questions, one came out for the sheet, five
can't tell, and none against.** The five are no praise: 17 start years are too few to tell.

A second run later that day, with the code as the design's commit has it, wrote the same `industries.json`, byte for
byte. A second program, written apart from this one, found the same picks and the same states in the same prices. In 300
worlds of its own, 3.8% of the picks were ALIVE.

| A year, in % of the position | Picks | Start years | The backtest | The sheet expects | The next five years | Made money |
|---|--:|--:|--:|--:|--:|--:|
| Every pick | 493 | 17 | 8.38% | 3.61% | 5.76% | 403 of 493 |
| The trades alone pass | 224 | 17 | 11.09% | 6.27% | 7.02% | 191 of 224 |
| ALIVE | 85 | 14 | 11.38% | 7.02% | 7.65% | 72 of 85 |
| IN DOUBT | 320 | 17 | 9.04% | 3.69% | 6.12% | 271 of 320 |
| DEAD | 88 | 17 | 3.1% | 0% | 2.64% | 60 of 88 |

Four picks in five made money, because the market rose. The picks were in the market 43% of the time. The industries
themselves grew by 11.68% a year in the same five years. Less the market's own move, this is left after costs:

| The same, less the market's own move | The backtest | The sheet expects | The next five years | 95% interval | Beat it |
|---|--:|--:|--:|--:|--:|
| Every pick, timing only | 3.27% | 0.58% | 0.26% | −1.16% to 1.67% | 249 of 493 |
| The trades alone pass, timing only | 4.35% | 1.1% | 1.17% | −1.17% to 3.5% | 133 of 224 |
| ALIVE, timing only | 6.39% | 2.54% | 2.3% | −0.15% to 4.74% | 60 of 85 |
| IN DOUBT, timing only | 3.12% | 0.22% | 0.3% | −1.17% to 1.77% | 163 of 320 |
| DEAD, timing only | 0.8% | 0.01% | −1.87% | −3.33% to −0.42% | 26 of 88 |

**The six answers.**

1. *A coin.* **Can't tell.** In the market half of the time it was ALIVE 4.8% of the time (interval 4% to 5.7%), five
   days in six 4% (2.4% to 5.6%). Both intervals reach over 5%. The trades alone passed 46.9% and 61.4% of the time.
   The worst start year was 8.5%, from 1995.
2. *Worlds where nothing can be timed.* **For.** 3.8% of the picks were ALIVE there, and 37.4% passed on the trades
   alone. By rule it was 2% for the breakout, 3.2% for the averages and 6.3% for Bollinger, where the sheet counts the
   settings too kindly, as the README says.
3. *What ALIVE earned.* **Can't tell.** 2.3% a year over the market's own move, and the interval holds zero.
4. *ALIVE and the rest.* **Can't tell.** 0.76% a year better than the other picks from the same start year (−1.62% to
   3.13%).
5. *Too much promised.* **Can't tell.** What came was 2.15% a year more than the sheet expected (0.44% to 3.87%),
   which is the rising market. Less the market's own move it was 0.33% less (−1.5% to 0.85%). For ALIVE it was 0.63%
   more and 0.24% less.
6. *The second pass.* **Can't tell.** The picks that kept ALIVE did 1.02% a year better than those that lost it
   (−1.08% to 3.13%).

| | The real prices | The worlds, on average | 95 of 100 worlds | p |
|---|--:|--:|--:|--:|
| Picks that pass on the trades alone | 45.44% | 37.42% | 25.39% to 51.28% | 0.299 |
| Picks called ALIVE | 17.24% | 3.82% | 1.59% to 6.92% | 0.007 |
| Picks called DEAD | 17.85% | 21.15% | 10.83% to 33.13% | 0.585 |
| Every pick, the next five years, timing only | 0.26% | −0.68% | −1.27% to −0.11% | 0.013 |
| ALIVE, the next five years, timing only | 2.3% | −0.55% | −2.77% to 1.85% | 0.027 |
| ALIVE over the rest, timing only | 0.76% | 0.2% | −1.95% to 2.86% | 0.631 |

**More was ALIVE than luck gives, but only in the old years.** No world had as many ALIVE picks as the real prices: the
most was 9.3%, so p is the smallest that 300 worlds can show. But 71 of the 85 start before 1975. That is 28.1% of the
253 picks of those years, so something in those days, and not only their rise, suited rules like these on paper. From
1975 on it was 14 of 240, or 5.8%, and the worlds give that too.

**What ALIVE earned is just as old.** In each of the eight start years up to 1965 the ALIVE picks beat the market's own
move in the next five years. In each of the six later ones that had any, they fell behind it. The 71 made 3.19% a year
over it, and the 14 lost 2.22% a year against it. So whatever ALIVE was worth here, it was worth it when nobody could
trade it at our cost, and when old indexes leaned on their own last days (see "What to keep in mind"). Fourteen picks
from five start years are too few for an interval, so they don't prove that ALIVE is worth nothing since.

**Zero is not what luck gives here.** A pick pays for its trades, 0.66% a year on the real prices, so where nothing can
be timed it ends at −0.68%. That is the mark to hold the second table to. DEAD is the only row whose interval leaves
zero out, but −0.68% lies inside it: no sign that DEAD picks do worse than luck. Every pick together did better than
−0.68% (p = 0.013), and that is old too: 1.46% a year for the picks from before 1975, and −1.01% since.

We held thirteen numbers beside the worlds. The table has six of them, `industries.json` has all. Six have a p under
0.05, and they are not six findings: three count the same ALIVE picks, three the same five years.

**How little 493 picks are.** 17.2% of them were ALIVE, and the interval runs from 4.3% to 30.2%: on that they tell as
much as about 45 separate picks would. On what ALIVE earned, the 85 tell as much as about 20.

**Check it.** `node --test kill-sheet/industries.test.mjs` works the results on this page out again from the picks, the
coins and the worlds in [`industries.json`](https://github.com/srarr/proea-indicators/blob/main/kill-sheet/industries.json),
and `node kill-sheet/industries.mjs --check` runs the made-up prices again. Neither needs the network, so neither can
check the picks themselves. The full run can. It downloads the prices, and took us 17 and 34 minutes on a busy computer
with four cores.
