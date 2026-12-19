# Security

BetterUI is local code. It runs inside OpenCode Rune with the privileges of the user who launched the app.

What it does and does not do:

- The model never runs code. It writes a small program in a hidden `<!--betterui … -->` comment; the plugin parses it
  against a closed catalog (no loops, no functions, no host access, no HTML, no JavaScript) and discards anything
  it does not recognise.
- The only capability it asks for is `server-write`, used to send a card's answer back to the same session as the
  user's next message (`POST /api/session/<id>/prompt` on the local OpenCode server).
- It makes no network requests of its own, reads no files, runs no processes and opens no windows or browser tabs.
  Links copy their URL instead of opening it. Remote images and video in a card are fetched by Rune's own UI
  components, as for any message content.
- Password fields (`type: "password"`) are masked and are never written to the plugin's stores or to a pinned card.
- The state it keeps (card state, pinned cards, chosen styles) lives in Rune's own plugin stores on your machine.

Review the source before you install it. Do not enable it both from the profile and from `--plugin-dir`.

## Reporting a vulnerability

Report vulnerabilities privately with a GitHub Security Advisory on this repository. Please do not open a public issue
for a problem that is still unfixed. We will acknowledge a report within 7 days.

Include the plugin version, the Rune version and a minimal program or steps that reproduce it. Do not include real
session transcripts or credentials.
