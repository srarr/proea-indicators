# Ghost Days: ¿el precio tocará antes tu objetivo o tu stop?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · Español · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**Los manuales dicen que 33 de cada 100 veces un objetivo de 2R se alcanza antes que el stop. Tras una mañana tranquila, cuando faltaban 10 horas para el final del día, fueron 18.** Los manuales olvidan que el día se acaba. Pon tu entrada, tu stop y tu objetivo, y mira tus propias probabilidades. Cada día pasado de tus datos es un fantasma: arranca en tu precio, a esta misma hora, y ves qué línea toca primero. Esas son las probabilidades de quien no tiene ninguna ventaja. Tu setup tiene que superarlas.

**[Pruébalo con tu propia operación →](https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_es_ghost-days)** Gratis, con licencia MIT, sin cuenta y sin instalar nada. La página está en inglés. Se abre con ETH y BTC, así que puedes arrastrar las líneas desde el primer momento. Para NQ, oro o una acción, suelta en ella el archivo exportado de tu gráfico, con 64 días o más. Tus precios no salen de la página.

**¿Tienes un backtest y no una operación?** Ve a [Kill Sheet](#kill-sheet-tu-backtest-fue-habilidad-o-suerte).

<p align="center">
  <a href="https://proea.app/en/tools/ghost-days?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_es_shot">
    <picture>
      <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="../../assets/ghost-days-page-dark.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="../../assets/ghost-days-page-light.webp">
      <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-drag-dark.webp">
      <img src="../../assets/ghost-days-drag-light.webp" width="100%" alt="The page, open on Ethereum on 18 December 2026 at 14:00. 319 real past days run on from the entry at 1,424, each also upside down. They pile up where they end: 40 in 100 at the stop first, 18 at the target first, 42 at neither by midnight. A hand drags the target from 2R to 1R, and it comes first 38 times in 100. Then to 2.6R: 11 times.">
    </picture>
  </a>
</p>

**O míralo en la terminal.** Una sola línea, sin archivo y sin cuenta. Necesitas Node 20 o posterior, y git.

```bash
npx github:srarr/proea-indicators ghost-days
```

Muestra las probabilidades de la operación de la imagen. Añade `open` para arrastrar las líneas, o `prices.csv --stop 20 --target 40` para usar tus propios precios. Los resultados están en inglés.

La imagen muestra ETH el 18 de diciembre a las 14:00, tras una mañana tranquila. Acerca el objetivo de 2R a 1R y se alcanza primero 38 de cada 100 veces, en lugar de 18. El stop salta primero casi con la misma frecuencia que antes. La página lee los archivos que exportan TradingView, MetaTrader, NinjaTrader y Sierra Chart. Después solo escribes una línea cada mañana: el precio, el máximo y el mínimo de hoy.

## La misma operación, hora a hora

El stop está a una quinta parte del rango de un día normal, el objetivo a 2R, y todas las operaciones se cierran al acabar el día. Solo cambia la hora de entrada. Aquí cuentan todos los días, también los movidos. Por eso, cuando quedan 10 horas, salen 24 y no los 18 de arriba.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/ghost-days-dark.svg">
    <img src="../../assets/ghost-days-light.svg" width="100%" alt="3 hours left? 2R comes first 7 times in 100, not 33. The same trade entered with 22, 10 and 3 hours of the day left: a stop a fifth of a usual day's range away, a target of 2R, flat at midnight UTC. Blind entries: a long and a short every day, on ETH, BTC and ARB, over 1,000 real days of each, 100 of them drawn for each hour. With 22 hours left, the target comes first 31 times in 100, the stop 61, neither 8. With 10 hours left, the target comes first 24 times in 100, the stop 54, neither 22. With 3 hours left, the target comes first 7 times in 100, the stop 24, neither 69. Before costs the average trade came to 0.0R at each of the three. The textbook says 33 in 100 at any hour, because it forgets that the day ends.">
  </picture>
</p>

**Todo esto es suerte, así que un buen setup es el que la supera.** Cuando quedan 10 horas, la marca que hay que superar es 24 de cada 100, no 33. Y 7 de cada 100, cuando quedan 3 horas, no quiere decir que pierdas dinero: la mayoría de esas operaciones no toca ninguna de las dos líneas y, antes de costes, el conjunto ni ganó ni perdió casi nada, fuera cual fuera la hora de entrada. Así que un objetivo más cercano se alcanza más a menudo, pero eso, por sí solo, no da más dinero.

**¿Eran correctas las probabilidades?** [Dejamos escrito de antemano](../../ghost-days/PREREG.md) qué contaría como fallo: un error de más de 3 puntos sobre 100. En días que no se habían usado para ningún ajuste, el mayor error fue de 2.9 en ETH, 0.9 en BTC y 1.7 en ARB. Las probabilidades sacadas de velas sueltas mezcladas al azar fallaron por 15.1, 15.2 y 10.6. ETH pasó la prueba por muy poco. Una fórmula que sabe cuánto se está moviendo el precio ese día quedó cerca de los fantasmas, así que ese dato hace la mayor parte del trabajo. [Todos los números y sus límites (en inglés)](../../ghost-days/README.md).

**¿Las operaciones que ya hiciste superaron a la suerte?** Esa es la siguiente pregunta, y la herramienta para eso es de pago. [Ghost Desk](https://proea.app/en/ghost-desk?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_es_ghost-desk) pone cada una de tus operaciones entre sus propios fantasmas y separa tu resultado en mercado, ejecución, dirección, timing, salidas y costes. Está en inglés.

## Kill Sheet: ¿tu backtest fue habilidad o suerte?

**Arrastra tu backtest hasta que muera.** Un backtest repite una regla de trading sobre precios pasados y dice cuánto habría ganado. Si pruebas 100 versiones y te quedas con la mejor, la suerte sola puede parecer habilidad. Kill Sheet cuenta las versiones y dice qué queda: cada cuánto la suerte lo hace igual de bien, cuánto vale de verdad una operación y cuándo apagar la estrategia.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Este backtest ganó $41,804 en diez años de precios reales.** Es el mejor de 100 ajustes de una misma regla. Al contarlos, la suerte lo hace igual de bien más o menos 1 de cada 5 veces, y una operación vale unos $71, no $249. En los cinco años siguientes perdió $16,418.

### Pruébalo ahora

Sin cuenta, sin clave de API, y tus operaciones no salen de tu ordenador. La herramienta está en inglés, pero lee la lista de operaciones de TradingView exportada en cualquier idioma.

- **En el navegador:** [abre Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_es). Empieza con el backtest de arriba, así que no necesitas ningún archivo: pulsa **Kill it for me**. Después abre tu propia lista de operaciones.
- **En la terminal:** `npx github:srarr/proea-indicators` muestra el ejemplo. Añade `trades.csv --tries 100` para juzgar el tuyo. (Node 20 o posterior, y git.)
- **En tu app de IA:** `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`, y luego pide: *«Juzga trades.csv. Probé unas 100 versiones».* [Codex, Cursor, Gemini CLI y otras](../../mcp/README.md). La app recibe los números del resultado. Las operaciones que pegues en el chat también le llegan, así que dale la ruta del archivo.
- **Sin conexión:** descarga [`kill-sheet.html`](../../kill-sheet/kill-sheet.html) (**Download raw file**). Es la página entera en un solo archivo, sin código que envíe nada.

**¿Solo tienes rendimientos diarios o una curva de capital?** Añade los precios del mercado en el que operó: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`, o abre los dos archivos en la página. Entonces cuenta por meses, porque un día no es una operación, y descuenta lo que se movió el propio mercado. Sin esos precios, o con una sola fila al mes, nunca dice ALIVE.

### Qué te dice

- **¿Fue suerte?** ALIVE (vivo), IN DOUBT (en duda) o DEAD (muerto), después de contar toda tu búsqueda. Si el archivo trae los precios, las horas, el lado y el tamaño de las operaciones, y cada mercado se operó cinco veces o más, que el mercado subiera no cuenta como habilidad. Las opciones quedan fuera de esta prueba. ALIVE no es una promesa: significa que este archivo no lo mató.
- **¿Cuánto vale una operación?** El backtest de arriba mostraba $249. Quedan unos $71 al quitar la suerte de elegir el mejor de 100.
- **¿Qué lo mata?** Cuántas versiones más, cuánto más coste o cuántas ganadoras perdidas. Sin sus 21 mejores operaciones de 168, este no ganó nada.
- **¿Cuándo lo apago?** Te da una caída para tu estrategia, que se reduce con cada operación que dura la caída. Si el tamaño crece con la cuenta, es una marca que subes después de cada operación. Esa línea tiene un precio: se le escapan el 61% de las ventajas que desaparecen.

**Lo medimos, también donde falla.** Con tipos de cambio reales del dólar, 115 backtests elegidos entre muchos mostraban un 3.95% al año. Kill Sheet esperaba un 1.22%. Los cinco años siguientes dieron un 0.24%: más cerca, y aún demasiado optimista. [Todos los números y sus límites (en inglés)](../../kill-sheet/README.md#does-it-work-we-measured-it).

## ¿La estrategia la encontró una IA? Lleva la cuenta

Una IA que busca prueba muchas versiones y te enseña una. Por eso cuentan también las que descartó. Esto anota cada versión y juzga a la ganadora con todas ellas:

```bash
npx github:srarr/proea-indicators tried "RSI 14 over 50, stop 2 ATR" --idea "rsi pullback"
npx github:srarr/proea-indicators tried "grid: RSI 5 to 30" --idea "rsi pullback" --count 26
npx github:srarr/proea-indicators trades.csv        # juzgada como la mejor de 27
```

## También en este repositorio

- [Buscador de indicadores duplicados](../../overlap/README.md): RSI(14) por encima de 50 y el precio por encima de la EMA 27 son la misma señal. Mira cuáles de los tuyos dicen lo mismo.
- [19 indicadores gratuitos para TradingView](../../README.md#indicators) y [7 estrategias](../../README.md#strategies), en Pine Script v6 y de código abierto.

---

Esta es la versión corta de la [página en inglés](../../README.md), que es la de referencia. La tradujo una máquina, y ningún hablante nativo la ha revisado todavía. ¿Un error de traducción? [Abre un issue](https://github.com/srarr/proea-indicators/issues/new/choose). Operar conlleva un riesgo considerable de pérdida. Son herramientas técnicas, no asesoramiento financiero.
