# Changelog

## 0.14.0 - 2026-12-30

- **Bots can put BetterUI cards on their dashboard.** With both plugins on, a bot may use a BetterUI program as a card there.
  Its buttons and choices answer to the bot that made it. Text fields and videos stay in the chat. On its own, BetterUI
  looks and works as before.

## 0.13.1 - 2026-12-29

- **Wide tables show that there is more to the side.** With more than four columns, the right edge fades out like the
  tables of OpenCode's own replies, and the last column always ends before the fade.
- **Columns fit what they hold.** Numbers take less room and leave it to the words, so fewer tables need scrolling, and a
  number is never split over two lines.
- **A missing number no longer turns its column into text.** "—", "n/a" or "tbd" among numbers keep the column aligned to
  the right, and sorting a table by that column leaves them last.

## 0.13.0 - 2026-12-29

- **Settings are short now.** The one long page has three tabs: Cards, Board and Reactions, with the memes in Reactions.
  Searching for a setting opens its tab.
- **One gallery instead of two.** Dark and Light choose which styles you see, with a sample card on top. The two lists that
  repeated the gallery are gone; the styles you had chosen stay.

## 0.12.2 - 2026-12-27

- **A reaction no longer stays as loose words only.** A small model may forget the block around it, and the chat showed
  "🚀 excited robot dancing #89" and nothing else. The animation or the meme now comes under those words. The number must be
  the one BetterUI gave to that very message, so an ordinary reply that ends in "#89" is left alone.
- **The agent is told more plainly** that a reaction or a meme always goes in its block.

## 0.12.1 - 2026-12-26

- **Cards with a forgotten bracket are drawn whole.** A model often leaves out the last `)` of a long list of options,
  and the options were replaced by "A part of this card is missing". When there is only one way to complete it, the card
  is completed; in doubt it still says so, and no row is ever dropped in silence.
- **A card quoted from another chat is not taken for a broken one**, so nobody is asked to fix a card that is not theirs.
- **A reply the server refuses no longer looks sent.** The card goes back to unanswered and says so. A second press while a
  reply is on its way is ignored, so cards that take several answers do not send one twice.
- **Arabic, Hebrew and other right-to-left scripts are written from the right on the board**, stroke by stroke, also when
  mixed with English or numbers. Thanks to Housseyn Belhadja (@elBatel).
- **Very long tables stay fast.** A table draws 200 rows and then says how many more there are; a total row is kept, and
  Copy CSV still copies them all.
- **Screen readers** hear whether a reply was sent or a text copied, and stepper buttons, images, videos and unnamed chart
  series have names in your language.

## 0.12.0 - 2026-12-26

- **Emojis on the board.** An emoji can be the icon of anything (`card ship 🚀 lime: Launch`): the chalk goes back and forth and
  its colours come out. They also work inside titles, details, arrows and remarks; before, they came out broken in two.
- **The agent uses them on its own.** Its guide now reaches for an emoji before an icon. With two models and four ordinary
  questions, none of the 8 drawings had emojis before, and all 8 do now.
- **Other scripts are written properly.** Hindi, Thai, Arabic and accents made of two characters keep their letters joined,
  and the boxes are as wide as the words really are.

## 0.11.0 - 2026-12-26

- **Three more boards.** In Settings › BetterUI › *Board style*: **School board** (green, with dusty chalk), **Blueprint** (white pen
  on drafting blue) and **Notebook** (squared paper, ink and felt markers). *Automatic* is the board you had.
- **The chalk no longer jumps.** When the graphics card was busy the board stood still and then drew the missed stretch at once.
  It now catches up over several frames.
- **The board no longer looks frozen after the title.** While the agent is still writing the rest, the chalk waits beside it.
- **Lighter on the graphics card.** The board makes at most 120 pictures a second, 60 while the card falls behind or
  the chalk waits. On a 240 Hz screen it made 240.
- **Changing the theme in the middle of a drawing keeps drawing** from where the chalk was; before, the rest appeared at once.

## 0.10.0 - 2026-12-25

- **Cards show again in chats full of screenshots.** Looking for the cards of a chat brought its last messages with every
  picture in them, and past 64 MB Rune stopped the plugin. Messages are now read a few at a time and only their words kept.
- **A new video player.** The picture fills the card, with the controls over it, and Minimal Pond no longer shows through.
  The bar moves during playback; before, redrawing it could freeze the video.
- **The board is solid again over Minimal Pond.** Its grey was so close to the app's own that Pond showed the wallpaper
  through it, in patches and stripes. With Pond's theme on, the slate now has a slightly warm tone Pond leaves alone.

## 0.9.3 - 2026-12-25

- **The board no longer waits forever for its first chalk.** Folded away, the page could be left without frames, and it
  only unfolds once there is chalk to see. It now says so anyway. A drawing that gets no answer is sent again, then the
  page is made anew, and if that fails too the button can be pressed again.

## 0.9.2 - 2026-12-25

- **`KeyValue` with long values no longer runs over its labels.** A value that is a sentence wraps in a column of its own,
  with the labels beside it. Short values stay as they were.

## 0.9.1 - 2026-12-25

- **Cards no longer go missing in the first answer of a chat.** With the board or the reactions on, a notice with their
  instructions can land in the middle of an answer, and the card written after it was not drawn.
- **The board no longer comes back empty** after opening Settings, reloading the plugin or looking at something else: the finished
  drawing is painted again when it returns to view.

## 0.9.0 - 2026-12-25

- **The board.** Ask for a drawing and the agent makes it in coloured chalk over the composer: black board on dark themes,
  white board with charcoal on light ones. The title is written while the agent is still working out the rest.
- It is **off by default**: turn it on in Settings › BetterUI, or with *See it on the board* under a reply that has a
  drawing. That button also brings back older drawings. The chalk's speed is yours to set.
- **The agent uses it on its own.** While the board is on, BetterUI adds a short note (about 1.7 KB) to the instructions of
  each chat, so asking for a drawing or for how something works is enough. The note is removed from a chat when you open it
  with the board off. The full guide is a second skill, `skill/betterui-board/`.
- **New permission: `embeds`.** The board is drawn in a page of its own, which loads nothing from the network. While the
  board is off no page is opened.

- **Reactions.** When there is nothing left to say, the agent may answer like a person: with one animated
  emoji. Off by default; in Settings › BetterUI you turn it on and set how often (10% and 40% to start).
  An "ok" to something the agent asked is still an approval. On phones it is a plain emoji. The model's own emojis are left alone.
- **The animated emojis come with the plugin.** Twelve of them, 1.4 MB in all, read from your disk: they show at once and without a
  connection, and nothing is asked of Google. Other emojis in older chats stand still.
- **A reaction only when nothing is expected back.** If a person would answer, the agent answers, and the first message of a chat
  always gets words.
- **Only the agent draws.** The board no longer shows the example of its own instructions when a chat gets them.
- **Exact odds, fewer tokens.** With the small server plugin in `server/` (copy it to `~/.config/opencode/plugins/betterui-reactions`)
  the dice are thrown for each short message, outside the model. The rules are in the chat once and each short message carries only a
  mark of a few words.
- **Memes from the internet.** Off by default. With your own free GIPHY key, some reactions are a GIF for the moment, in four
  moods you can turn off: laughs, drama, wins and all good. Ask for one ("show me a meme") and it always comes. New permissions: `network` and `secrets`.
- **Save a drawing.** The save icon on the board, the same as on a card, keeps it in the Saved panel, and *Open* draws it again in any chat.
- **No cards or drawings on the phone.** Both skills and the board note now say so, and to check it again right before the
  final reply: after a long run of tools the model forgot where the message came from. The server half also tells the model.
- **Copy as text.** The copy button under a card gives its content as Markdown. *Copy program* is beside it.
- **A smaller skill.** The main skill is about a third of its old size; the less common components moved to `CATALOG.md`.
- **Good and bad news.** `Metric` and `Ticker` take `{good: "down"}` for costs, errors or waiting, where a rise is bad. Labels like
  "Cost" with no such word are neutral instead of green.
- **Easier to read and to hear.** Words and buttons reach 4.5:1 contrast in every style, charts and drawings describe their
  content to screen readers, and the board follows reduced motion.

**Fixed**

- A bracket or quote left open no longer swallows the rest of the card: the rest is drawn, and a notice names the line and can ask the
  agent to fix it. `-->` inside a quoted text no longer cuts the program.
- One press sends one message at most. An action that named itself could send thousands.
- A source or link that is not a web address is copied, never sent to the chat. Addresses in `Rich` keep their capitals.
- The Saved panel refuses a card past 60 instead of dropping the oldest.
- A board that fails to open says so and tries again, instead of loading forever. Chats the server refused are tried again later.
- On the board, the labels of a matrix's upright axis are written along it instead of across it, and the number of an arrow no
  longer hides its tip.
- A long answer from a card shows whole in the chat, not cut at 120 characters.
- Chats with more than 160 cards no longer rebuild every card on each redraw, and the cards of the open chat are never dropped.
- Past that limit, only cards of other chats are dropped, oldest first, and what you had typed in them is saved before.

## 0.8.0 - 2026-12-22

**Private and safe**

- **An answer from a card with a password field is no longer saved.** The card keeps and shows dots instead of the text it sent.
  Answers saved by older versions are cleaned the first time a card of that chat is drawn.
- **Saved and imported cards are truly read-only.** Pressing a button with `reset()` used to unlock them, and the next press could
  send a message to the original chat.
- **Oversized programs are cut short** instead of freezing the window. The rest of the card still shows.
- **`Video` no longer reads OpenCode server paths.** It still plays web addresses and local files (relative to the
  plugin or confined to the workspace), but refuses `/api/...` paths however they are written, other schemes such as
  `file:` or `javascript:`, network (UNC) paths and paths that climb out with `..`. Its `poster` still takes web
  addresses, `data:image` and plugin-relative files.

**Faster**

- A card is drawn again only when something in it changes. Typing in one no longer redraws every card in the chat.
- Saved cards are read once per change, not once per card on every redraw.
- Messages are split off the UI thread, finished turns are not read again, and nothing polls while a chat is drawn.

**Fixed**

- Cards show in very long turns, and a failed read no longer takes them away.
- A field follows its variable when a button changes it, and `reset()` brings its initial value back.
- With a shared card `{id}`, a field no longer shows or writes another field's variable.
- `Submit` no longer waits for a required field that is not shown any more.
- A card that streams in a `ui` fence keeps what you typed, and does not push other cards out.
- A card closed by a later message stays closed after a restart.
- `BarList` draws values below 1 at their real proportion, and the saved panel keeps your style's colors.
- The same program twice in one reply draws two cards without a clash.

## 0.7.5 - 2026-12-22

- **Cards come back after a cold start.** A message read that failed because the local server was not up yet is now
  tried again, later each time, and when the server connects.

## 0.7.4 - 2026-12-21

- **Tables are solid.** `Table`, `DataTable`, `Weather`, `Ticker`, `ProductCard` and `DiffCard` each sit on one opaque surface in the chosen style's own background, so a photo wallpaper (Minimal Pond) no longer washes them out. The card itself stays flat in the chat, with no box around it.
- **The chosen style is kept over a photo.** Same accent and tints; only see-through tiles (chips, fields, buttons, segmented controls) become solid, and quiet text goes one step lighter.
- **Mono Ink's surface is a neutral grey** instead of a warm brown.
- **No boxes inside boxes.** With `{card: true}` and in the expand dialog, tables and widgets drop their own frame. `Kanban` columns have no frame, and table headers are set apart by a hairline.
- **Clearer secondary text**: captions, metric labels, axis labels, facts and bar labels.
- `BarList` groups thousands (18,200), and a table's `highlight` reads K, M and B as magnitudes (1M is more than 128K).

## 0.7.3 - 2026-12-20

- **Metrics with long values no longer overlap.** Long values ("10,03 s · 1080p") scale down from 30pt to 24 or 20pt, and a row of 3-4 wide values wraps into rows of two. Children that are not a `Metric` or that draw nothing no longer change the layout or take a column, and a malformed `Metric` no longer hides the whole row.
- **`Status` blinks for the text too.** The dot blinks when the text or the tone says working, running, building, deploying, loading, syncing or in progress, as the skill says.
- **Skill fixes:** `mono-ink-light` is listed as a light style, the `money()` format is described correctly (two decimals below 100), and `Stack` is listed as an alias of `Group`.
- **Docs:** the install step says to extract the zip into the `plugins` folder (the zip already contains `betterui`); `plugin.toml` no longer points to a schema that is not in the zip.

## 0.7.2 - 2026-12-19

- **Expanded card dialog scrolls and says so.** The dialog body scrolls on its own (max height 600) with 18pt kept under the last element, so tall cards are no longer cut against the bottom edge. Because the host's bar only shows on hover, a card with charts, tables or a long program shows a "↓ Scroll for more" hint in the dialog header (`scrollHint` in both locales).
- **Saved panel and DataTable footer use icon buttons** (copy, delete, previous, next, Copy CSV) with tooltips, so narrow panels no longer squeeze the title.
- **`Steps` and `Timeline` rails** are centred between nodes with equal gaps.
- **Cards no longer vanish when you type.** Writing in the composer used to remove the session's unanswered cards from the chat, including cards that only showed data (a forecast, a table). They now stay visible and lock instead, so late clicks still send nothing.
- **Review fixes (external review, each finding verified):** UI strings that were fixed in Spanish (DataTable row count, DiffCard, ProductCard, Kanban, MultiSelect) now go through the locales; `Table` highlighting reads multi-group thousands, the Unicode minus and badge cells, ignores text with digits ("Tier 1") and the total row, and accepts only `min|max|rowmin|rowmax`; `num()` reads the Unicode minus; component cells get their own UI key; `Kanban` and `ProductCard` respect a locked card; the expand dialog detects `{card: true}` passed through a variable; the contract version announced to other plugins is 0.7.2.
- **Skill aligned with the code:** a clear boundary with Rune UI, when to add a card and when not, one card per reply, prose length, self-contained `reply()` texts, `money()` format, missing helpers, components and aliases, and corrected claims (lock, `{id}`, `Slider`, `DataTable` options, `Status`).
- **New light style: Mono Ink Light** (`mono-ink-light`), black ink on warm white paper, the light counterpart of Mono Ink. Tones and series checked at >= 5:1 against its background. 17 styles now.
- **Skill renamed to `betterui`.** `skill/gptui/` is now `skill/betterui/` (frontmatter `name: betterui`). If you installed the old skill, copy the new folder to `~/.config/opencode/skills/betterui/` and delete `gptui`.
- **Tables fill the card.** `Table` and `DataTable` with up to 4 columns no longer sit inside a
  horizontal-scroll frame (which shrank them to their content and left a dead strip on the right);
  they stretch to the full card width. Wider tables keep the scroll frame. The first column takes
  the extra room, numeric columns stay compact, and the header row has a subtle fill.
- **`Table` options:** `{striped, compact, total, highlight, caption}` (zebra rows, tighter rows,
  total row styling, best-value highlighting per column or row, source caption). Numbers in
  Spanish format (`$0,11`, `1.240,50`) are parsed correctly for highlighting.

## 0.7.1 - 2026-12-18

- **Expanded card dialog padding.** The expanded dialog (`renderExpandedDialog`) now pads its
  content by 18pt like a boxed card, including saved cards opened from the Saved panel, so the
  card and header no longer touch the dialog edges. A card that already draws its own box
  (`{card: true}`) keeps its own padding and only the header gets the inset, avoiding double
  padding. Tested in `test/behavior.js`.
- **Saved panel and new-tab menu say BetterUI.** The panel title, mobile drawer title, tab title
  and session-panel menu entry now use `savedPanelTitle` ("BetterUI" in both locales), while the
  section inside the panel keeps `savedTitle` ("Saved" / "Guardadas"). Added `savedPanelTitle` to
  `locales/en.json` and `locales/es.json` and covered it in `test/behavior.js`.

## 0.7.0 - 2026-12-18

- **Contract 1.22 (plugin 0.7.0).** `plugin.toml` moves to `contract = "1.22"` and version `0.7.0`;
  `capabilities` stays `["server-write"]` because `Composer.Submitted` and the new `ui.*` components
  need no extra capability. Docs now state the 1.22 contract requirement.
- **`Slider` component.** `Slider(label, $var, min?, max?, step?, {showValue, size}?)` draws
  `ui.slider`, bound to `$var`/`@var` like the other inputs; dragging updates a transient local
  value so the thumb moves, and the binding is written only when the host reports `committed` (so
  `@var` is not persisted on every drag tick). Locked cards disable it; without `ui.slider` a bound
  slider falls back to `Stepper`. Added to the catalog, SKILL.md and README with an example.
- **`Tabs` and `Disclosure`/`Panel`/`Accordion` stay on the same program syntax** but render with
  `ui.tabs` and `ui.collapsible` (controlled through the existing `$tab` binding and local open
  state, with the old segmented/chevron markup as fallback when the host lacks them). `ui.tabs`
  changes are mapped from its `{value}` id back to the chosen tab label; `ui.collapsible`
  `{open}` events keep the disclosure open state in `h.local`.
- **`Markdown` links copy the URL.** `C.Markdown` passes `ui.markdown`'s new `onLink` handler and
  calls the same copy path as `Link`/`Rich` (`h.copy(href)`), never opening a browser or panel.
- **Free-text prompts retire old unanswered cards.** A guarded `Composer.Submitted` connection
  marks `retired` the unanswered, non-transient, non-streaming cards of that session (and nothing
  in other sessions or answered cards): retired cards stop rendering and ignore late actions.
  Re-emitting the same program while streaming revives the block. Missing `Composer` service or
  signal is tolerated.
- Tests: `test/host.js` stubs the `Composer.Submitted` signal (and can omit the service) and
  `test/behavior.js` covers Slider binding/commit, Tabs/Collapsible props and toggles, Markdown
  `onLink` copy, and Composer submit retirement (including session isolation and answered cards).
- **Rune 1.1.1 capability manifest.** `plugin.toml` now declares `capabilities = ["server-write"]`, needed
  for the `Server.RequestAsync("POST", …/prompt)` that sends a card's answer back to the session. Rune 1.1.1
  default-denies privileged capabilities to third-party plugins, so without it every answer/send failed at
  runtime even while BetterUI showed as enabled. Reading messages and events (`Server.Resource`/`OnEvent`),
  copying (`System.CopyText`; the `Clipboard` probe is optional), stores, `Images`, `Theme`, `App`,
  `I18n`, `Toast`, `Contracts`, `Dialog`, `Popover`, `Layout` and `Console` need no capability; it uses no
  Process, Http, Workspace write, Secrets, Browser/Embeds or Power access.
- **Card actions: Expand / Pin / Copy program.** Every finished card gets a discreet
  `ghost-muted` row under it (not while streaming, not inside the dialog). Expand opens the same
  card with its state in a large dialog; Copy program exports the `<!--betterui … -->` transport.
- **Pin and the Saved panel ("Guardadas").** Pin saves a snapshot (title, kind, code, public
  `$vars`, theme, session, `createdAt`, secrets excluded) to the global `saved` store, deduped by
  session + source block + code. The panel lists snapshots across chats with search and can open
  them read-only, copy them as programs, or delete them; the saved/import commands open it.
- **Import.** Paste a hidden comment, a ```ui``` fence or raw code, preview it locked and save it
  into Guardadas; an invalid program is rejected with a message and saves nothing.
- **Copy inside components.** `Code` gets a discreet copy icon (exact code). `DiffCard`'s header
  copies a plain unified diff, and in the two-`Code` fallback each block copies only its side.
  `DataTable` gets a footer **Copy CSV** button: header plus every filtered/sorted row (all pages)
  as CRLF CSV with standard quoting. All copy paths probe a `Clipboard` service first, then
  `System.CopyText`; with neither they show the "copy failed" toast instead of throwing.
- Tests: `node test/behavior.js` covers the copy actions (Code, DiffCard unified diff, DataTable
  CSV quoting/all rows, Clipboard-before-System probing and the no-clipboard fallback);
  `node test/smoke.js` still renders every catalog program and presses every control.

## 0.6.0 - 2026-12-13

- **You pick the style, the model doesn't have to.** BetterUI has its own settings page (in the
  settings sidebar) with a style for dark mode and one for light mode, and a gallery of the 16 styles,
  each on its own background: click one to use it (Apple first). A theme the card
  names still wins; a style of the other mode never applies. The model sees none of it, so styles
  cost no context.

## 0.5.0 - 2026-12-13

- **Integrated in the chat, Apple style.** Cards no longer draw a box by default: the content flows
  in the chat column under a hairline, with hierarchy from type size, weight and space. `{card: true}`
  in Card's options brings back the boxed look. Notice is a tinted side bar instead of a filled box;
  Sources read as footnotes; Metrics, List, Item, Accordion and Disclosure lose their own boxes;
  choice options are flat until picked.
- **Tables keep their box and never cut text:** cells wrap, columns have a minimum width and the
  table scrolls sideways when it doesn't fit.
- **Skill:** no card for simple answers (the date, a yes/no, one number); vary the visual per answer;
  tables of up to 4 short columns.
- **Muted palette:** status colors, chart series and the accent keep distinct hues but with lower
  saturation (soft green, amber, coral, blue, violet), so bars and badges stop shouting.
- **Eight new styles** (16 in total): `nordic-frost`, `mono-ink`, `ocean-deep`, `high-contrast`,
  `paper-sepia`, `bauhaus`, `rose-quartz`, `desert-sand`. Designed with automated agents, reviewed by
  two (uniqueness, color blindness, series spacing), contrast checked by script: state colors >= 4.5:1
  and chart series >= 3:1 on their background.
- Sixteen showcase programs in `test/programs/showcase-*.txt`, one per kind of answer (trend, ranking,
  breakdown, comparison, process, status, decision, research, funnel, correlation, heatmap, weather,
  products, booking form, kanban, diff).

## 0.4.0 - 2026-12-11

- **Skill: visual first.** The description now asks the model to load it for any reply with
  results (findings, comparisons, numbers, rankings, steps, plans), and a new section maps each kind
  of answer to a fitting visual instead of one fixed summary card, with 2–4 sentences of prose. Two
  new examples (research verdict, comparison table) and two real model answers in `test/programs`.
- Default palette is now Apple-style and minimal: system blue accent, system tints for
  status and chart series, neutral glass with no colored wash, solid primary buttons (named
  themes with two accents keep their gradient). Numbers in metrics and axes use the code font
  (OpenMono in Rune).
- **Conversations:** SKILL.md has 12 rules for multi-turn chats (what to do after a pick or a submit,
  when not to draw a card, self-describing replies, no invented data), a section on silent syntax
  errors, and three full conversation examples.
- **Fix:** the Change button after an answer now shows (it read `answered.undo`, which nothing set),
  so a pick can be corrected. `reset()` also reopens an answered card, and its button stays pressable.
- **Fix:** numbers in local formats: "1.240,50" and "1,240.50" are 1240.5, "12,5" is 12.5 (a comma was
  dropped, so "1,5" read as 15).
- **Fix:** BarChart honours a series' color, as LineChart does.
- Replies: `reply(text, "multi")` keeps the card open for more answers; the default stays one answer.
- Locking is the same for every control: toggles, checkboxes, radios, steppers, checklists and
  fields lock too once the card has answered.
- Stable cards: `Card(..., {id: "trip"})` keeps the same card, and its state, across messages.
- Shared state: `@name = expr` is shared by every card in the chat and saved per session.
- Actions `toggleIn($list, value)` and `remove($list, value)`.
- Validation: `Input`/`TextArea`/`Select`/`Stepper` take `{required, type, min, max, minLen, maxLen}`
  with types email, url, number, password, search and hhmm. Invalid fields are drawn as invalid with a
  message once touched, and a Form's Submit stays off until its required fields are valid.
- `type: "password"` draws a secure field whose value is never written to the store.
- New controls: `MultiSelect`, `Choice(..., {multi: true})` and `Wizard` (one step at a time,
  validated before Next).
- Themes: `Card(..., {theme: "neon-eva"})` with `neon-eva`, `crystal-fantasy`, `anime-pastel`,
  `cyberpunk`, `terminal-retro` and `ghibli-sage`, plus `dark` and `light`. A theme for the other
  mode falls back to the current one. Charts use the theme's background.
- New charts: `StackedBarChart`, `FunnelChart`, `ScatterChart`, `Heatmap`.
- New components: `Sources`, `Rich`, `DiffCard`, `DataTable` (search, sort, pages), `Video`,
  `Carousel`, `ProductCard`, `Ticker`, `Weather`, `Kanban` (drag and drop).
- New UI strings are translated (en, es).
- Tests: `node test/smoke.js <opencode.d.ts>` renders every program in SKILL.md, README.md and
  `test/programs/` with the real `init.js` on a fake host, checks every `ui.*` prop against the host
  types and presses every control; `node test/behavior.js` checks the behaviour above.

## 0.3.0 - 2026-12-10
- Renamed to **BetterUI** (id `betterui`).
- Works side by side with the built-in Rune UI, both on: programs go in a hidden `<!--betterui … -->`
  comment and the card draws in the reply's footer (`session.message.footer`), so Rune UI keeps
  ```` ```ui ```` outlines. With Rune UI off, BetterUI still takes ```` ```ui ```` fences as before.
- The footer reads the whole turn: Rune draws one footer per turn, on its first assistant message,
  while the program is usually in the last one. A reply newer than the cached message list makes
  it read the list again, and a list still loading asks for a redraw (the host doesn't redraw a
  footer when its resource lands).
- Fix: Columns and Grid children fill their share (`cols`) instead of `w: 0`, which left BarList
  rows without labels or bars; the donut's center value sits inside the ring (`pin`).
- A program left in a ```` ```ui ```` fence while Rune UI owns it (older replies) also gets its card
  in the footer, under the code Rune UI shows.
- A turn also starts at a system message, as Rune counts it: a plugin's `Chat.send` (such as the
  end-of-call post of another plugin) can land after one, and the card then showed in no footer.
- Announces itself through `Contracts` (`betterui`), so other plugins can ask for a BetterUI card
  instead of a Rune UI outline.
- Fix: rendering and actions read `evaluateProgram`'s `{ env, ctx }` result (cards came out empty
  and actions did nothing).
- Fix: each block's renderer lives in a side map instead of on the block; the host refuses an
  assignment that makes a cycle ("circular value"), which left every card blank.
- Fix: `textAlign` uses `start`/`end` (the host refuses `left`/`right`); KeyValue rows, chart axes
  and numeric table columns were dropped.

## 0.2.1 - 2026-12-09

- Cards actually render in the official app: Rune only hands plugins ```` ```ui ```` fences, so
  ```` ```gptui ```` blocks always stayed code. Programs now go in ```` ```ui ````; a `ui` fence
  without `name = …` lines is drawn as the native Rune UI outline (`ui.genUi`), so this plugin
  replaces the built-in "Rune UI" one, which has to be turned off. The skill says so.

## 0.2.0 - 2026-12-09

Visual and interaction overhaul, toward ChatGPT-style interactive answers.

- Own palette (`palette.js`), dark and light: a violet→blue accent instead of the app's warm
  accent, glass cards and tiles (white or black at low alpha, a faint violet wash at the top) so
  the conversation shows through, and modern series colors for charts.
- Own controls in that palette: gradient primary buttons, glass secondary buttons, switch,
  checkbox and radio rows.
- Inline only: nothing opens a browser, a side panel or a viewer. `Link` and `open()` copy the
  URL (with a toast); images expand in place on press, a Gallery shows the picked image above it.

- Look: every surface is one card (surface-1, hairline border, radius 16) with an optional header
  (title, subtitle, icon tile, badge), soft enter/layout motion (off under reduced motion), and a
  shimmer skeleton while the fence streams.
- Real charts drawn as themed SVG through `Images.FromSvg`: LineChart, AreaChart (smooth curves,
  gradient fill, multi-series legend), BarChart (rounded bars, highlight), DonutChart, Gauge,
  Sparkline; axis labels and legends stay native text.
- Metrics with animated digits (`ui.metric`), delta chips and trend sparklines; Ring via
  `ui.progressCircle`.
- New parts: Choice/Option cards, Suggestions chips, Tabs, Accordion/Disclosure, Timeline, Steps
  with progress, KeyValue, List/Item with icon, avatar or image, Badge/Status/Tags, Image/Gallery
  with the host viewer, Quote, Link, Code (`ui.code` highlighting), Markdown (`ui.markdown`).
- Forms bind to state: Input/TextArea/Select/Segmented/Radio/Toggle/Checkbox/Stepper/Checklist
  read and write `$vars`, so `Submit(..., reply("…" + $x))` sends what the user filled in.
- Replies lock the card: the picked option is highlighted, the rest dim, a "Sent: …" line shows,
  and the state survives a restart (session store `blocks`). A code-block action resets a card.
- Language: maps `{k: v}`, `a.b` / `a[i]`, single quotes, statements over several lines, trailing
  comments, helpers (money, compact, pct, round, sum, avg, count, join, plural…), and the actions
  toggle, push, open (http/https only), copy and seq.
- Also renders ```` ```genui ```` fences. Unknown parts are left out silently instead of showing
  a placeholder.
- Ships `skill/gptui/SKILL.md` so models know the catalog.

## 0.1.0 - 2026-12-08

- Initial MVP: gptui fence renderer with a restricted statement language ($state, expressions,
  set/reset/reply actions), a closed catalog mapped to native ui.* components, streaming tolerance,
  local state per block, and reply actions handled through the session prompt API.
- Only the JavaScript tree ships; current official Rune runs JavaScript plugins.
