# BetterUI

Respuestas interactivas para OpenCode Rune. El modelo escribe un programa pequeño dentro de un comentario oculto
`<!--betterui … -->`; el plugin lo valida contra un catálogo cerrado y lo dibuja como una tarjeta nativa bajo la
respuesta. Lo que eliges o escribes vuelve al modelo como tu siguiente mensaje.

La visión general, los pasos de instalación, un prompt de instalación con agente y el catálogo están en el
[README del repositorio](../README.md). Esta carpeta es el plugin.

| Archivo | Qué es |
| --- | --- |
| [`docs/REFERENCE.md`](docs/REFERENCE.md) | Catálogo completo y sintaxis, versión por versión |
| [`skill/betterui/SKILL.md`](skill/betterui/SKILL.md) | La skill que enseña la sintaxis al modelo |
| [`skill/betterui-board/SKILL.md`](skill/betterui-board/SKILL.md) | La guía completa para dibujar en la pizarra |
| [`skill/betterui/CATALOG.md`](skill/betterui/CATALOG.md) | Los componentes menos comunes; el modelo los lee solo si hace falta |
| [`server/`](server) | Parte del servidor: probabilidades exactas para las reacciones y Markdown plano en el móvil. Incluida al instalar el paquete |
| [`board/`](board) | La pizarra: dibujos con tiza sobre el cuadro de escribir (apagada por defecto). Créditos en [`board/NOTICE`](board/NOTICE) |
| [`PRIVACY.md`](PRIVACY.md) | Qué se guarda y qué llega al modelo |
| [`CHANGELOG.md`](CHANGELOG.md) | Notas de cada versión |
| [`README.md`](README.md) | English |

## Instalar y actualizar

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

El paquete incluye la parte GUI y la parte del servidor. No instala las dos skills de `skill/`: copia
`skill/betterui/` y `skill/betterui-board/` en `%USERPROFILE%\.config\opencode\skills\`
(`~/.config/opencode/skills/` en macOS y Linux). Con `#main`, OpenCode busca actualizaciones al arrancar y cada
24 horas. Sin `#main`, ejecuta `opencode plugin update`; quita el paquete con
`opencode plugin remove github:anak1n-twelf/rune-betterui#main`.

Antes de instalar el paquete, elimina las copias manuales: la carpeta `betterui` extraída del zip en
`%APPDATA%\rune-opencode\plugins` y la parte del servidor manual en
`%USERPROFILE%\.config\opencode\plugins\betterui-reactions`. OpenCode rechaza un segundo plugin con el mismo ID
y el paquete no carga. Las actualizaciones conservan tus skills en `~/.config/opencode` y los almacenes del plugin
en Rune.

El zip de la última versión sigue siendo la alternativa manual: extráelo en `%APPDATA%\rune-opencode\plugins`,
activa BetterUI, copia `server/` en `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` para la parte
del servidor y copia las dos skills.

Requiere OpenCode Rune con contrato de plugins 1.22.

## Reacciones, memes y la parte del servidor

Todo apagado por defecto, en Ajustes › BetterUI.

- **Reacciones:** cuando no queda nada que decir, el agente puede contestar con un solo emoji animado. Tú eliges cada
  cuánto. Las doce animaciones vienen dentro del plugin (Noto Animated Emoji, de Google, CC BY 4.0,
  [`emoji/NOTICE`](emoji/NOTICE)): no se descarga nada.
- **Memes:** con tu propia clave gratuita de GIPHY, algunas reacciones son un GIF. Si pides uno («muéstrame un meme»),
  sale siempre.
- **Parte del servidor:** incluida al instalar con `opencode plugin add`. Para el zip, copia `server/` en
  `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` y reinicia el servidor de OpenCode. Sortea las
  reacciones fuera del modelo y le avisa cuando un mensaje llega del móvil, que no dibuja tarjetas. Sin ella las
  reacciones siguen funcionando, con probabilidades que estima el modelo. Si pasas del zip al paquete, elimina esa
  carpeta antes.

Licencia: MIT, salvo las partes que indican [`board/NOTICE`](board/NOTICE) y [`emoji/NOTICE`](emoji/NOTICE).
