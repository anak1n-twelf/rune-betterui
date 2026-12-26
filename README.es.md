<div align="center">

# BetterUI

**Respuestas interactivas para OpenCode Desktop: gráficos, tablas, líneas de tiempo, formularios y opciones que responden, dibujados como tarjetas nativas bajo el mensaje del modelo.**

[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-betterui?label=release)](https://github.com/anak1n-twelf/rune-betterui/releases/latest)
[![CI](https://github.com/anak1n-twelf/rune-betterui/actions/workflows/check.yml/badge.svg)](https://github.com/anak1n-twelf/rune-betterui/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![OpenCode Desktop](https://img.shields.io/badge/OpenCode%20Desktop-contract%201.22-6f42c1)](https://opencode.ai/docs/build/plugins/gui/)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-2ea44f)](#instalar)

[Qué es](#qué-es) · [Inicio rápido](#inicio-rápido) · [Tour](#tour) · [Pizarra, reacciones y memes](#pizarra-reacciones-y-memes) · [Catálogo](#catálogo) · [Instalar](#instalar) · [Instalar con un agente](#instalar-con-un-agente) · [Actualizar](#actualizar) · [Estructura](#estructura-del-repositorio) · [Documentación](#documentación-del-proyecto) · [English](README.md)

</div>

## Inicio rápido

1. Instala: `opencode plugin add github:anak1n-twelf/rune-betterui#main`
2. Recarga **Settings > Extensions > Plugins** o reinicia OpenCode Desktop.
3. Primer uso: pide algo visual: *«compara estos tres planes en una tabla»*, *«muéstrame las ventas de la semana pasada como gráfico»*, *«déjame elegir una estrategia de despliegue»*.

## Qué es

El modelo escribe un programa pequeño dentro de un comentario oculto `<!--betterui … -->`. BetterUI lo valida contra un
catálogo cerrado y lo dibuja bajo la respuesta con los componentes nativos de OpenCode Desktop. Lo que eliges o escribes
vuelve al modelo como tu siguiente mensaje.

<p align="center"><img src="betterui/docs/images/hero.png" width="720" alt="Tarjeta de BetterUI con tres métricas, un gráfico de área y dos sugerencias"></p>

<!--betterui
root = Card("Weekly revenue", "Dec 1 – Dec 7", "chart", [stats, trend, next])
stats = Metrics([Metric("Revenue", money(48210), "+12.4%", [31, 34, 38, 44, 48]), Metric("Orders", 1284, "+5.1%")])
trend = AreaChart("By day", ["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("This week", [52, 61, 58, 74, 81]), Series("Last week", [48, 53, 56, 61, 72])])
next = Suggestions(["Why did Friday spike?", "Compare with November"])
-->

- **Sin código del modelo.** Sin HTML, sin JavaScript, sin bucles, sin acceso al equipo. Todo lo que queda fuera del
  catálogo se descarta.
- **Nativo, no incrustado.** Las tarjetas (salvo la pizarra) usan los componentes del host, siguen el modo oscuro y el
  claro, y traen 17 estilos para elegir.
- **Interactivo.** Opciones, formularios con validación, asistentes, deslizadores y chips responden al modelo; el estado
  se comparte entre las tarjetas de un chat. Escribir en el composer bloquea las tarjetas sin responder pero las deja
  visibles.
- **Junto a Rune UI.** Rune UI conserva los esquemas ```` ```ui ````; BetterUI añade datos en vivo. Deja los dos activados.
- **Tuyo para quedártelo.** Amplía una tarjeta, fíjala, cópiala como texto o como programa, importa una de otro chat.
- **También dibuja.** Con la pizarra encendida, pide un dibujo o cómo funciona algo y el agente lo hace con tiza de
  colores sobre el cuadro de escribir. Apagada por defecto.
- **Reacciones y memes.** Cuando no queda nada que decir, el agente puede responder con un emoji animado o con un GIF si
  añades tu propia clave de GIPHY. Ambos apagados por defecto.

## Tour

Capturas reales de OpenCode Desktop, tema oscuro, estilo por defecto. Los datos son inventados.

| | |
| --- | --- |
| <img src="betterui/docs/images/table.png" alt="Tabla con el precio más barato de cada fila resaltado y un aviso de éxito"> | <img src="betterui/docs/images/weather.png" alt="Tarjeta del tiempo con una tira de siete días y una línea de tiempo"> |
| **Table** con `highlight: "rowmin"`, rayas y pie de tabla | **Weather** con una **Timeline** de lo que viene |
| <img src="betterui/docs/images/choice.png" alt="Tarjeta de opciones con tres alternativas de despliegue"> | <img src="betterui/docs/images/form.png" alt="Formulario de reserva con hora segmentada, stepper, correo y toggle"> |
| **Choice**: la opción elegida se envía como tu respuesta | **Form** con validación: enviar sigue desactivado hasta rellenar el correo obligatorio |
| <img src="betterui/docs/images/datatable.png" alt="DataTable con búsqueda, paginación y botón de copiar CSV"> | <img src="betterui/docs/images/settings-styles.png" alt="Página de ajustes de BetterUI con vista previa en vivo y la galería de estilos"> |
| **DataTable** con búsqueda, orden, páginas y Copy CSV | **Settings**: un estilo para modo oscuro y otro para claro, con vista previa en vivo |

## Pizarra, reacciones y memes

Las tres están apagadas hasta que las enciendes en **Ajustes › BetterUI**.

- **Pizarra.** Dibujos con tiza sobre el cuadro de escribir: pizarra negra en temas oscuros, blanca con carbón en los
  claros. El agente la usa para dibujos, diagramas y explicaciones de cómo funciona algo. Guarda un dibujo y ábrelo otra
  vez en cualquier chat. Se dibuja en una página local que viene con el plugin y no carga nada de la red.
- **Reacciones.** Un mensaje de cierre puede llevar un emoji animado en vez de una frase. Tú eliges cada cuánto. Las doce
  animaciones vienen con el plugin.
- **Memes.** Con tu propia clave gratuita de GIPHY, algunas reacciones son un GIF, y pedir uno («muéstrame un meme») siempre lo trae.
- **Parte del servidor (opcional).** Copia `betterui/server/` en `~/.config/opencode/plugins/betterui-reactions`
  (`%USERPROFILE%\.config\opencode\plugins\betterui-reactions` en Windows) y reinicia el servidor de OpenCode. Sortea
  las reacciones fuera del modelo y le avisa cuando un mensaje llega del móvil, que no dibuja tarjetas. Cópiala otra vez
  al actualizar. La parte del servidor está en el repositorio y en el zip de la release; no forma parte del paquete que
  instala `opencode plugin add`.

## Catálogo

Más de 100 nombres (alias incluidos), unos 75 componentes distintos:

| Grupo | Componentes |
| --- | --- |
| Estructura | Card, Surface, Section, Columns, Grid, Row, Group, Divider, Spacer, Tabs, Accordion, Disclosure, Kanban |
| Contenido | Text, Title, Markdown, Rich, Code, DiffCard, Quote, Notice, Badge, Status, Tags, KeyValue, List, Timeline, Steps, Avatar, Image, Gallery, Carousel, Video, Link, Sources |
| Datos | Metrics, Progress, Ring, Gauge, LineChart, AreaChart, BarChart, StackedBarChart, DonutChart, FunnelChart, ScatterChart, Heatmap, BarList, ShareBar, Sparkline, Table, DataTable, Comparison, ProductCard, Ticker, Weather |
| Entrada | Choice, Suggestions, Button, Form, Input, TextArea, Select, MultiSelect, Segmented, Radio, Toggle, Checkbox, Stepper, Slider, Checklist, Wizard |

`Table` ocupa todo el ancho de la tarjeta y admite `{striped, compact, total, highlight, caption}`; `DataTable` añade
búsqueda, orden, paginación y **Copy CSV**. `Table` y cada página de `DataTable` muestran como máximo 200 filas,
seguidas de una fila `+N more`. Todos los componentes, con su sintaxis y ejemplos, están en la
[skill](betterui/skill/betterui/SKILL.md) que lee el modelo; la [referencia](betterui/docs/REFERENCE.md) lista el
catálogo y qué cambió en cada versión.

## Instalar

Funciona en Windows, macOS y Linux (probado en Windows). Requiere OpenCode Desktop con contrato de plugins **1.22**.

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

Con `#main`, OpenCode comprueba actualizaciones al arrancar y cada 24 horas, instala la nueva versión y recarga el
plugin. Si la nueva no carga, la anterior sigue funcionando. Sin `#main` (`github:anak1n-twelf/rune-betterui`), el
plugin se queda en la versión instalada y `opencode plugin update` la actualiza. Para desinstalar:
`opencode plugin remove github:anak1n-twelf/rune-betterui#main`.

Al primer arranque OpenCode Desktop pide permiso para las capabilities que declara `plugin.toml`: `server-write`
(enviar la respuesta de una tarjeta y mantener las instrucciones del chat), `embeds` (la página local de la pizarra),
y `network` y `secrets` (solo para memes). La pizarra, las reacciones y los memes están apagados por defecto.

Las versiones anteriores de BetterUI se instalaban a mano para OpenCode Rune. Si aún tienes una copia en
`%APPDATA%\rune-opencode\plugins\betterui`, bórrala cuando hayas instalado el plugin con el comando de arriba para que
no se cargue dos veces.

**Instalación manual.** Clona el repositorio dentro de `~/.config/opencode/plugins/` (`%USERPROFILE%\.config\opencode\plugins\`
en Windows), o añade una ruta local a `"plugins"` en `~/.config/opencode/opencode.jsonc`. También puedes descargar
`betterui-*.zip` de la [última versión](https://github.com/anak1n-twelf/rune-betterui/releases/latest) y extraer su
carpeta `betterui` en la carpeta de plugins. Para desactivar el plugin sin desinstalarlo, usa el interruptor en
**Settings > Extensions > Plugins** (apaga solo la UI de escritorio; Reload lo recarga tras un fallo), o pon `-ID` en la
entrada de `"plugins"`.

**Opcional: enseñar al modelo.** Copia las carpetas `betterui/skill/betterui/` y `betterui/skill/betterui-board/` en
`~/.config/opencode/skills/` (`%USERPROFILE%\.config\opencode\skills\` en Windows). Sin ellas el modelo no sabe que
existe el comentario ni cómo usar la pizarra.

## Instalar con un agente

Copia este prompt en OpenCode (o en cualquier agente con acceso a shell):

```text
Instala BetterUI para OpenCode Desktop en esta máquina:

opencode plugin add github:anak1n-twelf/rune-betterui#main

Después copia las carpetas `betterui/skill/betterui/` y `betterui/skill/betterui-board/` del paquete instalado (o de un
clon de https://github.com/anak1n-twelf/rune-betterui) en `~/.config/opencode/skills/` (`%USERPROFILE%\.config\opencode\skills\`
en Windows) para que el modelo sepa la sintaxis. No toques ningún otro plugin ni skill. No arranques, reinicies ni
reconfigures OpenCode Desktop. Informa del resultado y dime que recargue el plugin en Settings > Extensions > Plugins o
que reinicie OpenCode Desktop.
```

## Actualizar

Con `#main`, OpenCode comprueba actualizaciones al arrancar y cada 24 horas, instala la nueva versión y recarga el
plugin; si la nueva no carga, la anterior sigue funcionando. Sin `#main`, el plugin se queda en la versión instalada y
`opencode plugin update` la actualiza.

Las tarjetas fijadas y los estilos elegidos viven en los stores de plugins de OpenCode Desktop, fuera de la carpeta del
plugin, así que sobreviven a las actualizaciones. Mira el [changelog](betterui/CHANGELOG.md) para ver qué cambió.

## Estructura del repositorio

| Ruta | Qué es |
| --- | --- |
| `betterui/` | El plugin: `plugin.toml`, módulos JavaScript, locales, skills, pizarra, tests, README (EN/ES), PRIVACY, CHANGELOG |
| `betterui/init.js` | Registro, estado, respuestas, acciones de tarjeta, panel BetterUI, diálogos, ajustes |
| `betterui/components.js` | Todos los componentes del catálogo |
| `betterui/lang.js` · `betterui/charts.js` · `betterui/palette.js` | Parser y evaluador del programa, gráficos SVG, los 17 estilos |
| `betterui/board/` · `betterui/reactions.js` · `betterui/memes.js` · `betterui/emoji/` | La pizarra de tiza, las reacciones, los memes y las animaciones incluidas |
| `betterui/server/` | Parte opcional del servidor, fuera del paquete del plugin (ver arriba) |
| `betterui/skill/` | Las dos skills que enseñan la sintaxis al modelo: tarjetas y pizarra |
| `betterui/test/` | Suites offline y programas de ejemplo |
| `dev/verify.mjs` | Comprobación de release: paquete, manifiesto, sintaxis, claves de locales y fuentes |
| `dev/check.sh` · `dev/check.ps1` | Suites offline y comprobación del manifiesto · carga el plugin en una instancia aislada de OpenCode Desktop |
| `package.json` | Paquete del plugin: `exports["./gui-experimental"]` apunta a `betterui/plugin.toml` |
| `plugin.schema.json` | Esquema de `plugin.toml` (ayuda para el editor) |

## Documentación del proyecto

- [Referencia](betterui/docs/REFERENCE.md) — catálogo y sintaxis completos, versión por versión (en inglés).
- [Privacidad](betterui/PRIVACY.md) — qué se guarda y qué llega al modelo.
- [Seguridad](SECURITY.md) — qué puede y qué no puede hacer el plugin, y cómo reportar una vulnerabilidad.
- [Contribuir](CONTRIBUTING.md) · [Código de conducta](CODE_OF_CONDUCT.md) · [Cambios](betterui/CHANGELOG.md).
- [English](README.md) — este mismo README en inglés.

## Desarrollo

```sh
node dev/verify.mjs
sh dev/check.sh
```

`node dev/verify.mjs` comprueba las versiones del paquete y del manifiesto, el contrato, la sintaxis de JavaScript, la
paridad de claves de los locales y que no se incluya ninguna fuente inesperada (se permite la `hand.woff2` propia de la
pizarra). `sh dev/check.sh` ejecuta las suites offline (entre ellas `smoke.js`: todos los programas de ejemplo en oscuro
y claro; `behavior.js`: interacción contra el `init.js` real con un host falso) con los contratos 1.22 y 1.21, y
comprueba el manifiesto. Necesita Node 22.18 o posterior. El CI de GitHub ejecuta ambas cosas y valida las props de
`ui.*` contra los tipos del host. En Windows, `dev/check.ps1` carga además el plugin en una instancia aislada de
OpenCode Desktop; usa un `-Root` distinto en cada ejecución.

## Licencia

MIT. Ver [`LICENSE`](LICENSE). Las partes de terceros conservan sus propias licencias: [`betterui/board/NOTICE`](betterui/board/NOTICE) y
[`betterui/emoji/NOTICE`](betterui/emoji/NOTICE).
