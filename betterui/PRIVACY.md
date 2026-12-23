# Privacy

BetterUI runs on your computer and has no server, account or telemetry.

**What reaches the model.** The model writes each card's program in a hidden `<!--betterui … -->` comment, which stays
in the session transcript. When you answer a card (a choice, a form, a chip), the answer is sent to the same session
as your next message, and from there to the provider configured for that session, like anything you type. Values of
`type: "password"` fields are masked and are not part of any saved state, but a form you submit sends what you wrote.
Do not use a card to type secrets you would not paste in the chat.

**What is stored.** In Rune's own plugin stores on your machine, not in files you manage:

- the state of each card in a session (selected options, field values, sliders) so a card survives a reload;
- state shared between cards of one chat (`@name` variables);
- pinned cards (title, kind, program, public variables, theme, date, and the id of the session it came from), across chats;
- the dark and light style you chose.

Password-field values are excluded from all of it. A card with a password field keeps dots instead of the answer it sent.
Deleting a pinned card removes its snapshot; it does not remove the
program from an existing session transcript.

**Network.** The plugin makes no requests of its own. The one capability it asks for is `server-write`, used to post a
card's answer to the local OpenCode server for that session. Images and video named in a card are loaded by Rune's UI
components, like any content in a message, so a model-written card can cause Rune to fetch a URL the model chose.
Links copy their URL; nothing opens a browser.
