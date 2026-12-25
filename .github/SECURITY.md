# Security

## Report something in private

Use [GitHub's private vulnerability reporting](https://github.com/srarr/proea-indicators/security/advisories/new) or the
[ProEA contact page](https://proea.app/en/contact?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=security).
Please don't open a public issue, and don't send anybody's real trades. Say which file, which command and what happens.

What we want to hear about: a trade file or a price file that makes a tool run code, or write where nobody asked it to; a
page or a command here that sends anything; a way to make the MCP server overwrite a file; a script that could mislead by
design; a link that leads somewhere unsafe.

Fixes go into the `main` branch. Check against its newest commit first.

## What each part reads, writes and sends

| Part | Reads | Writes | Sends |
|---|---|---|---|
| Scripts for TradingView (`indicators/`, `strategies/`) | Chart data, inside TradingView | Nothing | Nothing by themselves. An alert goes where you point it, with the tokens you typed into the settings |
| `SafePreTradeCheck.mqh` (`mql5/`) | Prices, symbol data and free margin, inside MetaTrader | Nothing | Nothing, and no orders |
| The page from disk (`kill-sheet/kill-sheet.html`) | The files you drop on it | The picture you save and the text you copy | Nothing. Its own policy blocks background requests, and it stores nothing in the browser |
| The Kill Sheet command (`kill-sheet/cli.mjs`, and its copy in `skills/`) | The files you name, and `kill-sheet-tries.csv` in the folder you work in when you don't say `--tries` | The report and the picture you ask for (`--html`, `--card`), over a file of the same name. One row in `kill-sheet-tries.csv` when you write a version down | Nothing |
| Ghost Days' page from disk (`ghost-days/ghost-days.html`) | The price file you drop on it | The picture you save. In this browser: your ticket for each market name, and the price file only when you press **Keep this file in this browser**, until you press **Remove it** | Nothing. Its own policy blocks background requests |
| The Ghost Days command (`ghost-days/cli.mjs`, and its copy in `skills/`) | The price file you name. Without one, our example beside it. With npx, `ghost-days open` (`cli/main.mjs`) hands the page above to your browser | The page and the picture you ask for (`--html`, `--card`), over a file of the same name | Nothing |
| The overlap command (`overlap/overlap.mjs`, and its copy in `skills/`) | The price file you name | Nothing | Nothing |
| The MCP server (`mcp/server.mjs`) | The tables your agent names, and the count file | A report or a picture, never over a file that exists. Rows in the count file, `kill-sheet-tries.csv`: in the folder the app starts it in, in your home folder when that one can't be written, or where your agent says. A copy of trades given as text, in the system's temporary folder, deleted after the answer | Its answers, to the app that started it |
| `kill-sheet/industries.mjs`, a study | The price file you name, or the one it downloads from Kenneth French's data library | `kill-sheet/industries.json` | Only the request for that file |
| `ghost-days/newest.mjs`, for contributors | The two examples in `ghost-days/data/`, and the swaps of two public pools | The examples with their newest days, here and in `skills/`, the page and pictures made of them, and the lines about them in `ghost-days/README.md` and `ghost-days/data/README.md` | Which blocks of which pool it wants, to six public nodes: `rpc.flashbots.net`, `rpc.mevblocker.io`, `eth.api.pocket.network`, `arb1.arbitrum.io`, `public-arb-mainnet.fastnode.io` and `arb-one.api.pocket.network` |
| `scripts/compile.mjs`, for contributors | The scripts in this repository | Nothing | The scripts' source, to TradingView's compiler |
| `scripts/hosted.mjs`, for contributors | The example files in this repository | Nothing | It opens the page on proea.app in a browser, as a visitor would |
| The other build scripts, studies and tests, for contributors | Files in this repository | Pages, pictures and numbers in this repository. The tests also use the system's temporary folder | Nothing |

The tools you run have no dependency and no install script. `hosted.mjs`, `film.mjs` and `social.mjs`, for contributors, need Playwright. The same sheet
[on proea.app](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=security_kill-sheet)
is a page of a website: the site counts that it was used, and sends nothing from your trades.

## What to know before you run it

- **A report holds your trades.** The page that `--html` writes has the whole list in it, or for Ghost Days your prices, and the picture shows the name
  of your file. Look before you share one.
- **The MCP server has the rights of the app that starts it.** It is no sandbox. It opens tables only (.csv, .tsv,
  .txt, .htm, .html and .xlsx), any of them that your account on the computer may read, and an error never repeats a line of
  the file. The answer goes to your
  agent, and so to the company behind it. Read what your agent asks for before you allow it.
- **`npx github:srarr/proea-indicators` runs the code that is on our `main` branch at that moment.** To run the same code
  each time, read a commit and put its full id behind a `#`:

  ```sh
  npx -y github:srarr/proea-indicators#<full commit id> trades.csv --tries 100
  ```

  In an MCP setting the same text stands in `args`: `"github:srarr/proea-indicators#<full commit id>"`. Or clone the
  repository, check that commit out and start `node mcp/server.mjs`. A tag can be moved, a commit id can't.
- **The Claude Code plugin has two servers.** It starts the local one above, and connects to ProEA's own at
  `proea.app/api/mcp` for its two Pine skills. What those two skills send there leaves your computer. The Kill Sheet,
  Ghost Days and the duplicate finder never use it.
- **A webhook alert can move real money.** Anybody who has your receiver's address and token can send it an order. Keep
  both out of screenshots, issues and published scripts.
- **The GitHub Action shows its result to everybody who can see the repository.** `action.yml` starts `scripts/action.mjs`
  on GitHub's computer. It reads the tables you name, and `kill-sheet-tries.csv` when you give no count. It writes the job's
  summary, and a folder in the runner's temporary folder with the numbers, and with the picture and the page when you ask for
  them. It sends nothing and asks for no permission. [Its page](../docs/action.md) says how to pin it to a commit.
