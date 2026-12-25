<div align="center">

# BetterUI

**Interactive answers for OpenCode Rune: charts, tables, timelines, forms and choices that reply, drawn as native cards under the model's message.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-betterui?label=release)](https://github.com/anak1n-twelf/rune-betterui/releases/latest)
[![OpenCode Rune](https://img.shields.io/badge/OpenCode%20Rune-contract%201.22-6f42c1)](https://github.com/anomalyco/opencode-rune)
[![Platform](https://img.shields.io/badge/platform-Windows-2ea44f)](#install)

[What it is](#what-it-is) · [Tour](#tour) · [Board, reactions and memes](#board-reactions-and-memes) · [Catalog](#catalog) · [Install](#install) · [Install with an agent](#install-with-an-agent) · [Updating](#updating) · [Repository](#repository-layout) · [Docs](#project-docs) · [Español](betterui/README.es.md)

</div>

## What it is

The model writes a small program in a hidden `<!--betterui … -->` comment. BetterUI checks it against a closed catalog
and draws it under the reply with Rune's own native parts. What you click or type comes back to the model as your next
message.

<p align="center"><img src="betterui/docs/images/hero.png" width="720" alt="A BetterUI card with three metrics, an area chart and two follow-up suggestions"></p>

<!--betterui
root = Card("Weekly revenue", "Dec 1 – Dec 7", "chart", [stats, trend, next])
stats = Metrics([Metric("Revenue", money(48210), "+12.4%", [31, 34, 38, 44, 48]), Metric("Orders", 1284, "+5.1%")])
trend = AreaChart("By day", ["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("This week", [52, 61, 58, 74, 81]), Series("Last week", [48, 53, 56, 61, 72])])
next = Suggestions(["Why did Friday spike?", "Compare with November"])
-->

- **No code from the model.** No HTML, no JavaScript, no loops, no host access. Anything outside the catalog is dropped.
- **Native, not embedded.** Cards (all but the board) use Rune's own components, follow dark and light, and 17 styles you can pick.
- **Interactive.** Choices, forms with validation, wizards, sliders and chips reply to the model; state is shared between
  the cards of a chat. Writing in the composer locks unanswered cards but keeps them visible.
- **Alongside Rune UI.** Rune UI keeps ```` ```ui ```` outlines; BetterUI adds live data. Keep both on.
- **Yours to keep.** Expand a card, pin it, copy it as text or as a program, import one from another chat.
- **It can draw, too.** With the board on, ask for a drawing or how something works and the agent makes it in coloured
  chalk over the composer. Off by default.
- **Reactions and memes.** When nothing is left to say, the agent may answer with one animated emoji, or with a GIF if you add
  your own GIPHY key. Both off by default.

## Tour

Real captures from OpenCode Rune, dark theme, default style. The data is made up.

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
- **Server half (optional).** Copy `betterui/server/` to `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` and
  restart the OpenCode server. It decides the odds of a reaction outside the model and tells the model when a message comes from
  the phone app, which draws no cards. Copy it again after each update.

## Catalog

Over 100 names (aliases included), about 75 distinct components:

| Group | Components |
| --- | --- |
| Layout | Card, Surface, Section, Columns, Grid, Row, Group, Divider, Spacer, Tabs, Accordion, Disclosure, Kanban |
| Content | Text, Title, Markdown, Rich, Code, DiffCard, Quote, Notice, Badge, Status, Tags, KeyValue, List, Timeline, Steps, Avatar, Image, Gallery, Carousel, Video, Link, Sources |
| Data | Metrics, Progress, Ring, Gauge, LineChart, AreaChart, BarChart, StackedBarChart, DonutChart, FunnelChart, ScatterChart, Heatmap, BarList, ShareBar, Sparkline, Table, DataTable, Comparison, ProductCard, Ticker, Weather |
| Input | Choice, Suggestions, Button, Form, Input, TextArea, Select, MultiSelect, Segmented, Radio, Toggle, Checkbox, Stepper, Slider, Checklist, Wizard |

`Table` fills the card and takes `{striped, compact, total, highlight, caption}`; `DataTable` adds search, sorting,
pagination and **Copy CSV**. Every component, with its syntax and examples, is in the
[skill](betterui/skill/betterui/SKILL.md) the model reads; the [reference](betterui/docs/REFERENCE.md) lists the
catalog and what changed in each version.

## Install

1. Download `betterui-*.zip` from the [latest release](https://github.com/anak1n-twelf/rune-betterui/releases/latest)
   and extract it into `%APPDATA%\rune-opencode\plugins` (or any folder you pass to `--plugin-dir`). The zip already
   contains the `betterui` folder, so you end up with `%APPDATA%\rune-opencode\plugins\betterui\plugin.toml`.
2. Restart Rune and enable the plugin when it asks. Requires OpenCode Rune with plugin contract **1.22**.
3. Teach the model: copy the folders `betterui/skill/betterui/` and `betterui/skill/betterui-board/` into
   `%USERPROFILE%\.config\opencode\skills\`. Without the skills the model does not know the comments exist.
4. Ask for something visual: *"compare these three plans in a table"*, *"show last week's sales as a chart"*,
   *"let me choose a deploy strategy"*.

Do not copy the plugin into the application directory, and do not enable it both from the profile and from
`--plugin-dir`.

## Install with an agent

Copy this prompt into OpenCode (or any agent with shell access) on the Windows machine.

```text
Install the BetterUI plugin for OpenCode Rune on this Windows machine.

Source: https://github.com/anak1n-twelf/rune-betterui (latest release)
Targets: %APPDATA%\rune-opencode\plugins\betterui, %USERPROFILE%\.config\opencode\skills\betterui and
%USERPROFILE%\.config\opencode\skills\betterui-board

1. Read the latest release with the GitHub API. Pick the asset named betterui-*.zip and download it to a temp folder.
2. Check that the zip contains betterui/plugin.toml and betterui/init.js, and read the version from plugin.toml.
3. If the plugin target exists and is a junction or reparse point, stop and tell me: that is a development checkout
   and I should update it with git pull instead. Do not replace it.
4. If the plugin target exists as a normal folder, copy it to %APPDATA%\rune-opencode\plugin-backups\betterui-<timestamp>
   first.
5. Replace the plugin target with the betterui/ folder from the zip.
6. Copy betterui/skill/betterui/ and betterui/skill/betterui-board/ from the zip to the two skill targets, replacing
   existing folders. If a skill target is a junction or reparse point, leave it alone and tell me.
7. Do not start, restart or reconfigure Rune. Report the installed version and tell me to reload:
   Settings > Extensions > Plugins > BetterUI > Reload (or restart Rune).

If anything fails, stop and show me the error. Do not delete anything outside the three targets and the backup folder.
```

## Updating

A new release is installed by replacing the `betterui` folder (and the two skill folders) and reloading in
**Settings › Extensions › Plugins › BetterUI › Reload**. Pinned cards and chosen styles live in Rune's plugin stores,
outside the folder, so they survive. See the [changelog](betterui/CHANGELOG.md) for what changed.

## Repository layout

| Path | What it is |
| --- | --- |
| `betterui/` | The plugin: `plugin.toml`, JavaScript modules, locales, skill, tests, README (EN/ES), PRIVACY, CHANGELOG |
| `betterui/init.js` | Registration, state, replies, card actions, Saved panel, dialogs, settings |
| `betterui/components.js` | Every component of the catalog |
| `betterui/lang.js` · `betterui/charts.js` · `betterui/palette.js` | Program parser and evaluator, SVG charts, the 17 styles |
| `betterui/board/` · `betterui/reactions.js` · `betterui/memes.js` · `betterui/emoji/` | The chalk board, the reactions, the memes and the bundled animations |
| `betterui/server/` | Optional server half |
| `betterui/skill/` | The two skills that teach the model the syntax: cards and board |
| `betterui/test/` | Offline test suites and sample programs |
| `dev/check.sh` · `dev/check.ps1` | Offline checks · load the plugin in an isolated Rune instance |
| `plugin.schema.json` | Schema for `plugin.toml` (editor hint) |

## Project docs

- [Reference](betterui/docs/REFERENCE.md) — the full catalog and syntax, version by version.
- [Privacy](betterui/PRIVACY.md) — what is stored and what reaches the model.
- [Security](SECURITY.md) — what the plugin can and cannot do, and how to report a vulnerability.
- [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Changelog](betterui/CHANGELOG.md).

## Development

```sh
sh dev/check.sh
```

Runs the offline suites (among them `smoke.js`: all sample programs in dark and light; `behavior.js`: interaction against the
real `init.js` with a fake host) and verifies the manifest. Needs Node 22.18 or later. On Windows, `dev/check.ps1` also loads the plugin in an
isolated Rune instance; use a different `-Root` per run.

## License

MIT. See [`LICENSE`](LICENSE). Third-party parts keep their own licenses: [`betterui/board/NOTICE`](betterui/board/NOTICE) and
[`betterui/emoji/NOTICE`](betterui/emoji/NOTICE).
