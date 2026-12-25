// The memes: nothing is asked while off or without a key, each reaction asks once, and any trouble leaves the animated
// emoji. Run: node test/memes.js
const later = []; globalThis.task = { spawn: (f) => f(), delay: (s, f) => later.push(f) };
const Module = require("module"), load = Module._load, ui = new Proxy({}, { get: (_, k) => (...a) => ({ k, a, p: a[0] }) });
Module._load = (r, ...a) => (r === "@opencode/ui" ? ui : load(r, ...a));
const M = require("../memes"); let n = 0, bad = 0; const ok = (c, ...w) => { n++; if (!c) { bad++; console.log("FAIL", ...w); } };
const box = (v) => ({ Get: () => v, Set: (x) => { v = x; } }), wait = async () => { for (let i = 0; i < 12; i++) await new Promise(setImmediate); };
const all = (x, k, out = []) => { if (Array.isArray(x)) x.forEach((y) => all(y, k, out)); else if (x && x.a) { if (x.k === k) out.push(x.p); all(x.a, k, out); } return out; };
const G = "https://media1.giphy.com/media/v1.x/abc/200.gif?cid=1", one = (id, url) => ({ id, images: { fixed_height: { url, width: "400", height: "200" } } }), good = { ok: true, status: 200, json: { data: [one("abc", G)] } }, many = { ok: true, status: 200, json: { data: Array.from({ length: 25 }, (_, i) => one("g" + i, "https://media1.giphy.com/media/g" + i + "/200.gif")) } };
function make(o = {}) {
  const asked = [], said = [], secret = { v: o.key === undefined ? "k".repeat(32) : o.key }; let ver = 0, answer = o.answer || good, text = "", typed = 0;
  const st = { on: box(o.on !== false), off: box([]), chance: box(o.chance === undefined ? 100 : o.chance), seen: box([]) };
  const pic = { status: "loading" }, svc = { Images: { Load: (u) => u, State: () => pic }, Http: { FetchAsync: async (r) => { asked.push(r.url); if (answer instanceof Error) throw answer; return answer; } }, Secrets: { GetAsync: async () => secret.v, SetAsync: async (k, v) => { secret.v = v; return true; }, DeleteAsync: async () => { secret.v = null; return true; } } };
  const m = M.mount({ GetService: (k) => svc[k], CreateSignal: () => ({ Version: () => ver, Fire: () => ver++ }), CreateEditor: () => ({ Text: () => text, SetText: (x) => { text = x; typed++; }, Version: () => typed }) }, Object.assign({ t: (k) => k, warn() {}, say: (g, x) => said.push([g, x]), later: (s, f) => later.push(f) }, st));
  return { m, pic, asked, said, secret, st, answer: (a) => { answer = a; }, ver: () => ver, find: (k, e) => all(m.rows(), k).find((p) => p.key && p.key.endsWith(e)) };
}
(async () => {
  const g1 = { title: "Happy Laugh GIF", slug: "x" }; ok(M.fits(g1, "laughing") === 1 && M.fits({ title: "Pay Day" }, "laughing") === 0 && M.fits(g1, "the and you") === 0 && M.fits(g1, "") === 0, "fits");
  const faces = M.MOODS.flatMap((m) => m.faces); ok(M.MOODS.length === 4 && new Set(faces).size === 25 && faces.length === 25 && faces.every((f) => M.FLAVOR[f].length > 3), "four moods, every emoji in one, with its flavor");
  let x = make({ on: false }); ok(x.m.pick("a", "😂", "w") === null, "off"); await wait(); ok(!x.asked.length && x.m.rows().length === 1, "off asks nothing");
  x = make({ key: null }); x.m.pick("a", "😂", "w"); await wait(); ok(x.m.pick("a", "😂", "w") === null && !x.asked.length && x.m.rows().length === 2, "no key, no questions");
  x = make(); x.m.pick("a", "😂", "router off"); await wait(); const v = x.ver();
  ok(x.m.pick("a", "😂", "router off") === "wait" && x.m.pick("b", "😂", "router off") === "wait" && x.asked.length === 1, "asks once", x.asked.length); await wait();
  const got = x.m.pick("a", "😂", "router off"), im = all(got, "image")[0]; ok(im && im.src === G && im.w === 300 && im.h === 150 && x.ver() > v, "drawn, small and in shape", im);
  ok(all(got, "text").some((p) => p === "Powered By GIPHY"), "with GIPHY's mark"); ok(x.asked.length === 1 && /rating=pg&/.test(x.asked[0]) && x.asked[0].includes("&q=router%20off"), "one question, pg", x.asked);
  x.st.off.Set(["laugh"]); ok(x.m.pick("a", "😂", "router off") === null, "a mood off");
  x = make({ chance: 0 }); x.m.pick("a", "😂", "w"); await wait(); ok(x.m.pick("a", "😂", "w") === null, "chance 0");
  ok(x.m.pick("a", "😂", "tired cat", true) === "wait" && x.m.ready() === true, "asked for: always"); await wait(); ok(x.asked[0].endsWith("&q=tired%20cat"), "with the words as they are", x.asked);
  { const y = make({ answer: many }), src = new Set(); y.m.pick("a", "😂", "w"); await wait();
    for (let i = 0; i < 10; i++) { y.m.pick("a", "😂", "same words #" + i, false, "s1"); await wait(); src.add(all(y.m.pick("a", "😂", "same words #" + i, false, "s1"), "image")[0].src); }
    ok(src.size === 10, "the same words, ten different GIFs", src.size); const a1 = all(y.m.pick("a", "😂", "same words #3", false, "s1"), "image")[0].src, n1 = y.asked.length; ok(all(y.m.pick("z", "😂", "same words #3", false, "s1"), "image")[0].src === a1 && y.asked.length === n1, "a reaction keeps its own");
    ok(!y.asked.some((u) => /%23/.test(u)), "the number is not searched"); y.m.pick("a", "😂", "monday", true, "s1"); await wait(); y.m.pick("a", "😂", "monday", true, "s2"); await wait(); ok(all(y.m.pick("a", "😂", "monday", true, "s1"), "image")[0].src !== all(y.m.pick("a", "😂", "monday", true, "s2"), "image")[0].src, "another chat, another GIF"); }
  { const g = (id, title, w, h) => ({ id, title, images: { fixed_height: { url: "https://media1.giphy.com/media/" + id + "/200.gif", width: String(w), height: String(h) } } }), all4 = [g("payday", "When Pay Day Hits", 300, 200), g("tall", "Laugh laughing", 140, 200), g("square", "Laughing", 200, 200), g("wide", "Laughing Man", 356, 200), g("strip", "Laughing", 900, 200)];
    const y = make({ answer: { ok: true, status: 200, json: { data: all4 } } }), got1 = []; y.m.pick("a", "😂", "w"); await wait();
    y.st.seen.Set([]); const only = make({ answer: { ok: true, status: 200, json: { data: all4.slice(1, 3) } } }); only.m.pick("a", "😂", "w"); await wait(); only.m.pick("a", "😂", "w"); await wait(); ok(only.m.pick("a", "😂", "w") === null, "no wide one: the emoji");
    const ids = new Set(); for (let i = 0; i < 12; i++) { y.st.seen.Set([]); y.m.pick("a", "😂", "payday #" + i); await wait(); ids.add(all(y.m.pick("a", "😂", "payday #" + i), "image")[0].src.split("/")[4]); } ok(!ids.has("tall") && !ids.has("square") && !ids.has("strip") && ids.has("wide"), "only wide ones", [...ids]); }
  { const L = Array.from({ length: 30 }, (_, i) => ({ id: "n" + i, title: i % 3 ? "Office Friday" : "Laughing hard", images: { fixed_height: { url: "https://media1.giphy.com/media/n" + i + "/200.gif", width: "350", height: "200" } } })), y = make({ answer: { ok: true, status: 200, json: { data: L } } }); y.m.pick("a", "😂", "w"); await wait(); let good2 = 0; for (let i = 0; i < 5; i++) { y.m.pick("a", "😂", "laughing hard #" + i); await wait(); if (Number(all(y.m.pick("a", "😂", "laughing hard #" + i), "image")[0].src.match(/n(\d+)/)[1]) % 3 === 0) good2++; } ok(good2 === 5, "a laugh brings laughs, not the subject", good2); }
  { const y = make({ key: null }); ok(y.m.ready() === undefined, "not known yet"); await wait(); ok(y.m.ready() === false, "no key"); ok(make({ on: false }).m.ready() === false, "off"); }
  x = make({ chance: 50 }); x.m.pick("a", "😂", "w"); await wait(); let c = 0; for (let i = 0; i < 2000; i++) if (x.m.pick("a", "😂", "w" + i) !== null) c++; ok(Math.abs(c - 1000) < 90, "chance 50", c); await wait();
  x = make({ answer: { ok: false, status: 429 } }); x.m.pick("a", "😂", "a"); await wait(); x.m.pick("a", "😂", "a"); await wait(); ok(x.m.pick("a", "😂", "a") === null && x.m.pick("a", "😂", "b") === null && x.asked.length === 1, "out of searches: rests", x.asked.length); later.splice(0).forEach((f) => f()); ok(x.m.pick("a", "😂", "b") === "wait", "and tries again later"); await wait();
  for (const a of [new Error("net"), { ok: true, status: 200, json: { data: [] } }, { ok: true, status: 200, json: { data: [{ id: "e", images: { original: { url: "https://evil.com/a.gif" } } }] } }]) { x = make({ answer: a }); x.m.pick("a", "😂", "a"); await wait(); x.m.pick("a", "😂", "a"); await wait(); ok(x.m.pick("a", "😂", "a") === null && x.asked.length <= 2, "trouble leaves the emoji"); }
  x = make({ key: null }); x.m.rows(); await wait(); const ed = x.find("field", ".field"); ok(ed && ed.secure === true, "the key is typed hidden");
  { const p = x.m.pageVersion(), v2 = x.m.version(); ed.editor.SetText("a"); ok(x.m.pageVersion() !== p && x.m.version() === v2, "typing redraws the settings page, not the chat"); }
  ed.editor.SetText("no"); x.find("button", ".save").onPress(); await wait(); ok(!x.secret.v && x.said[0][0] === false, "a wrong key is refused");
  x.answer({ ok: false, status: 401 }); ed.editor.SetText("a".repeat(32)); x.find("button", ".save").onPress(); await wait(); ok(!x.secret.v, "one GIPHY refuses too");
  x.answer(good); x.find("button", ".save").onPress(); await wait(); ok(x.secret.v === "a".repeat(32) && ed.editor.Text() === "" && x.m.rows().length === 7, "saved, and the rest shows", x.m.rows().length);
  x.find("button", ".try.win").onPress(); await wait(); ok(all(x.m.rows(), "image").length === 1, "try one"); { const p = x.m.pageVersion(); ok(x.m.pageVersion() === p, "still while it loads"); x.pic.status = "ready"; ok(x.m.pageVersion() !== p, "the page is drawn again when the GIF lands"); }
  x.find("button", ".forget").onPress(); await wait(); ok(x.secret.v === null && x.m.rows().length === 2, "key removed");
  console.log(n + " checks, " + bad + " failed"); process.exitCode = bad ? 1 : 0;
})();
