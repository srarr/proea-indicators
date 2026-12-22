// The Kill Sheet's page in Simplified Chinese: every sentence, and the switch between English and 中文.
// License: MIT — © 2026 ProEA (FLAWLESS FRANCIUM CO., LTD.)
// SPDX-License-Identifier: MIT
//
//   import { chinese } from "./zh.mjs";
//   mount(root, { language: null, chinese });    // Chinese when the browser asks for it, and a switch at the top
//
// The English sentence stays the source. The page, the reader and the engine write English as before, and what lands on
// the page is looked up here: SAYS holds each sentence with holes for its numbers and names, and what is in a hole is
// carried over as it stands, so both languages show the same numbers. A sentence that isn't here stays English, and
// zh.test.mjs fails for it. To add or change one: write the English as the code writes it, and the Chinese beside it.
//
//   {n} a count   {m} money, a share or any other number   {d} a date   {o} the odds ("1 time in 5")
//   {v} versions ("256 versions of 3 ideas")   {t} a stamp   {w} words from the file   {l} a list of them   {y} symbols
//   A second one of a kind is {n2}. (a|b) is one of them, and (s) an s or none. The full stop at the end may be missing.
//
// The words are those of docs/readme/README.zh-CN.md. A machine wrote them, and no native reader has checked them yet.
import { clip, postLength } from "./words.mjs";

const TELL = "https://github.com/srarr/proea-indicators/issues/new/choose";

export const SAYS = [
  /* the page: the top */
  ["Kill Sheet: drag your backtest until it dies", "Kill Sheet：把你的回测一直拖到它“死”为止"],
  ["Is your backtest skill or luck?", "你的回测是本事，还是运气？"],
  ["A backtest is a trading rule tried on past prices.", "回测就是拿一条交易规则在过去的行情上试一遍。"],
  ["This one is an example.", "下面这个是示例。"],
  ["Open your own list of trades, or press Kill it for me.", "打开你自己的交易清单，或者按“替我杀死它”。"],
  ["Open your trades", "打开你的交易清单"],
  ["Your list of trades", "你的交易清单"],
  ["The trades since it went live", "实盘以来的交易"],
  ["Kill it for me", "替我杀死它"],
  ["· {w} · {n} trade(s), {d} to {d2}", "· {w} · {n} 笔交易，{d} 至 {d2}"],
  ["· {w} · {n} trade(s)", "· {w} · {n} 笔交易"],
  ["{n} trade(s), {d} to {d2}", "{n} 笔交易，{d} 至 {d2}"],
  ["{n} trade(s).", "{n} 笔交易。"],
  ["{m} winners.", "胜率 {m}。"],
  ["{m}.", "{m}。"],
  ["{n} trade(s), {m}.", "{n} 笔交易，{m}。"],
  ["Dead on arrival.", "一开始就是死的。"],
  ["It made no profit, so there is nothing to kill.", "它没有赚钱，所以没什么可杀的。"],
  ["Say how many versions you tried.", "先说你试过多少个版本。"],
  ["Then drag it until it dies, and ask whether your real costs are past that point.", "然后一直拖到它死，再问问自己：真实的成本是不是已经超过了那一点。"],
  ["You can still drag the cost and the best trades, and see what is left.", "你仍然可以拖动成本和最好的交易，看还剩下什么。"],
  ["Drag it until it dies.", "一直拖到它死为止。"],
  ["Made as the best of {v}.", "它是 {v}里最好的一个。"],
  ["The sheet below is still our example.", "下面仍然是我们的示例。"],
  ["The sheet below is still the file before.", "下面仍然是上一个文件。"],
  ["The sheet below is still {w}.", "下面仍然是“{w}”。"],
  ["Open your backtest first.", "请先打开你的回测。"],
  ["The sheet still shows our example, and your live trades can't be judged by it.", "页面上还是我们的示例，不能拿它来判断你的实盘交易。"],
  ["Reading your trades...", "正在读取你的交易…"],
  ["Reading {n} trade(s)...", "正在读取 {n} 笔交易…"],

  /* the example */
  ["Real prices, {m} in each trade, interest not counted.", "真实行情，每笔仓位 {m}，没有计算利息。"],
  ["We tried {n} settings on ten years and kept the best one.", "我们在十年行情上试了 {n} 组参数，只留下最好的一组。"],
  ["Then we ran it on the five years it had never seen.", "然后，我们让它去跑从没见过的后五年。"],
  ["Show the next five years", "看看后五年"],
  ["The next five years: {m}, or {m2} a trade.", "后五年：{m}，也就是每笔 {m2}。"],
  ["The backtest said {m} a trade and for {n} versions the sheet said to expect about {m2}.", "回测说每笔赚 {m}；按 {n} 个版本来算，这张表预期每笔大约 {m2}。"],
  ["This is one example, and we chose it because it fools people.", "这只是一个例子，我们选它，正是因为它容易骗人。"],
  ["Of our {n} picks on real prices, {n2} made money in their next five years.", "我们在真实行情上选出的 {n} 个策略里，有 {n2} 个在之后五年赚了钱。"],

  /* the stamp, and why. The three English words stay, as in the README */
  ["{t}", "{t}"],
  ["{t}.", "{t}。"],
  ["CROSSED", "已越线"],
  ["CROSSED.", "已越线。"],
  ["LAGGING", "落后"],
  ["LAGGING.", "落后。"],
  ["LIVE?", "实盘？"],
  ["LIVE?.", "实盘？"],
  ["{n}% USED", "已用 {n}%"],
  ["{n}% USED.", "已用 {n}%。"],
  ["How many versions did you try?", "你试过多少个版本？"],
  ["If this was the only one, luck does this well {o}.", "如果只试过这一个，光靠运气，{o}能做到这么好。"],
  ["At {n}, luck usually does as well.", "试到 {n} 个，运气通常就能做得一样好。"],
  ["At live trade {n} it passed its kill line.", "到实盘第 {n} 笔，它越过了停用线。"],
  ["At hidden trade {n} it passed its kill line.", "到隐藏部分的第 {n} 笔，它越过了停用线。"],
  ["At trade {n} it passed its kill line.", "到第 {n} 笔，它越过了停用线。"],
  ["Switch it off.", "停掉它。"],
  ["(Live trades|Results) this bad come {o} while it still works.", "如果它仍然有效，{o}会差到这个地步。"],
  ["(Live trades|Results) this bad come {o} while it works.", "如果它仍然有效，{o}会差到这个地步。"],
  ["Check the fills, the costs and the rules.", "检查成交、成本和规则。"],
  ["The live trades aren't judged yet.", "还没有对实盘交易下判断。"],
  ["The backtest alone: {t}.", "单看回测：{t}。"],
  ["The backtest alone: {t}, if this was your only version.", "单看回测：{t}，前提是你只试过这一个版本。"],
  ["Live: {n} trade(s), {m}.", "实盘：{n} 笔交易，{m}。"],
  ["Hidden: {n} trade(s), {m}.", "被隐藏的：{n} 笔交易，{m}。"],
  ["{n}% of the kill line is used up.", "停用线额度已用掉 {n}%。"],
  ["It made no profit.", "它没有赚钱。"],
  ["With that cost and without those trades, nothing is left.", "加上这些成本，再去掉这些交易，什么都不剩。"],
  ["At {m} a trade, nothing is left.", "每笔成本 {m} 时，什么都不剩。"],
  ["Without its {n} best trade(s), nothing is left.", "去掉最好的 {n} 笔，什么都不剩。"],
  ["Without its {n} best trade(s) it made {m}.", "去掉最好的 {n} 笔，它赚了 {m}。"],
  ["Nothing is left.", "什么都不剩。"],
  ["Too few trades to tell from luck: {n}, and the test needs {n2}.", "交易太少，分不清是不是运气：只有 {n} 笔，检验需要 {n2} 笔。"],
  ["Too few losing trades to tell from luck: {n}, and the test needs {n2}.", "亏损的交易太少，分不清是不是运气：只有 {n} 笔，检验需要 {n2} 笔。"],
  ["Too few winning trades to tell from luck: {n}, and the test needs {n2}.", "盈利的交易太少，分不清是不是运气：只有 {n} 笔，检验需要 {n2} 笔。"],
  ["Every trade is the same, so there is nothing to test.", "每笔交易都一样，没什么可检验的。"],
  ["With {v}, luck does this well {o}.", "试了 {v}，光靠运气，{o}能做到这么好。"],
  ["With {v}, luck does this well {o}, if its big loss is (already in|in) the file.", "试了 {v}，光靠运气，{o}能做到这么好，前提是大亏损已经出现在文件里。"],
  ["With {v}, luck usually does this well: {o}.", "试了 {v}，运气通常就能做到这么好：{o}。"],
  ["Luck alone does this well {o}.", "光靠运气，{o}能做到这么好。"],
  ["Luck alone does this well {o}, if its big loss is (already in|in) the file.", "光靠运气，{o}能做到这么好，前提是大亏损已经出现在文件里。"],
  ["Luck alone usually does this well: {o}.", "光靠运气，通常就能做到这么好：{o}。"],
  ["The market rose {n}% in that time.", "这段时间市场涨了 {n}%。"],
  ["The market fell {n}% in that time.", "这段时间市场跌了 {n}%。"],
  ["Its markets moved its way.", "它做的品种正好朝它的方向走。"],
  ["Take that out, and luck does this well {o}.", "去掉这部分，光靠运气，{o}能做到这么好。"],
  ["Take that out, and with {v} luck does this well {o}.", "去掉这部分，试了 {v}，光靠运气，{o}能做到这么好。"],
  ["Its trades run at the same time and come from only {n} separate stretch(es|) of a day.", "它的交易同时进行，只来自 {n} 段互不重叠的时间，每段一天。"],
  ["Its trades run at the same time and come from only {n} separate stretch(es|) of {n2} hour(s).", "它的交易同时进行，只来自 {n} 段互不重叠的时间，每段 {n2} 小时。"],
  ["Its trades run at the same time and come from only {n} separate stretch(es|) of {n2} days.", "它的交易同时进行，只来自 {n} 段互不重叠的时间，每段 {n2} 天。"],
  ["The test needs {n}.", "检验需要 {n} 段。"],
  ["Its trades run at the same time, so they are not {n} separate tests.", "它的交易同时进行，所以不能算 {n} 次独立的检验。"],
  ["Counted in stretches of a day, luck does this well {o}.", "按每段一天来数，光靠运气，{o}能做到这么好。"],
  ["Counted in stretches of {n} hour(s), luck does this well {o}.", "按每段 {n} 小时来数，光靠运气，{o}能做到这么好。"],
  ["Counted in stretches of {n} days, luck does this well {o}.", "按每段 {n} 天来数，光靠运气，{o}能做到这么好。"],
  ["Counted in stretches of a day, with {v} luck does this well {o}.", "按每段一天来数，试了 {v}，光靠运气，{o}能做到这么好。"],
  ["Counted in stretches of {n} hour(s), with {v} luck does this well {o}.", "按每段 {n} 小时来数，试了 {v}，光靠运气，{o}能做到这么好。"],
  ["Counted in stretches of {n} days, with {v} luck does this well {o}.", "按每段 {n} 天来数，试了 {v}，光靠运气，{o}能做到这么好。"],
  ["Expect about {m} a trade, not {m2}.", "预期每笔大约 {m}，而不是 {m2}。"],
  ["Give or take {m}.", "上下浮动约 {m}。"],
  ["It wins often and loses big: one loss of {m} would take the whole profit.", "它经常赢，但一亏就是大亏：一笔 {m} 的亏损就会吃掉全部利润。"],
  ["One loss of {m} would take the whole profit.", "一笔 {m} 的亏损就会吃掉全部利润。"],
  ["The biggest so far is {m}.", "到目前为止最大的一笔亏损是 {m}。"],

  /* the chart and what stands under it */
  ["The running profit of {n} trade(s).", "{n} 笔交易的累计盈亏。"],
  ["The running profit of {n} trade(s), beside what the best of this search makes by luck.", "{n} 笔交易的累计盈亏，旁边是同样试这么多次、光靠运气时最好的那一个。"],
  ["the backtest", "回测"],
  ["first trade", "第一笔"],
  ["last trade", "最后一笔"],
  ["at full size", "按回测仓位"],
  ["since then", "此后"],
  ["kill line", "停用线"],
  ["Kill line", "停用线"],
  ["live", "实盘"],
  ["never seen before", "从未见过"],
  ["never seen", "从未见过"],
  ["hidden until now", "此前隐藏"],
  ["hidden", "隐藏"],
  ["out of sample", "样本外"],
  ["kept out", "样本外"],
  ["This backtest now", "现在的回测"],
  ["This backtest", "这个回测"],
  ["One strategy with no edge", "一个没有优势的策略"],
  ["The best of {n} with no edge", "{n} 个没有优势的版本里最好的"],
  ["The usual best of {v} with no edge", "{v}都没有优势时，通常最好的那个"],
  ["As tested", "原来的回测"],
  ["Live trades", "实盘交易"],
  ["Then, never seen before", "之后（从未见过）"],
  ["Then, hidden until now", "之后（此前隐藏）"],
  ["Then, out of sample", "之后（样本外）"],
  ["Share", "分享"],
  ["Save the picture", "保存图片"],
  ["Copy the result", "复制结果"],
  ["Copied", "已复制"],
  ["Copied.", "已复制。"],
  ["Can't copy", "复制不了"],
  ["Can't copy.", "复制不了。"],
  ["Drawing...", "正在画…"],
  ["Saved", "已保存"],
  ["Saved.", "已保存。"],
  ["Can't save", "保存不了"],
  ["Can't save.", "保存不了。"],
  ["Shared", "已分享"],
  ["Shared.", "已分享。"],
  ["Can't share", "分享不了"],
  ["Can't share.", "分享不了。"],

  /* the sliders */
  ["Versions tried", "试过的版本数"],
  ["Different ideas among them", "其中不同的思路数"],
  ["It was my only version", "我只试过这一个版本"],
  ["Count every run, also the ones you threw away.", "每次运行都要算，扔掉的也算。"],
  ["A new number in the same rule is a setting.", "同一条规则换个数字，是一组参数。"],
  ["Another market, filter or reason to enter is another idea: {n} settings on {n2} markets are {n3} versions of {n4} ideas.", "换品种、换过滤条件、换进场理由，是另一个思路：{n} 组参数用在 {n2} 个品种上，就是 {n4} 个思路的 {n3} 个版本。"],
  ["If a builder wrote the rules, type the same number in both boxes.", "如果规则是自动生成的，两个框里填同一个数。"],
  ["How many different ideas were they?", "它们来自多少个不同的思路？"],
  ["What if each trade cost more?", "如果每笔成本再高一点？"],
  ["Slippage, spread, fees, a late fill.", "滑点、点差、手续费、成交延迟。"],
  ["Added to what the backtest already charged.", "在回测已经扣掉的成本之上再加。"],
  ["What if you missed the best trades?", "如果错过了最好的几笔？"],
  ["A holiday, a rejected order, a sleepless night.", "休假、被拒的订单、没睡好的一晚。"],
  ["This one is about profit only.", "这一条只看利润。"],
  ["{n} of {n2}", "{n2} 笔里的 {n} 笔"],
  ["doubt {m}", "存疑 {m}"],
  ["dead {m}", "死在 {m}"],
  ["Take out the market's own move ({m})", "去掉市场本身的涨跌（{m}）"],
  ["The markets moved while the trades ran.", "持仓期间，这些品种本身也在涨跌。"],
  ["The market went up {n}% from the first trade to the last.", "从第一笔到最后一笔，市场涨了 {n}%。"],
  ["The market went down {n}% from the first trade to the last.", "从第一笔到最后一笔，市场跌了 {n}%。"],
  ["Holding the same positions at its average pace earns this much with no skill.", "同样的持仓，按市场的平均速度，不需要本事也能赚这么多。"],

  /* the next years, the last third, the live trades: the box under the chart */
  ["Already trading it?", "已经在实盘交易了？"],
  ["Add the trades since it went live, and see how much of its kill line is used up.", "加上实盘以来的交易，看停用线的额度已经用掉多少。"],
  ["Add the trades since it went live, and see them beside the backtest.", "加上实盘以来的交易，和回测放在一起看。"],
  ["The whole list is fine: trades from the backtest are left out.", "整份清单也可以：回测里已有的交易会自动去掉。"],
  ["This file has no dates, so give only the new trades, or the whole list in the same order.", "这个文件没有日期，所以请只给新的交易，或者给顺序相同的整份清单。"],
  ["Add live trades", "添加实盘交易"],
  ["Change the live file", "换一个实盘文件"],
  ["Hide the {n} out-of-sample trades", "隐藏 {n} 笔样本外交易"],
  ["Hide my last third", "隐藏最后三分之一"],
  ["Back to all the trades", "回到全部交易"],
  ["About the live file:", "关于实盘文件："],
  ["The {n} trade(s) that the file marks as out of sample are hidden.", "文件里标为样本外的 {n} 笔交易已经隐藏。"],
  ["The last {n} trade(s) (is|are) hidden.", "最后 {n} 笔交易已经隐藏。"],
  ["Judge the rest as if today were {d}.", "把今天当成 {d}，来判断剩下的部分。"],
  ["Judge the rest as if today were the day before them.", "把今天当成它们发生的前一天，来判断剩下的部分。"],
  ["We hid the {n} trade(s).", "我们隐藏了这 {n} 笔交易。"],
  ["We hid your last {n} trade(s).", "我们隐藏了你最后的 {n} 笔交易。"],
  ["Would you trade what is left?", "只看剩下的部分，你会用它交易吗？"],
  ["Decide before you look: a second look is a second try.", "先决定，再看：看第二次，就等于又试了一次。"],
  ["It is a fair test only if those trades had no part in choosing the strategy.", "只有当初选策略时没用到这些交易，这个检验才公平。"],
  ["If you picked it on the whole file, they were picked too.", "如果你是看着整个文件选的，它们也就一起被选中了。"],
  ["Show the (last |){n} trade(s)", "显示这 {n} 笔交易"],
  ["Live size, % of the backtest's", "实盘仓位，占回测仓位的 %"],
  ["This strategy's market", "这个策略的品种"],
  ["Account when it went live", "开始实盘时的账户资金"],
  ["fill it in", "请填写"],
  ["about {m}", "约 {m}"],
  ["about {m} to {m2}", "约 {m} 至 {m2}"],
  ["{m} to {m2}", "{m} 至 {m2}"],
  ["Yes, {m}", "是，{m}"],
  ["Yes, {m} to {m2}", "是，{m} 至 {m2}"],
  ["I trade the backtest's size", "我用的就是回测的仓位"],
  ["choose", "请选择"],
  ["all of them", "全部"],
  ["{n} is the size of the backtest.", "{n} 就是回测的仓位。"],
  ["The most is {n}.", "最多填 {n}。"],

  /* where the live trades stand */
  ["The live file holds {y} trades.", "实盘文件里有 {y}。"],
  ["The live file holds {y} trades and {n} of {n2} other symbols.", "实盘文件里有 {y}，还有另外 {n2} 个品种的 {n} 笔。"],
  ["Say which market is this strategy's.", "请选出这个策略做的品种。"],
  ["Until then nothing is judged.", "在那之前不做判断。"],
  ["Give both files in one currency.", "请让两个文件用同一种货币。"],
  ["Give the account when it went live.", "请填开始实盘时的账户资金。"],
  ["Confirm the live size.", "请确认实盘仓位。"],
  ["Give the live size.", "请填实盘仓位。"],
  ["Draw the sheet on whole positions.", "请按整笔持仓重新画这张表。"],
  ["The live file's clock is {m} hour(s) ahead of the backtest's.", "实盘文件的时钟比回测快 {m} 小时。"],
  ["The live file's clock is {m} hour(s) behind the backtest's.", "实盘文件的时钟比回测慢 {m} 小时。"],
  ["{n} of these trades (is|are) already in the backtest, so (it was|they were) left out.", "其中 {n} 笔回测里已经有了，所以去掉了。"],
  ["{n} of these trades closed before the backtest ends and (isn't|aren't) in it, so (it counts|they count) as live.", "其中 {n} 笔在回测结束之前就平仓了，但回测里没有，所以算作实盘。"],
  ["For a fair line, cut the backtest at the day it went live.", "要让停用线公平，请把回测截止到开始实盘的那天。"],
  ["Without dates the sheet can't tell which trades are new, so all {n} are taken as live.", "没有日期，分不清哪些是新的交易，所以 {n} 笔全部算作实盘。"],
  ["No trade is left.", "一笔也没剩下。"],
  ["Give a file with trades that closed after the backtest.", "请换一个文件，里面要有回测结束之后才平仓的交易。"],
  ["{n} trade(s) since, in {w}.", "之后有 {n} 笔交易，货币是 {w}。"],
  ["The backtest is in {w}, so they can't be compared.", "回测的货币是 {w}，没法比较。"],
  ["{n} trade(s) since: {m}.", "之后有 {n} 笔交易：{m}。"],
  ["{n} trade(s) since: {m}, or {m2} a trade.", "之后有 {n} 笔交易：{m}，也就是每笔 {m2}。"],
  ["{n} trade(s) since, at {m} of the backtest's size: {m2}, or {m3} a trade.", "之后有 {n} 笔交易，仓位是回测的 {m}：{m2}，也就是每笔 {m3}。"],
  ["{n} trade(s) since, at {m} to {m2} of the backtest's size: {m3}, or {m4} a trade.", "之后有 {n} 笔交易，仓位是回测的 {m} 至 {m2}：{m3}，也就是每笔 {m4}。"],
  ["This strategy is judged by share of the account, and the live file doesn't say how large the account was.", "这个策略按占账户的比例来判断，而实盘文件没有说明账户有多大。"],
  ["Until then nothing is held to the kill line.", "在那之前不和停用线比较。"],
  ["Until you answer, nothing is held to the kill line.", "在你回答之前，不和停用线比较。"],
  ["The backtest lists the parts of a position as trades of their own, and this file doesn't.", "回测把一笔持仓的各个部分列成单独的交易，而这个文件没有。"],
  ["They read as {m} of the backtest's size.", "看上去仓位是回测的 {m}。"],
  ["They read as {m} to {m2} of the backtest's size.", "看上去仓位是回测的 {m} 至 {m2}。"],
  ["Is that what you trade?", "你的实盘就是这个仓位吗？"],
  ["The live file has about {m} a trade and the backtest {m2}, and there are too few trades to tell what one of them is worth.", "实盘文件每笔约 {m}，回测每笔 {m2}，但交易太少，看不出一个单位值多少钱。"],
  ["The live file has about {m} a trade and the backtest {m2}, and there are no prices to tell what one of them is worth.", "实盘文件每笔约 {m}，回测每笔 {m2}，但没有价格，看不出一个单位值多少钱。"],
  ["There are too few trades to read their size from.", "交易太少，读不出仓位。"],
  ["Their size can't be read without prices in both files.", "两个文件没有都写明价格，读不出仓位。"],
  ["The backtest trades several markets, so the files can't show their size.", "回测做了好几个品种，所以从文件里看不出仓位。"],
  ["A few of them are far larger or smaller than the rest, as when the micro and the mini stand in one list, so no one size fits them.", "其中几笔比其他的大得多或小得多，就像微型合约和迷你合约放在同一份清单里，所以没有一个仓位能适合全部。"],
  ["Give only the trades of one kind, and their size.", "请只给同一种的交易，并填它的仓位。"],
  ["They look about {m} as large as the backtest's.", "看上去大约是回测的 {m}。"],
  ["Its own sizes change too, so that can be your size or a different market.", "回测自己的仓位也在变，所以这可能是你的仓位，也可能是行情不同。"],
  ["By the number of units and by the money in them they read as {m} and {m2} of the backtest's size, and the backtest kept both steady.", "按数量看是回测的 {m}，按金额看是 {m2}，而回测里这两样都没有变。"],
  ["{m} is the backtest's own.", "{m} 就是回测的仓位。"],
  ["One size has to hold for the whole list: if yours grew, give only the trades since then.", "整份清单只能用一个仓位：如果你中途加大过仓位，请只给那之后的交易。"],
  ["At the full size that is {m} a trade.", "换算成回测的仓位，每笔是 {m}。"],
  ["The files show about {m} of the size, not {m2}.", "文件显示的仓位约为 {m}，而不是 {m2}。"],
  ["Check that first.", "请先核对这一点。"],
  ["It crossed the kill line.", "它越过了停用线。"],
  ["Bad luck does this {o}.", "光是运气差，{o}也会这样。"],
  ["It crossed the kill line at trade {n}.", "它在第 {n} 笔越过了停用线。"],
  ["It has hardly fallen, but it is too slow: the line asks for {m} a trade.", "它几乎没有回撤，但太慢了：停用线要求每笔 {m}。"],
  ["That is at or above the {m} to expect.", "这达到或超过了预期的 {m}。"],
  ["Expect {m}.", "预期是 {m}。"],
  ["A strategy that still works, after a backtest like this one, does this badly {o}.", "有过这样的回测、而且仍然有效的策略，{o}会差到这个地步。"],
  ["That is rare.", "这很少见。"],
  ["Before the next trade, check the fills, the costs and the rules.", "做下一笔之前，先检查成交、成本和规则。"],
  ["It is one look, not a verdict: looked at after every trade, about {n} healthy strategy in {n2} sees this at some point, and up to {n3} in {n4} when it wins often.", "这只是看了一眼，不是结论：如果每笔之后都看，大约每 {n2} 个健康的策略就有 {n} 个会在某个时候出现这种情况；经常赢的策略，最多每 {n4} 个有 {n3} 个。"],
  ["It has used up {n}% of the kill line.", "停用线额度已用掉 {n}%。"],
  ["It has used up {n}% of the kill line as tested, {m}.", "按原来的回测，停用线是 {m}，额度已用掉 {n}%。"],
  ["It passed the watch line at trade {n}: {n2} healthy strategy in {n3} gets there.", "它在第 {n} 笔越过了预警线：每 {n3} 个健康的策略里有 {n2} 个会走到这里。"],
  ["It has now traded longer than its backtest: draw a new sheet with all the trades.", "它的实盘已经比回测还长：请用全部交易重新画一张表。"],

  /* what kills it: a large number, and these words under it */
  ["Nothing is left to test.", "没有剩下什么可检验的。"],
  ["unrelated idea(s), or about {n} settings of one, and luck usually does as well.", "个互不相关的思路，或者同一个思路的大约 {n} 组参数，运气通常就能做得一样好。"],
  ["In doubt from {n}.", "从 {n} 个起就存疑。"],
  ["In doubt from {n}, or {n2}.", "从 {n} 个或 {n2} 组起就存疑。"],
  ["more cost a trade, and luck does as well.", "每笔再多这些成本，运气就能做得一样好。"],
  ["At {m} the profit is gone.", "到 {m}，利润就没了。"],
  ["more cost a trade, and the profit is gone.", "每笔再多这些成本，利润就没了。"],
  ["more cost a trade ({m} of its size), and the profit is gone.", "每笔再多这些成本（交易金额的 {m}），利润就没了。"],
  ["best trade(s) of {n} (carry|carries) the whole profit.", "笔最好的交易（共 {n} 笔）撑起了全部利润。"],
  ["Nothing is left to carry.", "已经没有利润可撑了。"],
  ["The kill line is being drawn.", "正在画停用线。"],
  ["fall, less {m} for each trade it lasts, and switch it off.", "回撤到这里就停掉它。回撤每多拖一笔，这个幅度减少 {m}。"],
  ["No line", "没有停用线"],
  ["Too few trades, wins or losses to draw one.", "交易、盈利或亏损的笔数太少，画不出来。"],
  ["No edge is left to hold it to.", "已经没有优势可以对照。"],
  ["Don't start it.", "不要让它上实盘。"],

  /* one next step */
  ["What now?", "接下来怎么办？"],
  ["First count your versions: every setting you looked at, also the ones you threw away.", "先数一数你的版本：看过的每一组参数都算，扔掉的也算。"],
  ["Without that number there is no verdict.", "没有这个数，就没有结论。"],
  ["Leave it.", "放弃它。"],
  ["If you change the rule, that is one more version: keep the count.", "如果你改了规则，那就又多一个版本：继续计数。"],
  ["Don't trade it because of this file.", "不要因为这份文件就去交易它。"],
  ["Write the rule down and stop changing it.", "把规则写下来，不再改动。"],
  ["Then test it once on prices the search never saw: later years, or another market.", "然后在你挑选时没用过的行情上只测一次：更晚的年份，或者另一个品种。"],
  ["Collect more trades first.", "先积累更多交易。"],
  ["This file can't answer the question.", "这份文件回答不了这个问题。"],
  ["Compare it with holding the same market for the same time.", "拿它和同一时间一直持有同一个品种相比。"],
  ["The rule has to do better than that, and this file doesn't show that it does.", "规则必须比那样做得更好，而这份文件没有显示出这一点。"],
  ["It needs more time, not more markets: trades that run together count as one test.", "它需要更长的时间，而不是更多的品种：同时进行的交易只算一次检验。"],
  ["Write the kill line down before the first live trade, and start at a size at which you can take that loss.", "在第一笔实盘交易之前就把停用线写下来，并且用你亏得起的仓位开始。"],

  /* luck's hill */
  ["The best of many versions is a lucky one", "许多版本里最好的，是运气好的那个"],
  ["What the best of your search makes when none of it has an edge, with these same trades.", "如果你试过的版本全都没有优势，用这些同样的交易，最好的那个会是什么成绩。"],
  ["What luck makes in {v}.", "{v}光靠运气能做出的成绩。"],
  ["It does as well as this backtest {o}.", "运气{o}能做得和这个回测一样好。"],
  ["this backtest", "这个回测"],
  ["made nothing", "没赚钱"],
  ["made more", "赚得更多"],
  ["{v}: luck does this well {o}.", "{v}：光靠运气，{o}能做到这么好。"],
  ["They count as about {n} separate (try|tries).", "它们大约相当于 {n} 次独立的尝试。"],
  ["Drag the versions and watch the hill move.", "拖动版本数，看这座山怎么移动。"],
  ["The solid part is luck beating it.", "颜色深的部分，是运气胜过它的情况。"],

  /* the kill line, and the size */
  ["When to switch it off", "什么时候停掉它"],
  ["When to switch it off: after a fall of {m}", "什么时候停掉它：回撤达到 {m} 之后"],
  ["Drawing your trades again {n} times to find the kill line...", "正在把你的交易重新抽取 {n} 次，来找停用线…"],
  ["The backtest's worst fall", "回测的最大回撤"],
  ["Usual worst fall of the next {n} trade(s), while it still works", "如果它仍然有效，接下来 {n} 笔里通常的最大回撤"],
  ["The kill line", "停用线"],
  ["Over the next {n} trade(s) it stops a strategy that still works {o}.", "在接下来的 {n} 笔里，一个仍然有效的策略，{o}会被它误停。"],
  ["If the edge were gone today, it would catch it {o} and miss it the other {n}.", "如果优势今天就消失，这条线{o}能抓到，另外 {n} 次会漏掉。"],
  ["If the edge were gone today, it would catch it {o} and miss it nearly every time.", "如果优势今天就消失，这条线{o}能抓到，几乎每次都会漏掉。"],
  ["If the edge were gone today, it would catch it {o} and miss it hardly ever.", "如果优势今天就消失，这条线{o}能抓到，几乎不会漏掉。"],
  ["More about this line", "关于这条线的更多说明"],
  ["The limit is more than the whole backtest made.", "这个幅度比整个回测赚的还多。"],
  ["Don't count on it here: the backtest is too thin for a sharp line.", "在这里不要指望它：回测太单薄，画不出清楚的线。"],
  ["Compare the average live trade with {m} too, and trade smaller.", "还要拿实盘平均每笔和 {m} 比一比，并且把仓位做小。"],
  ["It wins often and loses big.", "它经常赢，但一亏就是大亏。"],
  ["The line stopped {n} to {n2} in {n3} healthy ones like that in our tests, and {n4} in {n5} when a loss as large as {n6} wins was still to come.", "在我们的测试里，这类健康的策略每 {n3} 个有 {n} 至 {n2} 个被这条线停掉；如果还有一笔相当于 {n6} 次盈利的大亏没出现，每 {n5} 个就有 {n4} 个。"],
  ["This file can't say which yours is.", "这份文件说不出你的是哪一种。"],
  ["Too slow counts too.", "太慢也算。"],
  ["The limit shrinks by {m} a trade, half of what a trade should make, so {n} trade(s) that add nothing cross it too.", "这个幅度每笔减少 {m}，也就是每笔应赚金额的一半，所以连续 {n} 笔合起来没赚钱，也会越线。"],
  ["The limit shrinks by {m} a trade, half of what a trade should make, so a slow fall of {m2} over {n} trade(s) crosses it too.", "这个幅度每笔减少 {m}，也就是每笔应赚金额的一半，所以在 {n} 笔里慢慢回撤 {m2} 也会越线。"],
  ["If the edge turned against you by as much, it would catch it {o}.", "如果优势变成同样大的劣势，这条线{o}能抓到。"],
  ["It stops more healthy ones when their edge is weak, and far more when they double up after a loss or run in long spells.", "优势弱的时候，它会误停更多健康的策略；如果亏损后加倍，或者连赢连亏拖得很长，误停的还要多得多。"],
  ["Many people stop at the backtest's worst fall.", "很多人用回测的最大回撤当停用线。"],
  ["A strategy that still makes {m} a trade falls past it at least {n} times in {n2} over as many trades again.", "一个每笔仍然赚 {m} 的策略，再做同样多笔，每 {n2} 次至少有 {n} 次会跌破它。"],
  ["No kill line: it made no profit, so there is nothing to keep running.", "没有停用线：它没有赚钱，没什么可继续运行的。"],
  ["No kill line: too few trades, wins or losses to draw one.", "没有停用线：交易、盈利或亏损的笔数太少，画不出来。"],
  ["No kill line: after this many versions no edge is left to hold it to.", "没有停用线：试了这么多版本之后，已经没有优势可以对照。"],
  ["The most you can lose", "你最多能亏多少"],
  ["The most you can lose, in % of the account", "你最多能亏多少，占账户的 %"],
  ["The most you can lose, in {w}", "你最多能亏多少，单位 {w}"],
  ["The size in this file already fits.", "这个文件里的仓位已经合适。"],
  ["Trade {m} of the size in this file, and expect about {m2} a trade.", "仓位用这个文件里的 {m}，预期每笔大约 {m2}。"],
  ["Trade less than {m} of the size in this file, and expect about {m2} a trade.", "仓位要小于这个文件里的 {m}，预期每笔大约 {m2}。"],
  ["That leaves room for the trade that crosses the line, as large as the biggest loss so far.", "这已经给越线的那一笔留了余地，按到目前为止最大的一笔亏损算。"],
  ["A larger one costs more.", "如果那一笔更大，亏得也更多。"],

  /* every number */
  ["About the file:", "关于这个文件："],
  ["Every number", "全部数字"],
  ["Net result", "净盈亏"],
  ["Trades, winners, losers", "交易、盈利、亏损的笔数"],
  ["First half, second half", "前一半，后一半"],
  ["Luck does this well, one version", "只试一个版本时，运气能做到这么好的概率"],
  ["Luck", "运气"],
  ["not tested", "没有检验"],
  ["Sharpe per trade", "每笔的夏普比率"],
  ["Streaks: correlation with the trade before", "连续性：和前一笔的相关系数"],
  ["Settings of one idea until doubt, until dead", "同一个思路，多少组参数起存疑，多少组起死亡"],
  ["Unrelated ideas until doubt, until dead", "互不相关的思路，多少个起存疑，多少个起死亡"],
  ["{n}, over {n2}", "{n}，超过 {n2}"],
  ["over {n}, over {n2}", "超过 {n}，超过 {n2}"],
  ["Trades an edge this size needs to show itself", "这么大的优势，需要多少笔才能看出来"],
  ["From the market's own move", "来自市场本身的涨跌"],
  ["Luck, with the market's move taken out", "去掉市场涨跌之后，运气能做到的概率"],
  ["Worst fall in the backtest", "回测里的最大回撤"],
  ["What a trade should still make, give or take", "每笔应该还能赚多少，上下浮动"],
  ["Kill line, and the watch line that {n} healthy strategy in {n2} passes", "停用线，以及每 {n2} 个健康策略里有 {n} 个会越过的预警线"],
  ["The kill line catches an edge that is gone, one that turned", "停用线能抓到多少：优势消失时，优势反转时"],
  ["{o}, {o2}", "{o}，{o2}"],
  ["{m}, {m2}", "{m}，{m2}"],
  ["{n}, {n2}, {n3}", "{n}，{n2}，{n3}"],
  ["Longest stretch without a new high", "最长多久没有创新高"],
  ["Trades at the end that made nothing in total", "结尾有多少笔合起来没赚钱"],
  ["none", "没有"],
  ["{n}. A healthy one has a stretch like this {n2} times in {n3}", "{n} 笔。健康的策略，每 {n3} 次有 {n2} 次会出现这样一段"],
  ["Replays that lose, if the average trade is worth what the sheet expects", "如果每笔平均值就是这张表的预期，重放时亏钱的比例"],
  ["{n} in {n2}", "每 {n2} 次有 {n} 次"],
  ["Judged in", "判断的单位"],
  ["% of the account, because the size follows it", "占账户的 %，因为仓位跟着账户变"],
  ["money", "金额"],
  ["money (its size is steady)", "金额（仓位固定）"],
  ["money (no sizes in the file)", "金额（文件里没有仓位）"],
  ["Account it started with", "起始账户资金"],
  ["Judge the falls", "回撤怎么算"],
  ["let the sheet decide", "由这张表决定"],
  ["in money", "按金额"],
  ["as a share of the account", "按占账户的比例"],
  ["Market", "品种"],

  /* what it can't see */
  ["What this sheet can't see", "这张表看不到什么"],
  ["A script that repaints or looks ahead.", "会重绘、或用了未来函数的脚本。"],
  ["Its trades never happened, and the sheet believes them.", "那些交易从没发生过，而这张表会信以为真。"],
  ["How many versions you really tried, and how alike they were.", "你到底试了多少个版本，它们之间有多像。"],
  ["The square root for settings of one rule on one market was measured on three textbook rules and six dollar pairs, up to {n} settings of each.", "同一条规则、同一个品种的参数按平方根来算，这是在三条教科书规则和六个美元货币对上测出来的，每条最多 {n} 组参数。"],
  ["It is too kind to the Bollinger rule, the one in our example.", "它对布林带规则太宽松，而我们的示例用的正是这条规则。"],
  ["A market that changes.", "会变的市场。"],
  ["Every number assumes tomorrow's trades come from the same drawer as yesterday's.", "每个数字都假设，明天的交易和昨天的还是同一类。"],
  ["A big loss that hasn't happened yet.", "还没有发生的大亏损。"],
  ["With a system that wins {n} times in {n2} and loses big, luck passes for an edge {n3} times in {n4}, and the kill line stops {n5} in {n6} healthy ones when a loss as large as {n7} wins is still to come.", "一个 {n2} 次赢 {n} 次、但一亏就大亏的系统，每 {n4} 次有 {n3} 次会把运气当成优势；如果还有一笔相当于 {n7} 次盈利的大亏没出现，停用线会停掉每 {n6} 个健康策略里的 {n5} 个。"],
  ["The fall inside an open trade.", "持仓过程中的浮亏。"],
  ["Only closed trades are counted.", "只计算已平仓的交易。"],
  ["Doubling up after a loss, and long good and bad spells.", "亏损后加倍，以及很长的顺境和逆境。"],
  ["With those, luck passes for an edge {n} to {n2} times in {n3} instead of {n4}.", "遇到这些，每 {n3} 次会有 {n} 至 {n2} 次把运气当成优势，而不是 {n4} 次。"],
  ["Your account.", "你的账户。"],
  ["On our real prices the strategies that said IN DOUBT lost money on average in the next five years, and the ALIVE ones made about a third of what they had shown.", "在我们用的真实行情上，被判 IN DOUBT（存疑）的策略在之后五年平均亏钱，ALIVE（活着）的大约只赚到回测所显示的三分之一。"],
  ["Whether it will make money.", "它以后会不会赚钱。"],
  ["ALIVE means that luck does this well less than {n} time in {n2} after your search.", "ALIVE（活着）表示：把你试过的都算进去之后，光靠运气，每 {n2} 次不到 {n} 次能做到这么好。"],
  ["DEAD means at least half of the time, or no profit is left.", "DEAD（死了）表示：光靠运气，至少有一半的机会能做到这么好，或者已经没有利润。"],
  ["IN DOUBT is what lies between, and files with too little to tell.", "IN DOUBT（存疑）是两者之间，以及内容太少、看不出来的文件。"],
  ["ALIVE is no promise: this file did not kill it, and nothing more.", "ALIVE（活着）不是保证：只表示这份文件没能杀死它，仅此而已。"],
  ["Your trades stay on this page: it has no code that sends anything.", "你的交易只留在这个页面里：它没有任何往外发送数据的代码。"],
  ["Not financial advice.", "这不是投资建议。"],

  /* the picture */
  ["KILL SHEET", "KILL SHEET"],
  ["KILL SHEET · {w}", "KILL SHEET  ·  {w}"],
  ["Kill Sheet: {w}", "Kill Sheet：{w}"],
  ["{n} trade(s): {m}.", "{n} 笔交易：{m}。"],
  ["The {n} trade(s) since it went live: {m}.", "实盘以来的 {n} 笔：{m}。"],
  ["The next {n}, never seen before: {m}.", "之后 {n} 笔，从未见过：{m}。"],
  ["The last {n}, hidden until now: {m}.", "最后 {n} 笔，此前隐藏：{m}。"],
  ["The {n} marked out of sample: {m}.", "标为样本外的 {n} 笔：{m}。"],
  ["luck's usual best of {v}", "{v}里运气通常的最好成绩"],
  ["one strategy with no edge", "一个没有优势的策略"],
  ["this one", "这一个"],
  ["luck's best", "运气最好的"],
  ["luck", "运气"],
  ["Versions not counted.", "没算版本数。"],
  ["As the only one, luck does this well {o}.", "如果只有这一个，运气{o}能这么好。"],
  ["It dies at", "它死在"],
  ["There is no profit to kill", "没有利润可杀"],
  ["versions: dead on arrival", "个版本：一开始就是死的"],
  ["ideas, or about {n} settings", "个思路，或约 {n} 组参数"],
  ["ideas, or over {n} settings", "个思路，或超过 {n} 组参数"],
  ["{n} ideas, or about {n2} settings", "{n} 个思路，或约 {n2} 组参数"],
  ["{n} ideas, or over {n2} settings", "{n} 个思路，或超过 {n2} 组参数"],
  ["more cost a trade", "每笔多出的成本"],
  ["{m} more cost a trade", "每笔多 {m} 成本"],
  ["more cost, and no profit", "每笔多出的成本，利润就没了"],
  ["{m} more cost, and no profit", "每笔再多 {m} 成本，利润就没了"],
  ["best trade(s) of {n} missed", "笔最好的交易被错过（共 {n} 笔）"],
  ["{n} best trade(s) of {n2} missed", "错过 {n2} 笔里最好的 {n} 笔"],
  ["too few trades to test", "交易太少，没法检验"],
  ["too few wins to test", "盈利的交易太少，没法检验"],
  ["too few losses to test", "亏损的交易太少，没法检验"],
  ["nothing to test", "没什么可检验的"],
  ["Kill line: a fall of {m}", "停用线：回撤 {m}"],
  ["No score. Just what kills it.", "不打分，只说什么会杀死它。"],
  ["Shown as tested.", "图中是原来的回测。"],
  ["Shown as tested, with the market's own move in it.", "图中是原来的回测，包含市场本身的涨跌。"],

  /* the copied text, and the sentences that the command line shares with the page */
  ["ALIVE: this file didn't kill it.", "ALIVE（活着）：这份文件没能杀死它。"],
  ["If this was the only one: luck does this well {o}.", "如果只试过这一个：光靠运气，{o}能做到这么好。"],
  ["{n} trade(s), {m}, with the market's own move in it.", "{n} 笔交易，{m}，包含市场本身的涨跌。"],
  ["{n} trade(s), {m} as tested.", "{n} 笔交易，{m}，按原来的回测。"],
  ["Not judged yet.", "还没有下判断。"],
  ["a fall of {m}, less {m2} for each trade it lasts", "回撤 {m}，回撤每多拖一笔就减少 {m2}"],
  ["Kill line: switch it off after a fall of {m}, less {m2} for each trade it lasts.", "停用线：回撤达到 {m} 就停掉它，回撤每多拖一笔，这个幅度减少 {m2}。"],
  ["So {n} trade(s) that add nothing cross it too.", "所以连续 {n} 笔合起来没赚钱，也会越线。"],
  ["So a slow fall of {m} over {n} trade(s) crosses it too.", "所以在 {n} 笔里慢慢回撤 {m} 也会越线。"],
  ["{n} trade(s) that add nothing cross it too", "连续 {n} 笔合起来没赚钱，也会越线"],
  ["a slow fall of {m} over {n} trade(s) crosses it too", "在 {n} 笔里慢慢回撤 {m} 也会越线"],
  ["It holds for the next {n} trade(s).", "它适用于接下来的 {n} 笔。"],
  ["If the edge were gone today, this line would catch it {o} within the next {n} trade(s), and miss it the other {n2}.", "如果优势今天就消失，在接下来的 {n} 笔里，这条线{o}能抓到，另外 {n2} 次会漏掉。"],
  ["If the edge were gone today, this line would catch it {o} within the next {n} trade(s), and miss it nearly every time.", "如果优势今天就消失，在接下来的 {n} 笔里，这条线{o}能抓到，几乎每次都会漏掉。"],
  ["If the edge were gone today, this line would catch it {o} within the next {n} trade(s), and miss it hardly ever.", "如果优势今天就消失，在接下来的 {n} 笔里，这条线{o}能抓到，几乎不会漏掉。"],
  ["Dead on arrival: it made no profit", "一开始就是死的：它没有赚钱"],
  ["More than {n} versions, however you count them, and luck usually does as well", "不管怎么数，要超过 {n} 个版本，运气通常才能做得一样好"],
  ["{n} unrelated idea(s), or about {n2} settings of one, and luck usually does as well", "{n} 个互不相关的思路，或者同一个思路的大约 {n2} 组参数，运气通常就能做得一样好"],
  ["{n} unrelated idea(s), or more than {n2} settings of one, and luck usually does as well", "{n} 个互不相关的思路，或者同一个思路超过 {n2} 组参数，运气通常就能做得一样好"],
  ["{m} more cost a trade, and luck does as well.", "每笔再多 {m} 成本，运气就能做得一样好。"],
  ["{m} more cost a trade, and the profit is gone", "每笔再多 {m} 成本，利润就没了"],
  ["Without its {n} best trade(s) of {n2}, it made nothing", "去掉 {n2} 笔里最好的 {n} 笔，它就没赚钱"],
  ["One loss of {m} that isn't in the file.", "一笔 {m} 的亏损，而文件里还没有。"],
  ["The biggest in it is {m}", "文件里最大的一笔是 {m}"],

  /* what the engine says about a file */
  ["Rows that belong to one position were joined into one trade: {n} in the file, {n2} here.", "属于同一笔持仓的多行已合并成一笔交易：文件里 {n} 行，这里 {n2} 笔。"],
  ["The file holds {y} trades.", "这个文件里有 {y}。"],
  ["The file holds {y} trades and {n} of {n2} other symbols.", "这个文件里有 {y}，还有另外 {n2} 个品种的 {n} 笔。"],
  ["All were taken as one strategy.", "全部当作一个策略。"],
  ["The losses are larger than the account given, so it is judged in money.", "亏损比填写的账户资金还大，所以按金额判断。"],
  ["To judge it by share of the account, the sheet needs the account it started with.", "要按占账户的比例判断，需要起始账户资金。"],
  ["The file has no trade sizes, so it is judged in money.", "文件里没有仓位，所以按金额判断。"],
  ["If the size grew with the account, the kill line is too tight.", "如果仓位是跟着账户变大的，停用线就太紧了。"],
  ["The trade sizes change.", "仓位有变化。"],
  ["If they follow the account, give the account it started with.", "如果仓位跟着账户变，请填起始账户资金。"],
  ["The size goes up after a loss.", "亏损之后仓位会加大。"],
  ["The luck test is too kind to a strategy like that, and the kill line stops healthy ones far more often than {o}.", "运气检验对这种策略太宽松，而停用线误停健康策略的次数，远远多于{o}。"],
  ["Without the entry and exit prices and times of every trade, the sheet can't take the market's own move out.", "没有每笔交易的进出场价格和时间，就没法去掉市场本身的涨跌。"],
  ["If you only bought and the market rose, the rise can be all there is.", "如果你只做多，而市场在涨，那么赚的可能全是涨幅。"],

  /* what the reader says it did */
  ["{w} was read as {m}.", "“{w}”读成了 {m}。"],
  ["If that is wrong, write the numbers with two decimals.", "如果不对，请把数字写成两位小数。"],
  ["Numbers like {w} were read with a comma as the decimal mark.", "像 {w} 这样的数字，逗号按小数点来读。"],
  ["{n} total(s) left out: {w}.", "去掉了 {n} 个合计：“{w}”。"],
  ["{n} line(s) left out, because (it is|they are) not a number: {w}.", "去掉了 {n} 行，因为不是数字：“{w}”。"],
  ["The file holds several tables.", "文件里有好几张表。"],
  ["The one named {w} was read.", "读取的是名为“{w}”的那张。"],
  ["The P&L was read from the column {w}, because {w2} adds it up.", "盈亏取自“{w}”这一列，因为“{w2}”是它的累计。"],
  ["The P&L was read from the column {w}.", "盈亏取自“{w}”这一列。"],
  ["The file looks cut off: its last row has {n} cell(s) and the header has {n2}.", "文件像是被截断了：最后一行有 {n} 格，而表头有 {n2} 格。"],
  ["That row was left out.", "那一行已去掉。"],
  ["Export the file again to have the rest.", "请重新导出文件，拿到其余部分。"],
  ["{n} total row(s) left out.", "去掉了 {n} 个合计行。"],
  ["{n} open trade(s) left out.", "去掉了 {n} 笔未平仓交易。"],
  ["{n} cancelled order(s) left out.", "去掉了 {n} 个已取消的订单。"],
  ["{n} row(s) under the list left out.", "去掉了清单下方的 {n} 行。"],
  ["{n} row(s) under the list left out: {w}.", "去掉了清单下方的 {n} 行：“{w}”。"],
  ["{n} row(s) left out: deposits, withdrawals and other bookings.", "去掉了 {n} 行：入金、出金和其他账目。"],
  ["{n} row(s) with a profit of exactly {n2} left out, as the fills that open a trade.", "去掉了 {n} 行盈亏正好是 {n2} 的记录，那是开仓的成交。"],
  ["{n} row(s) left out, because the P&L can't be read.", "去掉了 {n} 行，因为盈亏读不出来。"],
  ["{n} row(s) left out, because the P&L can't be read: {w}.", "去掉了 {n} 行，因为盈亏读不出来：“{w}”。"],
  ["{n} trade(s) left out, because the P&L can't be read.", "去掉了 {n} 笔交易，因为盈亏读不出来。"],
  ["Dates like {w} could be read either way.", "像 {w} 这样的日期，两种读法都有可能。"],
  ["They were read month first.", "这里按月在前来读。"],
  ["The column {w} uses a comma as the decimal mark in some rows and a dot in others.", "“{w}”这一列，有些行用逗号作小数点，有些行用句点。"],
  ["Each number was read by its own mark.", "每个数字按它自己的写法来读。"],
  ["The only profit column is {w}, so every amount here is in that unit and not in money.", "唯一的盈亏列是“{w}”，所以这里的金额都是那个单位，不是钱。"],
  ["The file has no close time.", "文件里没有平仓时间。"],
  ["The open time was used to put the trades in order.", "交易按开仓时间排序。"],
  ["No close time was read.", "没有读到平仓时间。"],
  ["The trades are taken in the file's order, first row first.", "交易按文件里的顺序，从第一行开始。"],
  ["{n} date(s) can't be read, so the trades stay in the file's own order.", "有 {n} 个日期读不出来，所以交易保持文件里的顺序。"],
  ["{n} date(s) can't be read, so the trades stay in the file's own order, turned around.", "有 {n} 个日期读不出来，所以交易保持文件里的顺序，前后倒过来。"],
  ["The header isn't in English.", "表头不是英文。"],
  ["The header isn't TradingView's usual one.", "表头不是 TradingView 平常的那种。"],
  ["The profit was read from the column {w}, because {w2} adds it up.", "盈亏取自“{w}”这一列，因为“{w2}”是它的累计。"],
  ["The profit was read from the column {w}, by its place in TradingView's list.", "盈亏取自“{w}”这一列，根据的是它在 TradingView 交易清单里的位置。"],
  ["The profit was read from the column {w}, by its name.", "盈亏取自“{w}”这一列，根据的是列名。"],
  ["If the last trade is still open, it was counted.", "如果最后一笔还没平仓，它也被算进去了。"],
  ["The running total in the file doesn't follow from its trades, so some of them may be missing or changed.", "文件里的累计值和它的交易对不上，所以可能缺了几笔，或者有改动。"],
  ["{n} trade number(s) left out, because (it stands|they stand) on one row, or on rows that differ.", "去掉了 {n} 个交易编号，因为只有一行，或者两行对不上。"],
  ["The same trade number stands on more than one row with the same {w}, so a trade can't be told from a part of one.", "同一个交易编号有好几行，“{w}”又相同，所以分不清哪一行是整笔交易，哪一行只是一部分。"],
  ["{n} trade number(s) (is|are) missing from the list, so this is not the whole backtest.", "清单里缺了 {n} 个交易编号，所以这不是完整的回测。"],
  ["Export the whole list.", "请导出完整的清单。"],
  ["Each trade stands on two rows in this file.", "这个文件里每笔交易占两行。"],
  ["One of them was read.", "只读取其中一行。"],
  ["Commission and swap were taken into the profit.", "手续费和隔夜利息已经算进盈亏。"],
  ["The losses were read from the column {w}.", "亏损取自“{w}”这一列。"],
  ["The cost that stands on the row that opens a trade was taken into its profit.", "开仓那一行上的成本，已经算进这笔交易的盈亏。"],
  ["{n} trade(s) opened before the file starts, so the entry isn't known.", "有 {n} 笔交易在文件开始之前就开仓了，所以不知道进场情况。"],
  ["{l} (was|were) taken off, {m} in all, because the column {w} is the price move times the size, before costs.", "扣掉了“{l}”，合计 {m}，因为“{w}”这一列是价格变动乘以仓位，还没扣成本。"],
  ["{l} (was|were) taken off, {m} in all, because this platform writes {w} before costs.", "扣掉了“{l}”，合计 {m}，因为这个平台写的“{w}”还没扣成本。"],
  ["The P&L column was read as it stands.", "盈亏列按原样读取。"],
  ["The costs under {l} are in {w}, so they were not taken off.", "“{l}”里的成本是以 {w} 计的，所以没有扣掉。"],
  ["Do that with the cost slider.", "请用成本滑块来扣。"],
  ["If it is before the {w} in the file, take that off with the cost slider.", "如果它还没扣文件里的“{w}”，请用成本滑块扣掉。"],
  ["If it is before the {w} in the file, give a file with the net result: the cost slider moves only the backtest.", "如果它还没扣文件里的“{w}”，请换一个写着净结果的文件：成本滑块只影响回测。"],
  ["Only a gross column was found ({w}), so costs are missing.", "只找到毛盈亏列（“{w}”），所以缺少成本。"],
  ["Each row that closes a trade was read as one trade.", "每个平仓行读作一笔交易。"],
  ["The file lists deals.", "这个文件列的是成交。"],
  ["Each one that closes was read as a trade.", "每个平仓成交读作一笔交易。"],
  ["The report says that the result is {m}, and the trades in its list add up to {m2}.", "报告说结果是 {m}，而清单里的交易加起来是 {m2}。"],
  ["Some of them may be missing.", "可能缺了几笔。"],
  ["The balance in the report doesn't follow from its trades in {n} row(s), so some of them may be missing.", "报告里有 {n} 行的余额和交易对不上，所以可能缺了几笔。"],
  ["The report says that its closed trades made {m}, and the ones in the list add up to {m2}.", "报告说已平仓交易赚了 {m}，而清单里的加起来是 {m2}。"],
  ["The report looks cut off, because its end is missing.", "报告像是被截断了，因为缺少结尾。"],
  ["Save it again to have all the trades.", "请重新保存，拿到全部交易。"],
  ["{n} sheet(s) with the same columns were read as one list: {w}.", "有 {n} 个列相同的工作表，合并成一份清单读取：“{w}”。"],
  ["The trades were read from the sheet {w}.", "交易取自工作表“{w}”。"],
  ["Not read: {w}.", "没有读取：“{w}”。"],

  /* why the reader can't use a file */
  ["A quote mark opened in row {n} is never closed.", "第 {n} 行有一个引号没有闭合。"],
  ["The file only has the profit as a percent.", "文件里的盈亏只有百分比。"],
  ["Kill Sheet needs a column with the profit in money, named Net P&L, Profit or PnL.", "Kill Sheet 需要一列用金额表示的盈亏，列名是 Net P&L、Profit 或 PnL。"],
  ["No profit and loss column found.", "没有找到盈亏列。"],
  ["It should be named Net P&L, Profit or PnL.", "它的列名应该是 Net P&L、Profit 或 PnL。"],
  ["The first row says: {w}.", "第一行写着：“{w}”。"],
  ["This report is too large.", "这份报告太大了。"],
  ["Save a shorter period.", "请保存短一点的时间段。"],
  ["The report has no closed trades.", "报告里没有已平仓的交易。"],
  ["The columns of this MetaTrader report can't be told apart.", "分不清这份 MetaTrader 报告里的各列。"],
  ["Set the terminal to English, and save the report again.", "请把终端语言设为英文，再保存一次报告。"],
  ["This is an optimization report: one row for each pass, and no trades.", "这是优化报告：每次运行一行，没有交易。"],
  ["Run the pass you want by itself, and save that report.", "请单独运行你要的那一次，再保存它的报告。"],
  ["This MetaTrader report has no list of closed trades.", "这份 MetaTrader 报告里没有已平仓交易的清单。"],
  ["Save the whole report from the tester, or the account history.", "请从策略测试器保存完整报告，或保存账户历史。"],
  ["This is a web page, and not a report that MetaTrader saved.", "这是一个网页，不是 MetaTrader 保存的报告。"],
  ["Save the list of trades as CSV or XLSX, and open that file.", "请把交易清单存成 CSV 或 XLSX，再打开那个文件。"],
  ["The file is empty.", "文件是空的。"],
  ["This looks like TradingView's list of trades in another language, and its columns can't be told apart.", "这像是其他语言的 TradingView 交易清单，但分不清各列。"],
  ["Set TradingView to English, and export the whole list again.", "请把 TradingView 设为英文，再导出一次完整清单。"],
  ["This list puts the size and the profit in one column, as TradeStation does.", "这份清单把仓位和盈亏放在同一列，TradeStation 就是这样。"],
  ["Make a file with one column, Net profit, and one row for each trade.", "请做一个只有一列 Net profit 的文件，每笔交易一行。"],
  ["A row has {n} cell(s) and the header has {n2}: {w}.", "有一行是 {n} 格，而表头是 {n2} 格：“{w}”。"],
  ["Is a number written with a comma and no quotes?", "是不是有数字带了逗号却没加引号？"],
  ["A number in the column {w} is written with a comma and no quotes, so it stands in two cells.", "“{w}”这一列里有数字带了逗号却没加引号，所以被分成了两格。"],
  ["The file has a header and no trades.", "文件里只有表头，没有交易。"],
  ["The columns {w} and {w2} are both filled in one row.", "同一行里，“{w}”和“{w2}”两列都有数字。"],
  ["Make one column with the result of each trade, named PnL.", "请合成一列，写每笔交易的结果，列名用 PnL。"],
  ["The rows that open a trade have a number in the column {w} too, so the result of a trade can't be told.", "开仓行的“{w}”这一列也有数字，所以分不清一笔交易的结果。"],
  ["Save a list with one row for each closed trade.", "请保存一份每笔已平仓交易占一行的清单。"],
  ["The column {w} has no number Kill Sheet can read.", "“{w}”这一列里没有 Kill Sheet 能读的数字。"],
  ["Its first cell says: {w}.", "它的第一格写着：“{w}”。"],
  ["No closed trades found in the file.", "文件里没有找到已平仓的交易。"],
  ["The file holds {n} trade(s).", "文件里有 {n} 笔交易。"],
  ["The limit is {n}.", "上限是 {n} 笔。"],
  ["This is an old Excel file (.xls).", "这是旧版 Excel 文件（.xls）。"],
  ["Save it as .xlsx or CSV.", "请另存为 .xlsx 或 CSV。"],
  ["This is an XML file, not a list of trades.", "这是 XML 文件，不是交易清单。"],
  ["Save the list as CSV or XLSX.", "请把清单存成 CSV 或 XLSX。"],
  ["This is not a text file.", "这不是文本文件。"],
  ["Save the list of trades as CSV or XLSX.", "请把交易清单存成 CSV 或 XLSX。"],
  ["This .xlsx can't be read.", "这个 .xlsx 读不出来。"],
  ["Save the list of trades as CSV.", "请把交易清单存成 CSV。"],
  ["No sheet with a profit and loss column.", "没有哪个工作表里有盈亏列。"],
  ["The workbook has: {w}.", "工作簿里有：“{w}”。"],
  ["This .xlsx is damaged.", "这个 .xlsx 已损坏。"],
  ["This workbook is too large.", "这个工作簿太大了。"],

  /* daily returns and equity curves. A month is 个月 here and never 笔交易: what the reader says about such a file */
  ["The strategy was read from the column {w}, and its market from {w2}.", "策略取自“{w}”这一列，它的市场取自“{w2}”。"],
  ["The strategy was read from the column {w}.", "策略取自“{w}”这一列。"],
  ["The strategy was read from the column {w}. {w} was read as a running return: {m} is {m2}.", "策略取自“{w}”这一列。“{w}”按累计收益率来读：{m} 就是 {m2}。"],
  ["The strategy was read from the column {w}, and its market from {w2}. {w} was read as a running return: {m} is {m2}.", "策略取自“{w}”这一列，它的市场取自“{w2}”。“{w}”按累计收益率来读：{m} 就是 {m2}。"],
  ["{w} was read as a running return: {m} is {m2}.", "“{w}”按累计收益率来读：{m} 就是 {m2}。"],
  ["Returns like {m} were read as {m2}.", "像 {m} 这样的收益率，读成了 {m2}。"],
  ["The market's returns like {m} were read as {m2}.", "市场的收益率，像 {m} 这样的，读成了 {m2}。"],
  ["If that is wrong, write them with a % sign.", "如果不对，请在数字后面加上 % 号。"],
  ["The file holds {n} strategies.", "文件里有 {n} 个策略。"],
  ["If you chose this one after you saw them all, count all {n} as versions.", "如果你是全部看过之后才选这一个的，请把 {n} 个都算作版本。"],
  ["The rows are not evenly spaced.", "各行的间隔不均匀。"],
  ["If each one is a trade, or the account after one, give the list of trades instead: it says more.", "如果每一行是一笔交易，或者是一笔交易之后的账户资金，请改用交易清单：清单的信息更多。"],
  ["{n} month(s) (has|have) no row, and count(s) as (a month|months) in which nothing happened.", "有 {n} 个月没有数据，按什么都没发生的月份来算。"],
  ["If the backtest counts dividends or interest, give prices that count them too, such as an adjusted close.", "如果回测计入了股息或利息，请提供同样计入它们的价格，例如复权收盘价。"],
  ["Otherwise they pass for skill.", "否则它们会被当成本事。"],

  /* why it can't use such a file, or its prices */
  ["The file holds {n} strategies: {w}.", "文件里有 {n} 个策略：“{w}”。"],
  ["Pick one.", "请选一个。"],
  ["If you chose it after you saw them all, count all {n} as versions.", "如果你是全部看过之后才选的，请把 {n} 个都算作版本。"],
  ["There is no column {w}.", "没有“{w}”这一列。"],
  ["The file has: {w}.", "文件里有：“{w}”。"],
  ["The column {w} has too few numbers.", "“{w}”这一列里的数字太少。"],
  ["The column {w} falls to {n} or below, so the growth can't be read from it.", "“{w}”这一列跌到了 {n} 或更低，所以读不出增长。"],
  ["The column {w} starts at 0, so it is a running profit and not an account.", "“{w}”这一列从 0 开始，所以它是累计盈亏，不是账户资金。"],
  ["Add the account it started with to every row.", "请在每一行都加上起始账户资金。"],
  ["The column {w} falls below -100%.", "“{w}”这一列低于 -100%。"],
  ["The column {w} has moves like {m}.", "“{w}”这一列里有 {m} 这样的变动。"],
  ["As returns that is too much, so it looks like money.", "当作收益率就太大了，所以看起来是金额。"],
  ["Give the equity: a date and the account in each row.", "请提供资金曲线：每行一个日期和当时的账户资金。"],
  ["The column {w} has a day that loses everything.", "“{w}”这一列里，有一天全部亏光。"],
  ["The losses are larger than the account given.", "亏损比填写的账户资金还大。"],
  ["The account loses {m} in one month, so there is nothing to test.", "账户在一个月里亏掉了 {m}，所以没什么可检验的。"],
  ["This is an equity curve, not a list of trades.", "这是资金曲线，不是交易清单。"],
  ["Without dates the sheet can't tell days from trades.", "没有日期，就分不清一行是一天还是一笔交易。"],
  ["Give a table with a date and the equity in each row.", "请提供一张表，每行一个日期和当时的账户资金。"],
  ["This is a profit for each day, not for each trade: {n} of {n2} days made exactly {n3}.", "这是每天的盈亏，不是每笔交易的盈亏：{n2} 天里有 {n} 天正好是 {n3}。"],
  ["{n} of these {n2} numbers are exactly {n3}.", "这 {n2} 个数字里，有 {n} 个正好是 {n3}。"],
  ["That looks like a result for each day, not for each trade.", "这看起来是每天的结果，不是每笔交易的结果。"],
  ["A day is not a trade.", "一天不等于一笔交易。"],
  ["Give the list of trades, or the equity: a date and the account in each row.", "请提供交易清单，或者资金曲线：每行一个日期和当时的账户资金。"],
  ["These are a market's prices, not a strategy's results.", "这是一个品种的价格，不是策略的结果。"],
  ["Give the strategy's returns or its equity first, and these as the prices of its market.", "请先打开策略的收益率或资金曲线，再把这个文件作为它所做品种的价格加进来。"],
  ["Several rows have the same date, so this looks like the equity after each trade.", "有好几行的日期相同，所以这看起来是每笔交易之后的账户资金。"],
  ["Give the list of trades: it says more.", "请提供交易清单：清单的信息更多。"],
  ["Or one row for each day.", "或者每天只留一行。"],
  ["There is only one row every {n} days.", "每 {n} 天才有一行。"],
  ["The sheet counts in months, so give a row for each day, week or month.", "这张表按月来数，所以请每天、每周或每月给一行。"],
  ["The price file can't be read.", "价格文件读不出来。"],
  ["It needs a date and a price in each row.", "每行要有一个日期和一个价格。"],
  ["The price file has no column with prices.", "价格文件里没有价格这一列。"],
  ["It needs a date and a close in each row.", "每行要有一个日期和一个收盘价。"],
  ["The price file holds several markets: {w}.", "价格文件里有好几个品种：“{w}”。"],
  ["Give a file with one.", "请提供只有一个品种的文件。"],
  ["The prices run from {d} to {d2}, and the strategy from {d3} to {d4}.", "价格的时间是 {d} 至 {d2}，而策略是 {d3} 至 {d4}。"],
  ["The prices have a hole from {d} to {d2}.", "{d} 至 {d2} 这一段没有价格。"],
  ["Give prices for all of that time.", "请提供覆盖整段时间的价格。"],

  /* the top of the page, and the box for the prices */
  ["· {w} · {n} month(s), {d} to {d2}", "· {w} · {n} 个月，{d} 至 {d2}"],
  ["· {n} month(s), {d} to {d2}", "· {n} 个月，{d} 至 {d2}"],
  ["{n} month(s).", "{n} 个月。"],
  ["{m} ended up.", "赚钱的月份占 {m}。"],
  ["{n} month(s), {m}.", "{n} 个月，{m}。"],
  ["This file holds an equity curve, not a list of trades.", "这个文件是资金曲线，不是交易清单。"],
  ["This file holds returns, not a list of trades.", "这个文件是收益率，不是交易清单。"],
  ["A day is not a trade, so the sheet counts in months.", "一天不等于一笔交易，所以这张表按月来数。"],
  ["A week is not a trade, so the sheet counts in months.", "一周不等于一笔交易，所以这张表按月来数。"],
  ["A month is the unit here.", "这里以月为单位。"],
  ["The market it traded", "它做的品种"],
  ["The prices of the market it traded", "它所做品种的价格"],
  ["A strategy that holds a rising market looks good without any skill.", "策略只要拿着一个上涨的品种，没有本事也会很好看。"],
  ["With the market's prices, a date and a close in each row, the sheet takes that out.", "有了这个品种的价格（每行一个日期和一个收盘价），这张表就会去掉这一部分。"],
  ["Without them it can't say ALIVE.", "没有价格，它就没法说 ALIVE（活着）。"],
  ["Add its prices", "添加它的价格"],
  ["Change the prices", "换一份价格"],
  ["{w}, column {w2}.", "“{w}”里的“{w2}”这一列。"],
  ["The price file, column {w}.", "价格文件里的“{w}”这一列。"],
  ["In the same file, column {w}.", "同一个文件里的“{w}”这一列。"],
  ["Another market, filter or reason to enter is another idea.", "换品种、换过滤条件、换进场理由，是另一个思路。"],
  ["The account at the end of each of {n} month(s): {m}.", "{n} 个月里，每个月末的账户：{m}。"],
  ["Its market: {m}.", "它做的品种：{m}。"],
  ["Its market", "它做的品种"],
  ["This backtest, at each month's end", "这个回测，每个月末"],

  /* the stamp over months, and the next step */
  ["Too few months to tell from luck: {n}, and the test needs {n2}.", "月份太少，分不清是不是运气：只有 {n} 个，检验需要 {n2} 个。"],
  ["Too few losing months to tell from luck: {n}, and the test needs {n2}.", "亏损的月份太少，分不清是不是运气：只有 {n} 个，检验需要 {n2} 个。"],
  ["Too few winning months to tell from luck: {n}, and the test needs {n2}.", "盈利的月份太少，分不清是不是运气：只有 {n} 个，检验需要 {n2} 个。"],
  ["Every month is the same, so there is nothing to test.", "每个月都一样，没什么可检验的。"],
  ["Only {n} of its {n2} month(s) have a result, and the test needs {n3}.", "它的 {n2} 个月里，只有 {n} 个月有结果，而检验需要 {n3} 个。"],
  ["Luck alone does this well {o}, but a market that rose looks just like this.", "光靠运气，{o}能做到这么好，但市场上涨时，看起来也正是这样。"],
  ["With {v}, luck does this well {o}, but a market that rose looks just like this.", "试了 {v}，光靠运气，{o}能做到这么好，但市场上涨时，看起来也正是这样。"],
  ["Add the prices of the market it traded, a date and a close in each row, and the sheet takes the market's own move out.", "请加上它所做品种的价格（每行一个日期和一个收盘价），这张表就会去掉市场本身的涨跌。"],
  ["These prices explain {m} of its days, and it takes {m2}.", "这些价格能解释它每日涨跌的 {m}，而至少要 {m2}。"],
  ["So they are another market's, or it held several, or the account doesn't move with the price each day.", "所以，要么这是别的品种的价格，要么它同时持有好几个品种，要么账户不是每天跟着价格变动。"],
  ["The market rose {n}% in that time, and this is the market itself.", "这段时间市场涨了 {n}%，而它就是市场本身。"],
  ["The market fell {n}% in that time, and this is the market itself.", "这段时间市场跌了 {n}%，而它就是市场本身。"],
  ["Luck alone does this well {o}, with the market's own move taken out.", "去掉市场本身的涨跌，光靠运气，{o}能做到这么好。"],
  ["With {v}, luck does this well {o}, with the market's own move taken out.", "去掉市场本身的涨跌，试了 {v}，光靠运气，{o}能做到这么好。"],
  ["If this was the only one: luck alone does this well {o}, with the market's own move taken out.", "如果只试过这一个：去掉市场本身的涨跌，光靠运气，{o}能做到这么好。"],
  ["Expect about {m} a month, not {m2}.", "预期每月大约为 {m}，而不是 {m2}。"],
  ["Give the prices of the market it traded.", "请提供它所做品种的价格。"],
  ["If it held several, make one column of what holding all of them would have returned.", "如果它同时持有好几个品种，请合成一列：全部一直持有会得到的收益率。"],
  ["If it trades within the day, give the list of trades: it says more.", "如果它做日内交易，请提供交易清单：清单的信息更多。"],
  ["It needs a longer history.", "它需要更长的历史。"],

  /* what kills it, and what the market did */
  ["unrelated idea(s), or over {n} settings of one, and luck usually does as well.", "个互不相关的思路，或者同一个思路超过 {n} 组参数，运气通常就能做得一样好。"],
  ["The market's own share of it.", "其中市场本身占多少。"],
  ["These prices don't explain its days.", "这些价格解释不了它的每日涨跌。"],
  ["Add its prices and see.", "加上它的价格就能看到。"],
  ["of it is the market's own move.", "来自市场本身的涨跌。"],
  ["of it is the market's own move: it moved like {m} of the market.", "来自市场本身的涨跌：它的涨跌相当于市场的 {m} 倍。"],
  ["of it is the market's own move: it moved like {m} of the market, turned around.", "来自市场本身的涨跌：它的涨跌相当于市场的 {m} 倍，方向相反。"],
  ["fall, less {m} for each month it lasts, and switch it off.", "回撤到这里就停掉它。回撤每多拖一个月，这个幅度减少 {m}。"],
  ["Too few months, wins or losses to draw one.", "月份、盈利月或亏损月太少，画不出来。"],
  ["What the market did, and what is left", "市场带来了多少，还剩下多少"],
  ["It moved like the market itself in every month.", "每个月，它的涨跌都和市场本身一样。"],
  ["None of it is the market's own move: it moved like {m} of the market.", "它的结果没有一点来自市场本身的涨跌：它的涨跌相当于市场的 {m} 倍。"],
  ["None of it is the market's own move: it moved like {m} of the market, turned around.", "它的结果没有一点来自市场本身的涨跌：它的涨跌相当于市场的 {m} 倍，方向相反。"],
  ["The market's own move made {m} of it: it moved like {m2} of the market.", "其中 {m} 来自市场本身的涨跌：它的涨跌相当于市场的 {m2} 倍。"],
  ["The market's own move made {m} of it: it moved like {m2} of the market, turned around.", "其中 {m} 来自市场本身的涨跌：它的涨跌相当于市场的 {m2} 倍，方向相反。"],
  ["The market's own move made more than all of it: it moved like {m} of the market.", "市场本身的涨跌带来的，比它的全部利润还多：它的涨跌相当于市场的 {m} 倍。"],
  ["The market's own move made more than all of it: it moved like {m} of the market, turned around.", "市场本身的涨跌带来的，比它的全部利润还多：它的涨跌相当于市场的 {m} 倍，方向相反。"],
  ["Without it, {m} is left in an average month.", "不算这一部分，平均每月还剩 {m}。"],
  ["As the only version, luck leaves that much {o}.", "如果只试过这一个版本，光靠运气，{o}能剩下这么多。"],
  ["How it moved with the market is measured on these same months, against the market of that month and of the two before.", "它跟着市场涨跌的程度，就是用这些月份测出来的：拿每个月和当月、前两个月的市场相比。"],
  ["The test allows for that.", "检验已经考虑了这一点。"],
  ["Day by day, the prices explain {m} of what it did.", "逐日来看，这些价格能解释它涨跌的 {m}。"],
  ["The rest counts as if the same market had moved it, so its share of the result is taken a little larger.", "其余部分也当作由同一个市场带动，所以市场在结果里占的份额会算得稍大一些。"],

  /* the kill line over months, and the size */
  ["a fall of {m}, less {m2} for each month it lasts", "回撤 {m}，回撤每多拖一个月就减少 {m2}"],
  ["The rule: a fall of {m}, less {m2} for each month it lasts.", "规则：回撤达到 {m} 就停掉它，回撤每多拖一个月，这个幅度减少 {m2}。"],
  ["Kill line: switch it off after a fall of {m}, less {m2} for each month it lasts.", "停用线：回撤达到 {m} 就停掉它，回撤每多拖一个月，这个幅度减少 {m2}。"],
  ["{n} month(s) that add nothing cross it too", "连续 {n} 个月合起来没赚钱，也会越线"],
  ["So {n} month(s) that add nothing cross it too.", "所以连续 {n} 个月合起来没赚钱，也会越线。"],
  ["a slow fall of {m} over {n} month(s) crosses it too", "在 {n} 个月里慢慢回撤 {m} 也会越线"],
  ["So a slow fall of {m} over {n} month(s) crosses it too.", "所以在 {n} 个月里慢慢回撤 {m} 也会越线。"],
  ["Look when a month has ended.", "等一个月结束后再看。"],
  ["Look when a month has ended, because it was drawn on month ends.", "等一个月结束后再看，因为这条线是按月末画的。"],
  ["It holds for the next {n} month(s).", "它适用于接下来的 {n} 个月。"],
  ["No kill line: too few months, wins or losses to draw one.", "没有停用线：月份、盈利月或亏损月太少，画不出来。"],
  ["In our tests it stopped {n} to {n2} in {n3} strategies that still worked, over as many months again.", "在我们的测试里，再过同样多个月，每 {n3} 个仍然有效的策略里，有 {n} 至 {n2} 个被它停掉。"],
  ["If the edge were gone today, over the next {n} month(s), it would catch it {o} and miss it the other {n2}.", "如果优势今天就消失，在接下来的 {n} 个月里，这条线{o}能抓到，另外 {n2} 次会漏掉。"],
  ["If the edge were gone today, over the next {n} month(s), it would catch it {o} and miss it nearly every time.", "如果优势今天就消失，在接下来的 {n} 个月里，这条线{o}能抓到，几乎每次都会漏掉。"],
  ["If the edge were gone today, over the next {n} month(s), it would catch it {o} and miss it hardly ever.", "如果优势今天就消失，在接下来的 {n} 个月里，这条线{o}能抓到，几乎不会漏掉。"],
  ["If the edge were gone today, this line would catch it {o} within the next {n} month(s), and miss it the other {n2}.", "如果优势今天就消失，在接下来的 {n} 个月里，这条线{o}能抓到，另外 {n2} 次会漏掉。"],
  ["If the edge were gone today, this line would catch it {o} within the next {n} month(s), and miss it nearly every time.", "如果优势今天就消失，在接下来的 {n} 个月里，这条线{o}能抓到，几乎每次都会漏掉。"],
  ["If the edge were gone today, this line would catch it {o} within the next {n} month(s), and miss it hardly ever.", "如果优势今天就消失，在接下来的 {n} 个月里，这条线{o}能抓到，几乎不会漏掉。"],
  ["Don't count on it here: the history is too thin for a sharp line.", "在这里不要指望它：历史太单薄，画不出清楚的线。"],
  ["Compare the average live month with {m} too, and use a smaller size.", "还要拿实盘平均每月和 {m} 比一比，并且把仓位做小。"],
  ["The backtest's worst fall, between month ends", "回测的最大回撤，按月末算"],
  ["Usual worst fall of the next {n} month(s), while it still works", "如果它仍然有效，接下来 {n} 个月里通常的最大回撤"],
  ["Its worst fall was {m} from month end to month end.", "按月末算，它的最大回撤是 {m}。"],
  ["Its worst fall was {m} from month end to month end, and {m2} from day to day.", "按月末算，它的最大回撤是 {m}；逐日来算，是 {m2}。"],
  ["Its worst fall was {m} from month end to month end, and {m2} from week to week.", "按月末算，它的最大回撤是 {m}；逐周来算，是 {m2}。"],
  ["Trade {m} of the size in this file, and expect about {m2} a month.", "仓位用这个文件里的 {m}，预期每月大约为 {m2}。"],
  ["Trade less than {m} of the size in this file, and expect about {m2} a month.", "仓位要小于这个文件里的 {m}，预期每月大约为 {m2}。"],
  ["That leaves room for the month that crosses the line, as bad as the worst so far.", "这已经给越线的那个月留了余地，按到目前为止最差的一个月算。"],
  ["A worse one costs more.", "如果那个月更差，亏得也更多。"],

  /* every number, and what it can't see */
  ["Months, up, down", "总月数，盈利月，亏损月"],
  ["Months with a result", "有结果的月数"],
  ["Rows in the file", "文件里的行数"],
  ["{n}, one a day", "{n}，每天一行"],
  ["{n}, one a week", "{n}，每周一行"],
  ["{n}, one a month", "{n}，每月一行"],
  ["Moves like this much of the market", "涨跌相当于市场的多少倍"],
  ["Days that the prices explain", "价格能解释多少每日涨跌"],
  ["Until luck usually does as well", "试到多少个，运气通常就能做得一样好"],
  ["{n} unrelated idea(s), or about {n2} settings of one", "{n} 个互不相关的思路，或者同一个思路的大约 {n2} 组参数"],
  ["{n} unrelated idea(s), or more than {n2} settings of one", "{n} 个互不相关的思路，或者同一个思路超过 {n2} 组参数"],
  ["More than {n} versions, however you count them", "不管怎么数，都要超过 {n} 个版本"],
  ["Months an edge this size needs to show itself", "这么大的优势，需要多少个月才能看出来"],
  ["Worst fall, between month ends", "最大回撤，按月末算"],
  ["Worst fall, from day to day", "最大回撤，逐日来算"],
  ["Worst fall, from week to week", "最大回撤，逐周来算"],
  ["What a month should still make, give or take", "每月应该还能赚多少，上下浮动"],
  ["How much more a trade can cost, and what the best trades carried, isn't in this file.", "每笔还能多承受多少成本，最好的几笔撑起了多少利润，这个文件里没有。"],
  ["The list of trades has it.", "交易清单里有。"],
  ["A market that you didn't give.", "你没有给出的品种。"],
  ["Only the prices in the box are taken out.", "只会去掉方框里那份价格的涨跌。"],
  ["A strategy that rode another market up keeps that gain, and it passes for skill.", "如果策略是跟着另一个品种涨上去的，那部分利润会留下来，被当成本事。"],
  ["A script that looks ahead.", "用了未来函数的脚本。"],
  ["Its days never happened, and the sheet believes them.", "那些日子的结果从没发生过，而这张表会信以为真。"],
  ["A big loss that hasn't happened yet, as when it sells insurance or doubles up.", "还没有发生的大亏损，比如策略像卖保险那样赚钱，或者亏损后加倍。"],
  ["The months before it look like skill.", "在它发生之前的那些月份，看起来都像本事。"],
  ["Money put in or taken out.", "中途的入金和出金。"],
  ["An equity that rose because of a deposit counts as a gain.", "因为入金而上升的资金曲线，会被算成盈利。"],
  ["Returns don't have that fault.", "收益率没有这个问题。"],

  /* the picture and the copied text over months */
  ["What stands against it", "对它不利的几点"],
  ["(The|the) market's prices weren't given", "没有给出市场的价格"],
  ["(The|the) prices given are another market's", "给出的是另一个品种的价格"],
  ["(Only|only) {n} month(s) with a result", "只有 {n} 个月有结果"],
  ["{v}, market taken out: luck does this well {o}.", "{v}，去掉市场涨跌：光靠运气，{o}能做到这么好。"],
  ["is the market's own move", "来自市场本身的涨跌"],
  ["fall, and switch it off", "回撤到这里就停掉它"],
  ["to hold it to", "用来对照它的表现"],
  ["too little to test", "数据太少，没法检验"],
  ["The market's prices weren't given, so its own move is still in it.", "没有给出市场的价格，所以市场本身的涨跌还在里面。"],
];

/** Names of our own that stand where a file's name would. */
const OURS = { "AUD/USD, Bollinger reversion, 1990 to 1999": "AUD/USD 布林带回归，1990 至 1999", "without a name": "没有列名" };
const STAMPS = { ALIVE: "ALIVE（活着）", "ALIVE?": "ALIVE?（活着？）", "IN DOUBT": "IN DOUBT（存疑）", DEAD: "DEAD（死了）" };

const N = "\\d[\\d,]*\\+?", MONEY = "[+−-]?(?:[$€£¥₹]\\s?)?\\d[\\d,]*(?:\\.\\d+)?(?:e[+-]?\\d+)?[KM]?(?:%(?: of the account)?| [A-Z]{3,5}\\b)?";
const ODDS = `almost every time|less than 1 time in ${N}|${N} times in ${N}|(?:about )?1 time in (?:over a million|${N})`;
const HOLES = { n: N, m: MONEY, d: "\\d{1,2} [A-Z][a-z]{2,4} \\d{4}", o: ODDS, v: `${N} versions?(?: of ${N} ideas?)?`, t: "ALIVE\\??|IN DOUBT|DEAD|alive|in doubt|dead", w: "[\\s\\S]+?", l: "[\\s\\S]+?", y: "[\\s\\S]+?" };
/** What stands in a hole, in Chinese. Only its words change. */
const FILL = {
  m: (x) => (x.endsWith(" of the account") ? `账户的 ${x.slice(0, -15)}` : x),
  o: (x) => {
    if (x === "almost every time") return "几乎每次";
    const n = x.match(/\d[\d,]*/g), about = x.startsWith("about ") ? "大约" : "";
    return x.startsWith("less") ? `每 ${n[1]} 次不到 ${n[0]} 次` : / times /.test(x) ? `每 ${n[1]} 次有 ${n[0]} 次` : n[1] ? `${about}每 ${n[1]} 次有 1 次` : "一百万次以上才有 1 次";
  },
  v: (x) => { const [n, k] = x.match(/\d[\d,]*/g); return k ? `${k} 个思路的 ${n} 个版本` : `${n} 个版本`; },
  t: (x) => STAMPS[x.toUpperCase()],
  w: (x) => OURS[x] ?? x.split(", ").map((q) => OURS[q] ?? q).join(", "),
  l: (x) => x.split(/, | and /).join("、"),
  y: (x) => x.split(/(?:, | and )(?=\d[\d,]* )/).map((q) => q.replace(/^(\S+) (.+)$/, "$2（$1 笔）")).join("、"), // 40 ES and 20 600519
};
const FULL = "[，。：；！？、（）“”…]", ends = new RegExp(`${FULL}$`), starts = new RegExp(`^${FULL}`);
/**
 * One row of SAYS as an expression that starts where it is asked to. A label ends where its text does, so a market called
 * Share stays one. The name of a file takes all there is, and words from the file at the start of a row stay inside one
 * sentence, unless `far` lets them go on.
 */
const RULES = SAYS.map(([en, zh]) => {
  const names = [], stop = en.endsWith(".") && !en.endsWith("..."), body = (stop ? en.slice(0, -1) : en).split(/(\{\w+\}|\([^()]*\|[^()]*\)|\(s\))/).map((part) => {
    if (part === "(s)") return "s?";
    if (/^\(.*\|.*\)$/.test(part)) return `(?:${part.slice(1, -1).split("|").map(plain).join("|")})`;
    const hole = /^\{((\w)\d*)\}$/.exec(part);
    if (!hole) return plain(part).replace(/ /g, "\\s+");
    if (names.includes(hole[1])) return `\\${names.indexOf(hole[1]) + 1}`; // a name that stands twice in a row is the same name
    names.push(hole[1]);
    return `(${"wly".includes(hole[2]) && names.length === 1 && en.startsWith("{") ? "(?:(?![.?!] [A-Z])[\\s\\S])+?" : HOLES[hole[2]]})`;
  }).join("");
  const named = /^(?:· |KILL SHEET · |Kill Sheet: |The sheet below is still )\{w\}/.test(en), end = named ? `${stop ? "\\.?" : ""}$` : stop ? "(?:\\.(?=\\s|$)|$)" : /[?:.]$/.test(en) ? "(?=\\s|$)" : "(?=\\s+·\\s|\\s*$)", free = /^\{[wly]/.test(en);
  const open = !named && /\{[wl]\d*\}\.$/.test(en);
  return { re: new RegExp(`^(?:${body})${end}`, open ? "d" : ""), far: free ? new RegExp(`^(?:${body.replace("(?:(?![.?!] [A-Z])[\\s\\S])", "[\\s\\S]")})${end}`, open ? "d" : "") : null, names, zh, stop, en, free, open, first: /^[^{(]{3}/.exec(en)?.[0] ?? "" };
}).sort((a, b) => a.free - b.free);
function plain(words) { return words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

const begins = (words) => RULES.some((r) => words.startsWith(r.first) && r.re.test(words));
/** Words from the file at the end of a row can hold full stops of their own ("n. a.", "Comm. USD"): the row goes on until another one begins, or to the end of the text. */
function whole(m, rest) {
  const [at] = m.indices.at(-1), stops = [...rest.slice(at + 1).matchAll(/\.(?=\s|$)/g)].map((q) => at + 1 + q.index), to = stops.find((i) => i + 1 >= rest.trimEnd().length || begins(rest.slice(i + 1).trimStart())) ?? rest.length;
  return [rest.slice(0, to + 1), ...m.slice(1, -1), rest.slice(at, to)];
}

/** Which rows were used, for the test: one that never is has gone stale. */
export const used = new Set();
const known = new Map();
/**
 * A text of the page in Chinese: the whole of it when it is one sentence, or else sentence by sentence. What isn't in SAYS
 * stays as it is.
 */
export function zh(text) {
  if (known.has(text)) return known.get(text);
  const tied = text.includes("\u2060"), clean = text.replaceAll("\u2060", ""), [, before, mark, , after] = /^(\s*)((?:[●▲✕▶] )?)([\s\S]*?)(\s*)$/.exec(clean);
  let rest = clean.slice(before.length + mark.length, clean.length - after.length), out = "", hit = false;
  const add = (part) => { out += (out === "" || /\s$/.test(out) || ends.test(out) || starts.test(part) ? "" : " ") + part; };
  while (rest) {
    let best = null, size = 0, rule = null;
    // the longest one, and one that starts with any words only when no other fits
    for (const r of RULES) if (rest.startsWith(r.first) && (!r.free || !best)) { const m = r.re.exec(rest); if (m && m[0].length > size) { best = m; size = m[0].length; rule = r; } }
    if (!best) for (const r of RULES) if (r.far && (best = r.far.exec(rest))) { rule = r; break; }
    if (best && rule.open) best = whole(best, rest);
    if (best) {
      size = best[0].length;
      hit = true; used.add(rule.en);
      const said = rule.zh.replace(/\{((\w)\d*)\}(?=(.)?)/g, (_, name, kind, next) => { const x = best[rule.names.indexOf(name) + 1], v = FILL[kind]?.(x) ?? x; return x === "almost every time" && /[能会]/.test(next ?? "") ? `${v}都` : v; });
      add((rule.stop && !best[0].endsWith(".") ? said.replace(/。$/, "") : said).replace(/([\u4e00-\u9fff]) 账户的/g, "$1账户的"));
    } else { // one sentence that isn't here, or a part of a line that is told apart by a dot
      const cut = /^[\s\S]*?(?:[.?!](?=\s)|(?=\s+·\s))/.exec(rest)?.[0] || rest;
      add(cut); size = cut.length;
    }
    rest = rest.slice(size); const gap = /^\s+/.exec(rest)?.[0] ?? ""; rest = rest.slice(gap.length);
    const dot = /^·\s+/.exec(rest)?.[0]; if (dot) { out += gap + dot; rest = rest.slice(dot.length); }
  }
  // the space around a text keeps it apart from what stands beside it; full-width marks bring their own
  if (hit) out = `${/^[\u2e80-\uffef]/.test(out) ? "" : before}${mark}${out}${ends.test(out) ? "" : after}`; else out = clean;
  if (tied) out = out.replace(/−(?=\S)/g, "−\u2060");
  if (known.size > 5000) known.clear();
  known.set(text, out);
  return out;
}

/** The copied text in Chinese, still one post with its link: where it doesn't fit, the band goes first, then what to expect, and the name takes what is left. */
export function share(words, name = "") {
  const [text, ...home] = words.split("\n\n"), own = name && zh(`Kill Sheet: ${name}`).slice(11), title = "Kill Sheet"; let lines = text.split("\n").slice(1).map(zh);
  const room = () => 280 - 2 - 23 - postLength([title, ...lines].join("\n"));
  for (const what of [/上下浮动.*$/, /^预期每[笔月].*$/]) if (room() < 0) lines = lines.map((l) => l.replace(what, "")).filter(Boolean);
  const left = room() - 2;
  return [[own && left >= Math.min(8, postLength(own)) ? `${title}：${clip(own, (w) => postLength(w) <= left)}` : title, ...lines].join("\n"), ...home].join("\n\n");
}

/** What a browser asks for first: Chinese in the simplified writing starts in Chinese, the traditional one in English. */
export function firstLanguage(asked = navigator.languages?.[0] ?? navigator.language) {
  const q = String(asked ?? "").toLowerCase();
  return /^zh\b/.test(q) && !/hant/.test(q) && (/hans/.test(q) || !/-(tw|hk|mo)\b/.test(q)) ? "zh" : "en";
}

/**
 * Puts what stands in `root` into the language that is on, and keeps it there: everything the page writes later passes
 * here before it is drawn. `language` is "en", "zh" or null for the browser's choice, and `changed` is told each switch.
 * Give it to mount() as `chinese`. The choice lives in this page only: nothing is stored.
 */
export function chinese(root, { language = null, changed = () => {} } = {}) {
  const NAMED = ["aria-label", "aria-valuetext", "placeholder"], kept = new WeakMap(), was = root.getAttribute("lang");
  let on = (language ?? firstLanguage()) === "zh";
  /** Whether a text is a word from the file and nothing else, such as a column on a button: marked translate="no", it stays as it is. */
  const theirs = (n) => { for (; n && n !== root; n = n.parentNode) if (n.getAttribute?.("translate") === "no") return true; return false; };
  /** One text: `is` is what stands there. English that wasn't seen before is looked up, and what we wrote ourselves is known. */
  const put = (node, slot, is, write) => {
    if (!is) return;
    const all = kept.get(node) ?? kept.set(node, {}).get(node), one = all[slot] && (all[slot].zh === is || all[slot].en === is) ? all[slot] : (all[slot] = { en: is, zh: null }), want = on ? (one.zh ??= theirs(node) ? OURS[is] ?? is : zh(is)) : one.en;
    if (want !== is) write(want);
  };
  const words = (n) => put(n, "", n.textContent, (w) => { n.textContent = w; }), named = (n, k) => put(n, k, n.getAttribute(k), (w) => n.setAttribute(k, w));
  const walk = (n) => { if (n === bar) return; if (n.nodeType === 3) return words(n); if (n.nodeType !== 1) return; for (const k of NAMED) named(n, k); for (const kid of n.childNodes) walk(kid); };
  const read = (list) => { for (const m of list) if (!bar.contains(m.target)) { if (m.type === "childList") m.addedNodes.forEach(walk); else if (m.type === "attributes") named(m.target, m.attributeName); else words(m.target); } seen.takeRecords(); };
  const make = (tag, more, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(more)) n.setAttribute(k, v); n.append(...kids); return n; };
  const pick = (to, label, lang) => { const b = make("button", { type: "button", lang }, label); b.addEventListener("click", () => turn(to)); return b; };
  const zhButton = pick(true, "中文", "zh-CN"), enButton = pick(false, "English", "en"), note = make("span", { class: "ks-machine", lang: "zh-CN" }, "中文由机器翻译，还没有母语者检查过。", make("a", { href: TELL, target: "_blank", rel: "noopener" }, "有错请告诉我们"));
  const bar = make("div", { class: "ks-tongue" }, note, make("div", { role: "group", "aria-label": "语言 / Language" }, zhButton, enButton));
  const mark = () => { root.setAttribute("lang", on ? "zh-CN" : "en"); zhButton.setAttribute("aria-pressed", on); enButton.setAttribute("aria-pressed", !on); note.hidden = !on; };
  const turn = (to) => { if (to === on) return; read(seen.takeRecords()); on = to; mark(); walk(root); seen.takeRecords(); changed(on ? "zh" : "en"); };
  const seen = new MutationObserver(read);
  mark(); seen.observe(root, { childList: true, characterData: true, attributes: true, attributeFilter: NAMED, subtree: true });
  return {
    bar, language: () => (on ? "zh" : "en"), say: (w) => (on ? zh(w) : w), share: (w, name) => (on ? share(w, name) : w), card: () => (on ? { say: zh, lang: "zh-CN" } : {}),
    off: () => { seen.disconnect(); if (was === null) root.removeAttribute("lang"); else root.setAttribute("lang", was); },
  };
}
