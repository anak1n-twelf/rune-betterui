# Security

BetterUI is local code. It runs inside OpenCode Desktop with the privileges of the user who launched the app.

What it does and does not do:

- The model never runs code. It writes a small program in a hidden `<!--betterui … -->` comment; the plugin parses it
  against a closed catalog (no loops, no functions, no host access, no HTML, no JavaScript) and discards anything
  it does not recognise.
- It asks for four capabilities. `server-write` sends a card's answer back to the same session as the user's next message
  (`POST /api/session/<id>/prompt` on the local OpenCode server) and, while the board or the reactions are on, keeps their
  short note in each chat's instructions. `embeds` draws the board in a local page. `network` and `secrets` are for memes only.
- A card send is only reported as sent when the server accepts it: BetterUI checks `Server.CanWrite()` and treats an
  `ok: false` or HTTP status of 400 or more as a failed send, rolling the card back and announcing the failure.
- The board, the reactions and the memes are off by default. The board's page comes with the plugin and loads nothing from the network.
- Its only network requests are for memes: while they are on, it asks GIPHY (`api.giphy.com`) for a GIF with your own key and
  a few search words written by the model. The key is kept in the system's credential store.
- It reads only its own bundled files, runs no processes and opens no windows or browser tabs.
  Links copy their URL instead of opening it. Remote images and video in a card are fetched by OpenCode Desktop's own UI
  components, as for any message content.
- The optional server half (`betterui/server/`) is installed by hand from the repository or release zip; it is not part of
  the plugin package installed by `opencode plugin add`. It runs inside your OpenCode server, reads the messages of
  each request to add a short mark for the model, stores nothing and contacts nobody.
- Password fields (`type: "password"`) are masked and are never written to the plugin's stores or to a pinned card.
- The state it keeps (card state, pinned cards, chosen styles, board and reaction settings) lives in OpenCode Desktop's own
  plugin stores on your machine.

Review the source before you install it. Do not enable it both from the profile and from `--plugin-dir`.

## Reporting a vulnerability

Report vulnerabilities privately with a GitHub Security Advisory on this repository. Please do not open a public issue
for a problem that is still unfixed. We will acknowledge a report within 7 days.

Include the plugin version, the OpenCode Desktop version and a minimal program or steps that reproduce it. Do not include
real session transcripts or credentials.
