# BetterUI

Interactive answers for OpenCode Rune. The model writes a small program in a hidden `<!--betterui … -->` comment;
the plugin checks it against a closed catalog and draws it as a native card under the reply. Choices and form answers
come back to the model as your next message.

The overview, install steps, an install-with-an-agent prompt and the catalog are in the
[repository README](../README.md). This folder is the plugin itself.

| File | What it is |
| --- | --- |
| [`docs/REFERENCE.md`](docs/REFERENCE.md) | Full catalog and syntax, version by version |
| [`skill/betterui/SKILL.md`](skill/betterui/SKILL.md) | The skill that teaches the model the syntax |
| [`skill/betterui-board/SKILL.md`](skill/betterui-board/SKILL.md) | The full guide for drawing on the board |
| [`skill/betterui/CATALOG.md`](skill/betterui/CATALOG.md) | The less common components, read by the model only when needed |
| [`server/`](server) | Server half: exact odds for reactions, plain Markdown on the phone, and registers the packaged skills. Included in the package install |
| [`board/`](board) | The board: drawings in chalk over the composer (off by default). Third-party credits in [`board/NOTICE`](board/NOTICE) |
| [`PRIVACY.md`](PRIVACY.md) | What is stored and what reaches the model |
| [`CHANGELOG.md`](CHANGELOG.md) | Release notes |
| [`README.es.md`](README.es.md) | Español |

## Install and updates

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

The package contains the GUI plugin and the server half, and the server half registers the two model skills
(`betterui` and `betterui-board`) from their `SKILL.md` files. A skill you already have with the same id wins; your
copy is kept. With `#main`, OpenCode checks for updates at startup and every 24 hours. Without `#main`, run
`opencode plugin update`; remove the package with
`opencode plugin remove github:anak1n-twelf/rune-betterui#main`. On first start, confirm BetterUI when OpenCode
Desktop asks for its capabilities, then restart OpenCode Desktop.

Before installing the package, remove the manual copies: the extracted zip `betterui` folder under
`%APPDATA%\rune-opencode\plugins` and the manual server half
`%USERPROFILE%\.config\opencode\plugins\betterui-reactions`. OpenCode rejects a second plugin with the same ID,
and the package fails to load. Also remove the `betterui` and `betterui-board` skills you copied by hand to
`%USERPROFILE%\.config\opencode\skills\`, unless you edited them: your copy wins over the packaged one, so it would stay
on the old version. Updates keep what is in Rune's plugin stores.

The zip from the latest release is the manual alternative: extract it into `%APPDATA%\rune-opencode\plugins`,
enable BetterUI and restart OpenCode Desktop, copy `server/` to
`%USERPROFILE%\.config\opencode\plugins\betterui-reactions` for the server half, and copy
`skill/betterui/` and `skill/betterui-board/` into `%USERPROFILE%\.config\opencode\skills\`
(`~/.config/opencode/skills/` on macOS and Linux). A server-only copy registers no skills.

Requires OpenCode Rune with plugin contract 1.22.

## Reactions, memes and the server half

All off by default, in Settings › BetterUI.

- **Reactions:** when there is nothing left to say, the agent may answer with one animated emoji. You set how often. The twelve
  animations come with the plugin (Noto Animated Emoji by Google, CC BY 4.0, [`emoji/NOTICE`](emoji/NOTICE)): nothing is downloaded.
- **Memes:** with your own free GIPHY key, some reactions are a GIF. Ask for one ("show me a meme") and it always comes.
- **Server half:** included when installed with `opencode plugin add`; it registers the packaged skills when `../skill`
  is beside it (not in a server-only copy). For the zip, copy `server/` to
  `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` and restart the OpenCode server. It throws the dice for
  reactions outside the model, and tells the model when a message comes from the phone app, which draws no cards. Without
  it reactions still work, with odds the model estimates. If you switch from the zip to the package, remove that folder first.

License: MIT, except the parts listed in [`board/NOTICE`](board/NOTICE) and [`emoji/NOTICE`](emoji/NOTICE).
