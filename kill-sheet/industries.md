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

Not run yet.
