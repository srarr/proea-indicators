# Kill Sheet: ¿tu backtest fue habilidad o suerte?

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · Español · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [ไทย](README.th.md)

**Arrastra tu backtest hasta que muera.** Un backtest repite una regla de trading sobre precios pasados y dice cuánto habría ganado. Si pruebas 100 versiones y te quedas con la mejor, la suerte sola puede parecer habilidad. Kill Sheet cuenta las versiones y dice qué queda: cada cuánto la suerte lo hace igual de bien, cuánto vale de verdad una operación y cuándo apagar la estrategia.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/kill-sheet-dark.svg">
    <img src="../../assets/kill-sheet-light.svg" width="100%" alt="A backtest of 168 trades on real prices that made $41,804. As the number of versions tried goes from 1 to 100, the usual best of that many strategies with no edge climbs toward it, the stamp turns from ALIVE to IN DOUBT, luck does this well 1 time in 5, and what to expect falls from $249 to $71 a trade. Then the next five years, never seen before: −$16,418.">
  </picture>
</p>

**Este backtest ganó $41,804 en diez años de precios reales.** Es el mejor de 100 ajustes de una misma regla. Al contarlos, la suerte lo hace igual de bien más o menos 1 de cada 5 veces, y una operación vale unos $71, no $249. En los cinco años siguientes perdió $16,418.

## Pruébalo ahora

Sin cuenta, sin clave de API, y tus operaciones no salen de tu ordenador. La herramienta está en inglés, pero lee la lista de operaciones de TradingView exportada en cualquier idioma.

- **En el navegador:** [abre Kill Sheet](https://proea.app/en/tools/kill-sheet?utm_source=github&utm_medium=docs&utm_campaign=proea_indicators&utm_content=readme_es). Empieza con el backtest de arriba, así que no necesitas ningún archivo: pulsa **Kill it for me**. Después abre tu propia lista de operaciones.
- **En la terminal:** `npx github:srarr/proea-indicators` muestra el ejemplo. Añade `trades.csv --tries 100` para juzgar el tuyo. (Node 20 o posterior, y git.)
- **En tu app de IA:** `claude mcp add kill-sheet -- npx -y github:srarr/proea-indicators mcp`, y luego pide: *«Juzga trades.csv. Probé unas 100 versiones».* [Codex, Cursor, Gemini CLI y otras](../../mcp/README.md). La app recibe los números del resultado. Las operaciones que pegues en el chat también le llegan, así que dale la ruta del archivo.
- **Sin conexión:** descarga [`kill-sheet.html`](../../kill-sheet/kill-sheet.html) (**Download raw file**). Es la página entera en un solo archivo, sin código que envíe nada.

**¿Solo tienes rendimientos diarios o una curva de capital?** Añade los precios del mercado en el que operó: `npx github:srarr/proea-indicators equity.csv --prices spy.csv --tries 100`, o abre los dos archivos en la página. Entonces cuenta por meses, porque un día no es una operación, y descuenta lo que se movió el propio mercado. Sin esos precios, o con una sola fila al mes, nunca dice ALIVE.

## Qué te dice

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
