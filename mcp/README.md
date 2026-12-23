# The same tools for your AI agent

An agent that writes strategies can try a hundred versions in an afternoon, and then it tells you about one. This server gives it a place to write each one down, and a sheet that judges the winner by that count.

It runs on your computer, over stdio: no key, no account, no limit on calls. It sends nothing. You need [Node](https://nodejs.org) 20 or newer, and git for the lines below.

## Add it

| App | The line | Run by us |
|---|---|---|
| Claude Code | `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` | yes |
| Codex | `codex mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` | yes |
| Gemini CLI | `gemini mcp add kill-sheet npx -y github:srarr/proea-indicators mcp` | yes |
| OpenClaw | `openclaw mcp add kill-sheet --command npx --arg -y --arg github:srarr/proea-indicators --arg mcp`. While its Gateway runs, add `--no-probe` | no, from [its docs](https://docs.openclaw.ai/cli/mcp/registry) |
| VS Code | `code --add-mcp '{"name":"kill-sheet","type":"stdio","command":"npx","args":["-y","github:srarr/proea-indicators","mcp"]}'` in a Bash shell | no, from [its docs](https://code.visualstudio.com/docs/agents/reference/mcp-configuration) |
| Cursor (its docs say Grok Build) | the JSON below in `~/.cursor/mcp.json`, or in `.cursor/mcp.json` for one project | no, from [its docs](https://docs.grok.com/build/agents-window/mcp) |
| Claude Desktop | Settings, Developer, Edit Config: the JSON below in `claude_desktop_config.json`. Then quit the app and start it again | no, from [its docs](https://modelcontextprotocol.io/docs/develop/connect-local-servers) |
| Windsurf (its docs say Devin Desktop) | the JSON below in `~/.config/devin/mcp_config.json`. An older Windsurf reads `~/.codeium/windsurf/mcp_config.json` | no, from [its docs](https://docs.devin.ai/desktop/devin-local/customizations) |

```json
{
  "mcpServers": {
    "kill-sheet": { "command": "npx", "args": ["-y", "github:srarr/proea-indicators", "mcp"] }
  }
}
```

If the file has an `mcpServers` part already, add only the `kill-sheet` line to it. The [Claude Code plugin](../README.md#ask-your-ai) has the server in it, so with the plugin you add nothing.

**Want a faster start?** These lines ask GitHub at every start. On our computer that took about 5 seconds the first time and 2 after that. Install it once, and it starts in a fraction of a second and needs no network:

```bash
npm i -g github:srarr/proea-indicators
```

Then the command is `kill-sheet mcp`: write `kill-sheet mcp` in place of `npx -y github:srarr/proea-indicators mcp`. In the JSON that is `"command": "kill-sheet", "args": ["mcp"]`. It stays at that version until you run the install again. From a clone, the command is `node mcp/server.mjs`.

No file yet? Ask: *"Show me the kill sheet's example."*

Then ask: *"Search for a mean reversion rule on my file. Write every version down. Then tell me what kills the best one."*

## The tools

| Tool | What it does | Writes |
|---|---|---|
| `kill_sheet` | How often luck does as well after your search, what to expect from a trade now, what kills the backtest, when to switch it off. With live trades: how far they are from that line. With `prices` beside daily returns or an equity curve: the same, counted in months. With `max_loss`: the size that fits the most you can lose. With `example`: our own list, when you have none | nothing |
| `kill_sheet_report` | The same as a page with the slider, and as a picture | the two files you name, never over one that exists |
| `log_version` | One more version tried, or a whole grid with `count` | one row in `kill-sheet-tries.csv` |
| `count_versions` | How many versions of how many ideas so far | nothing |
| `duplicate_indicators` | Which indicators in a stack say the same thing, how many votes it holds, which to drop first. Plain names work, such as `ema 20` | nothing |
| `list_signals` | The 21 signals the one above knows, with their rules | nothing |

`kill-sheet-tries.csv` stands in the folder the server runs in, or in your home folder when the app starts it in one that can't be written. It is four columns: `time,idea,version,count`. Read it, correct it, or let your own script add rows. A new search on another strategy needs a new file: `count_file`.

## What it can't do

- **It can't see what nobody wrote down.** An agent that skips `log_version` gets a sheet that is too kind. Ask it for the count, and look at the file.
- **ALIVE is not "it works".** It means that this file didn't kill the backtest. [How each number is made, and how often it is wrong](../kill-sheet/README.md).
- **Your app's provider sees what the tools answer**, as it sees everything in the chat. The server itself sends nothing.
- **It opens tables only:** .csv, .tsv, .txt, .htm, .html and .xlsx. It refuses any other file, and an error never repeats a line of the file.
- It runs no backtest and gives no signal.

It speaks the MCP revision of 2026-07-28 and the four before it. The checks: `node --test mcp/test.mjs`.

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Not financial advice.
