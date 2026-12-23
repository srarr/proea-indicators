# Kill Sheet: 내 백테스트는 실력일까, 운일까?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · 한국어 · [Español](README.es.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**백테스트가 “죽을” 때까지 끌어 보세요.** 백테스트는 매매 규칙을 과거 가격에 다시 돌려 얼마를 벌었을지 보여 줍니다. 100가지 버전을 시험하고 가장 좋은 것만 남기면 운만으로도 실력처럼 보입니다. Kill Sheet는 시험한 횟수를 모두 계산에 넣고 무엇이 남는지 알려 줍니다. 운으로도 이만큼 나올 확률, 거래 한 건의 진짜 가치, 그리고 언제 꺼야 하는지입니다.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**이 백테스트는 10년간의 실제 가격에서 $41,804를 벌었습니다.** 한 규칙의 설정 100가지 중 가장 좋은 결과입니다. 100가지를 모두 계산에 넣으면 운으로도 약 5번에 1번은 이만큼 나오고, 거래 한 건의 가치는 $249가 아니라 약 $71입니다. 그다음 5년 동안에는 $16,418를 잃었습니다.

## 바로 해 보기

계정도 API 키도 필요 없고, 거래 기록은 내 컴퓨터를 떠나지 않습니다. 화면은 영어지만, TradingView 거래 목록은 어떤 언어로 내보낸 것이든 읽습니다.

- **브라우저:** [Kill Sheet 열기](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ko). 위의 백테스트가 이미 들어 있어 파일이 필요 없습니다. **Kill it for me**를 누른 다음, 내 거래 목록을 열어 보세요.
- **터미널:** `npx github:srarr/proea-indicators`는 예제를 보여 줍니다. 뒤에 `trades.csv --tries 100`을 붙이면 내 결과를 판정합니다. (Node 20 이상과 git이 필요합니다.)
- **AI 앱:** `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`를 실행한 뒤 *“trades.csv를 판정해 줘. 약 100가지 버전을 시험했어.”* 라고 물어보세요. [Codex, Cursor, Gemini CLI 등](../../mcp/README.md). 앱은 판정 결과의 숫자를 받습니다. 대화창에 붙여 넣은 거래도 앱으로 전송되니, 파일 경로를 알려 주세요.
- **오프라인:** [`kill-sheet.html`](../../kill-sheet/kill-sheet.html)을 내려받으세요(**Download raw file**). 페이지 전체가 파일 하나이고, 무언가를 전송하는 코드가 없습니다.

**일별 수익률이나 자산 곡선만 있다면** 거래한 시장의 가격도 함께 주세요: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`. 페이지에서 두 파일을 모두 열어도 됩니다. 하루는 거래 한 번이 아니므로 월 단위로 세고, 시장 자체의 움직임은 뺍니다. 가격이 없거나 한 달에 한 줄뿐이면 절대 ALIVE라고 하지 않습니다.

## 무엇을 알려 주나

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
