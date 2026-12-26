<div align="center">

# BetterUI

**Interactive answers for OpenCode Desktop: charts, tables, timelines, forms and choices that reply, drawn as native cards under the model's message.**

[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-betterui?label=release)](https://github.com/anak1n-twelf/rune-betterui/releases/latest)
[![CI](https://github.com/anak1n-twelf/rune-betterui/actions/workflows/check.yml/badge.svg)](https://github.com/anak1n-twelf/rune-betterui/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![OpenCode Desktop](https://img.shields.io/badge/OpenCode%20Desktop-contract%201.22-6f42c1)](https://opencode.ai/docs/build/plugins/gui/)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-2ea44f)](#install)

[What it is](#what-it-is) · [Quickstart](#quickstart) · [Tour](#tour) · [Board, reactions and memes](#board-reactions-and-memes) · [Catalog](#catalog) · [Install](#install) · [Install with an agent](#install-with-an-agent) · [Updating](#updating) · [Repository](#repository-layout) · [Docs](#project-docs) · [Español](README.es.md)

</div>

## Quickstart

1. Install: `opencode plugin add github:anak1n-twelf/rune-betterui#main`
2. Reload **Settings > Extensions > Plugins** or restart OpenCode Desktop.
3. First use: ask for something visual: *"compare these three plans in a table"*, *"show last week's sales as a chart"*, *"let me choose a deploy strategy"*.

## What it is

The model writes a small program in a hidden `<!--betterui … -->` comment. BetterUI checks it against a closed catalog
and draws it under the reply with OpenCode Desktop's own native parts. What you click or type comes back to the model as
your next message.

<p align="center"><img src="betterui/docs/images/hero.png" width="720" alt="A BetterUI card with three metrics, an area chart and two follow-up suggestions"></p>

<!--betterui
root = Card("Weekly revenue", "Dec 1 – Dec 7", "chart", [stats, trend, next])
stats = Metrics([Metric("Revenue", money(48210), "+12.4%", [31, 34, 38, 44, 48]), Metric("Orders", 1284, "+5.1%")])
trend = AreaChart("By day", ["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("This week", [52, 61, 58, 74, 81]), Series("Last week", [48, 53, 56, 61, 72])])
next = Suggestions(["Why did Friday spike?", "Compare with November"])
-->

- **No code from the model.** No HTML, no JavaScript, no loops, no host access. Anything outside the catalog is dropped.
- **Native, not embedded.** Cards (all but the board) use the host's own components, follow dark and light, and 17 styles you can pick.
- **Interactive.** Choices, forms with validation, wizards, sliders and chips reply to the model; state is shared between
  the cards of a chat. Writing in the composer locks unanswered cards but keeps them visible.
- **Alongside Rune UI.** Rune UI keeps ```` ```ui ```` outlines; BetterUI adds live data. Keep both on.
- **Yours to keep.** Expand a card, pin it, copy it as text or as a program, import one from another chat.
- **It can draw, too.** With the board on, ask for a drawing or how something works and the agent makes it in coloured
  chalk over the composer. Off by default.
- **Reactions and memes.** When nothing is left to say, the agent may answer with one animated emoji, or with a GIF if you add
  your own GIPHY key. Both off by default.

## Tour

Real captures from OpenCode Desktop, dark theme, default style. The data is made up.

| | |
| --- | --- |
| <img src="betterui/docs/images/table.png" alt="Table with the cheapest price per row highlighted and a success notice"> | <img src="betterui/docs/images/weather.png" alt="Weather card with a seven-day strip and a timeline"> |
| **Table** with `highlight: "rowmin"`, stripes and a caption | **Weather** with a **Timeline** of what to expect |
| <img src="betterui/docs/images/choice.png" alt="Choice card with three rollout options"> | <img src="betterui/docs/images/form.png" alt="Booking form with segmented time, stepper, email and toggle"> |
| **Choice**: the picked option is sent as your reply | **Form** with validation: submit stays off until the required email is filled in |
| <img src="betterui/docs/images/datatable.png" alt="DataTable with search, pagination and a copy CSV button"> | <img src="betterui/docs/images/settings-styles.png" alt="BetterUI settings page with a live preview and the style gallery"> |
| **DataTable** with search, sorting, pages and Copy CSV | **Settings**: one style for dark mode, one for light, with a live preview |

## Board, reactions and memes

All three are off until you turn them on in **Settings › BetterUI**.

- **Board.** Drawings in chalk over the composer: a black board on dark themes, a white one with charcoal on light ones. The
  agent uses it for drawings, diagrams and explanations of how something works. Save a drawing and open it again in any chat.
  It is drawn in a local page that comes with the plugin and loads nothing from the network.
- **Reactions.** A closing message may get one animated emoji instead of a sentence. You set how often. The twelve animations
  come with the plugin.
- **Memes.** With your own free GIPHY key some reactions are a GIF, and asking for one ("show me a meme") always brings it.
- **Server half (optional).** Copy `betterui/server/` to `~/.config/opencode/plugins/betterui-reactions`
  (`%USERPROFILE%\.config\opencode\plugins\betterui-reactions` on Windows) and restart the OpenCode server. It decides
  the odds of a reaction outside the model and tells the model when a message comes from the phone app, which draws no
  cards. Copy it again after each update. The server half is kept in the repository and the release zip; it is not part of
  the package installed by `opencode plugin add`.

## Catalog

Over 100 names (aliases included), about 75 distinct components:

| Group | Components |
| --- | --- |
| Layout | Card, Surface, Section, Columns, Grid, Row, Group, Divider, Spacer, Tabs, Accordion, Disclosure, Kanban |
| Content | Text, Title, Markdown, Rich, Code, DiffCard, Quote, Notice, Badge, Status, Tags, KeyValue, List, Timeline, Steps, Avatar, Image, Gallery, Carousel, Video, Link, Sources |
| Data | Metrics, Progress, Ring, Gauge, LineChart, AreaChart, BarChart, StackedBarChart, DonutChart, FunnelChart, ScatterChart, Heatmap, BarList, ShareBar, Sparkline, Table, DataTable, Comparison, ProductCard, Ticker, Weather |
| Input | Choice, Suggestions, Button, Form, Input, TextArea, Select, MultiSelect, Segmented, Radio, Toggle, Checkbox, Stepper, Slider, Checklist, Wizard |

`Table` fills the card and takes `{striped, compact, total, highlight, caption}`; `DataTable` adds search, sorting,
pagination and **Copy CSV**. `Table` and each `DataTable` page show at most 200 rows, followed by a `+N more` row.
Every component, with its syntax and examples, is in the [skill](betterui/skill/betterui/SKILL.md) the model reads; the
[reference](betterui/docs/REFERENCE.md) lists the catalog and what changed in each version.

## Install

Runs on Windows, macOS and Linux (tested on Windows). Requires OpenCode Desktop with plugin contract **1.22**.

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

With `#main`, OpenCode checks for updates at startup and every 24 hours, installs the new version and reloads the
plugin. If the new version does not load, the previous one keeps working. Without `#main`
(`github:anak1n-twelf/rune-betterui`), the plugin stays on the installed version and `opencode plugin update`
updates it. To uninstall: `opencode plugin remove github:anak1n-twelf/rune-betterui#main`.

On the first launch OpenCode Desktop asks for permission for the capabilities `plugin.toml` declares:
`server-write` (send a card's answer and keep chat instructions), `embeds` (the board's local page), and `network`
and `secrets` (only for memes). The board, reactions and memes are off by default.

Earlier versions of BetterUI were installed by hand for OpenCode Rune. If you still have a copy in
`%APPDATA%\rune-opencode\plugins\betterui`, remove it once the plugin is installed with the command above so it is not
loaded twice.

**Manual install.** Clone the repository into `~/.config/opencode/plugins/` (`%USERPROFILE%\.config\opencode\plugins\` on
Windows), or add a local path to `"plugins"` in `~/.config/opencode/opencode.jsonc`. You can also download
`betterui-*.zip` from the [latest release](https://github.com/anak1n-twelf/rune-betterui/releases/latest) and extract
its `betterui` folder into the plugins folder. To disable the plugin without uninstalling, use the switch in
**Settings > Extensions > Plugins** (it turns off only the desktop UI; Reload reloads the plugin after a failure), or
prefix the entry with `-ID` in `"plugins"`.

**Optional: teach the model.** Copy the folders `betterui/skill/betterui/` and `betterui/skill/betterui-board/` into
`~/.config/opencode/skills/` (`%USERPROFILE%\.config\opencode\skills\` on Windows). Without them the model does not
know the comment exists or how to use the board.

## Install with an agent

Copy this prompt into OpenCode (or any agent with shell access):

```text
Install BetterUI for OpenCode Desktop on this machine:

opencode plugin add github:anak1n-twelf/rune-betterui#main

Then copy the folders `betterui/skill/betterui/` and `betterui/skill/betterui-board/` from the installed package (or a
clone of https://github.com/anak1n-twelf/rune-betterui) into `~/.config/opencode/skills/` (`%USERPROFILE%\.config\opencode\skills\`
on Windows) so the model knows the syntax. Do not touch any other plugins or skills. Do not start, restart or
reconfigure OpenCode Desktop. Report the result and tell me to reload the plugin in Settings > Extensions > Plugins or
to restart OpenCode Desktop.
```

## Updating

With `#main`, OpenCode checks for updates at startup and every 24 hours, installs the new version and reloads the
plugin; if the new version does not load, the previous one keeps working. Without `#main`, the plugin stays on the
installed version and `opencode plugin update` updates it.

Pinned cards and chosen styles live in OpenCode Desktop's plugin stores, outside the plugin folder, so they survive
updates. See the [changelog](betterui/CHANGELOG.md) for what changed.

## Repository layout

| Path | What it is |
| --- | --- |
| `betterui/` | The plugin: `plugin.toml`, JavaScript modules, locales, skills, board, tests, README (EN/ES), PRIVACY, CHANGELOG |
| `betterui/init.js` | Registration, state, replies, card actions, BetterUI panel, dialogs, settings |
| `betterui/components.js` | Every component of the catalog |
| `betterui/lang.js` · `betterui/charts.js` · `betterui/palette.js` | Program parser and evaluator, SVG charts, the 17 styles |
| `betterui/board/` · `betterui/reactions.js` · `betterui/memes.js` · `betterui/emoji/` | The chalk board, the reactions, the memes and the bundled animations |
| `betterui/server/` | Optional server half, kept out of the plugin package (see above) |
| `betterui/skill/` | The two skills that teach the model the syntax: cards and board |
| `betterui/test/` | Offline test suites and sample programs |
| `dev/verify.mjs` | Release check: package, manifest, syntax, locale keys and fonts |
| `dev/check.sh` · `dev/check.ps1` | Offline suites and manifest checks · load the plugin in an isolated OpenCode Desktop instance |
| `package.json` | Plugin package: `exports["./gui-experimental"]` points at `betterui/plugin.toml` |
| `plugin.schema.json` | Schema for `plugin.toml` (editor hint) |

## Project docs

- [Reference](betterui/docs/REFERENCE.md) — the full catalog and syntax, version by version.
- [Privacy](betterui/PRIVACY.md) — what is stored and what reaches the model.
- [Security](SECURITY.md) — what the plugin can and cannot do, and how to report a vulnerability.
- [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Changelog](betterui/CHANGELOG.md).
- [Español](README.es.md) — the same README in Spanish.

## Development

```sh
node dev/verify.mjs
sh dev/check.sh
```

`node dev/verify.mjs` checks the package and manifest versions, the contract, JavaScript syntax, locale key parity and
that no unexpected font is bundled (the board's own `hand.woff2` is allowed). `sh dev/check.sh` runs the offline suites
(among them `smoke.js`: all sample programs in dark and light; `behavior.js`: interaction against the real `init.js` with
a fake host) under contracts 1.22 and 1.21, and verifies the manifest. Needs Node 22.18 or later. The GitHub CI runs both
and validates `ui.*` props against the host types. On Windows, `dev/check.ps1` also loads the plugin in an isolated
OpenCode Desktop instance; use a different `-Root` per run.

## License

MIT. See [`LICENSE`](LICENSE). Third-party parts keep their own licenses: [`betterui/board/NOTICE`](betterui/board/NOTICE) and
[`betterui/emoji/NOTICE`](betterui/emoji/NOTICE).
