# Contributing

A small change is welcome, and so is a first one. [ROADMAP.md](../ROADMAP.md) lists jobs that are open, with the files
and the proof for each.

| You have | Do this | Why |
|---|---|---|
| A typo, a dead link, a wrong number | Send it. The pencil on the file's page on GitHub is enough | It takes a minute to check |
| A broker's file the Kill Sheet can't read | Send it, recipe 1. No code? [Send the header and two made-up rows](https://github.com/srarr/proea-indicators/issues/new?template=kill_sheet_file.yml) | A line or two and a test. The best first job here |
| A picture, or a short page in your language | Send it, recipe 3 | It breaks nothing |
| A script that breaks its README's rule | Send the fix, with the symbol, timeframe and candle | The rule is written, so we can both check it |
| A way to make the Kill Sheet call luck ALIVE | [Tell us how you made it](https://github.com/srarr/proea-indicators/issues/new?template=break_it.yml) | We make 1,000 your way and publish the count, also when we can't repair it |
| A bug, and no fix for it | [Report it](https://github.com/srarr/proea-indicators/issues/new?template=bug_report.yml). An alert that a receiver rejected has [its own form](https://github.com/srarr/proea-indicators/issues/new?template=strategy_webhook.yml) | The form asks for what we need to see it too |
| A new indicator or strategy | [Ask first](https://github.com/srarr/proea-indicators/issues/new?template=script_request.yml), then recipe 2 | So that you don't write one that we can't take |
| Another rule for a script, or another way for the Kill Sheet to count | [Ask first](https://github.com/srarr/proea-indicators/issues/new?template=rule_request.yml), with its source | People's charts and alerts depend on it. For the Kill Sheet, its studies must run again |
| A new signal for the overlap engine | Not open | It is a maintainer's job: the number 21 and the published ranks are fixed in many files |
| A dependency, a network call, tracking, a score, a promise of profit | Not open | People run this beside their trades, and it says only what it measured |

You need Node 20 or newer and git. There is nothing to install. Press **Fork** on this repository's page, then get your copy,
make a branch in it and open the pull request from there:

```sh
git clone https://github.com/<your name>/proea-indicators && cd proea-indicators
git switch -c my-change
npm test
```

`npm test` runs every check, and so does [`test.yml`](workflows/test.yml) on each pull request, on Linux, Windows and
macOS. On your first pull request it may wait until we start it. On Windows, run the commands below in Git Bash.

## Recipe 1: teach the Kill Sheet a broker's file

1. **See what it says now:** `node kill-sheet/cli.mjs your-file.csv --tries 1`.
2. **Write the test,** in `kill-sheet/test.mjs`, beside the other platforms. Use the file's real header and two or three
   made-up rows, one win and one loss, with a day after the 12th. No names, no account numbers, no real trades.

   ```js
   test("a broker's file with names of its own: Closed and Booked EUR", () => {
     const text = "Closed;Instrument;Booked EUR\n02.01.2024;DAX;120,50\n13.01.2024;DAX;-80,25\n";
     assert.deepEqual(pnl(text), [120.5, -80.25]);
     assert.equal(warned(text), ""); // nothing was guessed, the dates neither
   });
   ```

   Run it alone, it has to fail: `node --test --test-name-pattern "Booked EUR" kill-sheet/test.mjs`. If it passes, send the
   test by itself: that file is then known to work.
3. **Teach the reader,** in `kill-sheet/reader.mjs`. It finds columns by their names, in small letters. For this file it takes
   one more word at the end of `PNL`, before its closing slash: `|^booked\b`. When a file has two profit columns, `RANK` says
   which one wins. In `parseTrades`, `OUT` holds the names of the closing date, `IN` those of the opening date, and `at` those
   of the size, the side and the symbol. When the reader guesses, it adds a warning, so do step 1 again and read what stands
   under "About the file".
4. **Pack the page and copy the files:**

   ```sh
   node kill-sheet/build.mjs
   (cd skills/kill-sheet/scripts && for f in *; do cp ../../../kill-sheet/$f .; done)
   ```

5. **Proof:** `node --test kill-sheet/test.mjs scripts/skills.test.mjs`, about half a minute.

## Recipe 2: add an indicator

1. `indicators/<name>/<name>.pine`: Pine v6, with the header of a neighbour and your name after its ©, and the
   [house rules](../AGENTS.md#house-rules-for-any-script-change). Two of them matter most: decide on closed candles, and
   never read a higher timeframe's candle before it is finished.
2. `indicators/<name>/README.md`: what it draws, how it decides, settings, alerts, install. Copy a neighbour's headings. No
   picture yet? Put the name in the list in `ROADMAP.md`.
3. `README.md`: a row in the table of indicators, with the number of alerts if there are any (`2 alerts`), and the new
   count in the badge (its text and its address), the line of links above the first `##` heading, and the line above the table (two
   numbers). The same count in `docs/free-or-paid.md` and in the seven pages of `docs/readme/`.
4. `AGENTS.md` and `strategies/bot-stack/README.md`: the same count, three numbers in one and one in the other.
5. `.github/ISSUE_TEMPLATE/bug_report.yml` and `script_request.yml`: its name in the list of scripts.
6. `CHANGELOG.md`: one line under `## [Unreleased]`, at the top. Add that heading if it isn't there. Leave the version
   numbers to us.
7. **Proof:** `node --test scripts/readme.test.mjs scripts/translations.test.mjs`. It names every place that still has the old count. Then
   `node scripts/compile.mjs`, which sends the scripts to TradingView's compiler and wants 0 errors and 0 warnings.

A strategy goes the same way under `strategies/`, with its row in `strategies/README.md` and its name in
`strategy_webhook.yml` too.

## Recipe 3: add a picture, or a page in your language

**A picture** of a script on a real chart: `assets/<name>.png`, as large as your screen gives (most of ours are 2,560 pixels
wide). Hide your account's name and every other indicator. Put it under the title of the script's page, say the symbol and
the timeframe in `alt`, and take the script out of the list in `ROADMAP.md`. A page without a folder of its own needs
`../assets/`.

```html
<img src="../../assets/<name>.png" alt="ATR Trailing Stop on EURUSD, 1 hour: three flips" width="100%">
```

**A page in your language:** `README.<code>.md` beside the English one, with a link to the other language under each title.
The short front page is in [`docs/readme/`](../docs/readme/), and `node --test scripts/translations.test.mjs` checks it.
[The Chinese page](../indicators/fractal-model/README.zh-CN.md) shows how. Keep every number, every limit and the names of
the settings as they are on the chart.

**Proof:** `node --test scripts/readme.test.mjs`, one second. It checks that every file, heading and picture that a
page links to is there.

## What we ask of every change

- Say what you ran and what it printed. A test that was made softer to pass is sent back.
- **Written with an AI?** Welcome, when you ran the checks and can explain each line.
- **License:** your contribution goes under the license that the file already carries, and you keep your copyright. A new
  file takes its folder's: MPL-2.0 in `indicators/<name>/`, MIT in the other code folders.
- Be kind: the [Contributor Covenant](CODE_OF_CONDUCT.md).

Found a hole, not a bug? [SECURITY.md](SECURITY.md) says how to tell us in private.

## For maintainers: publishing a script on TradingView

Its House Rules allow no links in published code. Take our link lines out and publish the copy, open source, under
MPL-2.0, with no paid product in the description:
`grep -vE '^// (Docs|Full desk|Full toolkit): ' <file>.pine > <file>-tv.pine`.
[`ict-killzones-levels.pine`](../indicators/ict-killzones-levels/ict-killzones-levels.pine) is a published copy and has no
such lines: add none.
