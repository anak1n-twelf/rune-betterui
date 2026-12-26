# BetterUI

Interactive answers for OpenCode Desktop. The model writes a small program in a hidden `<!--betterui … -->` comment;
the plugin checks it against a closed catalog and draws it as a native card under the reply. Choices and form answers
come back to the model as your next message.

The overview, quickstart, install steps, an install-with-an-agent prompt and the catalog are in the
[repository README](../README.md). This folder is the plugin itself.

| File | What it is |
| --- | --- |
| [`docs/REFERENCE.md`](docs/REFERENCE.md) | Full catalog and syntax, version by version |
| [`skill/betterui/SKILL.md`](skill/betterui/SKILL.md) | The skill that teaches the model the card syntax |
| [`skill/betterui-board/SKILL.md`](skill/betterui-board/SKILL.md) | The full guide for drawing on the board |
| [`skill/betterui/CATALOG.md`](skill/betterui/CATALOG.md) | The less common components, read by the model only when needed |
| [`server/`](server) | Optional server half: exact odds for reactions, and plain Markdown on the phone (not inside the plugin package) |
| [`board/`](board) | The board: drawings in chalk over the composer (off by default). Third-party credits in [`board/NOTICE`](board/NOTICE) |
| [`PRIVACY.md`](PRIVACY.md) | What is stored and what reaches the model |
| [`CHANGELOG.md`](CHANGELOG.md) | Release notes |
| [`README.es.md`](README.es.md) | Español |

## Reactions, memes and the server half

All off by default, in **Settings › BetterUI**.

- **Reactions:** when there is nothing left to say, the agent may answer with one animated emoji. You set how often. The twelve
  animations come with the plugin (Noto Animated Emoji by Google, CC BY 4.0, [`emoji/NOTICE`](emoji/NOTICE)): nothing is downloaded.
- **Memes:** with your own free GIPHY key, some reactions are a GIF. Ask for one ("show me a meme") and it always comes.
- **Server half (optional):** copy `server/` to `~/.config/opencode/plugins/betterui-reactions` and restart the OpenCode server. It throws
  the dice for reactions outside the model, and tells the model when a message comes from the phone app, which draws no cards.
  Without it reactions still work, with odds the model estimates. After updating BetterUI, copy it again. The server half
  lives in the repository and the release zip; it is not part of the package installed by `opencode plugin add`.

Requires OpenCode Desktop with plugin contract 1.22. License: MIT, except the parts listed in [`board/NOTICE`](board/NOTICE) and [`emoji/NOTICE`](emoji/NOTICE).
