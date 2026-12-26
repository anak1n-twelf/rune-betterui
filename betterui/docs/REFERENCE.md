# BetterUI reference

Full catalog and syntax notes, version by version. For an overview, see the [README](../README.md).

Generative UI for OpenCode Desktop, in the shape of ChatGPT's interactive answers: the model writes a
small program in a hidden `<!--betterui … -->` comment, the plugin checks it against a closed
catalog and draws it under the reply with OpenCode Desktop's native parts. State lives in the plugin; the user's choices and
form answers come back to the model as their next message. No HTML and no JavaScript from the
model, no loops, no host access.

<!--betterui
root = Card("Weekly revenue", "Dec 1 – Dec 7", "chart", [stats, trend, next])
stats = Metrics([Metric("Revenue", money(48210), "+12.4%", [31, 34, 38, 44, 48]), Metric("Orders", 1284, "+5.1%")])
trend = AreaChart("By day", ["Mon", "Tue", "Wed", "Thu", "Fri"], [Series("This week", [52, 61, 58, 74, 81]), Series("Last week", [48, 53, 56, 61, 72])])
next = Suggestions(["Why did Friday spike?", "Compare with November"])
-->

## Side by side with Rune UI

Rune's built-in `rune-ui` draws static outlines (mockups, statuses) from ```` ```ui ```` fences.
BetterUI adds live answers: charts from data, state, forms, and choices that reply. Keep both on.

The host hands each code-fence language to one plugin only, and the built-in Rune UI comes first,
so BetterUI doesn't compete for ```` ```ui ````. Its programs travel in a hidden HTML comment the
chat doesn't show, and the card draws in the reply's footer (`session.message.footer`):

- ```` ```ui ```` outlines → Rune UI, inline, as always.
- `<!--betterui … -->` programs → BetterUI, under the reply.

If you do turn Rune UI off, BetterUI also takes ```` ```ui ```` fences: programs there draw inline,
and anything else is handed to the host's own outline view, exactly as Rune UI does.

## Catalog

- Layout: Card/Surface, Section, Columns, Grid, Row, Group, Divider, Spacer, Tabs, Accordion/Panel, Disclosure, Kanban
- Content: Text, Title, Heading, Caption, Markdown, Code, Quote, Notice/Callout, Badge, Status, Tags,
  KeyValue, List/Item, Timeline/Event, Steps, Avatar, Image, Gallery, Link, Sources, Rich, DiffCard,
  Video, Carousel
- Data: Metrics/Metric (delta, sparkline), Progress, Ring, Gauge, LineChart, AreaChart, BarChart,
  DonutChart, BarList, ShareBar, Sparkline, Table, Comparison, StackedBarChart, FunnelChart,
  ScatterChart, Heatmap, DataTable, ProductCard, Ticker, Weather
- Actions and input: Choice/Option, Suggestions, Actions, Button, Submit, Form, Input, TextArea,
  Select, Segmented, Radio, Toggle, Checkbox, Stepper, Slider, Checklist, MultiSelect, Wizard

New in 0.7.0, with the model's syntax (full details in `../skill/betterui/SKILL.md`):

- `Slider(label, $var, min?, max?, step?, {showValue: true, size?}?)` renders `ui.slider`, bound to
  `$var`/`@var` like the other inputs (defaults 0–100, step 1). Dragging moves the thumb locally;
  the bound state is written only when the host reports `committed` (release or keyboard step), so
  a `@var` is not persisted on every drag tick. A locked card disables it like the rest of the form.
- `Tabs` and `Disclosure`/`Panel`/`Accordion` keep the same program syntax and now draw with the
  host's `ui.tabs` and `ui.collapsible` when available (with the plugin's own markup as fallback).
  `Tabs` keeps its `$tab` binding and panel switching; disclosures keep their local open state.
- `Markdown` links copy the URL through `ui.markdown`'s `onLink`, the same behavior as `Link` and
  `Rich`: nothing opens a browser or side panel.

New in 0.4.0, with the model's syntax (full details in `../skill/betterui/SKILL.md`):

- Card options in a final map: `Card(..., {id: "viaje"})` is a stable id — a later card with the
  same id in the same chat continues its state; `Card(..., {theme: "neon-eva"})` paints that card
  with a theme. Themes: `dark`, `light`, `neon-eva`, `crystal-fantasy`, `anime-pastel`,
  `cyberpunk`, `terminal-retro`, `ghibli-sage`, `nordic-frost`, `mono-ink`, `mono-ink-light`, `ocean-deep`,
  `high-contrast`, `paper-sepia`, `bauhaus`, `rose-quartz`, `desert-sand`. A dark theme on a light host (or the reverse)
  falls back to the normal theme of the current mode.
- Since 0.6.0 the user picks the style: one for dark and one for light mode on the BetterUI settings
  page, from a select or a gallery of the 16 styles (17 since 0.7.2). A theme a card names still wins.
- `Sources([["Title", "https://…", "extract?"]])` (domain shown, tapping copies the URL),
  `Rich([["plain"], ["bold", "strong"], ["link", "https://…"]])`, `DiffCard("file.js", before, after)` (two `Code` blocks; the header copy icon copies a plain unified diff, each block copies its side),
  `Video("https://….mp4", "title?")`, `Carousel(["url", …], "title?")` (previous/next and dots).
- `StackedBarChart(title?, labels, [Series(name, values)])`,
  `FunnelChart(title?, [["Visits", 1000], ["Signups", 300]])`,
  `ScatterChart(title?, [Series("A", [[x, y], …])])`, `Heatmap(title?, rows, columns, [[values]])`.
  Their labels and legends are native text, not text inside the SVG. `BarChart` now respects each
  series' colour (`Series(name, values, color)`) like `LineChart`.
- `DataTable(columns, rows, {search: true, sort: true, pageSize: 10})` — like `Table`, with a
  search field, sorting by tapping a header, pagination and a footer **Copy CSV** button, all in
  local state. Copy CSV copies the header plus every filtered/sorted row (all pages) as CRLF CSV
  with standard quoting (cells containing a comma, quote or newline are quoted, inner quotes doubled).
- `ProductCard(name, image, price, rating?, action?)`, `Ticker(symbol, price, change, [trend])`,
  `Weather(city, temperature, condition, [["Fri", 21], …])`.
- `Kanban([["To do", ["a", "b"]], ["Done", ["c"]]], $board)` — columns whose cards move by
  drag/drop, with the board in `$board`.

## State, replies and forms (0.4.0)

- `@name = expr` is session state shared by every card in the chat and persisted per session.
  `@name` reads like `$name`, and `set`/`toggle`/`push`/`reset` and bound
  fields (`Input("x", @nombre)`) work on it the same way.
- `reply("text")` replies once by default (mode `"once"`): the card locks — its Change button
  appears and unlocks it, and `reset()` with no arguments unlocks it too — and every control
  (`Toggle`, `Checkbox`, `Radio`, `Stepper`, `Checklist`, `Input`, …) is disabled while locked.
  `reply("text", "multi")` allows several replies and does not lock the card.
- New list actions: `toggleIn($list, value)` (adds the value if absent, removes it if present) and
  `remove($list, value)`.
- `num()` reads local number formats: `num("1.240,50")` → 1240.5, `num("12,5")` → 12.5,
  `num("1,240.50")` → 1240.5, `num("1,240")` → 1240.
- Validation is a final map on `Input`/`TextArea`/`Select`/`Stepper`:
  `{required: true, type: "email"|"url"|"number"|"password"|"search"|"hhmm", min, max, minLen, maxLen}`,
  e.g. `Input("Email", $email, "name@example.com", {required: true, type: "email"})`,
  `Select("Plan", ["Free", "Pro"], $plan, {required: true})`, `Stepper("People", $n, 1, 12, {required: true})`.
  An invalid field gets `invalid: true` and a danger caption below it, shown only after the field
  is touched or Submit is pressed. Inside a `Form`, Submit stays disabled while required fields are
  empty or invalid; pressing it with errors marks every field and sends nothing.
  `type: "password"` masks the entry (`secure`) and marks that state secret, so it is not saved in
  the Store; `type: "search"` adds a magnifier icon and clear; `type: "number"` requires a number.
- `MultiSelect(label, ["a", "b", "c"], $list, {min: 1, max: 2})` stores the chosen values in
  `$list` and summarises them in chips.
- `Choice(title?, [options], {multi: true})` lets several options be marked; its Send button sends
  the chosen ones joined by `", "`.
- `Wizard(title, [Step("Step", [children]), …], $step, finalAction)`: Steps header, only the
  current step shown, Previous/Next buttons, the current step's fields are validated before
  advancing, and the final button on the last step runs `finalAction`. `Step(...)` without children
  stays as before (a single visual step).

Full syntax, helpers and patterns: [`../skill/betterui/SKILL.md`](../skill/betterui/SKILL.md).

## Card actions, saved cards and import/export

Under every finished card (not while it streams, and not inside the expand dialog) the host draws a
discreet `ghost-muted` row — no model syntax needed, and no card protocol change:

- **Expand** opens the same card, with its live state, in a large native dialog.
- **Pin/Unpin** saves a snapshot (title, kind, code, public `$vars`, theme, session, `createdAt`;
  secret/password values are excluded) to the global `saved` store. The same card+code re-pinned
  replaces its snapshot instead of duplicating it.
- **Copy as text** copies the card as Markdown, with the values it shows now (password fields are left empty).
- **Copy program** is the export: it copies the program in its `<!--betterui … -->` transport,
  ready to paste/import elsewhere.

The **Saved** ("Guardadas") panel — command, session-panel menu and its own panel entry — lists the
snapshots from any chat, searchable, each openable read-only in the expand dialog, copyable as a
program, or deletable. From there, **Import** pastes a program (hidden comment, ```ui``` fence or
raw code), previews it locked, and saves it into Guardadas; an invalid program is rejected and
nothing is saved.

Copying inside components follows one path: `Code` has a discreet copy icon (copies the exact code),
`DiffCard`'s header copies a unified diff, and `DataTable`'s footer copies CSV (above). It uses
`System.CopyText`, and shows the "copy failed" toast if that fails.

## Teaching the model

Models only use the comment if they know it. Copy the folders `skill/betterui/` (`SKILL.md` and `CATALOG.md`) and `skill/betterui-board/` into your OpenCode skills folder
(`~/.config/opencode/skills/`), the same way `rune-ui` is installed.

## Notes and limits

- A program is limited to 200,000 characters, and a value to about 20,000 items and 100 levels written out in full. What goes
  past a limit is left out.
- `Video` takes an `http(s)` address or a local file (relative to the plugin, or confined to the workspace).
  It refuses `/api/...` server paths in any form, other schemes (`file:`, `javascript:`...), UNC paths and `..`.
  Its `poster` takes an `http(s)` address, a `data:image` or a plugin-relative file, with the same refusals.
- Requires the OpenCode Desktop plugin contract 1.22 (`plugin.toml` `contract = "1.22"`); it uses
  `ui.slider`, `ui.tabs`, `ui.collapsible`, `ui.markdown.onLink` and `Composer.Submitted`.
- OpenCode Desktop capability manifest: `server-write` sends a card's answer back to the session and keeps the board and
  reactions notes in a chat's instructions; `embeds` draws the board in a local page; `network` asks GIPHY for memes, and
  `secrets` keeps your GIPHY key. The board, reactions and memes are off by default. Copying uses `System.CopyText`; no
  clipboard-read, filesystem-write, process, windows or browser access is requested.
- A statement that can't be read is left out and the rest is drawn, with a notice that names the line and can ask for a fix.
- One press sends one message at most and runs up to 50 actions. The Saved panel holds 60 cards and refuses the next one.
- `Table` and each `DataTable` page show at most 200 rows, followed by a `+N more` row; a `Table` total row is kept.
- Charts are SVG images built from theme colors (`Theme.Resolve`) and redrawn on theme change;
  their backgrounds come from the theme's `chartBg`. Their labels and legends are native text.
- Everything stays inline in the reply: no side panel, browser or viewer. `Link`, `Sources` and `open()`
  copy the address or path; images expand in place.
- Colors come from `palette.js` themes (`dark`, `light` and `neon-eva`, `crystal-fantasy`,
  `anime-pastel`, `cyberpunk`, `terminal-retro`, `ghibli-sage` and the 0.5.0 styles), switched by `Theme.IsDark()`;
  text still uses the host's tokens. A per-card theme that clashes with the host mode falls back
  to the normal theme of the current mode.
- By default a card takes one reply and then locks (`h.locked()`), controls disabled, with a
  Change button to unlock it; `reply("…", "multi")` never locks, and `reset()` also unlocks.
  Re-emitting the identical code revives the same locked card: use a new, different card, or the
  same `{id: "…"}` on purpose to continue one. Submitting free text in the composer retires the
  session's old unanswered cards (`Composer.Submitted`): since 0.7.2 they stay visible but lock and ignore late
  actions, while answered cards stay visible with their Change button. Card replies post directly,
  so they do not trigger that signal.
- `Slider` binds to `$var`/`@var` and commits on release (or keyboard step); it is disabled once
  the card locks. Where the host lacks `ui.slider`, it falls back to `Stepper` when bound.
