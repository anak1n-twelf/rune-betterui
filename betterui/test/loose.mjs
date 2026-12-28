// A reaction whose fence the model forgot: known by the number its message was given, drawn once, and nothing else is.
// Run: node test/loose.mjs
import { registerHooks, createRequire } from "node:module"
registerHooks({ resolve: (s, c, next) => s === "@opencode/plugin" ? { url: "data:text/javascript,export const Plugin={define:x=>x}", shortCircuit: true } : next(s, c) })
const server = await import(new URL("../server/index.ts", import.meta.url).href), require = createRequire(import.meta.url)
const Loose = require("../loose")
globalThis.task = { spawn: (f) => f(), delay() {} }
const { loadPlugin, newView, pluginWarns, problems } = require("./host")
let n = 0, bad = 0; const ok = (c, ...w) => { n++; if (!c) { bad++; console.log("FAIL", ...w) } }
const T = (t) => [{ type: "text", text: t }], tail = (m) => String(m.content.at(-1).text)
// The server's own number for the last of these messages of the user's; undefined when it gives none.
const numberOf = (sid, texts, more = {}) => { const ms = [{ role: "assistant", content: T("hi") }, ...texts.map((t) => ({ role: "user", content: T(t), ...more }))]; server.annotate(sid, ms, { emoji: 100, animation: 100 }); const m = /block #(\d+)/.exec(tail(ms.at(-1))); return m ? Number(m[1]) : undefined }

for (const t of ["jaja", "ok ❤️", "¡por fin! 🎉", "we finally have it working on every machine!!!"]) for (const times of [1, 2, 5]) ok(Loose.given("ses_x", Loose.asked({ type: "user", text: t }), times, numberOf("ses_x", Array(times).fill(t))), "same number as the server", t, times)
for (const t of ["como va?", "/compact", "mira https://x.com", "usa `x`", "a".repeat(161), ""]) ok(Loose.asked({ type: "user", text: t }) === "" && numberOf("s", [t]) === undefined, "never got a number", t)
ok(Loose.asked({ text: "jaja", files: [{}] }) === "" && Loose.asked({ text: "jaja", files: [] }) === "jaja", "an attachment")
ok(Loose.asked({ text: "jaja", metadata: { notification: { callbackURL: "https://x" } } }) === "", "the phone")
ok(Loose.asked({ content: [...T("[DESKTOP_CLIENT] x"), ...T(" jaja ")] }) === "jaja" && Loose.asked({ content: [...T("jaja"), ...T("[MOBILE_CLIENT_NO_GENUI] x")] }) === "", "the client's own notes")
ok(Loose.loose("🚀\nexcited robot dancing #89").n === 89 && Loose.loose(" ❤️ \r\n so much love #7\n").n === 7, "two lines")
for (const t of ["🚀 Publicado el PR #89", "Hecho\nPR #89", "🚀\nuno\ndos #89", "🚀\nPR #89 listo", "🚀\n`x` #89", "```reaction\n🚀\nyes #89\n```", "🚀\n" + "a".repeat(61) + " #89", "🚀", "", "## A\ntema #1"]) ok(Loose.loose(t) === null, "left alone", t)

// in a chat
const all = (node, name, out = []) => { if (Array.isArray(node)) node.forEach((x) => all(x, name, out)); else if (node && node.__node) { if (node.__node === name) out.push(node.args[0]); all(node.args, name, out) } return out }
const SAID = "por fin funciona!!", N = numberOf("s", [SAID])
const user = (id, text, more) => ({ id, type: "user", text, ...more }), reply = (id, text) => ({ id, type: "assistant", content: T(text) })
function chat(list, { split = false, page = 99, on = true, motion = true } = {}) {
  const h = loadPlugin({ resource: (path) => { const at = Number((/cursor=(\d+)/.exec(path) || [])[1] || 0), rows = list.slice(at, at + page), cursor = at + page < list.length ? { next: String(at + page) } : {}; return { status: "ready", generation: at + 1, json: { data: split ? undefined : rows, cursor }, items: split ? rows.map((m) => ({ id: m.id, kind: m.type, text: JSON.stringify(m) })) : undefined } } })
  h.named.reactions = on
  if (!motion && h.host.theme) h.host.theme.reducedMotion = true
  const foot = (id) => h.reg.slots.find((s) => s.id === "betterui-footer").render(newView(), { sessionId: "s", messageId: id, completed: true, steps: 1 })
  return { h, pics: (id) => all(foot(id), "image").map((p) => p.src).join() }
}
for (const split of [false, true]) {
  const at = (more, o) => chat([reply("a2", "🚀\nlets go #" + N), user("u2", SAID, more), reply("a1", "hola"), user("u1", "hey")], { split, ...o })
  ok(at().pics("a2") === "emoji/1f680.webp", "drawn under the words", split, at().pics("a2"))
  ok(at().pics("a1") === "", "not under another reply")
  ok(at({}, { on: false }).pics("a2") === "", "reactions off")
  ok(at({ files: [{ uri: "x" }] }).pics("a2") === "" && at({ metadata: { notification: { callbackURL: "x" } } }).pics("a2") === "", "a file, the phone")
  ok(chat([reply("a2", "🚀\nlets go #" + ((N + 1) % 1000)), user("u2", SAID)], { split }).pics("a2") === "", "another number")
  ok(chat([reply("a2", "```reaction\n🚀\nlets go #" + N + "\n```"), user("u2", SAID)], { split }).pics("a2") === "", "a fenced one is not drawn twice")
  ok(chat([reply("a2", "🤣\nlets go #" + N), user("u2", SAID)], { split }).pics("a2") === "", "an emoji without a picture")
  const N2 = numberOf("s", [SAID, SAID]); ok(chat([reply("a2", "🚀\nyes #" + N2), user("u2", SAID), reply("a1", "x"), user("u1", SAID)], { split }).pics("a2") !== "" && chat([reply("a2", "🚀\nyes #" + N2), user("u2", SAID)], { split }).pics("a2") === "", "said twice")
  ok(chat([reply("a2", "🚀\nlets go #" + N), ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: "i" + i, type: "idle" })), user("u2", SAID)], { split, page: 6 }).pics("a2") !== "", "the message is on an older page")
}
ok(!pluginWarns.length && !problems.length, pluginWarns, problems)
console.log(n + " checks, " + bad + " failed"); process.exitCode = bad ? 1 : 0
