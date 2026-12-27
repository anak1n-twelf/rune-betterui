<div align="center">

# BetterUI

**Interactive answers for OpenCode Rune: charts, tables, timelines, forms and choices that reply, drawn as native cards under the model's message. And a chalkboard it draws on, emojis included.**

<img src="betterui/docs/images/board.webp" width="880" alt="The board drawing itself in chalk: how to ship an app, from an idea to launch day, with emojis coloured in stroke by stroke">

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-betterui?label=release)](https://github.com/anak1n-twelf/rune-betterui/releases/latest)
[![OpenCode Rune](https://img.shields.io/badge/OpenCode%20Rune-contract%201.22-6f42c1)](https://github.com/anomalyco/opencode-rune)
[![Platform](https://img.shields.io/badge/platform-Windows-2ea44f)](#install)

[What it is](#what-it-is) · [Board and emojis](#board-reactions-and-memes) · [Tour](#tour) · [Catalog](#catalog) · [Install](#install) · [Install with an agent](#install-with-an-agent) · [Updating](#updating) · [Repository](#repository-layout) · [Docs](#project-docs) · [Español](betterui/README.es.md)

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

## Board, reactions and memes

All three are off until you turn them on in **Settings › BetterUI**.

### The board

Ask for a drawing, or how something works, and the agent draws it in chalk over the composer, stroke by stroke. Emojis are
coloured in with the same chalk 🚀. Save a drawing and open it again in any chat. It is drawn in a local page that comes with
the plugin and loads nothing from the network.

| | |
| --- | --- |
| <img src="betterui/docs/images/board-school.webp" alt="School board: the water cycle with sun, vapour, cloud and river"> | <img src="betterui/docs/images/board-blueprint.webp" alt="Blueprint: why the second visit to a site is instant, with a cache in front of the slow part"> |
| **School board**: *"where does rain come from?"* | **Blueprint**: *"how does caching work?"* |
| <img src="betterui/docs/images/board-notebook.webp" alt="Notebook: renting a GPU against buying one, with ticks and crosses"> | <img src="betterui/docs/images/board-white.webp" alt="White board: four numbered steps to make pour-over coffee"> |
| **Notebook**: *"should I rent or buy a GPU?"* | **Automatic** on a light theme: *"how do I make better coffee?"* |

Automatic is the black board at the top of this page on dark themes, and the white one on light themes. These drawings
come from the plugin's own board page, with example content.

<details>
<summary>What the agent writes for the drawing at the top</summary>

```text
title Ship your app without drama 🚀
sub From an idea to a calm launch day
row
  icon you 🧑‍💻 blue: You | with an idea
  zone build 🛠️ violet row: Build
    card code 🧠 big: Prototype | ugly but alive
    card test 🧪 teal: Try it | with 3 friends
  card ship 🎉 lime: Launch | on a Tuesday
you => code: 1 start ⚡
code -> test: 2 show
test ~> code: 3 fix 🐛
test -> ship
callout ship: never on a Friday! 😱
key Launch small, learn fast 💡
```

It gives no positions or sizes: the plugin lays it out.

</details>

### Reactions

A closing message may get one animated emoji instead of a sentence. You set how often. All twelve come with the plugin
([Noto Animated Emoji](https://googlefonts.github.io/noto-emoji-animation/) by Google, CC BY 4.0, scaled down):

<p align="center">
<img src="betterui/emoji/1f602.webp" width="52" alt="laughing">
<img src="betterui/emoji/1f389.webp" width="52" alt="party popper">
<img src="betterui/emoji/1f525.webp" width="52" alt="fire">
<img src="betterui/emoji/1f44f.webp" width="52" alt="clapping">
<img src="betterui/emoji/1f680.webp" width="52" alt="rocket">
<img src="betterui/emoji/1f605.webp" width="52" alt="nervous laugh">
<img src="betterui/emoji/1f62d.webp" width="52" alt="crying">
<img src="betterui/emoji/1f92f.webp" width="52" alt="mind blown">
<img src="betterui/emoji/1f624.webp" width="52" alt="huffing">
<img src="betterui/emoji/1f44d.webp" width="52" alt="thumbs up">
<img src="betterui/emoji/1f64c.webp" width="52" alt="raised hands">
<img src="betterui/emoji/2764_fe0f.webp" width="52" alt="heart">
</p>

### Memes and the server half

- **Memes.** With your own free GIPHY key some reactions are a GIF, and asking for one ("show me a meme") always brings it.
- **Server half.** Included when you install with `opencode plugin add`: it decides the odds of a reaction outside the model and
  tells the model when a message comes from the phone app, which draws no cards. With the zip, copy `betterui/server/` to
  `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` and restart the OpenCode server; if you later switch to the
  package, remove that folder first (same plugin ID).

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

```sh
opencode plugin add github:anak1n-twelf/rune-betterui#main
```

Requires OpenCode Rune with plugin contract **1.22**. With `#main`, OpenCode Desktop checks for updates at startup and
every 24 hours, installs them and reloads the plugin. The package installs the GUI plugin and the server half (exact
odds for reactions, and plain Markdown on the phone), and registers the two model skills (`betterui` and
`betterui-board`) from their packaged `SKILL.md` files. On first start, confirm BetterUI when OpenCode Desktop asks
for its capabilities, then restart OpenCode Desktop. If you already have a skill with the same id in
`%USERPROFILE%\.config\opencode\skills\` (`~/.config/opencode/skills/` on macOS and Linux), your copy is kept.

**Coming from a zip, or from the manual server half?** Remove those copies before installing the package:
`%APPDATA%\rune-opencode\plugins\betterui` and `%USERPROFILE%\.config\opencode\plugins\betterui-reactions`.
OpenCode rejects a second plugin with the same ID: the package shows `failed` with `Duplicate plugin ID` and its GUI
part does not load. Also remove the
skills you copied by hand, `betterui` and `betterui-board` in `%USERPROFILE%\.config\opencode\skills\`, unless you edited
them: your copy wins over the packaged one, so it would stay on the old version.

The package is removed with `opencode plugin remove github:anak1n-twelf/rune-betterui#main`.

Ask for something visual: *"compare these three plans in a table"*, *"show last week's sales as a chart"*,
*"let me choose a deploy strategy"*.

### Manual install (zip)

1. Download `betterui-*.zip` from the [latest release](https://github.com/anak1n-twelf/rune-betterui/releases/latest)
   and extract it into `%APPDATA%\rune-opencode\plugins` (or any folder you pass to `--plugin-dir`). The zip already
   contains the `betterui` folder, so you end up with `%APPDATA%\rune-opencode\plugins\betterui\plugin.toml`.
2. Restart Rune, enable the plugin when it asks, and restart OpenCode Desktop.
3. Teach the model: copy the folders `betterui/skill/betterui/` and `betterui/skill/betterui-board/` into
   `%USERPROFILE%\.config\opencode\skills\`.
4. For the server half, copy `betterui/server/` to `%USERPROFILE%\.config\opencode\plugins\betterui-reactions` and
   restart the OpenCode server. A server-only copy registers no skills.

Do not copy the plugin into the application directory, and do not enable it both from the profile and from
`--plugin-dir`.

## Install with an agent

Copy this prompt into OpenCode (or any agent with shell access) on the Windows machine.

```text
Install the BetterUI plugin for OpenCode Rune on this Windows machine.

Source: https://github.com/anak1n-twelf/rune-betterui (branch main)

1. Check for old manual copies: %APPDATA%\rune-opencode\plugins\betterui and
   %USERPROFILE%\.config\opencode\plugins\betterui-reactions. If either is a junction or reparse point, stop and tell me:
   it is a development checkout. If either is a normal folder, stop and ask me before removing it; the package fails
   with a duplicate plugin ID while they exist.
   Check also for hand-copied skills, betterui and betterui-board, in %USERPROFILE%\.config\opencode\skills: they win over
   the packaged ones and never update. Ask me before removing them, in case I edited them.
2. Run: opencode plugin add github:anak1n-twelf/rune-betterui#main
   If opencode is not on PATH, use the opencode CLI shipped with OpenCode Rune.
3. Do not edit other plugins or other entries in opencode.json, and do not touch any other skill in
   %USERPROFILE%\.config\opencode\skills. Do not start, restart or reconfigure Rune. Report the installed version and
   tell me to confirm BetterUI when OpenCode Desktop asks for its capabilities, then restart OpenCode Desktop.

If anything fails, stop and show me the error.
```

## Updating

With `#main`, OpenCode checks for updates at startup and every 24 hours, installs a newer commit and reloads the
plugin; if the new version fails to load, the previous one keeps running and stays installed. Without `#main`, run
`opencode plugin update`. Package-installed skills update with the package; if you copied the skills by hand for a zip
install, copy them again if they changed. Pinned cards, saved drawings and chosen styles live in Rune's plugin stores,
outside the package folder, so updates keep them. See the [changelog](betterui/CHANGELOG.md) for what changed.

## Repository layout

| Path | What it is |
| --- | --- |
| `betterui/` | The plugin: `plugin.toml`, JavaScript modules, locales, skill, tests, README (EN/ES), PRIVACY, CHANGELOG |
| `betterui/init.js` | Registration, state, replies, card actions, Saved panel, dialogs, settings |
| `betterui/components.js` | Every component of the catalog |
| `betterui/lang.js` · `betterui/charts.js` · `betterui/palette.js` | Program parser and evaluator, SVG charts, the 17 styles |
| `betterui/board/` · `betterui/reactions.js` · `betterui/memes.js` · `betterui/emoji/` | The chalk board, the reactions, the memes and the bundled animations |
| `betterui/server/` | Server half: in the package; copied by hand for zip installs |
| `betterui/skill/` | The two skills that teach the model the syntax: cards and board. Registered by the server half from the package; copied by hand for zip installs |
| `betterui/test/` | Offline test suites and sample programs |
| `dev/check.sh` · `dev/check.ps1` | Offline checks · load the plugin in an isolated Rune instance |
| `plugin.schema.json` | Schema for `plugin.toml` (editor hint) |
| `package.json` | Root package for `opencode plugin add`: `exports` for the server half (`.`) and GUI manifest (`./gui-experimental`), and a tight `files` list |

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
real `init.js` with a fake host) and verifies the manifest, the root `package.json` version and its export targets. Needs Node 22.18 or later. On Windows, `dev/check.ps1` also loads the plugin in an
isolated Rune instance; use a different `-Root` per run.

## License

MIT. See [`LICENSE`](LICENSE). Third-party parts keep their own licenses: [`betterui/board/NOTICE`](betterui/board/NOTICE) and
[`betterui/emoji/NOTICE`](betterui/emoji/NOTICE).
