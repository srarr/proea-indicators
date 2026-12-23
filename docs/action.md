# A Kill Sheet on every change

> **In a public repository, everyone can read the summary and the log, and so your results.** The list of trades is public
> too, from the moment you commit it, and it stays in the history after you delete it. Use a private repository for a
> strategy that you don't want to show.

You keep your strategies in a repository. This action reads the list of trades you export, and writes a Kill Sheet into the
summary of each run: whether luck does as well after your search, what to expect from a trade now, what kills it, and the
fall at which to switch it off.

**It doesn't run your strategy.** It judges the file you commit. If you change the script and don't export a new list, the
sheet is about the old one.

## Start

1. Export the list of trades. On TradingView: open the Strategy Report, the **List of trades** tab, and press **Download**.
   A MetaTrader report (HTML or XLSX) works too, and so does any table with a profit column, up to 20,000 trades.
2. Commit it, for example as `exports/breakout.csv`.
3. Save this as `.github/workflows/kill-sheet.yml`, with your own number at `tries`:

```yaml
name: Kill Sheet
on:
  push:
    paths: ["exports/**", "kill-sheet-tries.csv", ".github/workflows/kill-sheet.yml"]
  workflow_dispatch:
permissions:
  contents: read
jobs:
  kill-sheet:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: srarr/proea-indicators@main
        with:
          file: exports/breakout.csv
          tries: 100
```

4. Push, open the **Actions** tab and then the run. The sheet stands on the run's summary page.

For other people's pull requests, add `pull_request:` under `on:`. It needs no secret, no key and no write permission, and
it writes no comment. GitHub downloads the action. After that it makes no network call.

## Inputs

| Input | What it takes | Default |
|---|---|---|
| `file` | Required. The list of trades. A path, a pattern, or several of them, one a line. In a pattern, `*` and `?` stay inside one folder, and `**` goes through all of them: `exports/**/*.csv`. One that starts with `*` needs quotes: `"*.csv"` | |
| `tries` | Every version you looked at, the ones you threw away too, such as `100`. Or the path of a CSV that counts them | Empty: `kill-sheet-tries.csv` in the top folder if it is there. If not, a file that would pass reads NOT COUNTED, never ALIVE |
| `max-loss` | The most you can lose, to get the size that fits it. Money, such as `5000`, or a share of the account, such as `20%`, when the size grows with the account | Empty |
| `fail-on` | When the job turns red: `never`, `dead`, or `doubt` | `never` |
| `card` | `true` saves the picture of each sheet, as SVG | `false` |
| `report` | `true` saves the page with the slider, as HTML. Every trade is in it | `false` |

| Output | What it holds |
|---|---|
| `state` | `alive`, `not-counted`, `doubt` or `dead`. With several files, the worst one, in that order. Empty when no file could be read |
| `json` | The path of a JSON file with every number |
| `folder` | The path of the folder with that JSON file, the pictures and the pages |

- **`fail-on: doubt` also stops on DEAD and on NOT COUNTED**, so nobody turns a red job green by leaving the count out.
  With `fail-on: dead` it can turn green that way, because that stops on DEAD only.
- **A file that is missing or can't be read turns the job red**, also with `fail-on: never`. The other files still get
  their sheet.
- **A green job is no proof.** ALIVE means that this file didn't kill the backtest, and nothing more. A real edge can be IN
  DOUBT or DEAD, so a red job isn't proof either. [What it gets wrong, in numbers](../kill-sheet/README.md#does-it-work-we-measured-it).

## The count

A number that you typed once is wrong after the next search. So keep the count in a file. Start it with what you tried
before, then write each version down as you try it:

```sh
npx github:srarr/proea-indicators tried "all I tried before today" --idea rsi --count 100
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea rsi
```

Without the first line the count starts at 1, and the sheet is far too kind. Each line adds a row to `kill-sheet-tries.csv`
in the folder you are in. Commit that file and take `tries` out of the workflow. The action then takes the count from it.

- **A number at `tries` counts as versions of one idea.** When they came from several ideas, luck had more to pick from, and
  the sheet is too kind. The file counts the ideas too.
- **One count holds for every file in the step.** Give strategies from different searches a step each, with a count of
  their own.

[How to count](../kill-sheet/README.md#how-to-count-your-versions).

## Several strategies, and a job that turns red

```yaml
      - uses: srarr/proea-indicators@main
        with:
          file: |
            exports/breakout.csv
            exports/gold/*.csv
          tries: 100
          max-loss: 5000
          fail-on: dead
```

## Keep the picture and the page

Give the step an `id`, and upload its folder in the next one. In a public repository other people can download it, with
every trade in the page. `if: always()` uploads it from a red job too.

<pre><code>      - uses: srarr/proea-indicators@main
        id: sheet
        with:
          file: exports/breakout.csv
          tries: 100
          card: true
          report: true
      - if: always()
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: kill-sheet
          path: &#36;&#123;&#123; steps.sheet.outputs.folder &#125;&#125;
</code></pre>

## Pin it to one commit

`@main` runs the code that is on our `main` branch at that moment. To run the same code each time, read a commit and put
its full id there. This prints the newest one:

```sh
git ls-remote https://github.com/srarr/proea-indicators main
```

```yaml
      - uses: srarr/proea-indicators@<the full id, 40 characters>
```

A branch or a tag can be moved. A commit id can't. The cost: you don't get our fixes until you change the id.

## What it needs, and where it stops

- **Node 20 or newer, and bash.** GitHub's own Linux, Windows and macOS runners have both. If your own
  runner has no Node, put `actions/setup-node` before this step.
- **It opens tables only:** `.csv`, `.tsv`, `.txt`, `.htm`, `.html` and `.xlsx`, also at the end of a link.
- **Names and symbols are shown as plain text.** A pull request can't put a link, a picture or a command into your summary
  through the name of a file. Don't run this, or any action, on somebody else's pull request with `pull_request_target`.
- **GitHub shows 1 MiB of summary for a step.** A sheet usually takes less than 3 KB. What doesn't fit is left out, the
  summary says so, and the JSON file has its numbers.
- **It judges lists of closed trades only.** Daily returns, equity curves and a profit for each day are refused with a
  sentence, and the job turns red. The [page and the command line](../kill-sheet/README.md#daily-returns-and-equity-curves)
  read returns and equity curves, with the prices of the market beside them.
- **It has no input for live trades**, for one market out of several, for the trades marked as out of sample, or for the
  account a backtest started with. The [command line](../kill-sheet/README.md) has them.

What it reads and writes: [SECURITY.md](../.github/SECURITY.md). The code: [`action.yml`](../action.yml) and
[`scripts/action.mjs`](../scripts/action.mjs), MIT. This is a test of a file, not financial advice.
