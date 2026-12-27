# BetterUI

<p align="center"><img src="docs/images/board.webp" width="880" alt="La pizarra dibujándose con tiza: cómo lanzar una app, con emojis coloreados trazo a trazo"></p>

Respuestas interactivas para OpenCode Rune: gráficos, tablas, líneas de tiempo, formularios y opciones que responden,
dibujados como tarjetas nativas bajo el mensaje del modelo.

El modelo escribe un programa pequeño dentro de un comentario oculto `<!--betterui … -->`. El plugin lo valida contra un
catálogo cerrado y lo dibuja con los componentes nativos de Rune. Lo que eliges o escribes vuelve al modelo como tu
siguiente mensaje. El modelo no ejecuta código: no hay HTML, JavaScript, bucles ni acceso al equipo.

<p align="center"><img src="docs/images/hero.png" width="720" alt="Tarjeta de BetterUI con tres métricas, un gráfico de área y dos sugerencias"></p>

Más capturas (tabla, tiempo, opciones, formulario, DataTable y ajustes) en el [README principal](../README.md#tour).

## Instalar y actualizar

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

Requiere OpenCode Rune con contrato de plugins **1.22**. Con `#main`, OpenCode Desktop busca actualizaciones al arrancar
y cada 24 horas, las instala y recarga el plugin. Al arrancar, confirma BetterUI cuando OpenCode Desktop pida sus
permisos y reinicia OpenCode Desktop. El paquete instala el plugin GUI y la parte del servidor, y registra las dos
skills del modelo (`betterui` y `betterui-board`) desde sus archivos `betterui/skill/`. Si ya tienes una skill con el
mismo id en `%USERPROFILE%\.config\opencode\skills\`, se conserva tu copia.

**¿Vienes del zip o de la parte del servidor manual?** Elimina esas copias antes de instalar el paquete:
`%APPDATA%\rune-opencode\plugins\betterui` y `%USERPROFILE%\.config\opencode\plugins\betterui-reactions`.
OpenCode rechaza un segundo plugin con el mismo ID: el paquete aparece como `failed` con `Duplicate plugin ID` y su
parte GUI no carga. Quita también las skills que
copiaste a mano, `betterui` y `betterui-board` en `%USERPROFILE%\.config\opencode\skills\`, salvo que las hayas
editado: tu copia gana a la del paquete y se quedaría en la versión antigua.

El paquete se quita con `opencode plugin remove github:anak1n-twelf/rune-betterui#main`.

Pide algo visual: *«compara estos tres planes en una tabla»*, *«muéstrame las ventas como gráfico»*.

### Instalación manual (zip)

El zip de la [última versión](https://github.com/anak1n-twelf/rune-betterui/releases/latest) es la alternativa manual:

1. Extráelo en `%APPDATA%\rune-opencode\plugins` (o en la carpeta de `--plugin-dir`), de modo que quede
   `%APPDATA%\rune-opencode\plugins\betterui\plugin.toml`. El zip ya trae la carpeta `betterui`.
2. Reinicia Rune, activa el plugin cuando lo pida y reinicia OpenCode Desktop.
3. Enseña al modelo: copia `betterui/skill/betterui/` y `betterui/skill/betterui-board/` en
   `%USERPROFILE%\.config\opencode\skills\`. Sin la skill, el modelo no sabe que existe el comentario.
4. Para la parte del servidor, copia `betterui/server/` en
   `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` y reinicia el servidor de OpenCode.

No copies el plugin en la carpeta de la aplicación ni lo actives a la vez desde el perfil y desde `--plugin-dir`.

## Qué incluye

Más de 100 nombres (con alias), unos 75 componentes distintos:

- **Estructura:** Card, Section, Columns, Grid, Tabs, Accordion, Kanban…
- **Contenido:** Markdown, Code, DiffCard, Timeline, Steps, Gallery, Carousel, Video, Sources…
- **Datos:** Metrics, gráficos de línea, área, barras, apiladas, donut, embudo, dispersión y mapa de calor, Table y
  DataTable (búsqueda, orden, paginación y copiar CSV).
- **Entrada:** Choice, Form con validación, Wizard, Slider, Select, MultiSelect, Checklist…

`Table` ocupa todo el ancho de la tarjeta y admite `{striped, compact, total, highlight, caption}`.

**La pizarra** (apagada por defecto, en Ajustes › BetterUI, con cuatro estilos: automático, escolar, plano y cuaderno): pide un dibujo o pregunta cómo funciona algo, sin nombrarla, y el agente lo hace con tiza de colores sobre
el cuadro de escribir.

Los emojis se colorean con la misma tiza 🚀. Ejemplos (los textos están en inglés):

| | |
| --- | --- |
| <img src="docs/images/board-school.webp" alt="Pizarra escolar: el ciclo del agua"> | <img src="docs/images/board-blueprint.webp" alt="Plano: por qué la segunda visita a una web es instantánea"> |
| **Escolar**: *«¿de dónde viene la lluvia?»* | **Plano**: *«¿cómo funciona una caché?»* |
| <img src="docs/images/board-notebook.webp" alt="Cuaderno: alquilar o comprar una GPU"> | <img src="docs/images/board-white.webp" alt="Pizarra blanca: café de filtro en cuatro pasos"> |
| **Cuaderno**: *«¿alquilo o compro una GPU?»* | **Automático** en un tema claro: *«¿cómo hago mejor café?»* |

**Reacciones** (apagadas por defecto): cuando no queda nada que decir, el agente puede contestar con un solo emoji animado. Tú
eliges cada cuánto. Las doce animaciones vienen dentro del plugin
(Noto Animated Emoji, de Google, CC BY 4.0): no se descarga nada.

<p align="center">
<img src="emoji/1f602.webp" width="52" alt="laughing">
<img src="emoji/1f389.webp" width="52" alt="party popper">
<img src="emoji/1f525.webp" width="52" alt="fire">
<img src="emoji/1f44f.webp" width="52" alt="clapping">
<img src="emoji/1f680.webp" width="52" alt="rocket">
<img src="emoji/1f605.webp" width="52" alt="nervous laugh">
<img src="emoji/1f62d.webp" width="52" alt="crying">
<img src="emoji/1f92f.webp" width="52" alt="mind blown">
<img src="emoji/1f624.webp" width="52" alt="huffing">
<img src="emoji/1f44d.webp" width="52" alt="thumbs up">
<img src="emoji/1f64c.webp" width="52" alt="raised hands">
<img src="emoji/2764_fe0f.webp" width="52" alt="heart">
</p>

**Memes** (apagados por defecto): con tu propia clave gratuita de GIPHY, algunas reacciones son un GIF. Si pides uno, sale siempre.

**Parte del servidor:** incluida al instalar con `opencode plugin add`; registra las dos skills del modelo cuando
está junto a `../skill`. Para el zip, copia `server/` en `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` y
reinicia el servidor de OpenCode; si solo copias `server/`, no registra skills y no falla (copia las skills a mano).
Sortea las reacciones fuera del modelo y le avisa cuando un mensaje llega del móvil, que no dibuja tarjetas. Si pasas del
zip al paquete, elimina esa carpeta antes.

Además: 17 estilos (uno para oscuro y otro para claro), tarjetas que se pueden ampliar, fijar, copiar e importar, y
estado compartido entre las tarjetas de un chat.

## Más

- [Referencia completa](docs/REFERENCE.md) (en inglés) · [Privacidad](PRIVACY.md) · [Cambios](CHANGELOG.md)
- Licencia MIT, salvo las partes que indican [`board/NOTICE`](board/NOTICE) y [`emoji/NOTICE`](emoji/NOTICE).
