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
| [`PRIVACY.md`](PRIVACY.md) | What is stored and what reaches the model |
| [`CHANGELOG.md`](CHANGELOG.md) | Release notes |
| [`README.es.md`](README.es.md) | Español |

Requires OpenCode Rune with plugin contract 1.22. License: MIT.
