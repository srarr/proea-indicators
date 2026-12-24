# Ghost Days: o preço vai bater primeiro no seu alvo ou no seu stop?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · Português · [Русский](README.ru.md) · [ไทย](README.th.md)

**Os livros dizem que um alvo de 2R é atingido antes do stop em 33 de cada 100 vezes. Depois de uma manhã parada, faltando 10 horas para o fim do dia, foram 18.** Os livros esquecem que o dia acaba. Coloque sua entrada, seu stop e seu alvo, e veja as suas próprias chances. Cada dia passado dos seus dados é um fantasma: ele parte do seu preço, neste mesmo horário, e você vê em qual linha ele bate primeiro. Essas são as chances de quem não tem nenhuma vantagem. Seu setup precisa ser melhor do que isso.

**[Teste com a sua própria operação →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_pt-br_ghost-days)** Grátis, licença MIT, sem conta e sem instalar nada. A página está em inglês. Ela abre com ETH e BTC, então você já pode sair arrastando as linhas. Para NQ, ouro ou uma ação, solte nela o arquivo exportado do seu gráfico, com 62 dias ou mais. Seus preços não saem da página.

**Tem um backtest, e não uma operação?** Vá para o [Kill Sheet](#kill-sheet-seu-backtest-foi-habilidade-ou-sorte).

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_pt-br_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**Ou veja no terminal.** Uma única linha, sem arquivo e sem conta. Precisa de Node 20 ou mais novo, e git.

```bash
npx github:srarr/proea-indicators ghost-days
```

O comando mostra as chances da operação da imagem. Acrescente `open` para arrastar as linhas, ou `prices.csv --stop 20 --target 40` para usar os seus próprios preços. O resultado está em inglês.

A imagem mostra o ETH em 18 de dezembro, às 14:00, depois de uma manhã parada. Puxe o alvo de 2R para 1R, e ele é atingido primeiro em 38 de cada 100 vezes, em vez de 18. O stop vem primeiro quase com a mesma frequência de antes. A página lê os arquivos exportados do TradingView, do MetaTrader, do NinjaTrader e do Sierra Chart. Depois disso, você só digita uma linha por manhã: o preço, a máxima e a mínima de hoje.

## A mesma operação, hora a hora

O stop fica a um quinto da amplitude de um dia normal, o alvo a 2R, e toda operação é encerrada no fim do dia. Só muda o horário da entrada. Aqui contam todos os dias, inclusive os agitados. Por isso, com 10 horas pela frente, dá 24, e não os 18 lá de cima.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**Tudo isso é sorte, então um bom setup é aquele que ganha dela.** Com 10 horas pela frente, a marca a bater é 24 em cada 100, não 33. E 7 em cada 100, com 3 horas pela frente, não quer dizer que você perde dinheiro: a maioria dessas operações não bate em nenhuma das duas linhas e, antes dos custos, o conjunto ficou perto do zero a zero em qualquer horário. Ou seja, um alvo mais próximo é atingido mais vezes, mas isso, por si só, não dá mais dinheiro.

**As chances estavam certas?** [Deixamos escrito antes](../../ghost-days/PREREG.md) o que contaria como reprovação: um erro de mais de 3 pontos em 100. Em dias que não tinham sido usados em nenhum ajuste, o maior erro foi de 2.9 no ETH, 0.9 no BTC e 1.7 no ARB. As chances tiradas de candles avulsos embaralhados erraram por 15.1, 15.2 e 10.6. O ETH passou raspando. Uma fórmula que sabe o quanto o dia está agitado chegou perto dos fantasmas, então saber isso já faz a maior parte do trabalho. [Todos os números e os limites (em inglês)](../../ghost-days/README.md).

**As operações que você já fez ganharam da sorte?** Essa é a próxima pergunta, e a ferramenta para isso é paga. O [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_pt-br_ghost-desk) coloca cada operação sua no meio dos fantasmas dela e separa o seu resultado em mercado, execução, direção, timing, saídas e custos. Ele está em inglês.

## Kill Sheet: seu backtest foi habilidade ou sorte?

**Arraste seu backtest até ele morrer.** Um backtest repete uma regra de trading em preços antigos e diz quanto ela teria ganhado. Teste 100 versões, fique com a melhor, e só a sorte já pode parecer habilidade. O Kill Sheet conta as versões e diz o que sobra: com que frequência a sorte consegue o mesmo, quanto vale de verdade uma operação e quando desligar a estratégia.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Este backtest ganhou $41,804 em dez anos de preços reais.** É o melhor de 100 ajustes de uma mesma regra. Contando todos, a sorte consegue o mesmo em cerca de 1 a cada 5 vezes, e uma operação vale cerca de $71, não $249. Nos cinco anos seguintes, ele perdeu $16,418.

### Teste agora

Sem conta, sem chave de API, e suas operações não saem do seu computador. A ferramenta está em inglês, mas lê a lista de operações do TradingView exportada em qualquer idioma.

- **No navegador:** [abra o Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_pt-br). Ele começa com o backtest acima, então você não precisa de arquivo: aperte **Kill it for me**. Depois abra a sua própria lista de operações.
- **No terminal:** `npx github:srarr/proea-indicators` mostra o exemplo. Acrescente `trades.csv --tries 100` para julgar o seu. (Node 20 ou mais novo, e git.)
- **No seu app de IA:** `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`, e depois peça: *“Julgue o trades.csv. Testei umas 100 versões.”* [Codex, Cursor, Gemini CLI e outros](../../mcp/README.md). O app recebe os números do resultado. As operações que você colar no chat também vão para ele, então dê o caminho do arquivo.
- **Sem internet:** baixe o [`kill-sheet.html`](../../kill-sheet/kill-sheet.html) (**Download raw file**). É a página inteira em um só arquivo, sem nenhum código que envie algo.

**Só tem retornos diários ou uma curva de capital?** Junte os preços do mercado em que ela operou: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`, ou abra os dois arquivos na página. Aí ele conta por meses, porque um dia não é uma operação, e desconta o movimento do próprio mercado. Sem esses preços, ou com uma só linha por mês, ele nunca diz ALIVE.

### O que ele diz

- **Foi sorte?** ALIVE (vivo), IN DOUBT (em dúvida) ou DEAD (morto), depois de contar toda a sua busca. Se o arquivo tiver os preços, os horários, o lado e o tamanho das operações, e cada mercado tiver sido operado cinco vezes ou mais, o mercado ter subido não conta como habilidade. Opções ficam fora deste teste. ALIVE não é promessa: significa que este arquivo não o matou.
- **Quanto vale uma operação?** O backtest acima mostrava $249. Sobram cerca de $71 quando sai a sorte de escolher o melhor de 100.
- **O que o mata?** Quantas versões a mais, quanto custo a mais ou quantas vencedoras perdidas. Sem as suas 21 melhores operações de 168, este não ganhou nada.
- **Quando desligo?** Ele dá uma queda para a sua estratégia, que diminui a cada operação que a queda dura. Se o tamanho cresce com a conta, é uma marca que você sobe depois de cada operação. Essa linha tem um preço: deixa passar 61% das vantagens que desaparecem.

**Nós medimos, inclusive onde falha.** Em cotações reais do dólar, 115 backtests escolhidos entre muitos mostravam 3.95% ao ano. O Kill Sheet esperava 1.22%. Os cinco anos seguintes deram 0.24%: mais perto, e ainda otimista demais. [Todos os números e os limites (em inglês)](../../kill-sheet/README.md#does-it-work-we-measured-it).

## Uma IA achou a estratégia? Guarde a contagem

Uma IA que pesquisa testa muitas versões e mostra uma. Por isso as descartadas também contam. Isto anota cada versão e julga a vencedora por todas elas:

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # julgada como a melhor de 27
```

## Também neste repositório

- [Localizador de indicadores duplicados](../../overlap/README.md): RSI(14) acima de 50 e preço acima da EMA 27 são o mesmo sinal. Veja quais dos seus dizem a mesma coisa.
- [19 indicadores gratuitos para TradingView](../../README.md#indicators) e [7 estratégias](../../README.md#strategies), em Pine Script v6 e de código aberto.

---

Esta é a versão curta da [página em inglês](../../README.md), que é a referência. Uma máquina a traduziu, e nenhum falante nativo a revisou ainda. Achou um erro de tradução? [Abra uma issue](https://github.com/srarr/proea-indicators/issues/new/choose). Operar envolve risco considerável de perda. São ferramentas técnicas, não aconselhamento financeiro.
