# Ghost Days: цена раньше дойдёт до вашей цели или до стопа?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · Русский · [ไทย](README.th.md)

**По учебнику цена доходит до цели 2R раньше, чем до стопа, 33 раза из 100. После тихого утра, за 10 часов до конца дня, вышло 18.** Учебник забывает, что день заканчивается. Задайте вход, стоп и цель, и вы увидите свои шансы. Каждый прошлый день из ваших данных становится призраком: он стартует с вашей цены в этот же час, и видно, какую линию он заденет первой. Такие шансы есть и без всякого преимущества. У вашего сетапа они должны быть лучше.

**[Проверьте свою сделку →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ru_ghost-days)** Бесплатно, лицензия MIT, без регистрации и установки. Страница на английском. На ней уже открыты ETH и BTC, так что линии можно двигать сразу. Для NQ, золота или акций перетащите туда файл с экспортом своего графика, от 62 дней. Ваши цены никуда со страницы не уходят.

**У вас не сделка, а бэктест?** Тогда вам нужен [Kill Sheet](#kill-sheet-ваш-бэктест--это-мастерство-или-везение).

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ru_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**Или посмотрите в терминале.** Одна строка, без файла и без регистрации. Нужны Node 20 или новее и git.

```bash
npx github:srarr/proea-indicators ghost-days
```

Команда покажет шансы сделки с картинки. Добавьте `open`, чтобы двигать линии, или `prices.csv --stop 20 --target 40`, чтобы посчитать шансы по своим ценам. Результат на английском.

На картинке ETH 18 декабря в 14:00, после тихого утра. Подвиньте цель ближе, с 2R на 1R, и цена дойдёт до неё раньше, чем до стопа, 38 раз из 100, а не 18. Стоп срабатывает первым примерно так же часто, как и при 2R. Ghost Days читает экспорт из TradingView, MetaTrader, NinjaTrader и Sierra Chart. После этого достаточно каждое утро вводить одну строку: текущую цену, максимум и минимум дня.

## Та же сделка, час за часом

Стоп равен пятой части обычного дневного диапазона, цель 2R, и каждая сделка закрывается в конце дня. Меняется только час входа. Здесь взяты все дни, в том числе бурные, поэтому за 10 часов до конца дня выходит 24, а в начале страницы было 18.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**Всё это везение, и хороший сетап должен его обыгрывать.** Если до конца дня 10 часов, нужно больше 24 из 100, а не больше 33. А 7 из 100 за 3 часа до конца дня не означают, что вы теряете деньги: большинство таких сделок не задевает ни одной линии, а до вычета издержек средний итог был около нуля, в какой бы час ни входили. Поэтому до более близкой цели цена доходит чаще, но сама по себе такая цель не выгоднее.

**А шансы оказались верными?** Мы [заранее записали](../../ghost-days/PREREG.md), что считать провалом: промах больше чем на 3 случая из 100. Для проверки взяли дни, по которым ничего не настраивали. Самый большой промах был 2.9 на ETH, 0.9 на BTC и 1.7 на ARB. Шансы, посчитанные по перемешанным отдельным свечам, промахнулись на 15.1, 15.2 и 10.6. ETH прошёл на самой грани. Формула, в которой учтена сегодняшняя активность рынка, дала почти то же, что и призраки. Значит, для точности важнее всего знать, насколько активен рынок сегодня. [Все числа и ограничения (на английском)](../../ghost-days/README.md).

**А сделки, которые вы уже закрыли, были лучше везения?** Это следующий вопрос, и инструмент для него платный. [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ru_ghost-desk) сравнивает каждую вашу сделку с её собственными призраками и раскладывает результат на рынок, исполнение, направление, момент входа, выходы и издержки. Он на английском.

## Kill Sheet: ваш бэктест — это мастерство или везение?

**Тяните ползунок, пока ваш бэктест не «умрёт».** Бэктест прогоняет торговое правило по старым ценам и показывает, сколько оно заработало бы. Проверьте 100 вариантов, оставьте лучший, и даже чистое везение будет похоже на мастерство. Kill Sheet учитывает число вариантов и говорит, что остаётся: как часто везение даёт такой же результат, сколько на самом деле стоит одна сделка и когда стратегию пора выключить.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Этот бэктест заработал $41,804 на десяти годах реальных цен.** Это лучшая из 100 настроек одного правила. Если их учесть, везение даёт такой же результат примерно в 1 случае из 5, а сделка стоит около $71, а не $249. За следующие пять лет стратегия потеряла $16,418.

### Попробуйте сейчас

Без регистрации и без API-ключа, а ваши сделки остаются на вашем компьютере. Интерфейс на английском, но список сделок TradingView читается на любом языке.

- **В браузере:** [откройте Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_ru). Там уже загружен бэктест, показанный выше, файл не нужен: нажмите **Kill it for me**. Потом откройте свой список сделок.
- **В терминале:** `npx github:srarr/proea-indicators` показывает пример. Добавьте `trades.csv --tries 100`, чтобы проверить свой. (Нужны Node 20 или новее и git.)
- **В ИИ-приложении:** выполните `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp` и попросите: *«Проверь trades.csv. Я перебрал около 100 вариантов».* [Codex, Cursor, Gemini CLI и другие](../../mcp/README.md). Приложение получает числа результата. Сделки, вставленные в чат, тоже уходят в него, поэтому дайте путь к файлу.
- **Без интернета:** скачайте [`kill-sheet.html`](../../kill-sheet/kill-sheet.html) (**Download raw file**). Это вся страница в одном файле, и в ней нет кода, который что-либо отправляет.

**Есть только дневная доходность или кривая капитала?** Добавьте цены рынка, на котором торговала стратегия: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`, или откройте оба файла на странице. Тогда счёт идёт по месяцам, потому что день — это не сделка, а движение самого рынка вычитается. Без этих цен или с одной строкой в месяц он никогда не скажет ALIVE.

### Что он говорит

- **Это везение?** ALIVE (жива), IN DOUBT (под вопросом) или DEAD (мертва) с учётом всего вашего перебора. Если в файле есть цены, время, направление и размер сделок и на каждом рынке было не меньше пяти сделок, простой рост рынка мастерством не считается. Опционы в эту проверку не входят. ALIVE — не обещание, а лишь значит, что этот файл её не убил.
- **Сколько стоит сделка?** Бэктест выше показывал $249. Если убрать везение от выбора лучшей из 100, остаётся около $71.
- **Что её убивает?** Сколько ещё вариантов, сколько лишних издержек или сколько пропущенных прибыльных сделок. Без 21 лучшей сделки из 168 эта стратегия не заработала ничего.
- **Когда выключать?** Kill Sheet называет просадку для вашей стратегии, и чем дольше она длится, тем меньше допуск. Если размер растёт вместе со счётом, это отметка, которую вы поднимаете после каждой сделки. У этой черты есть цена: она пропускает 61% случаев, когда преимущество исчезло.

**Мы это измерили, в том числе там, где он ошибается.** На реальных курсах доллара 115 бэктестов, выбранных из многих, показывали 3.95% в год. Kill Sheet ожидал 1.22%. Следующие пять лет дали 0.24%: ближе, но всё ещё слишком оптимистично. [Все числа и ограничения (на английском)](../../kill-sheet/README.md#does-it-work-we-measured-it).

## Стратегию нашёл ИИ? Ведите счёт

ИИ, который ищет сам, проверяет много вариантов и показывает один. Поэтому отброшенные тоже считаются. Эти команды записывают каждый вариант и судят победителя с учётом всех:

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # проверяется как лучший из 27
```

## Ещё в этом репозитории

- [Поиск дублирующих индикаторов](../../overlap/README.md): RSI(14) выше 50 и цена выше EMA 27 — один и тот же сигнал. Посмотрите, какие из ваших говорят одно и то же.
- [19 бесплатных индикаторов для TradingView](../../README.md#indicators) и [7 стратегий](../../README.md#strategies) на Pine Script v6 с открытым кодом.

---

Это краткая версия [английской страницы](../../README.md), при расхождениях верна английская. Перевод сделала машина, и носитель языка его ещё не проверял. Нашли ошибку в переводе? [Откройте issue](https://github.com/srarr/proea-indicators/issues/new/choose). Торговля связана со значительным риском потерь. Это технические инструменты, а не финансовый совет.
