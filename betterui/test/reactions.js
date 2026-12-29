// Reactions: off they do nothing; on, each chat is told once, with its own draw; a reply that is an emoji twice gets its
// animation and nothing else does. Run: node test/reactions.js
const later = []; globalThis.task = { spawn: (f) => f(), delay: (s, f) => later.push(f) };
const { loadPlugin, newView, tick, pluginWarns, problems } = require("./host");
const { draw, note, brief, FACES } = require("../reactions");
let n = 0, bad = 0; const ok = (c, ...w) => { n++; if (!c) { bad++; console.log("FAIL", ...w); } };
const flush = async () => { while (later.length) later.shift()(); await tick(); await tick(); };
const all = (node, name, out = []) => { if (Array.isArray(node)) node.forEach((x) => all(x, name, out)); else if (node && node.__node) { if (node.__node === name) out.push(node.args[0]); all(node.args, name, out); } return out; };

for (const p of [0, 10, 40, 100]) for (const s of ["a", "b"]) { const d = draw(s, p); ok(d.length === p / 5 && new Set(d).size === d.length && d.every((x) => x >= 1 && x <= 20), "draw", p, d); }
ok(String(draw("a", 40)) === String(draw("a", 40)) && String(draw("a", 40)) !== String(draw("b", 40)), "same chat same draw, other chat another");
const hits = Array(21).fill(0); for (let i = 0; i < 4000; i++) for (const x of draw("ses_" + i, 10)) hits[x]++;
ok(Math.min(...hits.slice(1)) > 300 && Math.max(...hits) < 500, "every turn is as likely", hits);
const lists = (x) => [/feeling in it: (.*)\./.exec(x)[1].split(", "), /plain acknowledgement: (.*)\./.exec(x)[1].split(", ")];
for (const [e, g] of [[0, 0], [10, 40], [100, 100]]) { const [gl, el] = lists(note("a", e, g)); ok(gl.length === 20 && el.length === 20 && gl.filter((w) => w === "animated").length === g / 5 && el.filter((w) => w === "animated").length === e / 5, "lists", e, g); }
ok(note("a", 10, 40).length < 2900, "short note", note("a", 10, 40).length);

ok(!/jaja|lol|joke|celebrat/i.test(note("a", 10, 40)) && /You decide/.test(note("a", 10, 40)), "no list of situations: the model judges");

(async () => {
  const rows = { json: { data: [] }, status: "ready", generation: 0 };
  const h = loadPlugin({ resource: () => rows });
  const slot = (id) => h.reg.slots.find((s) => s.id === id);
  const reply = (text, more) => { rows.generation++; h.host.session.messagesVersion++; rows.json = { data: [{ id: "m" + rows.generation, type: "assistant", content: [{ type: "text", text }] }, { id: "u" + rows.generation, type: "user", text: "x" }] };
    return slot("betterui-footer").render(newView(), Object.assign({ sessionId: "s", messageId: "m" + rows.generation, completed: true }, more)); };
  const face = (e, words, more) => h.reg.blocks.find((b) => b.languages.includes("reaction")).render(newView(), Object.assign({ code: e + "\n" + (words || "x"), language: "reaction", sessionId: "s" }, more));
  const gif = (node) => all(node, "image").map((p) => p.src).join();
  ok(reply("😂😂") === null, "off draws nothing");
  const page = () => h.reg.pages[0].render(newView());
  const tab = (id) => all(page(), "button").find((p) => p.key === "betterui.tab." + id).onPress();
  tab("reactions");
  ok(all(page(), "switch").length === 1 && all(page(), "switch")[0].key === "betterui.react.on", "with reactions off the tab offers nothing else, memes included");
  ok(all(page(), "slider").length === 0, "off shows no sliders");
  const sw = () => all(page(), "switch").find((p) => p.key === "betterui.react.on");
  ok(sw() && sw().checked === false, "off by default");
  sw().onChange({ checked: true }); await flush();
  ok(h.named.reactions === true && all(page(), "slider").length === 2, "on shows both sliders");
  ok(/emoji\/1f602\.webp/.test(gif(face("😂"))) && all(face("😂"), "image").length === 1, "one animation"); ok(/1f525/.test(gif(face("🔥 ", "wow\r\n"))), "spaces");
  ok(/1f44d/.test(gif(face("👍"))) && /1f64c/.test(gif(face("🙌"))), "closings are animated too");
  ok(/1f624/.test(gif(face("😤"))) && /2764/.test(gif(face("❤"))) && /2764/.test(gif(face("❤️"))), "anger and love too");
  ok(face("hola") === null && face("") === null, "anything else stays as code"); ok(all(face("😂", "", { streaming: true }), "image").length === 0, "waits while it is written");
  for (const x of ["😂", "😂😂", "👌", "Listo 🔥🔥"]) ok(reply(x) === null, "the model's own emojis are left alone", x);
  const sl = (k) => all(page(), "slider").find((p) => p.key === "betterui.react." + k + ".s");
  for (const v of [15, 20, 25]) sl("emoji").onChange({ numberValue: v });
  ok(h.named.reactEmoji === 25 && sl("gif").value === 40, "sliders", h.named.reactEmoji);
  await flush(); ok(!pluginWarns.length && !problems.length, pluginWarns, problems);

  // the pictures come with the plugin
  { const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), files = fs.readdirSync(path.join(root, "emoji")).filter((f) => f.endsWith(".webp")); let sum = 0;
    ok(FACES.length === 12 && files.length === 12, "twelve, and no file left over", FACES.length, files.length);
    for (const f of FACES) { const src = gif(face(f)), b = fs.existsSync(path.join(root, src)) ? fs.readFileSync(path.join(root, src)) : Buffer.alloc(0); sum += b.length; ok(/^emoji\/[0-9a-f_]+\.webp$/.test(src) && b.toString("latin1", 8, 12) === "WEBP" && b.subarray(0, 64).includes("ANIM") && b.length < 250000, "its own animated file", f, src, b.length); }
    ok(sum < 1600000, "light", sum);
    for (const f of ["🤣", "🥳", "💀", "👌"]) { const t = face(f); ok(!gif(t) && JSON.stringify(t).includes(f), "one from an older chat stands still", f); }
    ok(!/gstatic/.test(fs.readFileSync(path.join(root, "reactions.js"), "utf8")), "nothing from Google"); }
  // a drawing: saved from its reply, listed, opened
  const drawing = "title DNS: de nombre a IP\ncard a: A";
  const bridge = (() => { const f = []; return { Fire: (...a) => f.forEach((g) => g(...a)), Connect: (g) => { f.push(g); return { Disconnect() {} }; } }; })();
  const h2 = loadPlugin({ resource: () => rows, embeds: { Available: () => true, CreateAsync: async () => "e", PostMessage() {}, Close() {}, Message: bridge } });
  const text = "x\n<!--pizarra\n" + drawing + "\n-->";
  const foot = () => { rows.generation++; rows.json = { data: [{ id: "d1", type: "assistant", content: [{ type: "text", text }] }, { id: "u", type: "user", text: "x" }] }; return h2.reg.slots.find((x) => x.id === "betterui-footer").render(newView(), { sessionId: "s", messageId: "d1", completed: true }); };
  ok(!all(foot(), "button").some((p) => /\.s$/.test(p.key)), "no save button under the reply");
  h2.named.board = false; h2.reg.commands.find((c) => c.id === "board").run(); await flush();
  const slot2 = h2.reg.slots.find((x) => x.id === "betterui-board"), see = async () => { foot(); slot2.render(null, { sessionId: "s" }); await flush(); };
  await see(); bridge.Fire("e", { type: "ready", n: 1 }); await see(); bridge.Fire("e", { type: "save" }); await see();
  const it = h2.named.saved && h2.named.saved.items[0];
  ok(it && it.kind === "Board" && it.title === "DNS: de nombre a IP" && it.code === drawing, "drawing saved", it);
  const panel = () => h2.reg.panels[0].render(newView(), { sessionId: "other" });
  const open = all(panel(), "button").find((p) => /saved\.open/.test(p.key)); open.onPress(); await flush();
  ok(h2.named.board === true && !h2.openedDialogs.length, "opens on the board, not as a card");
  all(panel(), "iconButton").find((p) => /saved\.copy/.test(p.key)).onPress(); await tick(); ok(h2.copies.concat(h2.clipboardCopies).join().startsWith("<!--pizarra\ntitle DNS"), "copied as a drawing", h2.copies);
  await see(); bridge.Fire("e", { type: "save" }); ok(h2.named.saved.items.length === 0, "removed from saved");

  // telling the chat, on its own
  const box = (v) => ({ Get: () => v, Set: (x) => { v = x; } }), sig = () => { let v = 0, f = []; return { Version: () => v, Fire: (e) => { v++; f.forEach((g) => g(e)); }, Connect: (g) => f.push(g) }; };
  const born = sig(), s = []; let slotR, fail = false, plugins = [], ready = false;
  const srv = { EncodeUri: (x) => x, OnEvent: () => born, RequestAsync: async (m, u, b) => { if (u === "/api/plugin") return { ok: true, json: { data: plugins } }; s.push([m, u.split("/")[4], b && b.value]); return { ok: !fail, status: 500 }; } };
  const told = box([]), on = box(false), em = box(10), gi = box(40);
  const r = require("../reactions").mount({ GetService: (k) => (k === "Server" ? srv : k === "Sessions" ? { Get: (id) => ({ parentID: id === "kid" ? "a" : null }) } : null), CreateSignal: sig, AddSlot: (x) => { slotR = x; } }, { t: (k) => k, warn() {}, motion: () => true, say() {}, memes: { pick: () => null, version: () => "", ready: () => ready }, later: (_, f) => { later.push(f); return true; }, on, emoji: em, gif: gi, told });
  const look = async (id) => { slotR.render(null, { sessionId: id }); await tick(); };
  await look("a"); born.Fire({ data: { sessionID: "z" } }); await tick(); ok(!s.length, "off tells nobody");
  r.turn(true); await look("a"); ok(!s.length, "waits for the setting to settle"); await flush(); await look("a"); await look("a");
  ok(s.length === 1 && s[0][0] === "PUT" && s[0][2] === note("a", 10, 40), "told once", s.length);
  await look("kid"); ok(s.length === 1, "not a subagent");
  born.Fire({ data: { sessionID: "b", info: { id: "b" } } }); await tick(); ok(s.length === 2 && s[1][1] === "b", "new chat");
  const slider = r.emojiRow().args[1][0].args[0]; for (const v of [20, 30, 50]) { slider.onChange({ numberValue: v }); await look("a"); } await flush(); await look("a");
  ok(s.length === 3 && s[2][2] === note("a", 50, 40), "a drag tells once", s.length);
  r.turn(false); await flush(); await look("a"); await look("a"); await look("never"); ok(s.length === 4 && s[3][0] === "DELETE" && String(told.Get()) === "b", "off takes it back", s.length, told.Get());
  fail = true; r.turn(true); await flush(); for (let i = 0; i < 9; i++) await look("a"); ok(s.length === 5, "after a failure it waits", s.length); await flush(); await look("a"); await look("a"); ok(s.length === 6, "and tries again later", s.length); later.length = 0;
  // with the server's half a chat gets one line, and only that
  plugins = [{ id: "betterui-reactions" }]; fail = false; s.length = 0;
  const on2 = box(true), r2 = require("../reactions").mount({ GetService: (k) => (k === "Server" ? srv : null), CreateSignal: sig, AddSlot: (x) => { slotR = x; } }, { t: (k) => k, warn() {}, motion: () => true, say() {}, memes: { pick: () => null, version: () => "", ready: () => ready }, later: (_, f) => { later.push(f); return true; }, on: on2, emoji: box(10), gif: box(40), told: box([]) });
  await look("q"); await tick(); await look("q"); await look("q");
  ok(s.length === 1 && s[0][2] === brief(10, 40) && s[0][2].length < 1700 && /emoji 10%, animation 40%/.test(s[0][2]), "the rules, once, with the server's half", s);
  ok(!/meme/.test(brief(10, 40)), "no memes, no word of them"); ready = undefined; await look("m"); ok(s.length === 1, "waits for the key", s.length);
  ready = true; await look("m"); ok(s.length === 2 && /GIPHY/.test(s[1][2]) && s[1][2].includes("```meme"), "memes are offered", s.length);
  // a server half not found on the first try is asked again, not ruled out
  { let first = true; const s2 = []; const srv2 = { EncodeUri: (x) => x, OnEvent: () => sig(), RequestAsync: async (m, u, b) => { if (u === "/api/plugin") { if (first) { first = false; throw new Error("warming up"); } return { ok: true, json: { data: [{ id: "betterui-reactions" }] } }; } s2.push([m, u.split("/")[4], b && b.value]); return { ok: true }; } };
    later.length = 0; const r3 = require("../reactions").mount({ GetService: (k) => (k === "Server" ? srv2 : null), CreateSignal: sig, AddSlot: (x) => { slotR = x; } }, { t: (k) => k, warn() {}, motion: () => true, say() {}, memes: { pick: () => null, version: () => "", ready: () => false }, later: (_, f) => { later.push(f); return true; }, on: box(true), emoji: box(10), gif: box(40), told: box([]) });
    await look("c"); await look("c"); ok(s2.length === 0, "a failed check is not final");
    await flush(); await look("c"); await look("c"); ok(s2.length === 1 && s2[0][2] === brief(10, 40), "and the server is asked again", s2.length); }
  console.log(n + " checks, " + bad + " failed"); process.exit(bad ? 1 : 0);
})();
