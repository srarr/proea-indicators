# Ghost Days: 목표가와 손절가, 어디에 먼저 닿을까?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · 한국어 · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**교과서대로라면 2R 목표가에 먼저 닿는 경우는 100번 중 33번입니다. 그런데 오전이 조용했던 날, 하루가 10시간 남았을 때는 18번이었습니다.** 교과서는 하루가 끝난다는 점을 빼먹습니다. 진입가, 손절가, 목표가를 정하고 내 거래의 확률을 확인하세요. 데이터에 있는 과거의 하루하루가 고스트가 됩니다. 고스트는 지금과 같은 시각에 내 진입가에서 출발하고, 어느 선에 먼저 닿는지 보여 줍니다. 이것이 우위가 전혀 없을 때의 확률입니다. 내 셋업은 이 확률을 넘어서야 합니다.

**[내 거래를 넣어 보기 →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ko_ghost-days)** 무료이고 MIT 라이선스이며, 계정도 설치도 필요 없습니다. 화면은 영어입니다. ETH와 BTC가 이미 들어 있어 바로 선을 끌어 볼 수 있습니다. NQ, 금, 주식은 차트에서 내보낸 파일을 끌어다 놓으세요. 64일치 이상이 필요합니다. 내 가격 데이터는 페이지 밖으로 나가지 않습니다.

**거래가 아니라 백테스트를 확인하고 싶다면** [Kill Sheet](#kill-sheet-내-백테스트는-실력일까-운일까)로 가세요.

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ko_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**터미널에서도 바로 볼 수 있습니다.** 한 줄이면 되고, 파일도 계정도 필요 없습니다. Node 20 이상과 git이 필요합니다.

```bash
npx github:srarr/proea-indicators ghost-days
```

그림에 나온 거래의 확률을 보여 줍니다. 뒤에 `open`을 붙이면 선을 직접 끌어 볼 수 있고, `prices.csv --stop 20 --target 40`을 붙이면 내 가격 데이터로 계산합니다. 출력은 영어입니다.

그림은 12월 18일 14:00의 ETH입니다. 오전은 조용했습니다. 목표가를 2R에서 1R로 당기면 목표가에 먼저 닿는 경우가 100번 중 18번에서 38번으로 늘어납니다. 손절가에 먼저 닿는 횟수는 거의 그대로입니다. TradingView, MetaTrader, NinjaTrader, Sierra Chart에서 내보낸 파일을 읽습니다. 그다음부터는 매일 아침 한 줄만 입력하면 됩니다. 현재가, 그리고 오늘의 고가와 저가입니다.

## 같은 거래, 진입 시각만 바꾸면

손절 폭은 평소 하루 변동폭의 5분의 1, 목표가는 2R이고, 모든 거래는 하루가 끝날 때 청산합니다. 바뀌는 것은 진입 시각뿐입니다. 여기에는 움직임이 컸던 날까지 모든 날이 들어 있습니다. 그래서 똑같이 10시간이 남았어도 위에서는 18번, 여기서는 24번입니다.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**이것은 운만으로 나오는 결과입니다. 이보다 나아야 좋은 셋업입니다.** 10시간 남았을 때는 100번 중 33번이 아니라 24번을 넘어야 한다는 뜻입니다. 3시간 남았을 때 100번 중 7번이라고 해서 돈을 잃는다는 뜻은 아닙니다. 그런 거래는 대부분 어느 선에도 닿지 않았고, 비용을 빼기 전 평균 손익은 어느 시각에 진입하든 본전에 가까웠습니다. 목표가가 가까우면 더 자주 닿지만, 그것만으로 더 버는 것은 아닙니다.

**확률은 맞았을까요?** 어떤 결과가 나오면 실패인지 [미리 적어 두었습니다](../../ghost-days/PREREG.md). 예상과 실제의 차이가 100번 기준으로 3번을 넘으면 실패입니다. 설정을 정할 때 전혀 쓰지 않은 날들로 확인했더니, 가장 큰 차이가 ETH 2.9, BTC 0.9, ARB 1.7이었습니다. 캔들을 하나씩 뽑아 섞어서 구한 확률은 차이가 15.1, 15.2, 10.6이었습니다. ETH는 기준을 아슬아슬하게 통과했습니다. 수학 공식에도 오늘 움직임이 얼마나 큰지 알려 주었더니 고스트에 가까운 결과가 나왔습니다. 그러니 정확도는 대부분 이 정보에서 나옵니다. [모든 숫자와 한계(영어)](../../ghost-days/README.md).

**내가 이미 한 거래는 운보다 나았을까요?** 이것이 다음 질문이고, 여기에 답하는 도구는 유료입니다. [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ko_ghost-desk)는 내가 한 모든 거래를 각 거래의 고스트들과 나란히 재생하고, 내 손익을 시장, 체결, 방향, 타이밍, 청산, 비용으로 나눠 보여 줍니다. 화면은 영어입니다.

## Kill Sheet: 내 백테스트는 실력일까, 운일까?

**백테스트가 “죽을” 때까지 끌어 보세요.** 백테스트는 매매 규칙을 과거 가격에 다시 돌려 얼마를 벌었을지 보여 줍니다. 100가지 버전을 시험하고 가장 좋은 것만 남기면 운만으로도 실력처럼 보입니다. Kill Sheet는 시험한 횟수를 모두 계산에 넣고 무엇이 남는지 알려 줍니다. 운으로도 이만큼 나올 확률, 거래 한 건의 진짜 가치, 그리고 언제 꺼야 하는지입니다.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**이 백테스트는 10년간의 실제 가격에서 $41,804를 벌었습니다.** 한 규칙의 설정 100가지 중 가장 좋은 결과입니다. 100가지를 모두 계산에 넣으면 운으로도 약 5번에 1번은 이만큼 나오고, 거래 한 건의 가치는 $249가 아니라 약 $71입니다. 그다음 5년 동안에는 $16,418를 잃었습니다.

### 바로 해 보기

계정도 API 키도 필요 없고, 거래 기록은 내 컴퓨터를 떠나지 않습니다. 화면은 영어지만, TradingView 거래 목록은 어떤 언어로 내보낸 것이든 읽습니다.

- **브라우저:** [Kill Sheet 열기](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ko). 위의 백테스트가 이미 들어 있어 파일이 필요 없습니다. **Kill it for me**를 누른 다음, 내 거래 목록을 열어 보세요.
- **터미널:** `npx github:srarr/proea-indicators`는 예제를 보여 줍니다. 뒤에 `trades.csv --tries 100`을 붙이면 내 결과를 판정합니다. (Node 20 이상과 git이 필요합니다.)
- **AI 앱:** `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`를 실행한 뒤 *“trades.csv를 판정해 줘. 약 100가지 버전을 시험했어.”* 라고 물어보세요. [Codex, Cursor, Gemini CLI 등](../../mcp/README.md). 앱은 판정 결과의 숫자를 받습니다. 대화창에 붙여 넣은 거래도 앱으로 전송되니, 파일 경로를 알려 주세요.
- **오프라인:** [`kill-sheet.html`](../../kill-sheet/kill-sheet.html)을 내려받으세요(**Download raw file**). 페이지 전체가 파일 하나이고, 무언가를 전송하는 코드가 없습니다.

**일별 수익률이나 자산 곡선만 있다면** 거래한 시장의 가격도 함께 주세요: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`. 페이지에서 두 파일을 모두 열어도 됩니다. 하루는 거래 한 번이 아니므로 월 단위로 세고, 시장 자체의 움직임은 뺍니다. 가격이 없거나 한 달에 한 줄뿐이면 절대 ALIVE라고 하지 않습니다.

### 무엇을 알려 주나

- **운이었을까?** 시험한 횟수를 모두 계산에 넣고 ALIVE(생존), IN DOUBT(의심), DEAD(사망) 중 하나를 보여 줍니다. 파일에 거래의 가격, 시간, 방향, 크기가 있고 시장마다 다섯 번 이상 거래했다면, 시장이 그냥 오른 것은 실력으로 치지 않습니다. 옵션 거래는 이 검사에서 빠집니다. ALIVE는 보장이 아니라, 이 파일로는 죽이지 못했다는 뜻입니다.
- **거래 한 건의 가치는?** 위 백테스트는 $249라고 했습니다. 100가지 중 최고를 고른 운을 빼면 약 $71이 남습니다.
- **무엇이 죽이나?** 몇 가지 버전을 더 시험하면, 거래당 비용이 얼마나 더 들면, 수익 거래를 몇 건 놓치면 끝나는지 보여 줍니다. 168건 중 가장 좋은 21건을 빼면 수익이 없습니다.
- **언제 꺼야 하나?** 내 전략에 맞는 하락 폭을 알려 주고, 하락이 길어질수록 그 폭은 작아집니다. 거래 크기를 계좌에 맞춰 바꾼다면, 거래가 끝날 때마다 올리는 기준선이 됩니다. 이 선에도 대가가 있습니다. 우위가 사라진 전략의 61%는 놓칩니다.

**직접 측정했고, 안 되는 부분도 적었습니다.** 실제 달러 환율에서 여러 개 중 고른 백테스트 115개는 연 3.95%를 보여 주었고, Kill Sheet의 예상은 1.22%, 그다음 5년의 실제는 0.24%였습니다. 더 가깝지만 여전히 낙관적입니다. [모든 숫자와 한계(영어)](../../kill-sheet/README.md#does-it-work-we-measured-it).

## AI가 찾은 전략이라면 횟수를 기록하세요

스스로 탐색하는 AI는 많은 버전을 시험하고 하나만 보여 줍니다. 그래서 버린 것도 세어야 합니다. 아래 명령은 버전을 하나씩 기록하고, 마지막 승자를 전체 횟수로 판정합니다.

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # 27가지 중 최고로 판정
```

## 이 저장소의 다른 내용

- [중복 지표 찾기](../../overlap/README.md): RSI(14)가 50보다 높은 것과 가격이 27 EMA보다 높은 것은 같은 신호입니다. 내 지표 중 어떤 것이 같은 말을 하는지 확인하세요.
- [무료 TradingView 지표 19개](../../README.md#indicators)와 [전략 7개](../../README.md#strategies). 모두 Pine Script v6 오픈 소스입니다.

---

이 문서는 [영어 첫 페이지](../../README.md)의 요약본입니다. 내용이 다르면 영어판이 기준입니다. 기계가 번역했고, 아직 원어민의 검토를 받지 않았습니다. 번역이 틀렸다면 [이슈로 알려 주세요](https://github.com/srarr/proea-indicators/issues/new/choose). 거래에는 큰 손실 위험이 있습니다. 이것은 기술 도구이며 투자 조언이 아닙니다.
