// Regression tests for BetterUI 0.8: one per bug or security fix, against the real init.js (fake host).
// Run: node test/regression.js
const { loadPlugin, newView, tick } = require("./host");
const L = require("../lang");
let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log("FAIL " + name + (extra ? "  → " + extra : "")); } };
const test = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name, "threw: " + e.message); } };

function* walk(n) { if (!n || typeof n !== "object") return; if (Array.isArray(n)) { for (const x of n) yield* walk(x); return; } if (n.__node) { yield n; for (const a of n.args) yield* walk(a); } }
const propsOf = (n) => Object.assign({}, ...n.args.filter((a) => a && typeof a === "object" && !Array.isArray(a) && !a.__node));
const textOf = (n) => { const out = []; for (const x of walk(n)) { const p = propsOf(x); for (const a of x.args) if (typeof a === "string") out.push(a); for (const k of ["label", "text", "title"]) if (typeof p[k] === "string") out.push(p[k]); } return out.join(" "); };
const has = (tree, s) => textOf(tree).includes(s);
const fieldsOf = (tree) => [...walk(tree)].filter((n) => n.__node === "field").map((n) => propsOf(n).editor);
function button(tree, label) {
  const hits = [...walk(tree)].map((n) => ({ p: propsOf(n), text: textOf(n) })).filter((x) => typeof x.p.onPress === "function" && x.text.includes(label));
  const exact = hits.filter((x) => x.text.split(" ").includes(label) && x.p.text === label);
  return (exact.length ? exact : hits).pop() || null;
}
async function press(tree, label) { const b = button(tree, label); if (!b) return false; b.p.onPress({}); await tick(); await tick(); return true; }
const block = (s, code, sid, view) => s.reg.blocks[0].render(view || null, { code, language: "gptui", sessionId: sid || "s1", streaming: false });
const stream = (s, code, sid) => s.reg.blocks[0].render(null, { code, language: "gptui", sessionId: sid || "s1", streaming: true });
const footer = (s, id, view, more) => s.reg.slots.find((x) => x.id === "betterui-footer").render(view || null, Object.assign({ sessionId: "s1", messageId: id, steps: 1, completed: true }, more));
const LOGIN = 'root = Card("Login", [i, a])\n$pw = ""\ni = Input("Pass", $pw, "", {type: "password"})\na = Button("Go", reply("login " + $pw))';
// A server list, newest first, as the host splits it.
const reply = (id, code) => ({ id, type: "assistant", content: [{ type: "text", text: code ? "Hi\n<!--betterui\n" + code + "\n-->" : "Just text" }] });
const user = (id) => ({ id, type: "user", text: "hello" });
const items = (list) => list.map((m) => ({ id: m.id, kind: m.type, text: JSON.stringify(m) }));

(async () => {
  await test("B1", async () => {
    const s = loadPlugin();
    fieldsOf(block(s, LOGIN))[0].SetText("hunter2");
    await press(block(s, LOGIN), "Go");
    ok(s.prompts[0] === "login hunter2", "B1: the answer is sent whole", JSON.stringify(s.prompts));
    ok(!JSON.stringify([s.store, s.named]).includes("hunter2"), "B1: a password in an answer is not saved", JSON.stringify(s.store));
    ok(!has(block(s, LOGIN), "hunter2"), "B1: nor shown in the card's answer");
    const again = loadPlugin({ store: s.store });
    ok(has(block(again, LOGIN), "Change"), "B1: the card is still answered after a restart");
  });
  await test("B1 old records", async () => {
    const s = loadPlugin();
    block(s, LOGIN); await press(block(s, LOGIN), "Go");
    const id = Object.keys(s.store.s1)[0];
    s.store.s1[id].answered = { text: "login hunter2", choice: "Go", undo: true, mode: "once" };
    const old = loadPlugin({ store: s.store });
    const tree = block(old, LOGIN); await tick();
    ok(!JSON.stringify([old.store, old.named]).includes("hunter2"), "B1: an answer saved by an older version is cleaned", JSON.stringify(old.store));
    ok(has(tree, "Change") && !has(tree, "hunter2"), "B1: and its card stays answered");
  });
  await test("B2", async () => {
    const s = loadPlugin(); const code = 'root = Card("D", [a])\n$n = 1\na = Actions([Button("Deploy", reply("deploy now")), Button("Clear", reset()), Button("More", set($n, 2))])';
    await press(block(s, code), "Pin");
    const dlg = s.reg.dialogs.find((d) => d.id === "expand"); const props = { data: { savedId: s.named.saved.items[0].id } };
    await press(dlg.render(null, props), "Clear"); await press(dlg.render(null, props), "Deploy"); await press(dlg.render(null, props), "More");
    ok(s.prompts.length === 0, "B2: a saved card sends nothing, not even after Clear", JSON.stringify(s.prompts));
    const clear = button(dlg.render(null, props), "Clear"); ok(!clear || clear.p.disabled === true, "B2: Clear is disabled in a saved card");
    const imp = s.reg.dialogs.find((d) => d.id === "import");
    fieldsOf(imp.render(null, { data: { sessionId: "s1" } }))[0].SetText(code);
    await press(imp.render(null, {}), "Clear"); await press(imp.render(null, {}), "Deploy");
    ok(s.prompts.length === 0, "B2: nor does an import preview", JSON.stringify(s.prompts));
  });
  await test("B3", async () => {
    const s = loadPlugin();
    const a = 'root = Card("A", [i], {id: "v"})\n$name = ""\ni = Input("Name", $name)', b = 'root = Card("B", [i, t], {id: "v"})\n$email = ""\ni = Input("Email", $email)\nt = Text("e=" + $email)';
    fieldsOf(block(s, a))[0].SetText("Ana");
    const ed = fieldsOf(block(s, b))[0];
    ok(ed.Text() === "", "B3: a field of another variable starts with its own value", ed.Text());
    ed.SetText("x@y.z");
    ok(has(block(s, b), "e=x@y.z"), "B3: and writes to its own variable");
    ok(fieldsOf(block(s, a))[0].Text() === "Ana", "B3: the first field keeps its text");
  });
  await test("B4", async () => {
    const s = loadPlugin(); const code = 'root = Card("P", [Text("x")])';
    await press(block(s, code), "Pin"); block(s, code);
    const n = s.calls.savedGets; for (let i = 0; i < 20; i++) block(s, code);
    ok(s.calls.savedGets === n, "B4: drawing a card does not read the saved cards again", String(s.calls.savedGets - n));
    ok(!!button(block(s, code), "Unpin"), "B4: the pin shows as pinned");
    await press(block(s, code), "Unpin"); ok(!button(block(s, code), "Unpin") && s.named.saved.items.length === 0, "B4: and as unpinned");
  });
  await test("B5", async () => {
    const s = loadPlugin({ app: true });
    const a = 'root = Card("A", [i, t])\n$q = ""\ni = Input("Q", $q)\nt = Text("q=" + $q + " @" + @all)\n@all = 0', b = 'root = Card("B", [LineChart(["a", "b"], [Series("x", [1, 2])]), Image("https://e.com/a.png")])';
    const va = newView(), vb = newView();
    const drawA = () => block(s, a, "s1", va), drawB = () => block(s, b, "s1", vb);
    drawA(); drawA(); drawB();
    ok(vb.builds === 1, "B5: a card is built once", String(vb.builds));
    drawB(); ok(vb.builds === 1, "B5: and not again while nothing changes", String(vb.builds));
    fieldsOf(drawA())[0].SetText("hey");
    ok(has(drawA(), "q=hey"), "B5: typing shows in its card"); drawB();
    ok(vb.builds === 1, "B5: and leaves the others alone", String(vb.builds));
    const moves = (name, change) => { const n = vb.builds; change(); drawB(); ok(vb.builds === n + 1, "B5: a card follows " + name, String(vb.builds - n)); drawB(); ok(vb.builds === n + 1, "B5: once, " + name); };
    moves("the theme", () => s.themeChanged.Fire());
    moves("the language", () => { s.host.locale = "es"; });
    moves("the chosen style", () => { const tile = [...walk(s.reg.pages[0].render(null, {}))].find((n) => propsOf(n).key === "betterui.tile.nordic-frost"); propsOf(tile).onPress(); });
    moves("an image that fails", () => { s.host.images["https://e.com/a.png"] = "failed"; });
    const n = vb.builds; await press(drawB(), "Pin"); ok(!!button(drawB(), "Unpin") && vb.builds === n + 1, "B5: a card follows its pin");
    block(s, 'root = Card("C", [Button("Up", set(@all, 7))])'); await press(block(s, 'root = Card("C", [Button("Up", set(@all, 7))])'), "Up");
    ok(has(drawA(), "@7"), "B5: a card follows @state set by another", textOf(drawA()));
    s.submit({ sessionId: "s1" }); ok(has(drawA(), "Closed"), "B5: a card follows being closed");
  });
  await test("B5 images", async () => {
    const s = loadPlugin(); const view = newView(); const first = 'root = Card("F", [LineChart(["a", "b"], [Series("x", [1, 2])])])';
    block(s, first, "s1", view);
    for (let i = 0; i < 260; i++) block(s, 'root = Card("N' + i + '", [LineChart(["a", "b"], [Series("x", [1, ' + (i + 3) + '])])])');
    ok(s.calls.released.length > 0, "B5: charts out of use are freed");
    const ids = [...walk(block(s, first, "s1", view))].map((n) => propsOf(n).image).filter(Boolean);
    ok(ids.length === 1 && !s.calls.released.includes(ids[0]), "B5: a kept card never draws a freed image", ids.join());
  });
  await test("B6", async () => {
    const code = 'root = Card("Far", [Text("far away")])';
    const list = []; for (let i = 0; i < 150; i++) list.push(reply("m" + i)); list.push(reply("start", code)); list.push(user("u0"));
    const reads = [];
    const resource = (url, version, split) => {
      reads.push(url + "#" + version); const q = new URL("http://x" + url).searchParams; const at = Number(q.get("cursor") || 0), page = list.slice(at, at + Number(q.get("limit")));
      const cursor = at + page.length < list.length ? { next: String(at + page.length) } : {};
      return split === true ? { status: "ready", generation: 1, items: items(page), json: { cursor } } : { status: "ready", generation: 1, json: { data: page, cursor } };
    };
    const s = loadPlugin({ resource });
    ok(has(footer(s, "start"), "far away"), "B6: a turn longer than one page still finds its card");
    const n = reads.length; for (let i = 0; i < 10; i++) footer(s, "start");
    ok(reads.length === n, "B6: a finished turn reads nothing again", String(reads.length - n));
  });
  await test("B6 errors", async () => {
    const list = [reply("a1", 'root = Card("Kept", [Text("still here")])'), user("u1")]; let res = { status: "ready", generation: 1, items: items(list), json: {} };
    const s = loadPlugin({ resource: () => res }); s.host.session.busy = true;
    ok(has(footer(s, "a1"), "still here"), "B6: the card shows");
    res = { status: "error", generation: 1, error: "down" };
    ok(has(footer(s, "a1"), "still here"), "B6: a failed read does not take the card away");
  });
  await test("B6 half-read", async () => {
    let list = [reply("a1"), user("u1")], gen = 1;
    const s = loadPlugin({ resource: () => ({ status: "ready", generation: gen, items: items(list), json: {} }) });
    footer(s, "a1", null, { completed: false });
    list = [user("u2"), reply("a1"), user("u1")]; gen++; footer(s, "a1", null, { completed: false });
    list = [user("u2"), reply("a1", 'root = Card("Late", [Text("came last")])'), user("u1")]; gen++;
    ok(has(footer(s, "a1"), "came last"), "B6: a turn still running when the next prompt is queued keeps being read");
  });
  await test("B6 notice", async () => {
    // Told its instructions in the middle of a turn: the host still draws one footer, on the turn's first message.
    const card = (t) => 'root = Card("' + t + '", [Text("' + t + ' here")])', notice = (id) => ({ id, type: "system", content: [{ type: "text", text: "Instructions updated" }] });
    const load = (list) => loadPlugin({ resource: () => ({ status: "ready", generation: 1, items: items(list), json: {} }) });
    let s = load([reply("a2", card("Second")), notice("n1"), reply("a1"), user("u1")]);
    ok(has(footer(s, "a1", null, { steps: 2 }), "Second here"), "B6: a notice inside a turn does not hide its card");
    s = load([reply("a2", card("Second")), notice("n1"), reply("a1", card("First")), user("u1")]);
    const one = footer(s, "a1"), two = footer(s, "a2");
    ok(has(one, "First here") && !has(one, "Second here") && has(two, "Second here"), "B6: a notice that starts a turn of its own still does");
    s = load([reply("a3", card("Third")), user("u2"), reply("a2"), notice("n1"), reply("a1"), user("u1")]);
    ok(!has(footer(s, "a1", null, { steps: 9 }), "Third here"), "B6: and the user's next message always ends the turn");
  });
  await test("B7", async () => {
    const s = loadPlugin(); const code = 'root = Card("S", [Button("Hide", set($e, false)), $e ? Input("Mail", $m, "", {required: true}) : null, Submit("Send it", reply("done"))])\n$e = true\n$m = ""';
    const send = () => [...walk(block(s, code))].filter((n) => n.__node === "button" || n.__node === "frame" || n.__node === "row" || n.__node === "box").filter((n) => has(n, "Send it")).map(propsOf).filter((p) => p.disabled !== undefined || p.onPress).pop() || {}; send();
    ok(send().disabled === true, "B7: Submit waits for a required field");
    await press(block(s, code), "Hide");
    ok(!send().disabled, "B7: and stops waiting for one that is gone"); send().onPress({}); await tick();
    ok(s.prompts[0] === "done", "B7: and sends", JSON.stringify(s.prompts));
  });
  await test("B8", async () => {
    const s = loadPlugin(); const code = 'root = Card("N", [i, Button("Zz", set($n, "zz")), Button("Back", reset())])\n$n = "Ana"\ni = Input("Name", $n)';
    const ed = fieldsOf(block(s, code))[0]; await press(block(s, code), "Zz");
    ok(ed.Text() === "zz", "B8: a field follows set()", ed.Text());
    await press(block(s, code), "Back"); ok(ed.Text() === "Ana", "B8: reset() brings the initial value back", ed.Text());
    ed.SetText("Eva"); s.reg.actions[0].run({ code, language: "gptui", sessionId: "s1" });
    ok(ed.Text() === "Ana" && fieldsOf(block(s, code))[0].Text() === "Ana", "B8: so does the block's Reset action", ed.Text());
  });
  await test("B9", async () => {
    const s = loadPlugin(); block(s, LOGIN); fieldsOf(block(s, LOGIN))[0].SetText("hunter2");
    const code = 'root = Card("Long", [i])\n$x = ""\ni = Input("Field", $x)\nt = Text("' + "word ".repeat(60) + '")';
    for (let i = 5; i < code.length; i++) stream(s, code.slice(0, i));
    ok(fieldsOf(block(s, LOGIN))[0].Text() === "hunter2", "B9: a long stream does not push another card out");
    fieldsOf(stream(s, code.slice(0, -1)))[0].SetText("typed early");
    ok(fieldsOf(block(s, code))[0].Text() === "typed early", "B9: what was typed while it streamed stays");
  });
  await test("B10", async () => {
    const delays = []; let res = null; globalThis.task = { delay: (n, fn) => { delays.push(fn); } };
    try {
      const s = loadPlugin({ resource: () => res }); const n = delays.length;
      for (res of [{ status: "loading" }, { status: "error" }, { status: "ready", generation: 1, items: [], json: {} }]) for (let i = 0; i < 5; i++) footer(s, "a1");
      ok(delays.length === n, "B10: drawing a footer starts no timers", String(delays.length - n));
    } finally { delete globalThis.task; }
  });
  await test("B12", async () => {
    let code = 'a0 = ["x", "y"]\n'; for (let i = 1; i <= 24; i++) code += `a${i} = [a${i - 1}, a${i - 1}]\n`;
    const s = loadPlugin(); const t0 = Date.now(); const tree = block(s, code + 'root = Card("Big", [Text(join(a24)), Text("the rest")])');
    ok(Date.now() - t0 < 500, "B12: a value that doubles on every line is cut short", Date.now() - t0 + " ms"); ok(has(tree, "the rest"), "B12: the rest of the card still shows");
    ok(s.calls.warns.some((w) => w.includes("too large")), "B12: and it is logged");
    let inline = 'b0 = "' + "z".repeat(1000) + '"\n'; for (let i = 1; i <= 7; i++) inline += `b${i} = b${i - 1} + b${i - 1}\n`;
    const list = "[" + "b7,".repeat(2999) + "b7]", block2 = { vars: {}, initials: {} };
    const out = L.evaluateProgram(L.parseProgram(inline + "j = join(" + list + ")\nk = " + list + ' + ""'), block2);
    ok(out.over && !out.env.j && !out.env.k, "B12: nor can one line join a huge text");
    const deep = "x = " + "(".repeat(20000) + "1" + ")".repeat(20000); let threw = false; try { L.parseProgram(deep); } catch (e) { threw = true; } ok(!threw, "B12: deep nesting does not overflow the stack");
  });
  await test("B13", async () => {
    const s = loadPlugin();
    const v = (src, opts) => [...walk(block(s, 'root = Card("V", [Text("t"), Video(' + JSON.stringify(src) + ', "T"' + (opts || "") + ")])"))].find((n) => n.__node === "video");
    const blocked = ["/api/session", "/API/session", " /api/session ", "/api", "\\api\\session", "/./api/session", "/%61pi/session", "/api%2fsession", "/x/../api/session", "/%2e/api/session", "/api /session", "/api./session",
      "file:///c:/v.mp4", "FILE:/v.mp4", "javascript:alert(1)", "data:video/mp4;base64,AAAA", "//server/share/v.mp4", "\\\\server\\share\\v.mp4", "..\\v.mp4", "../v.mp4", "clips/../../v.mp4", "C:\\workspace\\..\\v.mp4", "\\\\?\\C:\\v.mp4"];
    for (const bad of blocked) ok(!v(bad), "B13: video refuses " + bad);
    for (const good of ["https://e.com/v.mp4", "HTTP://e.com/v.mp4", "clips/intro.mp4", "clips\\intro.mp4", "C:\\workspace\\clip.mp4", "C:/workspace/clip.mp4", "/workspace/clip.mp4"])
      ok(propsOf(v(good) || { args: [] }).src === good.trim(), "B13: video keeps " + good, JSON.stringify(v(good) && propsOf(v(good)).src));
    const p = (poster) => propsOf(v("https://e.com/v.mp4", ', {poster: ' + JSON.stringify(poster) + "}") || { args: [] });
    for (const bad of ["/api/session", "/API/session", " /api/session ", "\\api\\session", "/./api/session", "/%61pi/session", "file:///c:/p.png", "javascript:alert(1)", "data:text/html,x", "//server/share/p.png", "\\\\server\\share\\p.png", "..\\p.png", "a/../../p.png", "C:\\workspace\\p.png"])
      ok(!p(bad).poster, "B13: poster refuses " + bad);
    for (const good of ["https://e.com/p.png", "data:image/png;base64,AAAA", "assets/poster.png", "assets\\poster.png", "./poster.png"])
      ok(p(good).poster === good, "B13: poster keeps " + good, p(good).poster);
  });
  await test("B13 custom video controls", async () => {
    const state = { status: "ready", playing: true, muted: false, loop: true, volume: 1, time: 1, duration: 2, width: 1920, height: 1080 };
    const calls = [];
    const video = {
      Open: (src, o) => { calls.push(["open", src, o]); return 7; },
      State: (id) => state,
      Play: (id) => { calls.push(["play", id]); state.playing = true; },
      Pause: (id) => { calls.push(["pause", id]); state.playing = false; },
      Seek: (id, s) => { calls.push(["seek", id, s]); state.time = s; },
      SetMuted: (id, m) => { calls.push(["muted", id, m]); state.muted = m; },
      Release: (id) => { calls.push(["release", id]); },
    };
    const s = loadPlugin({ video });
    const code = 'root = Card("V", [V2])' + '\nV2 = Video("https://e.com/v.mp4", "Demo", {poster: "https://e.com/p.png", muted: false})';
    const tree = block(s, code);
    const nodes = [...walk(tree)];
    const v = nodes.find((n) => n.__node === "video");
    ok(v && propsOf(v).video === 7 && propsOf(v).controls === false, "B13: controlled video uses the handle and no native controls", JSON.stringify(v && propsOf(v)));
    ok(calls.some((c) => c[0] === "open" && c[2].muted === false && c[2].playing === true && c[2].loop === true), "B13: open gets the initial options", JSON.stringify(calls));
    ok(has(tree, "0:01") && has(tree, "0:02"), "B13: time reads from Video.State");
    await press(tree, "pause"); ok(calls.some((c) => c[0] === "pause" && c[1] === 7), "B13: Pause controls the handle");
    const tree2 = block(s, code); ok(has(tree2, "play") && !has(tree2, "pause"), "B13: state changes redraw the button");
    await press(tree2, "mute"); ok(calls.some((c) => c[0] === "muted" && c[2] === true), "B13: Mute toggles the handle");
    const stage = [...walk(tree2)].map(propsOf).find((p) => typeof p.onHover === "function" && /\.frame$/.test(p.key || ""));
    ok(!!stage && stage.hoverGroup === true, "B13: the picture follows the pointer");
    const waits = []; const savedTask = global.task;
    global.task = { spawn: (f) => { f(); }, wait: (s) => new Promise((go) => waits.push(go)), delay: () => { } };
    state.playing = true;
    stage.onHover({ entered: true }); await tick(); ok(waits.length === 1, "B13: the bar ticks under the pointer", String(waits.length));
    waits.pop()(); await tick(); await tick(); ok(waits.length === 1, "B13: and keeps ticking while it plays", String(waits.length));
    stage.onHover({ entered: false }); waits.pop()(); await tick(); await tick(); ok(waits.length === 0, "B13: it stops when the pointer leaves", String(waits.length));
    global.task = savedTask;
    const seek = [...walk(tree2)].find((n) => propsOf(n).onDrag && propsOf(n).label === "seek");
    ok(!!seek, "B13: the seek bar is draggable");
    if (seek) propsOf(seek).onDrag({ fx: 0.25 });
    ok(calls.some((c) => c[0] === "seek" && c[1] === 7 && Math.abs(c[2] - 0.5) < 1e-9), "B13: dragging seeks by fraction", JSON.stringify(calls));
  });
  await test("B13 VideoFailed", async () => {
    const s = loadPlugin(); const view = newView();
    const code = 'root = Card("V", [Video("https://e.com/v.mp4", "T")])';
    const draw = () => block(s, code, "s1", view);
    draw(); draw(); const n = view.builds;
    ok(n === 1, "B13: a video card builds once", String(n));
    s.host.videoFailed["https://e.com/v.mp4"] = true; draw();
    ok(view.builds === n + 1, "B13: a video that fails redraws its card", String(view.builds - n));
  });
  await test("streaming restores saved state", async () => {
    const code = 'root = Card("N", [i, t])\n$n = "Ana"\ni = Input("Name", $n)\nt = Text("n=" + $n)';
    const s = loadPlugin(); fieldsOf(block(s, code))[0].SetText("Eva");
    const again = loadPlugin({ store: s.store });
    for (let i = 5; i < code.length; i++) stream(again, code.slice(0, i));
    const tree = block(again, code);
    ok(fieldsOf(tree)[0].Text() === "Eva" && has(tree, "n=Eva"), "streaming: a finished fence restores what was saved", textOf(tree));
    const third = loadPlugin({ store: s.store });
    for (let i = 5; i < code.length; i++) stream(third, code.slice(0, i));
    fieldsOf(stream(third, code.slice(0, code.length - 1)))[0].SetText("Zoe");
    const finalTree = block(third, code);
    ok(fieldsOf(finalTree)[0].Text() === "Zoe" && has(finalTree, "n=Zoe"), "streaming: what was typed while it streamed wins over saved text", textOf(finalTree));
  });
  await test("B14", async () => {
    const s = loadPlugin(); const widths = (pairs) => [...walk(block(s, 'root = Card("L", [BarList(' + pairs + ")])"))].map(propsOf).filter((p) => /\.b\d+\.f$/.test(p.key || "")).map((p) => p.grow);
    const small = widths('[["a", 0.5], ["b", 0.25]]'), big = widths('[["a", 50], ["b", 25]]');
    ok(small.length > 0 && small.join() === big.join(), "B14: bars of values below 1 fill the row like any other", small.join() + " vs " + big.join());
  });
  await test("B15", async () => {
    const s = loadPlugin(); await press(block(s, 'root = Card("P", [Text("x")])'), "Pin"); const panel = s.reg.panels[0];
    const line = () => [...walk(panel.render(null, {}))].map(propsOf).find((p) => String(p.key).startsWith("betterui.saved.row.")).border;
    const before = line(); block(s, 'root = Card("T", [Text("x")], {theme: "neon-eva"})');
    ok(line() === before, "B15: the saved panel keeps the chosen style's colors", before + " → " + line());
  });
  await test("same program twice", async () => {
    const code = 'root = Card("Twin", [Text("x")])'; const list = [reply("a2", code), reply("a1", code), user("u1")];
    const s = loadPlugin({ resource: () => ({ status: "ready", generation: 1, items: items(list), json: { data: list } }) });
    const keys = [...walk(footer(s, "a1", null, { steps: 2 }))].map((n) => propsOf(n).key).filter((k) => String(k).startsWith("betterui.f."));
    ok(keys.length === 2 && new Set(keys).size === 2, "the same program twice in a reply has two keys", keys.join());
  });
  await test("closed after a restart", async () => {
    const s = loadPlugin(); const code = 'root = Card("Old", [Choice(["Yes", "No"])])'; block(s, code); s.submit({ sessionId: "s1" });
    const again = loadPlugin({ store: s.store }); ok(has(block(again, code), "Closed"), "a closed card stays closed after a restart");
    await press(block(again, code), "Yes"); ok(again.prompts.length === 0, "and sends nothing");
  });
  await test("editor kept by the host", async () => {
    const s = loadPlugin({ editorText: "from another field" });
    const ed = fieldsOf(block(s, 'root = Card("E", [Input("Name", $n)])\n$n = "Ana"'))[0]; ok(ed.Text() === "Ana", "a field never starts with text the host kept for another", ed.Text());
  });
  const resourceOf = (list) => (url, version, split) => {
    const q = new URL("http://x" + url).searchParams; const at = Number(q.get("cursor") || 0), page = list.slice(at, at + Number(q.get("limit")));
    const cursor = at + page.length < list.length ? { next: String(at + page.length) } : {};
    return split === true ? { status: "ready", generation: 1, items: items(page), json: { cursor } } : { status: "ready", generation: 1, json: { data: page, cursor } };
  };
  await test("B7 over the block cap", async () => {
    // 161 and 250 cards, one render each (one per message): a repeated pass must rebuild none.
    for (const N of [161, 250]) {
      const s = loadPlugin(); s.host.routed = "s1";
      const views = [], codes = [];
      for (let i = 0; i < N; i++) { views.push(newView()); codes.push('root = Card("C' + i + '", [Text("card ' + i + '")])'); }
      const passAll = () => { for (let i = 0; i < N; i++) block(s, codes[i], "s1", views[i]); };
      passAll();
      const built = views.reduce((a, v) => a + v.builds, 0);
      passAll(); passAll();
      const rebuilt = views.reduce((a, v) => a + v.builds, 0) - built;
      ok(rebuilt === 0, "B7: " + N + " cards in separate renders are not rebuilt on the next pass", String(rebuilt));
      // All in a single message: one footer render draws them all.
      const big = { id: "big", type: "assistant", content: [{ type: "text", text: codes.map((c) => "<!--betterui\n" + c + "\n-->").join("\n") }] };
      const s2 = loadPlugin({ resource: resourceOf([big, user("u0")]) }); s2.host.routed = "s1"; const v2 = newView();
      footer(s2, "big", v2); const built2 = v2.builds;
      footer(s2, "big", v2); footer(s2, "big", v2);
      ok(v2.builds === built2, "B7: " + N + " cards in one footer are not rebuilt on the next pass", String(v2.builds - built2));
    }
  });
  await test("B8 secrets survive below the cap", async () => {
    const s = loadPlugin(); s.host.routed = "s1";
    const v = newView();
    const code = 'root = Card("K", [i, a])\n$pw = ""\ni = Input("Pass", $pw, "", {type: "password"})\na = Button("Go", reply("go " + $pw))';
    const draw = () => block(s, code, "s1", v);
    fieldsOf(draw())[0].SetText("s3cr3t");
    s.host.routed = "s2"; s.routedChanged.Fire();
    block(s, 'root = Card("O", [Text("other")])', "s2", newView());
    s.host.routed = "s1"; s.routedChanged.Fire();
    const tree = draw();
    ok(fieldsOf(tree)[0].Text() === "s3cr3t", "B8: a password value survives visiting another session below the cap", fieldsOf(tree)[0].Text());
  });
  await test("B8 secrets evicted last above the cap", async () => {
    const s = loadPlugin(); s.host.routed = "s1";
    const code = 'root = Card("K", [i])\n$pw = ""\ni = Input("Pass", $pw, "", {type: "password"})';
    for (let i = 0; i < 100; i++) block(s, 'root = Card("A' + i + '", [Text("a' + i + '")])', "s1", newView());
    const v = newView();
    fieldsOf(block(s, code, "s1", v))[0].SetText("topsecret");
    s.host.routed = "s2"; s.routedChanged.Fire();
    for (let i = 0; i < 100; i++) block(s, 'root = Card("B' + i + '", [Text("b' + i + '")])', "s2", newView());
    s.host.routed = "s1"; s.routedChanged.Fire();
    const tree = block(s, code, "s1", v);
    ok(fieldsOf(tree)[0].Text() === "topsecret", "B8: above the cap a block with a password value is evicted after plain blocks", fieldsOf(tree)[0].Text());
  });
  await test("B9 no duplicate fence card on return", async () => {
    const code = 'root = Card("Fence", [Text("fence card")])';
    const msg = { id: "f1", type: "assistant", content: [{ type: "text", text: "Hi\n```ui\n" + code + "\n```" }] };
    const s = loadPlugin({ resource: resourceOf([msg, user("u0")]) }); s.host.routed = "s1";
    ok(has(block(s, code, "s1", newView()), "fence card"), "B9: the code block draws the fence card");
    s.host.routed = "s2"; s.routedChanged.Fire();
    for (let i = 0; i < 161; i++) block(s, 'root = Card("N' + i + '", [Text("n' + i + '")])', "s2", newView());
    s.host.routed = "s1"; s.routedChanged.Fire();
    const ft = footer(s, "f1", newView());
    ok(!has(ft, "fence card"), "B9: after returning, the footer does not draw a second copy of a claimed fence card", textOf(ft).slice(0, 80));
    ok(has(block(s, code, "s1", newView()), "fence card"), "B9: the code block draws the card again");
  });
  await test("B10 streaming and programs stay bounded", async () => {
    const s = loadPlugin(); s.host.routed = "s1";
    const LL = require("../lang");
    const real = LL.readStatements; let reads = 0;
    LL.readStatements = function () { reads++; return real.apply(this, arguments); };
    try {
      const v = newView();
      const codes = [];
      for (let i = 1; i <= 500; i++) codes.push('root = Card("S' + i + '", [Text("frag ' + i + '")])');
      let r0 = reads;
      for (const code of codes) s.reg.blocks[0].render(v, { code, language: "gptui", sessionId: "s1", streaming: true });
      ok(reads - r0 === 500, "B10: 500 streaming fragments are read once each, not cached", String(reads - r0));
      r0 = reads;
      block(s, codes[499], "s1", newView());
      ok(reads - r0 === 1, "B10: a streamed fragment is not retained in programs", String(reads - r0));
      block(s, 'root = Card("Live", [Text("live")])', "s1", newView());
      const imp = s.reg.dialogs.find((d) => d.id === "import");
      const ed = fieldsOf(imp.render(null, { data: { sessionId: "s1" } }))[0];
      const preview = (i) => 'root = Card("P' + i + '", [Text("p' + i + '")])';
      for (let i = 0; i < 500; i++) { ed.SetText(preview(i)); imp.render(null, { data: { sessionId: "s1" } }); }
      r0 = reads;
      ed.SetText(preview(0)); imp.render(null, { data: { sessionId: "s1" } });
      ok(reads - r0 === 1, "B10: non-live programs stay bounded and old previews are evicted", String(reads - r0));
    } finally { LL.readStatements = real; }
  });
  await test("B11 memory bounded over many sessions", async () => {
    for (const noRouted of [false, true]) {
      const s = loadPlugin(noRouted ? { noRouted: true } : undefined);
      const LL = require("../lang");
      const real = LL.readStatements; let reads = 0;
      LL.readStatements = function () { reads++; return real.apply(this, arguments); };
      const tag = noRouted ? "no Routed" : "Routed";
      try {
        const per = 60, sessions = 6, codesBy = [];
        for (let j = 0; j < sessions; j++) {
          const sid = "s" + (j + 1), codes = [];
          for (let i = 0; i < per; i++) codes.push('root = Card("S' + j + 'C' + i + '", [Text("c' + i + '")])');
          codesBy.push(codes);
          if (!noRouted) { s.host.routed = sid; if (j > 0) s.routedChanged.Fire(); }
          for (const code of codes) block(s, code, sid, newView());
        }
        if (!noRouted) { s.host.routed = "s1"; s.routedChanged.Fire(); }
        const before = reads;
        for (const code of codesBy[0]) block(s, code, "s1", newView());
        ok(reads - before > 0, "B11 (" + tag + "): old sessions' cards are evicted past the cap", String(reads - before));
        const lastSid = "s" + sessions, lastCodes = codesBy[sessions - 1], views = lastCodes.map(() => newView());
        for (let i = 0; i < per; i++) block(s, lastCodes[i], lastSid, views[i]);
        const built = views.reduce((a, v) => a + v.builds, 0);
        for (let i = 0; i < per; i++) block(s, lastCodes[i], lastSid, views[i]);
        ok(views.reduce((a, v) => a + v.builds, 0) === built, "B11 (" + tag + "): the active session keeps its cards cached", String(views.reduce((a, v) => a + v.builds, 0) - built));
      } finally { LL.readStatements = real; }
    }
  });
  await test("B14 a chat full of screenshots", async () => {
    // The host keeps each page decoded until it is given back; the plugin has 64 MB for all of it.
    const shot = "data:image/jpeg;base64," + "A".repeat(2 * 1024 * 1024);
    const withShot = (id, text) => ({ id, type: "assistant", content: [{ type: "tool", state: { content: [{ type: "file", uri: shot }] } }, { type: "text", text }] });
    const code = 'root = Card("Far", [Text("among pictures")])';
    const list = []; for (let i = 0; i < 40; i++) list.push(withShot("m" + i, i ? "about betterui" : "<!--betterui\n" + code + "\n-->")); list.push(user("u0"));
    const held = new Map(), reads = []; let peak = 0;
    const resource = (url, version) => {
      reads.push(url);
      const q = new URL("http://x" + url).searchParams, at = Number(q.get("cursor") || 0), page = list.slice(at, at + Number(q.get("limit")));
      const res = { status: "ready", generation: 1, items: items(page), json: { cursor: at + page.length < list.length ? { next: String(at + page.length) } : {} } };
      held.set(url, res.items.reduce((n, r) => n + r.text.length, 0));
      peak = Math.max(peak, [...held.values()].reduce((a, b) => a + b, 0));
      return res;
    };
    const s = loadPlugin({ resource, invalidate: (path) => held.delete(path) });
    ok(has(footer(s, "m39"), "among pictures"), "B14: the card is found");
    ok(peak < 24 * 1024 * 1024 && held.size === 0, "B14: pages are given back", (peak / 1048576).toFixed(1) + " MB, " + held.size);
    const n = reads.length; footer(s, "m39"); ok(reads.length === n, "B14: and are not read again", String(reads.length - n));
    const { withoutFiles } = require("../messages"), quoted = JSON.stringify({ a: 'say "data:' + "x".repeat(3000) + '" now', b: shot, c: 1 });
    const slim = JSON.parse(withoutFiles(quoted)); ok(slim.b === "" && slim.c === 1 && slim.a.length > 3000, "B14: only real files are cut");
  });
  await test("B15 wide tables", async () => {
    const s = loadPlugin();
    const head = '["Plan", "A", "B", "C", "D", "Note"]', rows = '[["x", 1, "—", 3, 4, "long words"], ["y", "2", 5, "n/a", "$6", "more"]]';
    const nodes = (code) => [...walk(block(s, code))].map((n) => ({ p: propsOf(n), n }));
    const key = (list, end) => list.filter((x) => String(x.p.key || "").endsWith(end));
    for (const [name, code] of [["Table", 'root = Card("W", [t])\nt = Table(' + head + ', ' + rows + ')'], ["DataTable", 'root = Card("W2", [t])\nt = DataTable(' + head + ', ' + rows + ')']]) {
      const list = nodes(code), fade = key(list, ".fade")[0];
      ok(fade && fade.p.w === 24, "B15: " + name + " has a fade");
      const padded = list.filter((x) => /\.r\d+$/.test(String(x.p.key)) && x.p.direction === "row");
      ok(padded.length === 3 && padded.every((x) => x.p.pr > fade.p.w), "B15: " + name + ": the last column ends before the fade", JSON.stringify(padded.map((x) => x.p.pr)));
    }
    const cell = (list, k) => key(list, ".c1." + k + ".t")[0].p;
    const wide = nodes('root = Card("W", [t])\nt = Table(' + head + ', ' + rows + ')');
    ok(cell(wide, 2).textAlign === "end" && cell(wide, 3).textAlign === "end", "B15: a column with a dash for a missing number is still one of numbers");
    ok(cell(wide, 1).noWrap === true && cell(wide, 5).noWrap !== true && cell(wide, 5).textAlign === "start", "B15: a number stays on one line, words do not");
    const small = nodes('root = Card("S", [t])\nt = Table(["A", "B"], [["x", "—"], ["y", "none"]])');
    ok(key(small, ".fade").length === 0, "B15: a narrow table has no fade");
    ok(cell(small, 1).textAlign === "start", "B15: a column of dashes only is not one of numbers");
    const data = (more) => nodes('root = Card("DT", [t])\nt = DataTable(["Plan", "N"], [["a", "—"], ["b", "$1,240.50"], ["c", 9]], {sort: true})');
    const order = (list) => list.filter((x) => /\.c\d+\.0_\d+\.t$/.test(String(x.p.key))).map((x) => textOf(x.n).trim()).join("");
    const sort = () => data().find((x) => String(x.p.key || "").endsWith(".hc1")).p.onPress({});
    ok(data().find((x) => /\.c0\.1_0\.t$/.test(String(x.p.key))).p.textAlign === "end", "B15: DataTable too reads a dash as a missing number");
    sort(); const up = order(data()); sort(); const down = order(data());
    ok(up === "cba" && down === "bca", "B15: sorting keeps the missing numbers last both ways", up + " " + down);
  });
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
