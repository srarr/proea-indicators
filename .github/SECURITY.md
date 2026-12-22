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
| The page from disk (`kill-sheet/kill-sheet.html`) | The files you drop on it | Only the picture you save | Nothing. Its own policy blocks background requests, and it stores nothing in the browser |
| The Kill Sheet command (`kill-sheet/cli.mjs`) | The files you name | The report and the picture you ask for (`--html`, `--card`), over a file of the same name. One row in `kill-sheet-tries.csv` when you write a version down | Nothing |
| The overlap command (`overlap/overlap.mjs`) | The price file you name | Nothing | Nothing |
| The MCP server (`mcp/server.mjs`) | The files your agent names | A report or a picture, never over a file that exists. Rows in the count file. A copy of trades given as text, in the system's temporary folder, deleted after the answer | Its answers, to the app that started it |
| `scripts/compile.mjs`, for contributors | The scripts in this repository | Nothing | The scripts' source, to TradingView's compiler |

The Node tools have no dependency and no install script. The same sheet
[on proea.app](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=security_kill-sheet)
is a page of a website: the site counts that it was used, and sends nothing from your trades.

## What to know before you run it

- **A report holds your trades.** The page that `--html` writes has the whole list in it, and the picture shows the name
  of your file. Look before you share one.
- **The MCP server has the rights of the app that starts it.** It is no sandbox. It opens whatever file your agent names,
  if your user may read it, and an error can quote the first row of that file. The answer goes to your agent, and so to the
  company behind it. Read what your agent asks for before you allow it.
- **`npx github:srarr/proea-indicators` runs the code that is on our `main` branch at that moment.** To run the same code
  each time, read a commit and put its full id behind a `#`:

  ```sh
  npx -y github:srarr/proea-indicators#<full commit id> trades.csv --tries 100
  ```

  In an MCP setting the same text stands in `args`: `"github:srarr/proea-indicators#<full commit id>"`. Or clone the
  repository, check that commit out and start `node mcp/server.mjs`. A tag can be moved, a commit id can't.
- **The Claude Code plugin starts two servers:** the local one above, and ProEA's own at `proea.app/api/mcp`, for its two
  Pine skills. What those two skills send there leaves your computer. The Kill Sheet and the duplicate finder never use it.
- **A webhook alert can move real money.** Anybody who has your receiver's address and token can send it an order. Keep
  both out of screenshots, issues and published scripts.
- **The GitHub Action shows its result to everybody who can see the repository.** `action.yml` starts `scripts/action.mjs`
  on GitHub's computer. It reads the tables you name, and `kill-sheet-tries.csv` when you give no count. It writes the job's
  summary, and a folder in the runner's temporary folder with the numbers, and with the picture and the page when you ask for
  them. It sends nothing and asks for no permission. [Its page](../docs/action.md) says how to pin it to a commit.
