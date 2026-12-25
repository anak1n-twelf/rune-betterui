# BetterUI

Respuestas interactivas para OpenCode Rune: gráficos, tablas, líneas de tiempo, formularios y opciones que responden,
dibujados como tarjetas nativas bajo el mensaje del modelo.

El modelo escribe un programa pequeño dentro de un comentario oculto `<!--betterui … -->`. El plugin lo valida contra un
catálogo cerrado y lo dibuja con los componentes nativos de Rune. Lo que eliges o escribes vuelve al modelo como tu
siguiente mensaje. El modelo no ejecuta código: no hay HTML, JavaScript, bucles ni acceso al equipo.

<p align="center"><img src="docs/images/hero.png" width="720" alt="Tarjeta de BetterUI con tres métricas, un gráfico de área y dos sugerencias"></p>

Más capturas (tabla, tiempo, opciones, formulario, DataTable y ajustes) en el [README principal](../README.md#tour).

## Instalar

1. Descarga `betterui-*.zip` de la [última versión](https://github.com/anak1n-twelf/rune-betterui/releases/latest) y
   extráelo en `%APPDATA%\rune-opencode\plugins` (o en la carpeta de `--plugin-dir`), de modo que quede
   `%APPDATA%\rune-opencode\plugins\betterui\plugin.toml`. El zip ya trae la carpeta `betterui`.
2. Reinicia Rune y activa el plugin cuando lo pida. Requiere OpenCode Rune con contrato de plugins **1.22**.
3. Enseña al modelo: copia `betterui/skill/betterui/` y `betterui/skill/betterui-board/` en `%USERPROFILE%\.config\opencode\skills\`. Sin la
   skill, el modelo no sabe que existe el comentario.
4. Pide algo visual: *«compara estos tres planes en una tabla»*, *«muéstrame las ventas como gráfico»*.

No copies el plugin en la carpeta de la aplicación ni lo actives a la vez desde el perfil y desde `--plugin-dir`.

## Qué incluye

Más de 100 nombres (con alias), unos 75 componentes distintos:

- **Estructura:** Card, Section, Columns, Grid, Tabs, Accordion, Kanban…
- **Contenido:** Markdown, Code, DiffCard, Timeline, Steps, Gallery, Carousel, Video, Sources…
- **Datos:** Metrics, gráficos de línea, área, barras, apiladas, donut, embudo, dispersión y mapa de calor, Table y
  DataTable (búsqueda, orden, paginación y copiar CSV).
- **Entrada:** Choice, Form con validación, Wizard, Slider, Select, MultiSelect, Checklist…

`Table` ocupa todo el ancho de la tarjeta y admite `{striped, compact, total, highlight, caption}`.

**La pizarra** (apagada por defecto, en Ajustes › BetterUI): pide un dibujo o pregunta cómo funciona algo, sin nombrarla, y el agente lo hace con tiza de colores sobre
el cuadro de escribir.

**Reacciones** (apagadas por defecto): cuando no queda nada que decir, el agente puede contestar con un solo emoji animado. Tú
eliges cada cuánto. Las doce animaciones vienen dentro del plugin
(Noto Animated Emoji, de Google, CC BY 4.0): no se descarga nada.

**Memes** (apagados por defecto): con tu propia clave gratuita de GIPHY, algunas reacciones son un GIF. Si pides uno, sale siempre.

**Parte del servidor** (opcional): copia `server/` en `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` y reinicia el
servidor de OpenCode. Sortea las reacciones fuera del modelo y le avisa cuando un mensaje llega del móvil, que no dibuja tarjetas.
Cópiala otra vez al actualizar BetterUI.

Además: 17 estilos (uno para oscuro y otro para claro), tarjetas que se pueden ampliar, fijar, copiar e importar, y
estado compartido entre las tarjetas de un chat.

## Más

- [Referencia completa](docs/REFERENCE.md) (en inglés) · [Privacidad](PRIVACY.md) · [Cambios](CHANGELOG.md)
- Licencia MIT, salvo las partes que indican [`board/NOTICE`](board/NOTICE) y [`emoji/NOTICE`](emoji/NOTICE).
