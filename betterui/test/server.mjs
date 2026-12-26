// The server's half: who gets a mark, exact odds, one outcome per message, and the phone's rule. Run: node test/server.mjs
import { registerHooks } from "node:module"
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
registerHooks({ resolve: (s, c, next) => s === "@opencode/plugin" ? { url: "data:text/javascript,export const Plugin={define:x=>x}", shortCircuit: true } : next(s, c) })
const m = await import(new URL("../server/index.ts", import.meta.url).href), { dice, closing, line, settings } = m
let n = 0, bad = 0; const ok = (c, ...w) => { n++; if (!c) { bad++; console.log("FAIL", ...w) } }
const T = (t) => [{ type: "text", text: t }]
for (const t of ["jaja", "gracias!", "ok", "que perfecto eso funciono bien", "ahora si 800Mbps de wifi!! esta PC vuela!"]) ok(closing(T(t)) === t, "gets a line", t)
for (const t of ["", "como va?", "¿y eso", "mira https://x.com", "/compact", "usa `x`", "a".repeat(161)]) ok(closing(T(t)) === undefined, "no line", t)
ok(closing([...T("jaja"), { type: "media" }]) === undefined, "an attachment is not a closing")
for (const p of [0, 10, 40, 100]) { let hit = 0; for (let i = 0; i < 20000; i++) if (dice("ses_" + i + "|jaja|1|animation") < p) hit++; ok(Math.abs(hit / 200 - p) < 1.5, "odds", p, hit / 200) }
let both = 0; for (let i = 0; i < 20000; i++) if (dice(i + "|emoji") < 40 && dice(i + "|animation") < 40) both++; ok(Math.abs(both / 200 - 16) < 1.5, "two independent dice", both / 200)
class Msg { constructor(o) { Object.assign(this, o) } }
let hook, entries = [{ key: "betterui-reactions", value: "BetterUI reactions are on: emoji 0%, animation 100%. x" }], broken = false
const api = { hook: async (k, f) => { hook = f }, instructions: { entry: { list: async () => { if (broken) throw new Error("x"); return entries } } } }
let skillTransform
await m.default.setup({ session: api, skill: { transform: async (f) => { skillTransform = f; return { dispose() {} } } } })
// skills: both packaged SKILL.md files are registered from their front matter; existing user skills win
const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "skill")
const front = (file) => {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, "utf8"))[1]
  const val = (k) => { const raw = new RegExp("^" + k + ":\\s*(.+)$", "m").exec(block)[1].trim(); return raw.startsWith('"') ? JSON.parse(raw) : raw }
  return { name: val("name"), description: val("description") }
}
{
  const added = [], editor = { list: () => [], get: () => undefined, add: (s) => added.push(s) }
  skillTransform(editor)
  ok(added.length === 2, "registers both packaged skills", added.map((s) => s.id))
  for (const id of ["betterui", "betterui-board"]) {
    const file = join(skillRoot, id, "SKILL.md"), meta = front(file), got = added.find((s) => s.id === id)
    ok(!!got && got.name === meta.name && got.description === meta.description, "skill front matter is used", id)
    ok(!!got && realpathSync(got.path) === realpathSync(file) && got.content === readFileSync(file, "utf8"), "skill path and content point at the packaged file", id)
    if (got && id === "betterui") ok(existsSync(join(dirname(got.path), "CATALOG.md")), "CATALOG.md is beside the registered skill")
  }
  const mine = { id: "betterui", name: "betterui", description: "my copy", path: "/user/skills/betterui/SKILL.md", content: "mine" }
  const kept = [], editor2 = { list: () => [mine], get: (id) => id === "betterui" ? mine : undefined, add: (s) => kept.push(s) }
  skillTransform(editor2)
  ok(kept.length === 1 && kept[0].id === "betterui-board", "an existing user skill with the same id is kept", kept.map((s) => s.id))
  ok(m.packagedSkills(new URL("file:///C:/__betterui_no_skill__/betterui-reactions/index.ts")).length === 0, "no ../skill registers nothing")
  const empty = []
  m.registerSkills({ get: () => undefined, add: (s) => empty.push(s) }, new URL("file:///C:/__betterui_no_skill__/betterui-reactions/index.ts"))
  ok(empty.length === 0, "zip layout adds no skill and does not throw")
}
{
  const tmp = mkdtempSync(join(dirname(fileURLToPath(import.meta.url)), ".zip-server-"))
  try {
    const src = join(dirname(fileURLToPath(import.meta.url)), "..", "server")
    mkdirSync(join(tmp, "server"))
    copyFileSync(join(src, "index.ts"), join(tmp, "server", "index.ts"))
    copyFileSync(join(src, "package.json"), join(tmp, "server", "package.json"))
    const zip = await import(pathToFileURL(join(tmp, "server", "index.ts")).href + "?zip=" + Date.now())
    const zadded = []; let zt
    await zip.default.setup({ session: { hook: async () => ({}) }, skill: { transform: async (f) => { zt = f; return { dispose() {} } } } })
    zt({ get: () => undefined, add: (s) => zadded.push(s) })
    ok(zadded.length === 0, "a server-only copy loads and registers nothing", zadded.map((s) => s.id))
  } finally { rmSync(tmp, { recursive: true, force: true }) }
}
const U = (t, o) => new Msg({ role: "user", content: T(t), ...o }), run = async (ms) => { const e = { sessionID: "s", messages: [new Msg({ role: "assistant", content: T("hi") }), ...ms] }; await hook(e); return e.messages.slice(1) }
const tail = (x) => x.content.length > 1 ? x.content.at(-1).text : ""
let r = await run([U("como funciona el DNS?"), new Msg({ role: "assistant", content: T("asi") }), U("jaja"), new Msg({ role: "assistant", content: T("x") }), U("jaja")])
ok(!tail(r[0]) && /feeling: block #\d+; plain: words/.test(tail(r[2])) && tail(r[4]) && r[2] instanceof Msg && !r[1].content[1], "only the short ones")
const again = await run([U("como funciona el DNS?"), new Msg({ role: "assistant", content: T("asi") }), U("jaja")]); ok(tail(again[2]) === tail(r[2]), "same outcome in later turns")
await hook({ sessionID: "s", messages: [new Msg({ role: "assistant", content: T("hi") }), ...r] }); ok(r[2].content.length === 2, "never twice")
r = await run([U("jaja", { metadata: { notification: { callbackURL: "https://x" } } })]); ok(/feeling: emoji; plain/.test(tail(r[0])), "a phone gets a plain emoji", tail(r[0]))
r = await run([new Msg({ role: "user", content: [...T("jaja"), { type: "text", text: "[MOBILE_CLIENT_NO_GENUI] x" }] })]); ok(/BetterUI reaction/.test(tail(r[0])), "beside the phone rule")
ok([true, false].every((a) => [true, false].every((b) => line(a, b, false, 999).length < 70)), "a mark is a few words"); ok(!/block/.test(line(true, true, true)), "no block on a phone")

ok(closing(T("mierda")) === "mierda", "frustration gets a line too")
{ const a = tail((await run([U("lol"), U("lol")]))[0]).match(/#(\d+)/)[1], b = tail((await run([U("lol"), U("lol")]))[1]).match(/#(\d+)/)[1]; ok(a !== b, "each message has its number", a, b) }
entries = []; r = await run([U("jaja")]); ok(!tail(r[0]), "off"); broken = true; r = await run([U("jaja")]); ok(!tail(r[0]), "a failed read changes nothing")
ok(settings("nada") === undefined && line(false, false, false).endsWith("feeling: words; plain: words"), "words")
{ const e = { sessionID: "s", messages: [U("hola")] }; entries = [{ key: "betterui-reactions", value: "emoji 100%, animation 100%" }]; broken = false; await hook(e); ok(e.messages[0].content.length === 1, "what opens a chat is answered with words"); entries = [] }
// the phone
{ const phone = { metadata: { notification: { callbackURL: "https://x" } } }, tool = new Msg({ role: "tool", content: [] }), rules = (x) => x.content.filter((p) => String(p.text).startsWith("[MOBILE_CLIENT_NO_GENUI]")).length; broken = false; entries = []
  let q = await run([U("precios?", phone), new Msg({ role: "assistant", content: T("a") }), U("y en el PC?")]); ok(rules(q[0]) === 1 && rules(q[2]) === 0 && q.length === 3, "only what came from the phone")
  q = await run([U("precios?", phone), tool]); ok(q.length === 3 && rules(q[2]) === 1 && !q[2].metadata, "a reminder after the tools"); await hook({ sessionID: "s", messages: q }); ok(rules(q[0]) === 1 && q.length === 3, "never twice", q.length)
  { api.get = async ({ sessionID }) => ({ parentID: sessionID === "kid" ? "s" : null }); api.context = async () => [{ type: "user", ...phone }]; const e = { sessionID: "kid", messages: [U("busca")] }; await hook(e); const first = tail(e.messages[0]); ok(rules(e.messages[0]) === 1, "a subagent of a phone chat"); e.messages.push(new Msg({ role: "assistant", content: T("ok") }), U("sigue")); await hook(e); ok(tail(e.messages[0]) === first && rules(e.messages[0]) === 1, "an older message in a subagent chat keeps its rule and mark"); api.context = async () => [{ type: "user" }]; await hook(e); ok(tail(e.messages[0]) === first && rules(e.messages[0]) === 1, "even if the parent moves to desktop"); } }
console.log(n + " checks, " + bad + " failed"); process.exitCode = bad ? 1 : 0
