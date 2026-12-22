# The same tools for your AI agent

An agent that writes strategies can try a hundred versions in an afternoon, and then it tells you about one. This server gives it a place to write each one down, and a sheet that judges the winner by that count.

It runs on your computer, over stdio: no key, no account, no limit on calls, no network. You need [Node](https://nodejs.org) 20 or newer and git.

## Add it

| App | How |
|---|---|
| Claude Code | `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` |
| Codex | `codex mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` |
| Gemini CLI | `gemini mcp add kill-sheet npx -y github:srarr/proea-indicators mcp` |
| VS Code | `code --add-mcp '{"name":"kill-sheet","command":"npx","args":["-y","github:srarr/proea-indicators","mcp"]}'` |
| Cursor, Claude Desktop, Windsurf and others | the JSON below, in the app's MCP settings |

```json
{
  "mcpServers": {
    "kill-sheet": { "command": "npx", "args": ["-y", "github:srarr/proea-indicators", "mcp"] }
  }
}
```

The first start downloads this repository once and can take a few seconds. From a clone, the command is `node mcp/server.mjs`. The [Claude Code plugin](../README.md#ask-your-ai) already has it.

Then ask: *"Search for a mean reversion rule on my file. Write every version down. Then tell me what kills the best one."*

## The tools

| Tool | What it does | Writes |
|---|---|---|
| `kill_sheet` | How often luck does as well after your search, what to expect from a trade now, what kills the backtest, when to switch it off. With live trades: how far they are from that line | nothing |
| `kill_sheet_report` | The same as a page with the slider, and as a picture | the two files you name, never over one that exists |
| `log_version` | One more version tried, or a whole grid with `count` | one row in `kill-sheet-tries.csv` |
| `count_versions` | How many versions of how many ideas so far | nothing |
| `duplicate_indicators` | Which indicators in a stack say the same thing, how many votes it holds, which to drop first | nothing |
| `list_signals` | The 21 signals the one above knows, with their rules | nothing |

`kill-sheet-tries.csv` stands in the folder the server runs in, or in your home folder when the app starts it in one that can't be written. It is four columns: `time,idea,version,count`. Read it, correct it, or let your own script add rows. A new search on another strategy needs a new file: `count_file`.

## What it can't do

- **It can't see what nobody wrote down.** An agent that skips `log_version` gets a sheet that is too kind. Ask it for the count, and look at the file.
- **ALIVE is not "it works".** It means that this file didn't kill the backtest. [How each number is made, and how often it is wrong](../kill-sheet/README.md).
- **Your app's provider sees what the tools answer**, as it sees everything in the chat. The server itself sends nothing.
- It runs no backtest and gives no signal.

It speaks the MCP revision of 2026-07-28 and the four before it. The checks: `node --test mcp/test.mjs`.

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Not financial advice.
