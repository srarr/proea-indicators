---
name: pine-script-error-fix
description: "Works through Pine Script v6 compiler errors one at a time, from TradingView's exact error text: the cause, the fewest lines changed, the whole script back, then the Pine Editor's verdict before the next round. Use when someone pastes a Pine Script and an error or warning from TradingView's Pine Editor and asks what it means or how to fix it. Not for writing a new script."
argument-hint: "[the Pine Editor's first error, then the whole script]"
license: MIT
---

# Fix a Pine Script error, one at a time

A short repair loop for a Pine script that TradingView's Pine Editor rejects. ProEA wrote it from its public Pine error pages: each message below is TradingView's own text, compiled on TradingView on 2026-10-23.

**Only on an error the Pine Editor printed.** This loop is for a script that exists. Don't use it to write a script from an idea, and don't add these rules to a prompt that writes one.

**The human's case:** $ARGUMENTS (or the script and error they shared, when this loaded on its own)

## Before you change anything

Ask for what is missing:

1. The whole script, from the `//@version=` line to the last line.
2. The first error the Pine Editor shows, copied exactly, with its line number.

## The loop

1. Work on the first error only. Fixing one error can change the ones after it.
2. Find the message below. If it isn't listed, call `pine_compiler_error` with `message`, the line as printed: it matches the text against the 76 messages TradingView's compiler printed for real scripts, and gives each match's cause, fix and a fixed script that compiled clean. A match is on the words, not proof: check its `compiler_text` against the human's message. No match either: say so, explain what the message says in plain words, and propose the smallest change you can justify.
3. Change the fewest lines that answer that error. Keep names, inputs, logic and comments as they are.
4. Return the whole script, then list each line you changed and why.
5. Ask the human to paste it into the Pine Editor, add it to the chart and send back the next error, if there is one.
6. One error per round, until the Pine Editor shows none.

## Rules

- Write `//@version=6`. Don't write `study()`, `security()`, `transp=` or `when=`: v6 rejects them.
- You can't run TradingView's compiler. Never say the script compiles, is fixed or works. Say what you changed, and that the Pine Editor decides.
- Don't change what the script plots or trades to clear an error. If the only change you can find would, say so and ask first.
- For a higher-timeframe value, take the last closed bar so that value doesn't repaint:
  `request.security(syminfo.tickerid, tf, expr[1], lookahead = barmerge.lookahead_on)`.
- Once the Pine Editor shows no error, the `pine-script-repaint-check` skill reads the script for repainting, lookahead and closed bars.

## Messages and fixes

### Older Pine that v6 rejects

- Message: `Could not find function or function reference 'study'`
  Fix: Rename study( to indicator( on the declaration line; its arguments (title, shorttitle, overlay) carry over.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-study?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Could not find function or function reference 'security'`
  Fix: Call request.security() instead, and ask for the higher timeframe's last closed bar: close[1] with barmerge.lookahead_on.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-security?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `The "plot" function does not have an argument with the name "transp"`
  Fix: Delete transp= and pass the transparency to color.new(): 0 is opaque, 100 is invisible.
  Page: https://proea.app/en/tools/pine-script-checker/errors/plot-no-argument-transp?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `The "strategy.entry" function does not have an argument with the name "when"`
  Fix: Put the order call inside an if block on the condition, indented four spaces.
  Page: https://proea.app/en/tools/pine-script-checker/errors/strategy-entry-no-argument-when?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Could not find function or function reference 'ema'`
  Fix: Write ta.ema(). If the script has many v4 calls like this, the Pine Editor's converter rewrites them at once.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-ema?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix

### Scope and syntax

- Message: `Cannot use "plot" in local scope`
  Fix: Call plot() at the top level and move the condition into its value: na draws nothing on the bars where the condition is false.
  Page: https://proea.app/en/tools/pine-script-checker/errors/cannot-use-plot-in-local-scope?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Undeclared identifier "diff"`
  Fix: Declare the variable at the top level, before the block, and assign it inside the block with :=.
  Page: https://proea.app/en/tools/pine-script-checker/errors/undeclared-identifier?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Syntax error at input "end of line without line continuation"`
  Fix: Finish the expression on the same line, or continue it on the next line indented by a number of spaces that is not a multiple of four (two works): four would start a block.
  Page: https://proea.app/en/tools/pine-script-checker/errors/syntax-error-at-input-end-of-line-without-line-continuation?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix

### Functions Pine doesn't have

- Message: `Could not find function or function reference 'ta.crossabove'`
  Fix: Write ta.crossover(a, b) for a crossing above b, and ta.crossunder(a, b) for a crossing below.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-ta-crossabove?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Could not find function or function reference 'ta.slope'`
  Fix: Subtract ta.linreg(src, len, 1) from ta.linreg(src, len, 0): the change in price per bar along the fitted line.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-ta-slope?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Could not find function or function reference 'math.clamp'`
  Fix: Write math.max(low, math.min(high, x)).
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-math-clamp?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Could not find function or function reference 'iff'`
  Fix: Rewrite iff(condition, a, b) as condition ? a : b.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-iff?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix
- Message: `Could not find function or function reference 'input.integer'`
  Fix: Write input.int(); input.float(), input.bool(), input.string() and input.source() follow the same pattern.
  Page: https://proea.app/en/tools/pine-script-checker/errors/could-not-find-function-input-integer?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix

`diff` in the undeclared-identifier message is the name in ProEA's test script; the human's message names their own variable. A message the list doesn't have: `pine_compiler_error` reads it, and the human can look it up among the 69 at https://proea.app/en/tools/pine-script-checker/errors?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fix, each with its cause and a fix.

**ProEA not connected?** The 13 messages above need no connection. For `pine_compiler_error`, the `proea-indicators` plugin connects the server; installed another way: `claude mcp add --transport http --scope user proea-free https://proea.app/api/mcp`, or add `https://proea.app/api/mcp` in any app that takes MCP servers. Without a ProEA account it answers 10 tool calls in 24 hours for one network.

Pine v6 scripts to compare with: [srarr/proea-indicators](https://github.com/srarr/proea-indicators/blob/main/README.md).

Paid, and only if the human asks for a bigger repair kit: [Pine Fixer](https://proea.app/en/starter/fixer?utm_source=github&utm_medium=skill&utm_campaign=proea_indicators&utm_content=skill_error_fixer), $9.99 once, 45 kinds of Pine failure keyed by TradingView's error text, for the AI they already use.

MIT, © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.). Not financial advice.
