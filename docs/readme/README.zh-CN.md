# Ghost Days：先碰到止盈，还是先碰到止损？

[English](../../README.md) · 简体中文 · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**教科书说，止盈设在 2R，每 100 次有 33 次先碰到止盈。可是上午行情平静、当天还剩 10 小时的时候，实际是 18 次。** 教科书忘了，一天是会结束的。设好进场价、止损和止盈，就能看到你自己这笔交易的概率。你数据里过去的每一天，都是一个“幽灵”（ghost）：它在当天的同一时间从你的价格出发，你会看到它先碰到哪条线。这就是没有优势时的概率。你的进场方法必须跑赢它。

**[把你自己的交易放上去 →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_zh-cn_ghost-days)** 免费，MIT 许可，不用注册，不用安装。页面是英文的。打开就有 ETH 和 BTC，马上就能拖动。想看 NQ、黄金或股票，把从图表导出的文件拖进去，至少要有 64 天的数据。你的价格数据不会离开这个页面。

**你手里是回测，不是一笔交易？** 请看 [Kill Sheet](#kill-sheet你的回测是本事还是运气)。

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_zh-cn_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**也可以直接在终端里看。** 一行命令，不用文件，也不用注册。需要 Node 20 或更新版本，以及 git。

```bash
npx github:srarr/proea-indicators ghost-days
```

它会显示图里这笔交易的概率。在后面加上 `open`，就能自己拖动那几条线；加上 `prices.csv --stop 20 --target 40`，就用你自己的价格数据来算。输出是英文的。

图里是 12 月 18 日 14:00 的 ETH，上午行情平静。把止盈从 2R 拉近到 1R，先碰到止盈的次数就从每 100 次里的 18 次变成 38 次，先碰到止损的次数和原来差不多。页面能读 TradingView、MetaTrader、NinjaTrader 和 Sierra Chart 导出的文件。之后每天早上只要输入一行：现价、今天的最高价和最低价。

## 同一笔交易，换个时间进场

止损是平常一天波幅的五分之一，止盈是 2R，当天结束时一律平仓，变的只有进场时间。这里算的是全部日子，行情活跃的也在内，所以同样还剩 10 小时，这里是 24，上面是 18。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**这些都只是运气，能跑赢它的才算好的进场方法。** 还剩 10 小时的时候，要跑赢的是每 100 次里的 24 次，不是 33 次。还剩 3 小时的时候只有 7 次，但这不等于亏钱：那些交易大多两条线都没碰到，而且不管几点进场，不算成本，平均下来都接近不赚不赔。所以止盈放近一点，碰到的次数会变多，但光靠这一点并不会多赚。

**这些概率准吗？** 我们[事先写下了](../../ghost-days/PREREG.md)怎样算不合格：每 100 次差出超过 3 次。拿定参数时没用过的日子来检验，幽灵的最大偏差是 ETH 2.9、BTC 0.9、ARB 1.7。把单根 K 线打乱后算出的概率，偏差是 15.1、15.2 和 10.6。幽灵在 ETH 上只是勉强过关。还有一个公式，只要告诉它今天行情有多活跃，结果就和幽灵很接近。可见起主要作用的，是知道今天有多活跃。[全部数字和局限（英文）](../../ghost-days/README.md)。

**你已经做过的交易，跑赢运气了吗？** 这是下一个问题，回答它的工具要付费。[Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_zh-cn_ghost-desk) 会把你做过的每笔交易和它自己的那些幽灵放在一起重放，再把你的盈亏拆成市场、成交、方向、时机、出场和成本。页面是英文的。

## Kill Sheet：你的回测是本事，还是运气？

**把你的回测一直拖到它“死”为止。** 回测是拿旧行情重放一条交易规则，看它当时能赚多少。试 100 个版本，只留最好的那个，光靠运气也会像是有本事。Kill Sheet 把这些版本都算进去，告诉你还剩下什么：运气有多大机会做得一样好，一笔交易真正值多少，什么时候该停掉它。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**这个回测在十年真实行情上赚了 $41,804。** 它是同一条规则 100 组参数里最好的一组。把这 100 组算进去，运气大约每 5 次就有 1 次能做到这么好；一笔交易大约值 $71，而不是 $249。接下来的五年，它亏了 $16,418。

### 马上试

不用注册，不用 API key，交易记录不会离开你的电脑。它能读任何语言导出的 TradingView 交易清单。下载到本地的页面有中文界面；在线页面和终端还是英文的。

- **浏览器**：[打开 Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_zh-cn)。打开就是上面这个回测，不需要准备文件：按 **Kill it for me**，然后再打开你自己的交易清单。
- **终端**：`npx github:srarr/proea-indicators` 播放示例。后面加上 `trades.csv --tries 100` 就能检验你自己的。（需要 Node 20 或更新版本，以及 git。）
- **AI 应用**：运行 `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`，然后问它：*“检验 trades.csv，我大约试了 100 个版本。”* [Codex、Cursor、Gemini CLI 等](../../mcp/README.md)。应用会拿到检验结果里的数字；你贴进对话框的交易也会发给它，所以请给它文件路径。
- **离线**：下载 [`kill-sheet.html`](../../kill-sheet/kill-sheet.html)（点 **Download raw file**）。整个页面就是这一个文件，里面没有任何往外发送数据的代码。浏览器是简体中文的，它就显示中文，右上角可以切换。这些中文由机器翻译，还没有母语者检查过。

**手里只有每日收益或净值曲线？** 把它交易的那个市场的价格一起给它：`npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`，或者在页面上把两个文件都打开。这时它按月来数，因为一天不等于一笔交易，并且会扣掉市场本身的涨跌。没有价格，或者每月只有一行，它绝不会说 ALIVE。

### 它会告诉你什么

- **是运气吗？** 把你试过的全部版本算进去之后，给出 ALIVE（活着）、IN DOUBT（存疑）或 DEAD（死了）。文件里有每笔交易的价格、时间、方向和数量，而且每个品种至少做过五笔时，市场本身上涨不算本事。期权不在这项检验之内。ALIVE 不是保证，只表示这份文件没能杀死它。
- **一笔交易值多少？** 上面的回测显示 $249。扣掉“从 100 个里挑最好”带来的运气，大约剩 $71。
- **什么会杀死它？** 再多试多少个版本、每笔再多多少成本、或者错过多少笔盈利交易。去掉 168 笔里最好的 21 笔，它就没赚钱。
- **什么时候停掉它？** 它会为你的策略给出一个回撤幅度，回撤拖得越久，这个幅度越小。如果仓位随账户变大，它就是一条标记，每笔交易之后往上提一点。这条线也有代价：优势消失的策略里，有 61% 它抓不到。

**我们测过，也写明了它哪里不行。** 在真实美元汇率上，115 个“多中选优”的回测显示每年 3.95%，它的预期是 1.22%，之后五年实际是 0.24%：更接近，但还是太乐观。[全部数字和局限（英文）](../../kill-sheet/README.md#does-it-work-we-measured-it)。

## 策略是 AI 找的？把次数记下来

会自己搜索的 AI 会测试很多版本，只给你看一个。所以被它丢掉的那些也要算。下面的命令把每个版本记下来，再按总数检验最后的赢家：

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # 按 27 选 1 来检验
```

## 仓库里还有

- [重复指标检测](../../overlap/README.md)：RSI(14) 高于 50 和价格高于 27 EMA 是同一个信号。看看你的指标里哪些在说同一件事。
- [19 个免费的 TradingView 指标](../../README.md#indicators)和 [7 个策略](../../README.md#strategies)，Pine Script v6，全部开源。

---

这是[英文主页](../../README.md)的精简版。如有出入，以英文为准。由机器翻译，还没有母语者检查过。翻译有错？欢迎[提 issue](https://github.com/srarr/proea-indicators/issues/new/choose)。交易有重大亏损风险。这些是工程工具，不是投资建议。
