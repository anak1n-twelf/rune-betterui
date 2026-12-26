# BetterUI

Respuestas interactivas para OpenCode Desktop. El modelo escribe un programa pequeño dentro de un comentario oculto
`<!--betterui … -->`; el plugin lo valida contra un catálogo cerrado y lo dibuja como una tarjeta nativa bajo la
respuesta. Las opciones y respuestas de formularios vuelven al modelo como tu siguiente mensaje.

La descripción general, el inicio rápido, la instalación, un prompt para instalar con un agente y el catálogo están en el
[README principal](../README.es.md). Esta carpeta es el plugin.

<p align="center"><img src="docs/images/hero.png" width="720" alt="Tarjeta de BetterUI con tres métricas, un gráfico de área y dos sugerencias"></p>

## Instalar

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

Recarga **Settings > Extensions > Plugins** o reinicia OpenCode Desktop. Requiere OpenCode Desktop con contrato de
plugins **1.22**. Para enseñar al modelo, copia `skill/betterui/` y `skill/betterui-board/` en
`~/.config/opencode/skills/` (`%USERPROFILE%\.config\opencode\skills\` en Windows). Los pasos completos y la
instalación manual están en el [README principal](../README.es.md#instalar).

## Qué incluye

- **Tarjetas nativas** con más de 100 nombres (unos 75 componentes): estructura, contenido, datos, gráficos, tablas,
  formularios, opciones, asistentes y deslizadores.
- **17 estilos** (uno para oscuro y otro para claro), tarjetas que se pueden ampliar, fijar, copiar e importar, y estado
  compartido entre las tarjetas de un chat.
- **Pizarra** (apagada por defecto): dibujos con tiza sobre el cuadro de escribir, hechos por el agente.
- **Reacciones** (apagadas por defecto): cuando no queda nada que decir, un emoji animado de los doce que vienen con el
  plugin (Noto Animated Emoji, de Google, CC BY 4.0).
- **Memes** (apagados por defecto): con tu propia clave gratuita de GIPHY, algunas reacciones son un GIF.
- **Parte del servidor (opcional):** copia `server/` en `~/.config/opencode/plugins/betterui-reactions` y reinicia el
  servidor de OpenCode. No forma parte del paquete que instala `opencode plugin add`; está en el repositorio y en el zip
  de la release.

## Más

- [Referencia completa](docs/REFERENCE.md) (en inglés) · [Privacidad](PRIVACY.md) · [Cambios](CHANGELOG.md)
- [README principal en español](../README.es.md)
- Licencia MIT, salvo las partes que indican [`board/NOTICE`](board/NOTICE) y [`emoji/NOTICE`](emoji/NOTICE).
