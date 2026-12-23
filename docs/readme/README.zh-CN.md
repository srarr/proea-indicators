# Kill Sheet：你的回测是本事，还是运气？

[English](../../README.md) · 简体中文 · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**把你的回测一直拖到它“死”为止。** 回测是拿旧行情重放一条交易规则，看它当时能赚多少。试 100 个版本，只留最好的那个，光靠运气也会像是有本事。Kill Sheet 把这些版本都算进去，告诉你还剩下什么：运气有多大机会做得一样好，一笔交易真正值多少，什么时候该停掉它。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**这个回测在十年真实行情上赚了 $41,804。** 它是同一条规则 100 组参数里最好的一组。把这 100 组算进去，运气大约每 5 次就有 1 次能做到这么好；一笔交易大约值 $71，而不是 $249。接下来的五年，它亏了 $16,418。

## 马上试

不用注册，不用 API key，交易记录不会离开你的电脑。它能读任何语言导出的 TradingView 交易清单。下载到本地的页面有中文界面；在线页面和终端还是英文的。

- **浏览器**：[打开 Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_zh-cn)。打开就是上面这个回测，不需要准备文件：按 **Kill it for me**，然后再打开你自己的交易清单。
- **终端**：`npx github:srarr/proea-indicators` 播放示例。后面加上 `trades.csv --tries 100` 就能检验你自己的。（需要 Node 20 或更新版本，以及 git。）
- **AI 应用**：运行 `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`，然后问它：*“检验 trades.csv，我大约试了 100 个版本。”* [Codex、Cursor、Gemini CLI 等](../../mcp/README.md)。应用会拿到检验结果里的数字；你贴进对话框的交易也会发给它，所以请给它文件路径。
- **离线**：下载 [`kill-sheet.html`](../../kill-sheet/kill-sheet.html)（点 **Download raw file**）。整个页面就是这一个文件，里面没有任何往外发送数据的代码。浏览器是简体中文的，它就显示中文，右上角可以切换。这些中文由机器翻译，还没有母语者检查过。

**手里只有每日收益或净值曲线？** 把它交易的那个市场的价格一起给它：`npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`，或者在页面上把两个文件都打开。这时它按月来数，因为一天不等于一笔交易，并且会扣掉市场本身的涨跌。没有价格，或者每月只有一行，它绝不会说 ALIVE。

## 它会告诉你什么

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
