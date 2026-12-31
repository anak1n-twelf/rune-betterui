// The cards another plugin draws (cards.js, contract "betterui.cards"). Run: node test/cards.js
globalThis.task = { spawn: (f) => f(), delay() {} };
const { loadPlugin, tick } = require("./host");
let n = 0, bad = 0; const ok = (c, ...w) => { n++; if (!c) { bad++; console.log("FAIL", ...w); } };
const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
const nodes = (x, out = []) => { if (Array.isArray(x)) x.forEach((y) => nodes(y, out)); else if (x && typeof x === "object") { if (x.$ui) out.push(x); Object.values(x).forEach((y) => nodes(y, out)); } return out; };
const prop = (node, key) => node.a.map((a) => a && a[key]).find((v) => v !== undefined);
const says = (tree, text) => JSON.stringify(tree).includes(text);
const press = (tree, text) => prop(nodes(tree).filter((x) => prop(x, "onPress") && says(x, text)).pop(), "onPress").$on;

(async () => {
  const s = loadPlugin(), cards = s.provided["betterui.cards"], code = 'root = Card("Plan", [Metric("Done", 12), Tabs(["One", "Two"], [[Text("first")], [Text("second")]]), Button("Again", reply("Another"))])';
  ok(cards && cards.version === 1, "the contract is there");
  ok(cards.check(code) === "", "a good program", cards.check(code));
  const { tree } = cards.draw("k", code);
  ok(JSON.stringify(tree) === JSON.stringify(JSON.parse(JSON.stringify(tree))) && !/__node/.test(JSON.stringify(tree)), "plain data only");
  ok(says(tree, "12") && says(tree, "first") && !says(tree, "second"), "drawn");
  ok(!nodes(tree).some((x) => prop(x, "maxW") === 760), "as wide as the page gives it");

  const said = cards.fire("k", press(tree, "Again"), {}); await settle();
  ok(said === "Another" && s.prompts.length === 0, "the answer goes to the plugin that shows the card, not to the chat", said, s.prompts);

  const before = cards.revision("k", code); let woke = 0; cards.watch(() => { woke++; });
  const tabs = nodes(tree).find((x) => x.$ui === "tabs") || nodes(tree).find((x) => prop(x, "onPress") && says(x, "Two"));
  if (tabs.$ui === "tabs") cards.fire("k", prop(tabs, "onChange").$on, { value: prop(tabs, "items")[1].id }); else cards.fire("k", prop(tabs, "onPress").$on, {});
  ok(cards.revision("k", code) !== before && woke > 0, "a press asks for another drawing", woke);
  ok(says(cards.draw("k", code).tree, "second"), "and the card remembers it");
  ok(!says(cards.draw("other", code).tree, "second"), "each card has a state of its own");

  ok(/text fields/.test(cards.check('root = Card("A", [Input("Name", $x)])\n$x = ""')), "text fields are refused", cards.check('root = Card("A", [Input("Name", $x)])\n$x = ""'));
  ok(cards.check('x = Text("a")') !== "" || cards.check("nothing here") !== "", "a program without a card is refused");
  ok(cards.fire("nobody", 0, {}) === "" && cards.fire("k", 9999, {}) === "", "a press on nothing");
  ok(!s.reg.panels.some((p) => /dash/i.test(p.id)) && !s.reg.commands.some((c) => /dash/i.test(c.id)) && !s.reg.settings.some((c) => /dash/i.test(c.id)), "BetterUI alone offers no dashboard");
  console.log(n + " checks, " + bad + " failed"); process.exit(bad ? 1 : 0);
})();
