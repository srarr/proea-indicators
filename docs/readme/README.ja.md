# Ghost Days：先に当たるのは利確？それとも損切り？

[English](../../README.md) · [简体中文](README.zh-CN.md) · 日本語 · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**教科書では、2R の利確に先に届くのは100回中33回です。午前の値動きが小さく、その日の残りが10時間のときは18回でした。** 教科書は、一日に終わりがあることを忘れています。エントリー、損切り、利確を決めると、自分のトレードの確率が見えます。データにある過去の一日一日が「ゴースト」です。あなたの価格から同じ時刻にスタートし、どちらのラインに先に当たるかがわかります。これが、優位性がないときの確率です。あなたの手法は、これを上回らなければなりません。

**[自分のトレードで試す →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ja_ghost-days)** 無料、MIT ライセンスで、登録もインストールも不要です。画面は英語です。最初から ETH と BTC が入っているので、すぐにドラッグできます。NQ、ゴールド、個別株を見るには、チャートから書き出したファイルを入れてください。64日分以上が必要です。価格データがページの外に出ることはありません。

**調べたいのはトレードではなくバックテスト？** [Kill Sheet](#kill-sheetそのバックテストは実力それとも運) へどうぞ。

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ja_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**ターミナルでもすぐに見られます。** コマンドは1行だけ。ファイルも登録も不要です。Node 20 以降と git が必要です。

```bash
npx github:srarr/proea-indicators ghost-days
```

図のトレードの確率を表示します。後ろに `open` を付けると、自分でラインをドラッグできます。`prices.csv --stop 20 --target 40` を付けると、自分の価格データで計算します。表示は英語です。

図は12月18日14:00の ETH で、午前の値動きは小さめでした。利確を 2R から 1R に近づけると、先に利確に届く回数は100回中18回から38回になります。先に損切りにかかる回数は、ほとんど変わりません。TradingView、MetaTrader、NinjaTrader、Sierra Chart から書き出したファイルを読めます。そのあとは毎朝、現在の価格と今日の高値、安値を一行打ち込むだけです。

## 同じトレードを、時刻を変えて比べる

損切りまでの幅は普段の一日の値幅の5分の1、利確は 2R で、どのトレードも一日の終わりに決済します。変えるのはエントリーの時刻だけです。こちらはよく動いた日も含む全部の日の数字なので、同じ残り10時間でも、ここでは24、上では18です。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**これは運だけの数字です。これを上回ってこそ、良い手法と言えます。** 残り10時間なら、超えるべきは100回中24回で、33回ではありません。残り3時間だと100回中7回しか届きませんが、損をするという意味ではありません。ほとんどのトレードはどちらのラインにも当たらず、コストを引く前の平均は、どの時刻でもほぼトントンでした。つまり、利確を近づければ届く回数は増えますが、それだけで儲けが増えるわけではありません。

**確率は合っていたのか？** 何を不合格とするかは[先に書いておきました](../../ghost-days/PREREG.md)。100回中3回を超えるずれです。設定を決めるときに使わなかった日で調べると、ゴーストの最大のずれは ETH が2.9、BTC が0.9、ARB が1.7でした。ローソク足を一本ずつシャッフルして出した確率では、15.1、15.2、10.6でした。ゴーストは ETH ではぎりぎりの合格です。今日の値動きの活発さを入れた計算式も、ゴーストに近い結果でした。つまり、いちばん効いているのは、今日の値動きがどれだけ活発かを知っていることです。[すべての数字と限界（英語）](../../ghost-days/README.md)。

**これまでのトレードは、運に勝っていたのか？** それが次の疑問ですが、答えを出すツールは有料です。[Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ja_ghost-desk) は、あなたのトレードを一つずつ、それぞれのゴーストと並べて再生し、損益を相場、約定、方向、タイミング、決済、コストに分けます。画面は英語です。

## Kill Sheet：そのバックテストは実力？それとも運？

**バックテストが「死ぬ」までドラッグしてください。** バックテストは、売買ルールを過去の価格で再生し、いくら儲かったはずかを示すものです。100通り試して一番良いものだけを残すと、運だけでも実力に見えます。Kill Sheet は試した数を計算に入れ、何が残るかを示します。運でも同じ成績になる確率、1トレードの本当の価値、そしていつ止めるべきかです。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**このバックテストは、10年分の実際の価格で $41,804 の利益を出しました。** 1つのルールの設定100通りのうち、一番良かったものです。100通りを計算に入れると、運だけでもおよそ5回に1回はこの成績になり、1トレードの価値は $249 ではなく約 $71 です。続く5年間では $16,418 の損失でした。

### 今すぐ試す

登録もAPIキーも不要で、取引データはあなたのパソコンから出ません。画面は英語ですが、TradingView の取引一覧はどの言語で書き出したものでも読めます。

- **ブラウザ**：[Kill Sheet を開く](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ja)。上のバックテストが最初から入っているので、ファイルは要りません。**Kill it for me** を押し、そのあと自分の取引一覧を開いてください。
- **ターミナル**：`npx github:srarr/proea-indicators` で例を再生します。`trades.csv --tries 100` を付けると自分の結果を判定します。（Node 20 以降と git が必要です。）
- **AIアプリ**：`claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` を実行し、*「trades.csv を判定して。およそ100通り試しました」* と頼みます。[Codex、Cursor、Gemini CLI など](../../mcp/README.md)。アプリには判定結果の数字が渡ります。チャットに貼り付けた取引もアプリに送られるので、ファイルの場所（パス）を伝えてください。
- **オフライン**：[`kill-sheet.html`](../../kill-sheet/kill-sheet.html) をダウンロードします（**Download raw file**）。ページ全体が1つのファイルで、何かを送信するコードは入っていません。

**日次リターンや資産曲線しかない場合は**、取引した市場の価格も一緒に渡します：`npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`。ページで2つのファイルを開いてもかまいません。1日は1回の取引ではないので月単位で数え、市場そのものの値動きを差し引きます。価格がないとき、または1か月に1行しかないときは、ALIVE とは決して言いません。

### わかること

- **運だったのか？** 試した数をすべて数えたうえで、ALIVE（生存）、IN DOUBT（疑わしい）、DEAD（死亡）のどれかを示します。ファイルに取引の価格、時刻、売買方向、数量があり、どの市場でも5回以上取引していれば、相場が上がっただけの利益は実力に数えません。オプション取引はこの検査の対象外です。ALIVE は保証ではなく、このファイルでは殺せなかったという意味です。
- **1トレードの価値は？** 上のバックテストでは $249 でした。100通りから一番を選んだ分の運を引くと、残るのは約 $71 です。
- **何で死ぬのか？** あと何通り試したら、1トレードのコストがあといくら増えたら、勝ちトレードをいくつ逃したら、を示します。168トレードのうち最良の21を除くと、利益はゼロでした。
- **いつ止めるのか？** あなたの戦略に合わせた下落幅を示します。下落が長引くほど、その幅は小さくなります。口座の増減に合わせて数量を変える場合は、トレードのたびに引き上げていく目印になります。この線には代償もあり、優位性が消えた戦略の61%を見逃します。

**実際に測り、うまくいかない所も書いています。** 実際のドル相場で、多数から選んだ115のバックテストは年3.95%を示し、Kill Sheet の予想は1.22%、続く5年間の実際は0.24%でした。近づきはしましたが、まだ楽観的です。[すべての数字と限界（英語）](../../kill-sheet/README.md#does-it-work-we-measured-it)。

## AIが見つけた戦略？試した数を残す

自分で探索するAIは多くのバージョンを試し、1つだけを見せます。だから捨てたものも数える必要があります。次のコマンドは各バージョンを記録し、最後に残ったものを全体の数で判定します。

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # 27通りの中の最良として判定
```

## このリポジトリのほかの内容

- [重複インジケーターの検出](../../overlap/README.md)：RSI(14) が50より上であることと、価格が27 EMA より上であることは同じシグナルです。手持ちのどれが同じことを言っているかを調べます。
- [無料の TradingView インジケーター19本](../../README.md#indicators)と[ストラテジー7本](../../README.md#strategies)。すべて Pine Script v6 のオープンソースです。

---

これは[英語のトップページ](../../README.md)の短縮版です。違いがあれば英語版が正しい内容です。機械による翻訳で、母語話者の確認はまだ受けていません。訳の誤りは[issue で教えてください](https://github.com/srarr/proea-indicators/issues/new/choose)。取引には大きな損失のリスクがあります。これらは技術的な道具であり、投資助言ではありません。
