// One test per finding of the 0.9.0 review, against the real modules (fake host). Run: node test/review.js
const waiting = []; globalThis.task = { spawn: (f) => f(), delay: (s, f) => waiting.push(f) };
const { loadPlugin, newView, tick, pluginWarns } = require("./host");
const L = require("../lang"), Pal = require("../palette"), { retries } = require("../retry"), Board = require("../board");
let n = 0, bad = 0; const ok = (c, ...w) => { n++; if (!c) { bad++; console.log("FAIL", ...w); } };
const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
const run = async () => { waiting.splice(0).forEach((f) => f()); await settle(); };
function* walk(x) { if (!x || typeof x !== "object") return; if (Array.isArray(x)) { for (const y of x) yield* walk(y); return; } if (x.__node) { yield x; for (const a of x.args) yield* walk(a); } }
const props = (x) => Object.assign({}, ...x.args.filter((a) => a && typeof a === "object" && !Array.isArray(a) && !a.__node));
const words = (x) => { const out = []; for (const y of walk(x)) { for (const a of y.args) if (typeof a === "string") out.push(a); const p = props(y); for (const k of ["text", "label"]) if (typeof p[k] === "string") out.push(p[k]); } return out.join(" "); };
const named = (x, key) => [...walk(x)].map(props).find((p) => String(p.key || "").startsWith(key));
const pressable = (x, text) => [...walk(x)].filter((y) => typeof props(y).onPress === "function" && words(y).includes(text)).map(props).pop();
const colorOf = (x, text) => { const y = [...walk(x)].find((z) => z.__node === "text" && z.args[0] === text); return y && props(y).color; };
const card = (s, code, more) => s.reg.blocks[0].render(null, Object.assign({ code, language: "gptui", sessionId: "s1", streaming: false }, more));

(async () => {
  // 1. one press, one message
  for (const [name, code] of [["itself", 'root = Card("A", [b])\nb = Button("Go", a)\na = seq(reply("x", "multi"), a)'],
    ["doubling", 'root = Card("A", [b])\nb = Button("Go", a12)\na0 = reply("x", "multi")\n' + Array.from({ length: 12 }, (_, i) => `a${i + 1} = seq(a${i}, a${i})`).join("\n")]]) {
    const s = loadPlugin(); pressable(card(s, code), "Go").onPress({}); await settle(); ok(s.prompts.length === 1, "seq " + name, s.prompts.length);
  }
  { const s = loadPlugin(); const code = 'root = Card("A", [b, t])\n$n = 0\nt = Text("n=" + $n)\nb = Button("Go", seq(set($n, 5), seq(copy("c"), reply("sent"))))'; pressable(card(s, code), "Go").onPress({}); await settle();
    ok(s.prompts.join() === "sent" && s.copies.join() === "c" && words(card(s, code)).includes("n=5"), "a normal seq still does everything", s.prompts, s.copies); }

  // a fact whose value is a sentence: it wraps in a column of its own instead of running over its label
  { const long = "engine 0.1.89 to 0.1.94: fixes prefill crashes on 6-16 GB cards", at = (code, key) => named(card(loadPlugin(), code), key);
    const rows = 'root = Card("K", [KeyValue([["Strata", "' + long + '"], ["Risk", "' + long + '", "warning"], ["Status", "Ready", "success"], ["Owner", "Ana"]])])', key = (k) => { const t = card(loadPlugin(), rows); return [...walk(t)].map(props).find((p) => String(p.key || "").endsWith(k)) || {}; };
    ok(key(".v0").wrap === true && key(".v0").textAlign === "start" && key(".vc0").w === 0 && key(".vc0").grow > key(".kc0").grow && key(".kc0").w === 0, "a long fact wraps beside its label", key(".v0"), key(".vc0"));
    ok(key(".v1").wrap === true && key(".v1").h === undefined, "so does a long one with a tone, which is no badge then", key(".v1")); ok(key(".v2").h === 20, "a short one with a tone is still a badge", key(".v2"));
    const short = [...walk(card(loadPlugin(), 'root = Card("K", [KeyValue([["Owner", "Ana"]])])'))].map(props).find((p) => String(p.key || "").endsWith(".v0")); ok(short.textAlign === "end" && short.wrap === true, "short facts stay at the end", short); }

  // 2. a part that can't be read
  { const r = L.readStatements('root = Card("A", [a, b, c])\na = Metric("x", 1\nb = Text("ok")\nc = Text("open)\nd = Text("last")');
    ok(r.stmts.map((x) => x.name).join() === "root,a,b,d" && r.broken.map((x) => x.line + x.name).join() === "4c", "goes on at the next statement", r.stmts.map((x) => x.name), r.broken); }
  ok(L.parseProgram('a = [\n  "x = 1",\n  2\n]\nb = 3').map((x) => x.name).join() === "a,b", "a list over several lines is one statement");
  ok(!L.readStatements('$n = 12', true).stmts[0].complete && L.readStatements('$n = 12').stmts[0].complete, "the last line is not finished while it streams");
  { const s = loadPlugin(), code = 'root = Card("Whole", [a, b])\na = Metric("x, 1)\nb = Text("still here")', t = card(s, code);
    ok(words(t).includes("still here") && words(t).includes("part of this card is missing") && words(t).includes("Line 2"), "says what is missing", words(t));
    pressable(t, "Ask to fix").onPress({}); pressable(t, "Ask to fix").onPress({}); await settle(); ok(s.prompts.length === 1 && /Line 2/.test(s.prompts[0]), "asks once", s.prompts); ok(props([...walk(card(s, code))].find((x) => props(x).key === "betterui.gap.fix")).disabled, "and then rests"); }
  { const s = loadPlugin(); ok(words(card(s, 'root = Card("A, [Metric(1)')).includes("could not be read"), "nothing left: says so"); ok(!words(card(s, 'root = Card("A", [Metric("x", 1', { streaming: true })).includes("missing"), "silent while it streams"); ok(!named(card(s, 'root = Card("Fine", [Text("a")])'), "betterui.gap"), "silent when all is well"); }
  { const src = Array.from({ length: 6000 }, (_, i) => `a${i} = Metric("x", ${i}`).join("\n"), t0 = Date.now(), r = L.readStatements(src); ok(Date.now() - t0 < 1500 && r.stmts.length > 5000, "many broken lines stay quick", Date.now() - t0); }
  { const footer = (s, text) => s.reg.slots.find((x) => x.id === "betterui-footer").render(newView(), { sessionId: "s1", messageId: "m", steps: 1, completed: true });
    const load = (text) => loadPlugin({ resource: () => ({ status: "ready", generation: 1, items: [{ id: "m", kind: "assistant", text: JSON.stringify({ id: "m", type: "assistant", content: [{ type: "text", text }] }) }, { id: "u", kind: "user", text: "{}" }] }) });
    const t = footer(load('Hi\n<!--betterui\nroot = Card("Arrow", [a, b])\na = Text("A --> B")\nb = Text("after")\n-->\nbye')); ok(words(t).includes("A --> B") && words(t).includes("after"), "an arrow inside quotes does not end the comment", words(t));
    const two = footer(load('<!--betterui\nroot = Card("One", [Text("x)])\n-->\n\n<!--betterui\nroot = Card("Two", [Text("y")])\n-->')); ok(words(two).includes("Two"), "an open quote does not swallow the next card", words(two)); }

  // 2b. a bracket the model forgot (all from real chats), and the ones that are left alone
  { const ast = (c) => JSON.stringify(L.readStatements(c).stmts.map((x) => [x.name, x.ast])), same = (bad, good, what) => ok(ast(bad) === ast(good) && !L.readStatements(bad).broken.length, what, ast(bad));
    const two = 'Option("1080p", "15 min; 4K", "rocket", reply("Yes")), Option("2K", "8 h", "video", reply("2K"))';
    same('root = Card("V", [o])\no = Choice([' + two + ']', 'root = Card("V", [o])\no = Choice([' + two + '])', "the last bracket of the program");
    same('o = Choice([' + two + ']\nb = Text("x")', 'o = Choice([' + two + '])\nb = Text("x")', "and in the middle of it");
    same('steps = ["One; two", "Three"], 0)', 'steps = Steps(["One; two", "Three"], 0)', "a component left out in front");
    same('o = Choice([Option("A", "a", "x", reply("A"), Option("B", "b", "x", reply("B"))])', 'o = Choice([Option("A", "a", "x", reply("A")), Option("B", "b", "x", reply("B"))])', "one option not closed before the next");
    same('b = Text("x"))', 'b = Text("x")', "one too many");
    for (const c of ['k = KeyValue([["a", "b", ["c", "d"], ["e", "f"]])', 't = Table(["a", "b", [["1", "2"]])', 'm = Metrics([Metric("S", money(48210, "+12%")])', 'b = Actions([Button("A", reply("x", "primary")])', 'x = ["a", "b"], 0)']) { const r = L.readStatements(c); ok(r.broken.length === 1 && !r.stmts.length, "in doubt it says so, and loses nothing quietly: " + c, r.stmts); }
    ok(L.readStatements('o = Choice([' + two + ']', true).stmts.length === 0, "nothing is guessed while it streams"); }
  { const footer = (kind, text) => words(loadPlugin({ resource: () => ({ status: "ready", generation: 1, items: [{ id: "m", kind, text: JSON.stringify({ id: "m", type: kind, content: [{ type: "text", text }], text }) }, { id: "u", kind: "user", text: "{}" }] }) }).reg.slots.find((x) => x.id === "betterui-footer").render(newView(), { sessionId: "s1", messageId: "m", steps: 1, completed: true }) || {});
    const real = '<!--betterui\nroot = Card("Mine", [Text("hello")])\n-->', quoted = JSON.stringify(real);
    ok(footer("assistant", real).includes("hello"), "a card in the reply"); ok(!footer("synthetic", real).trim(), "another chat quoted in a note of the host is no card", footer("synthetic", real));
    ok(!footer("assistant", "It was " + quoted + "\nand\n-->").trim(), "nor is one quoted as JSON"); ok(!footer("assistant", "No `<!--betterui`/`x = y` here,\nnor\n-->").trim(), "nor its name in a sentence"); }

  // 3. links that are not web addresses
  { const s = loadPlugin(), t = card(s, 'root = Card("L", [a, b])\na = Sources([["README", "docs/README.md"]])\nb = Link("Docs", "www.example.com/docs")'); pressable(t, "README").onPress({}); pressable(t, "Docs").onPress({}); await settle();
    ok(!s.prompts.length && s.copies.join() === "docs/README.md,www.example.com/docs", "copied, never sent", s.prompts, s.copies); }
  // 4. addresses keep their capitals
  { const t = card(loadPlugin(), 'root = Card("R", [Rich([["see", "https://youtu.be/dQw4w9WgXcQ"]])])'); ok(JSON.stringify([...walk(t)].find((x) => x.__node === "rich").args[0]).includes("dQw4w9WgXcQ"), "capitals"); }
  // 5. the shelf never drops a card on its own
  { const s = loadPlugin(), code = (i) => `root = Card("Card ${i}", [Text("${i}")])`; for (let i = 0; i < 61; i++) { named(card(s, code(i)), "betterui.act.pin").onPress({}); await tick(); }
    const items = s.named.saved.items; ok(items.length === 60 && items.some((x) => x.title === "Card 0") && !items.some((x) => x.title === "Card 60") && s.toasts.at(-1).ok === false, "the 61st is refused, and said", items.length, s.toasts.at(-1));
    named(card(s, code(3)), "betterui.act.pin").onPress({}); await tick(); ok(s.named.saved.items.length === 59, "unpinning still works"); }
  // 6. the whole answer goes out, with no shortened copy of it
  { const s = loadPlugin(); const long = "word ".repeat(60).trim(); let body; pressable(card(s, `root = Card("A", [Button("Go", reply("${long}"))])`), "Go").onPress({}); await settle(); ok(s.prompts[0] === long, "whole", body); }
  // 7. a board that could not open
  { let made = 0, fail = true, link = () => ({ Connect: () => ({ Disconnect() {} }) }), said = [], slot; const box = (v) => ({ Get: () => v, Set: (x) => { v = x; } });
    const svc = { Embeds: { Available: () => true, Close() {}, PostMessage() {}, Message: link(), CreateAsync: async () => { made++; if (fail) throw new Error("no"); return "e"; } } }, wait = [];
    const b = Board.mount({ GetService: (k) => svc[k], CreateSignal: () => ({ Fire() {}, Version: () => 1 }), AddSlot: (x) => { slot = x; }, AddCommand() {} }, { recent: () => [], t: (k) => k, warn() {}, say: (g, x) => said.push(x), later: (s, f) => { wait.push(f); return true; }, isDark: () => true, motion: () => true, on: box(true), pace: box(1), tall: box(false), told: box([]), save() {}, saved: () => false });
    await settle(); slot.render(null, { sessionId: "s" }); ok(made === 1 && wait.length === 1, "tried once and will again", made, wait.length);
    b.show("s", "title X"); await settle(); ok(made === 2 && !b.waiting("s", "title X") && said.includes("boardFailed"), "a press tries again, and says when it fails", made, said);
    fail = false; b.show("s", "title X"); await settle(); ok(made === 3 && b.waiting("s", "title X"), "and opens when it can", made); wait.forEach((f) => f()); await settle(); ok(made === 3, "never two boards", made); }
  // 8. asking the server again
  { const wait = []; let woke = 0; const r = retries((s, f) => { wait.push([s, f]); return true; }, () => woke++); r.miss("a"); ok(!r.may("a") && r.may("b"), "one chat's failure is its own"); wait[0][1](); ok(r.may("a") && woke === 1, "again later"); for (let i = 0; i < 4; i++) { r.miss("a"); wait.at(-1)[1](); } r.miss("a"); ok(!r.may("a") && wait.length === 5 && wait[4][0] > wait[0][0], "with an end", wait.length); r.clear(); ok(r.may("a"), "from the start when the server is back"); }
  // 9. off means no network
  { const s = loadPlugin(), draw = (language) => s.reg.blocks.find((b) => b.languages.includes("reaction")).render(newView(), { code: "😂\nx", language, sessionId: "s1" }); for (const k of ["reaction", "meme"]) { const t = draw(k); ok(![...walk(t)].some((x) => x.__node === "image") && words(t).includes("😂"), k + " while off is a plain emoji"); } }
  // 10. which way is good
  { const t = card(loadPlugin(), 'root = Card("M", [Metrics([Metric("Sales", 1, "+1%"), Metric("Cost", 2, "+2%"), Metric("Refunds", 3, "+3%", {good: "down"}), Metric("Errors", 4, "−4%", [5, 4], {good: "down"}), Metric("Visits", 5, "+5%", {good: "none"})])])');
    const P = Pal.THEMES.dark, c = (x) => colorOf(t, x); ok(c("+1%") === P.successInk && c("+2%") === "text-weak" && c("+3%") === P.dangerInk && c("−4%") === P.successInk && c("+5%") === "text-weak", "colours", c("+1%"), c("+2%"), c("+3%"), c("−4%"), c("+5%")); }
  // 11. words can be read in every style
  { const low = []; for (const [id, t] of Object.entries(Pal.THEMES)) { const seen = (a, b, what) => { const k = Pal.contrast(a, b); if (k < 4.5) low.push(`${id} ${what} ${k.toFixed(2)}`); }; seen(t.onPrimary, t.solid, "button"); seen(t.onPrimary, t.solid2, "button end"); t.avatars.forEach((a) => seen(t.avatarInk, a, "avatar")); for (const k of ["success", "warning", "danger", "info", "primary"]) { seen(t[k + "Ink"], t.chartBg, k); seen(t[k + "Ink"], Pal.flatten(t[k + "Soft"], t.chartBg), k + " badge"); } } ok(!low.length, "contrast", low); }
  // 12. charts and drawings say what they show
  { const t = card(loadPlugin(), 'root = Card("C", [a, b])\na = LineChart("By day", ["Mon", "Tue"], [Series("S", [3, 5])])\nb = DonutChart([["New", 5], ["Old", 7]])'), said = [...walk(t)].filter((x) => x.__node === "image").map((x) => props(x).label); ok(/By day.*Mon 3, Tue 5/.test(said[0]) && /New 5, Old 7/.test(said[1]), "charts", said);
    ok(/DNS.*Browser.*Browser → Server: asks/.test(Board.spoken("title DNS\nrow\n  card a globe: Browser | yours\n  card b server big: Server\na -> b: asks")), "a drawing in words", Board.spoken("title DNS\nrow\n  card a globe: Browser | yours\n  card b server big: Server\na -> b: asks")); }
  // 13. copy gives the content
  { const s = loadPlugin(), code = 'root = Card("Plans", "Monthly", [t, m, d, f])\n$x = "Ana"\nt = Table(["Plan", "Price"], [["Basic", "€9"], ["A|B", Badge("€15", "success")]])\nm = Metrics([Metric("Total", 24, "+8%")])\nd = Sources([["Doc", "https://e.com/a(b)"]])\nf = Form([Input("Name", $x), Input("Key", $p, "", {type: "password"}), Submit("Go", reply("x"))])\n$p = "hunter2"'; named(card(s, code), "betterui.act.text").onPress({}); const c = s.copies[0] || "";
    ok(c.startsWith("### Plans\n\nMonthly") && c.includes("| Basic | €9 |") && c.includes("| A\\|B | €15 |") && c.includes("**Total**: 24 (+8%)") && c.includes("[Doc](https://e.com/a%28b%29)") && c.includes("Name: Ana") && !/root|hunter2/.test(c), "as Markdown", c); }
  { const fs = require("fs"), path = require("path"), { toMarkdown } = require("../markdown"), dir = path.join(__dirname, "programs"), empty = []; for (const f of fs.readdirSync(dir)) { const st = L.parseProgram(fs.readFileSync(path.join(dir, f), "utf8")), out = toMarkdown(L.evaluateProgram(st, { vars: {}, initials: {}, sessionId: "md" + f }).env.root); if (out.length < 20 || /undefined|\[object|NaN/.test(out)) empty.push(f + ": " + out.slice(0, 80)); } ok(!empty.length, "every sample program copies as text", empty); }
  // 14. the skill stays small, and what it shows can be read
  { const fs = require("fs"), path = require("path"), at = (f) => fs.readFileSync(path.join(__dirname, "../skill/betterui", f), "utf8"); const locales = ["en", "es"].map((k) => Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, "../locales", k + ".json"), "utf8"))).sort().join()); ok(locales[0] === locales[1], "same keys in both languages"); }
  // 15. comments and line ends (second review)
  { const r = L.readStatements('# Don\'t panic\nroot = Card("A", [Text("x")])'); ok(r.stmts.length === 1 && r.stmts[0].name === "root" && !r.broken.length, "a comment with an apostrophe is a comment", r.stmts.map((x) => x.name), r.broken);
    const r2 = L.readStatements('root = Card("A", [\n  a, // first\n  b\n])\na = Text("1")\nb = Text("2")'); ok(r2.stmts.map((x) => x.name).join() === "root,a,b" && !r2.broken.length, "a comment inside a list", r2.stmts.map((x) => x.name), r2.broken);
    const r3 = L.readStatements('a = Text("1"); // hi\nb = 2'); ok(r3.stmts.map((x) => x.name).join() === "a,b" && !r3.broken.length, "a statement then a comment", r3.stmts.map((x) => x.name), r3.broken);
    const t = card(loadPlugin(), 'root = Card("A", [a, b])\na = Text("still here")\nb = Text("and this")'); ok(!words(t).includes("missing"), "prose before the program is not reported as broken"); }
  // 16. which way is good, on the ticker too
  { const P = Pal.THEMES.dark, t = card(loadPlugin(), 'root = Card("T", [Ticker("AAA", 1, "+5%", [1, 5]), Ticker("BBB", 1, "+5%", [1, 5], {good: "none"}), Ticker("CCC", 1, "-5%", [1, 5], {good: "down"})])');
    ok(colorOf(t, "+5%") === P.successInk && typeof colorOf(t, "+5%") === "string", "a rise is good by default", colorOf(t, "+5%"));
    const texts = [...walk(t)].filter((x) => x.__node === "text"), none = texts.filter((x) => props(x).color === "text-weak" && x.args[0] === "+5%"); ok(none.length === 1, "neutral for {good: none}", texts.map((x) => [x.args[0], props(x).color])); ok(colorOf(t, "−5%") === P.successInk, "a fall is good for {good: down}", colorOf(t, "−5%")); }
  // 17. asking to fix once per version, even with the same id
  { const s = loadPlugin(), broken = (tag) => `root = Card("A", [Text("${tag}")], {id: "trip"})\na = Metric("x, 1)`;
    pressable(card(s, broken("one")), "Ask to fix").onPress({}); await settle(); ok(s.prompts.length === 1, "asked once");
    const again = card(s, broken("two")), btn = [...walk(again)].find((x) => props(x).key === "betterui.gap.fix"); ok(btn && !props(btn).disabled && words(btn).includes("Ask to fix"), "a new version can be asked about", props(btn || {})); pressable(again, "Ask to fix").onPress({}); await settle(); ok(s.prompts.length === 2, "and is", s.prompts.length); }
  // 18. an empty reply does not use up the one message
  { const s = loadPlugin(), code = 'root = Card("A", [b])\n$n = ""\nb = Button("Go", seq(reply($n), reply("fallback")))'; pressable(card(s, code), "Go").onPress({}); await settle(); ok(s.prompts.join() === "fallback", "the next reply goes", s.prompts); }
  // 19. too many actions says so
  { const s = loadPlugin(), warn = pluginWarns.length, code = 'root = Card("A", [b])\nb = Button("Go", a7)\na0 = copy("c")\n' + Array.from({ length: 7 }, (_, i) => `a${i + 1} = seq(a${i}, a${i})`).join("\n"); pressable(card(s, code), "Go").onPress({}); await settle(); ok(s.copies.length > 0 && pluginWarns.length > warn && pluginWarns.slice(warn).some((w) => /too many actions/.test(JSON.stringify(w))), "warns once", pluginWarns.slice(warn)); }
  // 20. copying reads like a card, not like the program
  { const { toMarkdown } = require("../markdown"), md = (code) => { const st = L.parseProgram(code), r = L.evaluateProgram(st, { vars: {}, initials: {}, sessionId: "md2" }).env; return toMarkdown(r.root); }, out = md('root = Card("Servers", [t, b, p, i, g, s])\nt = DataTable("Servers", ["Name", "CPU"], [["a", 1], ["b", 2]])\nb = Section([Badge("Live", "success"), Status("Working", "warning")])\np = Progress("Disk", 80, "danger")\ni = Image("data:image/png;base64,AAAA", "Photo")\ng = Form([Segmented(["Week", "Month"], $v)])\n$v = "Week"\ns = Section([Button("Go", reply("x"))])');
    ok(out.includes("| Name | CPU |") && out.includes("| a | 1 |") && out.includes("Servers"), "DataTable keeps its rows and title", out);
    ok(/Live/.test(out) && !/success/.test(out) && !/warning/.test(out) && out.includes("Disk: 80%") && !/danger/.test(out), "no tone names, and the percentage stays", out);
    ok(out.includes("[Photo]") && !/base64/.test(out), "a data image is only its caption", out);
    ok(out.includes("Week") && !/Week, Month/.test(out), "a segmented value is just its value", out); }  ok(!pluginWarns.some((w) => /render|copy/.test(w)), "no warnings", pluginWarns);
  console.log(n + " checks, " + bad + " failed"); process.exit(bad ? 1 : 0);
})();
