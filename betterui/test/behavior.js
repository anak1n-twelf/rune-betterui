// Behavior tests for BetterUI 0.4 against the real init.js (fake host). Run: node test/behavior.js [d.ts]
const { loadPlugin, problems, tick, contract } = require("./host");
const L = require("../lang");
let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log("FAIL " + name + (extra ? "  → " + extra : "")); } };

function* walk(n) { if (!n || typeof n !== "object") return; if (Array.isArray(n)) { for (const x of n) yield* walk(x); return; } if (n.__node) { yield n; for (const a of n.args) yield* walk(a); } }
const textOf = (n) => { const out = []; (function rec(x) { if (x == null) return; if (typeof x === "string" || typeof x === "number") { out.push(String(x)); return; } if (Array.isArray(x)) { x.forEach(rec); return; } if (x.__node) x.args.forEach(rec); else if (typeof x === "object") { if (typeof x.label === "string") out.push(x.label); if (typeof x.text === "string") out.push(x.text); if (typeof x.title === "string") out.push(x.title); } })(n); return out.join(" "); };
const propsOf = (n) => Object.assign({}, ...n.args.filter((a) => a && typeof a === "object" && !Array.isArray(a) && !a.__node));
function pressables(tree) { const out = []; for (const n of walk(tree)) { const p = propsOf(n); for (const k of ["onPress", "onChange", "onSubmit"]) if (typeof p[k] === "function") out.push({ n, p, k, text: textOf(n) }); } return out; }
function session(opts) {
  const { reg, prompts, store, named, copies, openedDialogs, openedPanels, submit, announcements, calls, resolvePrompts, toasts, host } = loadPlugin(opts);
  const cb = reg.blocks[0];
  const reset = reg.actions[0];
  const render = (code, sid = "s1") => cb.render(null, { code, language: "ui", sessionId: sid, streaming: false });
  const press = async (code, label, ev, sid) => {
    const t = render(code, sid);
    const hits = pressables(t).filter((x) => x.text.includes(label));
    if (!hits.length) return false;
    const exact = hits.filter((x) => x.text.trim() === label);
    const h = exact.length ? exact[exact.length - 1] : hits[hits.length - 1];
    if (h.p.disabled) return "disabled";
    h.p[h.k](ev || { value: label, checked: true });
    await tick(); await tick();
    return true;
  };
  return { render, press, prompts, reset, reg, store, named, copies, openedDialogs, openedPanels, submit, announcements, calls, resolvePrompts, toasts, host };
}
const has = (tree, s) => textOf(tree).includes(s);

(async () => {
  // ---- W2: undo, modes, reset
  { const s = session(); const code = 'root = Card("Q", [c])\nc = Choice(["Canary", "Rolling"])';
    await s.press(code, "Canary"); ok(s.prompts[0] === "Canary", "choice sends");
    const t = s.render(code); ok(has(t, "Change"), "Change button appears after reply", textOf(t).slice(0, 120));
    await s.press(code, "Rolling"); ok(s.prompts.length === 1, "locked after reply");
    await s.press(code, "Change"); await s.press(code, "Rolling"); ok(s.prompts[1] === "Rolling", "Change unlocks and allows a new answer", JSON.stringify(s.prompts)); }
  { const s = session(); const code = 'root = Card("M", [a])\na = Actions([Button("Uno", reply("uno", "multi")), Button("Dos", reply("dos", "multi"))])';
    await s.press(code, "Uno"); await s.press(code, "Dos"); ok(s.prompts.length === 2, "multi mode allows several replies", JSON.stringify(s.prompts)); }
  // ---- reply sends: HTTP error responses fail with rollback; CanWrite; one send in flight per card; announcements
  { const s = session({ promptResult: { ok: false, status: 500 } }); const code = 'root = Card("Fail", [a])\na = Actions([Button("Enviar", reply("hola"))])';
    const r = await s.press(code, "Enviar"); const t = s.render(code);
    ok(r === true, "failed send: button was pressable", String(r));
    ok(!has(t, "Sent:") && !has(t, "Change"), "failed send rolls back the answer", textOf(t).slice(0, 160));
    ok(s.prompts.length === 0, "failed send records no prompt", JSON.stringify(s.prompts));
    ok(s.calls.promptCalls === 1, "failed send asked the server once", String(s.calls.promptCalls));
    ok(s.toasts.some((x) => !x.ok), "failed send shows an error toast", JSON.stringify(s.toasts));
    ok(s.announcements.some((a) => a.message === "Couldn't send the reply" && a.politeness === "assertive"), "failed send is announced", JSON.stringify(s.announcements)); }
  { const s = session({ promptResult: { ok: true, status: 503, text: "" } }); const code = 'root = Card("Fail2", [a])\na = Actions([Button("Enviar", reply("hola"))])';
    await s.press(code, "Enviar"); const t = s.render(code);
    ok(!has(t, "Sent:") && !has(t, "Change") && s.prompts.length === 0, "HTTP status >= 400 fails the send too", textOf(t).slice(0, 160));
    ok(s.toasts.some((x) => !x.ok), "status error shows an error toast"); }
  { const s = session({ promptResult: () => new Error("offline") }); const code = 'root = Card("Fail3", [a])\na = Actions([Button("Enviar", reply("hola"))])';
    await s.press(code, "Enviar"); const t = s.render(code);
    ok(!has(t, "Sent:") && !has(t, "Change") && s.prompts.length === 0, "a rejected send rolls back the answer", textOf(t).slice(0, 160)); }
  { const s = session({ canWrite: false }); const code = 'root = Card("RO", [a])\na = Actions([Button("Enviar", reply("hola"))])';
    await s.press(code, "Enviar"); const t = s.render(code);
    ok(!has(t, "Sent:") && !has(t, "Change") && s.prompts.length === 0 && s.calls.promptCalls === 0, "Server.CanWrite false blocks the request and rolls back", textOf(t).slice(0, 160) + " calls=" + s.calls.promptCalls);
    ok(s.toasts.some((x) => !x.ok) && s.announcements.some((a) => a.message === "Couldn't send the reply"), "a read-only server says the send failed"); }
  { const s = session(); const code = 'root = Card("Retry", [a])\na = Actions([Button("Enviar", reply("hola"))])';
    await s.press(code, "Enviar"); const t = s.render(code);
    ok(has(t, "Change") && s.prompts[0] === "hola", "a good send answers and records the prompt", textOf(t).slice(0, 120));
    ok(s.announcements.some((a) => a.message === "Reply sent" && a.politeness === "polite"), "good send is announced", JSON.stringify(s.announcements)); }
  { const s = session({ holdPrompt: true }); const code = 'root = Card("Multi", [a])\na = Actions([Button("Uno", reply("uno", "multi")), Button("Dos", reply("dos", "multi"))])';
    const r1 = await s.press(code, "Uno"); const r2 = await s.press(code, "Uno");
    ok(r1 === true && r2 === true, "multi presses during flight are accepted but ignored", String(r1) + " " + String(r2));
    await s.resolvePrompts();
    ok(s.prompts.length === 1 && s.prompts[0] === "uno", "two quick clicks on a multi card send one prompt", JSON.stringify(s.prompts));
    await s.press(code, "Dos"); await s.resolvePrompts();
    ok(s.prompts.length === 2 && s.prompts[1] === "dos", "after the send finishes a multi card sends again", JSON.stringify(s.prompts)); }
  { let tries = 0; const s = session({ promptResult: () => (++tries === 1 ? { ok: false, status: 500 } : { ok: true, status: 200 }) }); const code = 'root = Card("Again", [a])\na = Actions([Button("Uno", reply("uno", "multi")), Button("Dos", reply("dos", "multi"))])';
    await s.press(code, "Uno"); ok(s.prompts.length === 0, "failed multi send records nothing");
    await s.press(code, "Uno"); ok(s.prompts.length === 1 && s.prompts[0] === "uno", "a multi card can retry after a failed send", JSON.stringify(s.prompts)); }
  { const s = session(); const code = 'root = Card("R", [a])\na = Actions([Button("Va", reply("va")), Button("Limpiar", reset())])';
    await s.press(code, "Va"); await s.press(code, "Limpiar"); await s.press(code, "Va"); ok(s.prompts.length === 2, "reset() unlocks", JSON.stringify(s.prompts)); }
  // ---- W2: stable id
  { const s = session(); const a = 'root = Card("Viaje", [st], {id: "viaje"})\n$n = 1\nst = Actions([Button("Más", set($n, $n + 1)), Text("n=" + $n)])';
    await s.press(a, "Más"); await s.press(a, "Más");
    const b = 'root = Card("Viaje v2", [Text("ahora n=" + $n)], {id: "viaje"})\n$n = 1';
    ok(has(s.render(b), "ahora n=3"), "stable id keeps state across programs", textOf(s.render(b))); }
  // ---- W2: shared @state
  { const s = session(); const a = 'root = Card("A", [b])\n@total = 10\nb = Actions([Button("Sube", set(@total, @total + 5))])';
    await s.press(a, "Sube");
    const b = 'root = Card("B", [Text("total=" + @total)])';
    ok(has(s.render(b), "total=15"), "@shared read by another card", textOf(s.render(b)));
    ok(!has(s.render(b, "s2"), "total=15"), "@shared is per session"); }
  // ---- W2: toggleIn / remove
  { const s = session(); const a = 'root = Card("T", [b])\n$l = ["a"]\nb = Actions([Button("TB", toggleIn($l, "b")), Button("TA", toggleIn($l, "a")), Button("RB", remove($l, "b")), Text("l=" + join($l, "|"))])';
    await s.press(a, "TB"); ok(has(s.render(a), "l=a|b"), "toggleIn adds", textOf(s.render(a)));
    await s.press(a, "TA"); ok(has(s.render(a), "l=b"), "toggleIn removes");
    await s.press(a, "RB"); ok(/\bl=(?:\s|$)/.test(textOf(s.render(a))), "remove", textOf(s.render(a))); }
  // ---- W2: num
  for (const [i, o] of [["1.240,50", 1240.5], ["12,5", 12.5], ["1,240.50", 1240.5], ["1,240", 1240], ["0,5", 0.5], ["€ 1.000,00", 1000], ["-3,25", -3.25], ["48210", 48210], ["1.5", 1.5]]) ok(L.num(i) === o, `num(${i}) = ${o}`, String(L.num(i)));
  // ---- W3: validation
  { const s = session(); const code = 'root = Card("F", [f])\n$mail = ""\nf = Form([Input("Email", $mail, "tu@mail", {required: true, type: "email"}), Actions([Submit("Enviar", reply("mail " + $mail))])])';
    const r1 = await s.press(code, "Enviar"); ok(r1 === "disabled" && s.prompts.length === 0, "submit blocked while required email empty", String(r1));
    const t = s.render(code); const field = [...walk(t)].find((n) => n.__node === "field");
    ok(!!field, "email renders a field");
    if (field) { const ed = propsOf(field).editor; ed.SetText("ana@"); s.render(code); }
    // simulate the editor change hook: components bind via Changed; set state directly through press of text change is not possible, so check invalid after setting var
  }
  { const s = session(); const code = 'root = Card("P", [f])\n$pw = ""\nf = Form([Input("Clave", $pw, "", {type: "password"}), Actions([Submit("Ok", reply("ok"))])])';
    const t = s.render(code); const field = [...walk(t)].find((n) => n.__node === "field"); ok(field && propsOf(field).secure === true, "password → secure field"); }
  // ---- W3: lock coherence
  { const s = session(); const code = 'root = Card("L", [f])\n$on = false\nf = Form([Toggle("Avisos", $on), Actions([Submit("Ir", reply("ir"))])])';
    await s.press(code, "Ir"); const t = s.render(code);
    const tg = pressables(t).find((x) => x.text.includes("Avisos")); ok(!tg || tg.p.disabled === true, "toggle disabled after reply", tg && JSON.stringify(Object.keys(tg.p))); }
  // ---- W3: MultiSelect, Choice multi, Wizard
  { const s = session(); const code = 'root = Card("MS", [m, Text("v=" + join($v, ","))])\n$v = []\nm = MultiSelect("Extras", ["A", "B", "C"], $v, {max: 2})';
    await s.press(code, "A"); await s.press(code, "C"); ok(has(s.render(code), "v=A,C"), "MultiSelect stores values", textOf(s.render(code)).slice(0, 200)); }
  { const s = session(); const code = 'root = Card("CM", [c])\nc = Choice("Elige", ["Rojo", "Azul", "Verde"], {multi: true})';
    await s.press(code, "Rojo"); await s.press(code, "Verde"); ok(s.prompts.length === 0, "multi choice does not send on pick");
    const t = s.render(code); const send = pressables(t).filter((x) => /send|enviar/i.test(x.text)).pop();
    if (send) { send.p[send.k]({}); await tick(); await tick(); }
    ok(s.prompts[0] === "Rojo, Verde", "multi choice sends joined picks", JSON.stringify(s.prompts)); }
  { const s = session(); const code = 'root = Card("W", [w])\n$p = 0\n$n = 2\nw = Wizard("Reserva", [Step("Uno", [Text("paso uno")]), Step("Dos", [Text("paso dos")])], $p, reply("fin " + $n))';
    ok(has(s.render(code), "paso uno") && !has(s.render(code), "paso dos"), "wizard shows only step 1");
    const t = s.render(code); const next = pressables(t).find((x) => /next|siguiente/i.test(x.text));
    ok(!!next, "wizard has next", textOf(t)); if (next) { next.p[next.k]({}); await tick(); }
    ok(has(s.render(code), "paso dos"), "wizard advances", textOf(s.render(code)));
    const t2 = s.render(code); const fin = pressables(t2).filter((x) => !/back|anterior|previous/i.test(x.text) && !(x.p.key || "").startsWith("betterui.act.")).pop(); if (fin) { fin.p[fin.k]({}); await tick(); await tick(); }
    ok(s.prompts[0] === "fin 2", "wizard final action", JSON.stringify(s.prompts)); }
  // ---- W4: themes, bar color, charts
  { const s = session(); const a = s.render('root = Card("T", [Text("x")])'); const b = s.render('root = Card("T", [Text("x")], {theme: "neon-eva"})');
    ok(JSON.stringify(a) !== JSON.stringify(b), "theme changes the card"); }
  { const P = require("../palette"); ok(P.THEMES && Object.keys(P.THEMES).length >= 8, "8 themes", P.THEMES && Object.keys(P.THEMES).join(","));
    const keys = Object.keys(P.DARK); for (const [n, th] of Object.entries(P.THEMES || {})) { const miss = keys.filter((k) => th[k] === undefined); ok(!miss.length, `theme ${n} has every key`, miss.join(",")); } }
  { const s = session(); const r = s.render('root = Card("C", [BarChart("B", ["a", "b"], [Series("x", [1, 2], "danger")])])'); ok(!!r, "barchart with series color renders"); }
  for (const c of ['StackedBarChart("S", ["a", "b"], [Series("x", [1, 2]), Series("y", [2, 1])])', 'FunnelChart("F", [["V", 1000], ["A", 300]])', 'ScatterChart("Sc", [Series("A", [[1, 2], [3, 4]])])', 'Heatmap("H", ["r1", "r2"], ["c1", "c2"], [[1, 2], [3, 4]])',
    'Sources([["Doc", "https://example.com/x", "extracto"]])', 'Rich([["hola "], ["negrita", "strong"], ["link", "https://example.com"]])', 'DiffCard("a.js", "const a = 1", "const a = 2")', 'DataTable(["N", "V"], [["a", 2], ["b", 1]], {search: true, sort: true, pageSize: 1})',
    'Video("https://example.com/v.mp4", "Demo")', 'Carousel(["https://example.com/a.png", "https://example.com/b.png"], "Fotos")', 'ProductCard("Silla", "https://example.com/s.png", 49, 4.5, reply("comprar"))', 'Ticker("NVDA", 131.2, "+2.1%", [1, 2, 3])', 'Weather("Madrid", 18, "Despejado", [["Vie", 21]])', 'Kanban([["Por hacer", ["a", "b"]], ["Hecho", ["c"]]], $tab)']) {
    const s = session(); problems.length = 0; const t = s.render('root = Card("X", [x])\nx = ' + c);
    const nodes = [...walk(t)].length; ok(nodes > (c.startsWith("Rich") ? 1 : 6), `${c.split("(")[0]} renders (${nodes} nodes)`); ok(!problems.length, `${c.split("(")[0]} props valid`, problems.slice(0, 3).join("; ")); }
  { const s = session(); const code = 'root = Card("T", [t])\nt = Table(["Modelo", "A", "B"], [["x", "$0,11", "$0,53"], ["y", "$0,60", "$0,40"], ["Total", "$0,71", "$0,93"]], {striped: true, compact: true, total: true, highlight: "rowmin", caption: "Fuente: pruebas"})';
    const t = s.render(code); const txt = textOf(t); ok(txt.includes("Fuente: pruebas") && txt.includes("$0,11") && txt.includes("Total"), "Table with striped/compact/total/highlight/caption renders", txt.slice(0, 160));
    ok(!JSON.stringify(t).includes("scrollX"), "a table with few columns fills the card (no scroll frame)"); }
  { const s = session(); const code = 'root = Card("D", [d])\nd = DataTable(["N", "V"], [["b", 2], ["a", 1], ["c", 3]], {sort: true})';
    const t = s.render(code); const hdr = pressables(t).find((x) => x.text.trim() === "N" || x.text.includes("N")); if (hdr) { hdr.p[hdr.k]({}); await tick(); }
    const txt = textOf(s.render(code)); ok(txt.indexOf("a") < txt.indexOf("b") && txt.indexOf("b") < txt.indexOf("c"), "DataTable sorts on header press", txt.slice(0, 80)); }
  // ---- typing: validation after input, valid submit sends, password not persisted
  { const s = session(); const code = 'root = Card("F2", [f])\n$mail = ""\nf = Form([Input("Email", $mail, "tu@mail", {required: true, type: "email"}), Actions([Submit("Enviar", reply("mail " + $mail))])])';
    const typeIn = (txt) => { const t = s.render(code); const fld = [...walk(t)].find((n) => n.__node === "field"); propsOf(fld).editor.SetText(txt); };
    typeIn("ana@"); await tick();
    const t1 = s.render(code); const f1 = [...walk(t1)].find((n) => n.__node === "field");
    ok(propsOf(f1).invalid === true, "bad email marked invalid after typing", JSON.stringify(propsOf(f1)).slice(0, 120));
    await s.press(code, "Enviar"); ok(s.prompts.length === 0, "bad email not sent", JSON.stringify(s.prompts));
    typeIn("ana@x.com"); await tick();
    const r = await s.press(code, "Enviar"); ok(s.prompts[0] === "mail ana@x.com", "valid email sent", String(r) + " " + JSON.stringify(s.prompts)); }
  { const s = session(); const code = 'root = Card("PW", [f])\n$pw = ""\n$user = ""\nf = Form([Input("Usuario", $user), Input("Clave", $pw, "", {type: "password"}), Actions([Submit("Ok", reply("ok"))])])';
    const t = s.render(code); const fields = [...walk(t)].filter((n) => n.__node === "field");
    propsOf(fields[0]).editor.SetText("ana"); propsOf(fields[1]).editor.SetText("hunter2"); await tick(); await new Promise((r) => setTimeout(r, 10));
    await s.press(code, "Ok"); await new Promise((r) => setTimeout(r, 10));
    const dump = JSON.stringify(s.store); ok(dump.includes("ana"), "normal field persisted", dump.slice(0, 160)); ok(!dump.includes("hunter2"), "password NOT persisted", dump.slice(0, 200)); }
  // ---- 0.6 style: settings, pill, precedence, mode guard
  { const { reg, named } = loadPlugin(); const cb = reg.blocks[0];
    const fillOf = (sid) => { const t = cb.render(null, { code: 'root = Card("S", [a])\na = Actions([Button("Go", reply("go"))])', language: "ui", sessionId: sid, streaming: false }); return [...walk(t)].map(propsOf).filter((p) => typeof p.fill === "string").map((p) => p.fill.toLowerCase()).join(","); };
    const base = fillOf("a1");
    ok(reg.pages.length === 1 && reg.pages[0].title === "BetterUI", "BetterUI has its own settings page");
    ok(reg.settings.length === 0 && reg.pills.length === 0, "no loose setting rows or composer pill");
    const page = () => reg.pages[0].render(null, {});
    const press = (key) => propsOf([...walk(page())].find((n) => n.__node === "button" && propsOf(n).key === key)).onPress();
    const tabsOf = () => [...walk(page())].filter((n) => n.__node === "button" && /^betterui\.tab\./.test(propsOf(n).key || "")).map(propsOf);
    ok(tabsOf().map((b) => b.key.slice(13)).join() === "cards,board,reactions" || tabsOf().map((b) => b.key.slice(13)).join() === "cards,reactions", "the page has its tabs", tabsOf().map((b) => b.key).join());
    ok([...walk(page())].filter((n) => n.__node === "select").length === 0, "the gallery is the only way to pick a style, not a list too");
    const tiles = [...walk(page())].filter((n) => n.__node === "frame" && /^betterui\.tile\.[a-z-]+$/.test(propsOf(n).key || ""));
    ok(tiles.length === 9 && propsOf(tiles[0]).key === "betterui.tile.dark", "the gallery shows the 9 dark styles, Apple first", String(tiles.length));
    propsOf(tiles.find((n) => propsOf(n).key === "betterui.tile.nordic-frost")).onPress();
    ok(named.styleDark === "nordic-frost", "a tile saves the global dark style");
    const g = fillOf("a2"); ok(g.includes("#a8c0d812") && !base.includes("#a8c0d812"), "global style changes the card colors", base + " → " + g);
    press("betterui.mode.light");
    { const light = [...walk(page())].filter((n) => n.__node === "frame" && /^betterui\.tile\.[a-z-]+$/.test(propsOf(n).key || ""));
      ok(light.length === 8, "the other mode shows its 8 styles", String(light.length));
      propsOf(light.find((n) => propsOf(n).key === "betterui.tile.bauhaus")).onPress();
      ok(named.styleLight === "bauhaus" && named.styleDark === "nordic-frost", "a light style leaves the dark one alone"); }
    press("betterui.mode.dark");
    reg.pages[0].render(null, { target: "betterui-reactions" });
    ok(tabsOf().find((b) => b.variant === "primary").key === "betterui.tab.reactions", "search opens the tab of what it found");
    press("betterui.tab.cards");
    ok(tabsOf().find((b) => b.variant === "primary").key === "betterui.tab.cards", "and the user can leave it");
    const tileOf = (id) => [...walk(page())].find((n) => n.__node === "frame" && propsOf(n).key === "betterui.tile." + id);
    propsOf(tileOf("ocean-deep")).onPress();
    ok(named.styleDark === "ocean-deep", "clicking a gallery tile picks the style");
    ok(propsOf(tileOf("ocean-deep")).borderWidth === 2 && propsOf(tileOf("nordic-frost")).borderWidth === 1, "only the picked tile is marked");
    ok(fillOf("a4").includes("#2bb3a31a"), "the picked style reaches the cards");
    propsOf(tileOf("nordic-frost")).onPress();
    const explicit = cb.render(null, { code: 'root = Card("E", [a], {theme: "ocean-deep"})\na = Actions([Button("Go", reply("go"))])', language: "ui", sessionId: "a3", streaming: false });
    const ef = [...walk(explicit)].map(propsOf).filter((p) => typeof p.fill === "string").map((p) => p.fill.toLowerCase()).join(",");
    ok(ef.includes("#2bb3a31a") && !ef.includes("#a8c0d812"), "a theme the card names still wins", ef); }
  // ---- saved cards: pin/unpin, copy program, expand, panel, import
  { const s = session(); const code = 'root = Card("Viaje guardado", [a])\n$n = 1\na = Actions([Button("Más", set($n, $n + 1)), Text("n=" + $n)])';
    await s.press(code, "Más");
    await s.press(code, "Pin");
    const saved1 = s.named.saved && s.named.saved.items;
    ok(saved1 && saved1.length === 1, "Pin saves one snapshot", JSON.stringify(s.named.saved));
    const snap = saved1 && saved1[0];
    ok(!!snap && snap.title === "Viaje guardado" && snap.kind === "Card" && snap.code.includes("Viaje guardado") && snap.vars.n === 2 && snap.sessionId === "s1" && !!snap.theme && !!snap.createdAt && !!snap.sourceBlockId && !!snap.id, "snapshot carries the required fields", JSON.stringify(snap));
    await s.press(code, "Unpin");
    ok(s.named.saved.items.length === 0, "Unpin removes the snapshot (dedupe by source+code)");
    await s.press(code, "Pin");
    ok(s.named.saved.items.length === 1, "re-Pin saves again without duplicating");
    await s.press(code, "Copy program");
    ok(s.copies.some((c) => c.includes("<!--betterui") && c.includes("Viaje guardado")), "Copy program copies the comment transport", JSON.stringify(s.copies));
    const cmd = s.reg.commands.find((c) => c.id === "saved");
    ok(!!cmd, "saved command registered");
    if (cmd) { cmd.run(); ok(s.openedPanels.includes("saved"), "saved command opens the panel"); }
    await s.press(code, "Expand");
    const opened = s.openedDialogs.filter((d) => d.id === "expand").pop();
    ok(!!opened && !!(opened.props && opened.props.key), "Expand opens the expand dialog for this block", JSON.stringify(s.openedDialogs));
    const dlg = s.reg.dialogs.find((d) => d.id === "expand");
    ok(!!dlg && has(dlg.render(null, opened.props), "Viaje guardado"), "expanded dialog renders the same card");
    const panel = s.reg.panels.find((p) => p.id === "saved");
    ok(!!panel, "saved panel registered");
    let pt = panel.render(null, { sessionId: "s1" });
    ok(has(pt, "Viaje guardado"), "panel lists the snapshot", textOf(pt).slice(0, 160));
    const openBtn = pressables(pt).filter((x) => x.text.includes("Open")).pop();
    if (openBtn) { openBtn.p[openBtn.k]({}); await tick(); }
    const openedSaved = s.openedDialogs.filter((d) => d.id === "expand" && d.props && d.props.savedId).pop();
    ok(!!openedSaved && has(dlg.render(null, openedSaved.props), "Viaje guardado"), "panel Open shows the saved card in the dialog", JSON.stringify(s.openedDialogs));
    const fld = [...walk(pt)].find((n) => n.__node === "field");
    if (fld) { propsOf(fld).editor.SetText("sin-coincidencia"); await tick(); }
    pt = panel.render(null, { sessionId: "s1" });
    ok(has(pt, "No saved cards yet"), "panel search filters the list", textOf(pt).slice(0, 160));
    if (fld) { propsOf(fld).editor.SetText(""); await tick(); }
    pt = panel.render(null, { sessionId: "s1" });
    const del = pressables(pt).filter((x) => x.text.includes("Delete")).pop();
    ok(!!del, "panel row has Delete");
    if (del) { del.p[del.k]({}); await tick(); }
    ok(s.named.saved.items.length === 0, "panel Delete removes the snapshot"); }
  { const s = session(); const code = 'root = Card("PW2", [f])\n$pw = ""\n$user = ""\nf = Form([Input("Usuario", $user), Input("Clave", $pw, "", {type: "password"})])';
    const t = s.render(code); const fields = [...walk(t)].filter((n) => n.__node === "field");
    propsOf(fields[0]).editor.SetText("ana"); propsOf(fields[1]).editor.SetText("hunter2"); await tick(); await new Promise((r) => setTimeout(r, 10));
    await s.press(code, "Pin");
    const dump = JSON.stringify(s.named.saved || {});
    ok(dump.includes("ana"), "snapshot keeps public vars", dump.slice(0, 200));
    ok(!dump.includes("hunter2"), "snapshot never keeps secrets", dump.slice(0, 200)); }
  { const s = session(); const dlg = s.reg.dialogs.find((d) => d.id === "import");
    ok(!!dlg, "import dialog registered");
    let t = dlg.render(null, {});
    let fld = [...walk(t)].find((n) => n.__node === "field");
    ok(!!fld, "import dialog has an editor");
    if (fld) { propsOf(fld).editor.SetText(String.fromCharCode(96, 96, 96) + "ui\nroot = Card(\"Importada\", [Text(\"hola import\")])\n" + String.fromCharCode(96, 96, 96)); await tick(); }
    t = dlg.render(null, {});
    ok(has(t, "hola import"), "import previews the pasted program", textOf(t).slice(0, 220));
    const save = pressables(t).filter((x) => x.text.includes("Save")).pop();
    ok(!!save, "import dialog has Save");
    if (save) { save.p[save.k]({}); await tick(); }
    ok(s.named.saved && s.named.saved.items.length === 1 && s.named.saved.items[0].title === "Importada", "import saves the snapshot", JSON.stringify(s.named.saved));
    fld = [...walk(dlg.render(null, {}))].find((n) => n.__node === "field");
    if (fld) { propsOf(fld).editor.SetText("@@@ no es programa"); await tick(); }
    const bad = dlg.render(null, {});
    ok(has(bad, "look valid") || has(bad, "válido"), "import rejects an invalid program", textOf(bad).slice(0, 220)); }
  // ---- copy actions: Code, DiffCard unified diff, DataTable CSV
  { const enL = require("../locales/en.json"); const esL = require("../locales/es.json");
    ok(enL.copy === "Copy" && enL.copyCsv === "Copy CSV" && esL.copy === "Copiar" && esL.copyCsv === "Copiar CSV", "copy/copyCsv keys in en and es locales", JSON.stringify([enL.copy, enL.copyCsv, esL.copy, esL.copyCsv])); }
  { const s = session(); const code = 'root = Card("C", [x])\nx = Code("const x = 1", "ts")';
    ok(has(s.render(code), "Copy"), "Code shows a discreet Copy action", textOf(s.render(code)).slice(0, 160));
    await s.press(code, "Copy");
    ok(s.copies[s.copies.length - 1] === "const x = 1", "Code Copy copies the exact code", JSON.stringify(s.copies)); }
  { const s = session(); const code = 'root = Card("D", [d])\nd = DiffCard("a.js", "const a = 1\\nconst b = 2\\nlog(a)", "const a = 1\\nconst b = 3\\nlog(b)")';
    const t = s.render(code);
    const head = pressables(t).filter((x) => { const k = String(x.p.key || ""); return k.endsWith(".copy") && k.indexOf(".before.copy") < 0 && k.indexOf(".after.copy") < 0; }).pop();
    ok(!!head, "DiffCard header has a Copy action", pressables(t).map((x) => x.p.key).join(","));
    if (head) { head.p[head.k]({}); await tick(); }
    const copied = s.copies[s.copies.length - 1] || "";
    ok(copied.indexOf("--- a/a.js") === 0 && copied.includes("-const b = 2") && copied.includes("+const b = 3") && copied.includes(" const a = 1") && copied.includes("-log(a)") && copied.includes("+log(b)"), "DiffCard Copy copies a unified diff", copied);
    const beforeBtn = pressables(s.render(code)).filter((x) => String(x.p.key || "").endsWith(".before.copy")).pop();
    if (beforeBtn) { beforeBtn.p[beforeBtn.k]({}); await tick(); }
    ok(s.copies[s.copies.length - 1] === "const a = 1\nconst b = 2\nlog(a)", "DiffCard fallback Code Copy copies only the before side", JSON.stringify(s.copies[s.copies.length - 1])); }
  { const s = session(); const cell = "'" + 'dice "hola"' + "'";
    const code = 'root = Card("T", [t])\nt = DataTable(["Nombre", "Nota"], [["Ana, la", ' + cell + '], ["Luis", 7]], {pageSize: 1})';
    ok(has(s.render(code), "Copy CSV"), "DataTable shows Copy CSV", textOf(s.render(code)).slice(0, 200));
    await s.press(code, "Copy CSV");
    const csvExpected = 'Nombre,Nota\r\n"Ana, la","dice ""hola"""\r\nLuis,7';
    ok(s.copies[s.copies.length - 1] === csvExpected, "Copy CSV copies header + all rows (not just the page) with CSV quoting", JSON.stringify(s.copies[s.copies.length - 1])); }
  { const loaded = loadPlugin({ clipboard: true }); const cb2 = loaded.reg.blocks[0];
    const code2 = 'root = Card("C", [x])\nx = Code("const z = 9", "ts")';
    const tree2 = cb2.render(null, { code: code2, language: "ui", sessionId: "s1", streaming: false });
    const btn2 = pressables(tree2).filter((x) => x.text.trim() === "Copy").pop();
    ok(!!btn2, "Code Copy renders under a Clipboard host");
    if (btn2) { btn2.p[btn2.k]({}); await tick(); }
    ok(loaded.copies.includes("const z = 9") && loaded.clipboardCopies.length === 0, "copy uses System, the host's only clipboard", JSON.stringify({ clipboardCopies: loaded.clipboardCopies, copies: loaded.copies })); }
  { const loaded = loadPlugin({ noSystemCopy: true }); const cb3 = loaded.reg.blocks[0];
    const code3 = 'root = Card("C", [x])\nx = Code("const z = 9", "ts")';
    const tree3 = cb3.render(null, { code: code3, language: "ui", sessionId: "s1", streaming: false });
    const btn3 = pressables(tree3).filter((x) => x.text.trim() === "Copy").pop();
    let threw = false;
    try { if (btn3) { btn3.p[btn3.k]({}); await tick(); } } catch (e) { threw = true; }
    ok(!threw && loaded.copies.length === 0 && loaded.toasts.some((x) => !x.ok), "no clipboard service: press does not throw and copyFailed toast shows", JSON.stringify(loaded.toasts)); }
  // ---- 1.22: Slider, Tabs/Collapsible (fallbacks in 1.21), Markdown onLink, Composer.Submitted retirement
  if (contract !== "1.21") {
    { const s = session(); const code = 'root = Card("Sl", [sl, Text("n=" + $n)])\n$n = 20\nsl = Slider("Presupuesto", $n, 0, 100, 5)';
      const t = s.render(code); const n0 = [...walk(t)].find((n) => n.__node === "slider"); const p0 = n0 ? propsOf(n0) : {};
      ok(!!n0 && p0.value === 20 && p0.min === 0 && p0.max === 100 && p0.step === 5 && p0.label === "Presupuesto" && p0.showValue === true, "Slider renders ui.slider with value/range/step/label", JSON.stringify(p0));
      p0.onChange({ numberValue: 35, committed: false }); await tick(); await tick();
      const t1 = s.render(code); const p1 = propsOf([...walk(t1)].find((n) => n.__node === "slider"));
      ok(p1.value === 35 && has(t1, "n=20"), "Slider tracks drag locally without writing the binding", JSON.stringify({ v: p1.value, text: textOf(t1).slice(0, 80) }));
      p1.onChange({ numberValue: 40, committed: true }); await tick(); await tick();
      const t2 = s.render(code); const p2 = propsOf([...walk(t2)].find((n) => n.__node === "slider"));
      ok(p2.value === 40 && has(t2, "n=40"), "Slider writes the bound $var on committed", JSON.stringify({ v: p2.value, text: textOf(t2).slice(0, 80) })); }
    { const s = session(); const code = 'root = Card("Sh", [sl, Text("v=" + @lim)])\n@lim = 10\nsl = Slider("Límite", @lim, 0, 50)';
      const p0 = propsOf([...walk(s.render(code))].find((n) => n.__node === "slider"));
      p0.onChange({ numberValue: 25, committed: false }); await tick(); await tick();
      ok(has(s.render(code), "v=10"), "Slider does not write @var before committed", textOf(s.render(code)).slice(0, 80));
      const p1 = propsOf([...walk(s.render(code))].find((n) => n.__node === "slider"));
      p1.onChange({ numberValue: 25, committed: true }); await tick(); await tick();
      ok(has(s.render(code), "v=25"), "Slider writes @var on committed", textOf(s.render(code)).slice(0, 80)); }
    { const s = session(); const code = 'root = Card("Tbs", [tb])\ntb = Tabs(["Uno", "Dos"], [Text("primero"), Text("segundo")], $tab)\n$tab = "Uno"';
      const t = s.render(code); const tb = [...walk(t)].find((n) => n.__node === "tabs"); const p = tb ? propsOf(tb) : {};
      ok(!!tb && Array.isArray(p.items) && p.items.length === 2 && p.value === "0" && p.items[0].label === "Uno", "Tabs renders ui.tabs with same program syntax", JSON.stringify(p.items));
      ok(has(t, "primero") && !has(t, "segundo"), "Tabs shows the active panel");
      p.onChange({ value: "1" }); await tick(); await tick();
      const t2 = s.render(code); ok(has(t2, "segundo") && !has(t2, "primero"), "Tabs picks the chosen panel", textOf(t2).slice(0, 100)); }
    { const s = session(); const code = 'root = Card("Col", [dis])\ndis = Disclosure("Más", Text("Oculto"))';
      const t = s.render(code); const c0 = [...walk(t)].find((n) => n.__node === "collapsible"); const p = c0 ? propsOf(c0) : {};
      ok(!!c0 && p.title === "Más" && p.open === false, "Disclosure renders ui.collapsible closed", JSON.stringify(p));
      p.onToggle({ open: true }); await tick(); await tick();
      const t2 = s.render(code); const p2 = propsOf([...walk(t2)].find((n) => n.__node === "collapsible"));
      ok(p2.open === true && has(t2, "Oculto"), "Collapsible toggles open and shows its content", textOf(t2).slice(0, 120)); }
  } else {
    // 1.21 host: Slider falls back to Stepper, Tabs to the segmented control, Disclosure to its own header.
    { const s = session(); const code = 'root = Card("Sl", [sl, Text("n=" + $n)])\n$n = 20\nsl = Slider("Presupuesto", $n, 0, 100, 5)';
      const t = s.render(code); ok(![...walk(t)].some((n) => n.__node === "slider"), "1.21: no ui.slider node"); ok(has(t, "Presupuesto"), "1.21: Slider fallback shows its label", textOf(t).slice(0, 160));
      await s.press(code, "Increase"); await tick(); await tick(); ok(has(s.render(code), "n=25"), "1.21: Slider fallback stepper writes $n", textOf(s.render(code)).slice(0, 120)); }
    { const s = session(); const code = 'root = Card("Tbs", [tb])\ntb = Tabs(["Uno", "Dos"], [Text("primero"), Text("segundo")], $tab)\n$tab = "Uno"';
      const t = s.render(code); ok(![...walk(t)].some((n) => n.__node === "tabs"), "1.21: no ui.tabs node");
      ok(has(t, "primero") && !has(t, "segundo"), "1.21: Tabs fallback shows the active panel");
      await s.press(code, "Dos"); await tick(); await tick(); const t2 = s.render(code); ok(has(t2, "segundo") && !has(t2, "primero"), "1.21: Tabs fallback picks the chosen panel", textOf(t2).slice(0, 100)); }
    { const s = session(); const code = 'root = Card("Col", [dis])\ndis = Disclosure("Más", Text("Oculto"))';
      const t = s.render(code); ok(![...walk(t)].some((n) => n.__node === "collapsible"), "1.21: no ui.collapsible node"); ok(!has(t, "Oculto"), "1.21: Disclosure fallback starts closed");
      await s.press(code, "Más"); await tick(); await tick(); const t2 = s.render(code); ok(has(t2, "Oculto"), "1.21: Disclosure fallback toggles open", textOf(t2).slice(0, 120)); }
  }
  { const s = session(); const code = 'root = Card("Md", [m])\nm = Markdown("[Docs](https://example.com/docs)")';
    const t = s.render(code); const md = [...walk(t)].find((n) => n.__node === "markdown"); const p = md ? propsOf(md) : {};
    ok(typeof p.onLink === "function", "Markdown exposes onLink");
    if (p.onLink) { p.onLink({ href: "https://example.com/docs" }); await tick(); }
    ok(s.copies.includes("https://example.com/docs"), "Markdown link copies the URL like Link", JSON.stringify(s.copies)); }
  { const s = session(); const a = 'root = Card("Old", [c])\nc = Choice(["Sí", "No"])'; const b = 'root = Card("Other", [c])\nc = Choice(["Sí", "No"])';
    const beforeA = s.render(a, "s1"); s.render(b, "s2");
    ok(!has(beforeA, "Closed"), "active card does not show closed indicator");
    s.submit({ sessionId: "s1", directory: "/tmp", mode: "default" });
    const afterA = s.render(a, "s1");
    ok(!!afterA, "Composer submit keeps a retired card visible");
    ok(has(afterA, "Closed"), "retired card shows discreet closed indicator", textOf(afterA).slice(0, 120));
    await s.press(a, "Sí", undefined, "s1"); ok(s.prompts.length === 0, "Composer submit locks an unanswered card in that session", JSON.stringify(s.prompts));
    const afterB = s.render(b, "s2");
    ok(!!afterB && !has(afterB, "Closed"), "Composer submit leaves other sessions' cards alone");
    s.submit({ sessionId: "s2", directory: "/tmp", mode: "default" });
    await s.press(b, "Sí", undefined, "s2"); ok(s.prompts.length === 0, "Composer submit locks the other session's card on its own submit", JSON.stringify(s.prompts)); }
  { const s = session(); const code = 'root = Card("Answered", [c])\nc = Choice(["Sí", "No"])';
    await s.press(code, "Sí"); s.submit({ sessionId: "s1", directory: "/tmp", mode: "default" });
    const ansTree = s.render(code);
    ok(has(ansTree, "Change") && !has(ansTree, "Closed"), "Composer submit leaves an answered card visible without closed indicator"); }
  { const s = session(); const page = s.reg.pages && s.reg.pages[0];
    ok(!!page && typeof page.render === "function", "Settings page is registered");
    if (page && typeof page.render === "function") {
      const pt = page.render();
      ok(has(pt, "Sample card") && has(pt, "€48,210"), "Settings page renders live style preview card", textOf(pt).slice(0, 160));
    } }
  { const s = session(); const body = "12-22 in (30-56 cm) acumuladas entre el lunes y el martes por la noche; rachas de hasta 45 mph el lunes";
    const t = s.render('root = Card("Telluride", [Notice("Nieve fuerte", "' + body + '", "warning")])');
    const txt = [...walk(t)].find((n) => n.__node === "text" && String(n.args[0] || "").includes("rachas"));
    const p = txt && txt.args.length === 2 ? txt.args[1] : {};
    ok(!!txt && txt.args.length === 2 && p.wrap === true && p.w === "full" && p.shrink === true,
      "Notice body merges props into 2-arg ui.text with wrap/full/shrink", JSON.stringify(txt && txt.args)); }
  { const s = session();
    const t = s.render('root = Card("Escena A", [Metrics([Metric("Coste", "≈$1.04"), Metric("Salida", "10,03 s · 1080p"), Metric("Generación", "58,8 s"), Metric("Peso", "11,47 MB")])])');
    const metricRows = [...walk(t)].filter((n) => n.__node === "row" && /\.k\d+\.0\.r\d+$/.test(String(propsOf(n).key || "")));
    const longMetric = [...walk(t)].find((n) => n.__node === "metric" && String(propsOf(n).text || "").includes("1080p"));
    const shortMetric = [...walk(t)].find((n) => n.__node === "metric" && propsOf(n).text === "≈$1.04");
    ok(metricRows.length === 2, "Metrics with 4 wide values wraps into 2 rows of 2", "rows=" + metricRows.length);
    ok(!!longMetric && propsOf(longMetric).size < 24 && !!shortMetric && propsOf(shortMetric).size === 30,
      "Long Metric value scales down while short value stays 30pt", JSON.stringify({ long: longMetric && propsOf(longMetric).size, short: shortMetric && propsOf(shortMetric).size })); }
  { const s = session();
    const rowsOf = (t) => [...walk(t)].filter((n) => n.__node === "row" && /\.k\d+\.0\.r\d+$/.test(String(propsOf(n).key || "")));
    const t1 = s.render('root = Card("M1", [Metrics([Metric("A", 1), Metric("B", 2), Metric("C", 3), Notice("T", "a very long notice body")])])');
    ok(rowsOf(t1).length === 1, "Metrics ignores non-Metric children when sizing value columns", "rows=" + rowsOf(t1).length);
    const t2 = s.render('root = Card("M2", [Metrics([Metric("A", 1), "", Metric("B", 2), Metric("C", 3)])])');
    const fillers = [...walk(t2)].filter((n) => /\.e\d+$/.test(String(propsOf(n).key || "")));
    ok(fillers.length === 0, "Metrics children that draw nothing do not take a column", "fillers=" + fillers.length);
    const t3 = s.render('root = Card("M3", [Metrics([Metric("A", 1), Metric("B", 2)])])');
    ok(has(t3, "A") && has(t3, "B"), "Metrics renders its metrics"); }
  { const loaded = loadPlugin({ noComposer: true }); const cb = loaded.reg.blocks[0];
    let threw = false; try { const t = cb.render(null, { code: 'root = Card("NoC", [Text("ok")])', language: "ui", sessionId: "s1", streaming: false }); threw = !t; } catch (e) { threw = true; }
    ok(!threw, "plugin loads and renders without Composer service"); }
  // (summary moved below, after the final-review cases)

  // ---- final review: DialogProps.data, saved theme, import @isolation + export roundtrip, pin icon
  { const s = session(); const code = 'root = Card("ThemeSnap", [a])\na = Actions([Button("Go", reply("go"))])';
    const t0 = s.render(code);
    const pinBtn = pressables(t0).find((x) => String(x.p.key || "").indexOf("betterui.act.pin") === 0);
    ok(!!pinBtn && pinBtn.p.icon !== "pin" && pinBtn.p.icon !== "pin-filled", "pin button uses a host icon, not the folder fallback", pinBtn && String(pinBtn.p.icon));
    await s.press(code, "Pin");
    await s.press(code, "Expand");
    const dlg = s.reg.dialogs.find((d) => d.id === "expand");
    const snap = s.named.saved && s.named.saved.items && s.named.saved.items[0];
    const opened = s.openedDialogs.filter((d) => d.id === "expand").pop();
    const fillsOf = (tree) => [...walk(tree)].map(propsOf).filter((p) => typeof p.fill === "string").map((p) => p.fill.toLowerCase()).join(",");
    const viaData = dlg.render(null, { data: opened.props });
    ok(has(viaData, "ThemeSnap"), "expand dialog reads DialogProps.data (real host shape)", textOf(viaData).slice(0, 120));
    ok(fillsOf(viaData).includes("#ffffff0d"), "expand dialog uses the card style", fillsOf(viaData).slice(0, 120));
    const page = s.reg.pages[0].render(null, {});
    const sel = [...walk(page)].find((n) => n.__node === "select");
    if (sel) propsOf(sel).onChange({ value: "nordic-frost" });
    const after = dlg.render(null, { data: { savedId: snap && snap.id } });
    ok(has(after, "ThemeSnap") && fillsOf(after).includes("#ffffff0d") && !fillsOf(after).includes("#a8c0d812"), "saved card keeps its pinned theme after the global style changes", fillsOf(after).slice(0, 160)); }
  { const s = session();
    const live = 'root = Card("L", [a])\na = Text("live=" + @ghost)';
    s.render(live);
    const idlg = s.reg.dialogs.find((d) => d.id === "import");
    let t = idlg.render(null, { data: { sessionId: "s1" } });
    const fld = [...walk(t)].find((n) => n.__node === "field");
    ok(!!fld, "import dialog renders with DialogProps.data");
    if (fld) propsOf(fld).editor.SetText("@ghost = 999\nroot = Card(\"Imp\", [Text(\"imp=\" + @ghost)])");
    await tick();
    t = idlg.render(null, { data: { sessionId: "s1" } });
    ok(has(t, "imp=999"), "import preview evaluates its own @state", textOf(t).slice(0, 200));
    const live2 = s.render(live);
    ok(!has(live2, "999"), "import preview does not pollute the live session @state", textOf(live2).slice(0, 160));
    const save = pressables(t).filter((x) => x.text.includes("Save")).pop();
    if (save) { save.p[save.k]({}); await tick(); }
    ok(s.named.saved && s.named.saved.items.length === 1, "imported program saved after preview", JSON.stringify(s.named.saved));
    const panel = s.reg.panels.find((p) => p.id === "saved");
    const pt = panel.render(null, { sessionId: "s1" });
    const cp = pressables(pt).filter((x) => x.text.includes("Copy program")).pop();
    if (cp) { cp.p[cp.k]({}); await tick(); }
    const exported = s.copies[s.copies.length - 1] || "";
    ok(exported.indexOf("<!--betterui") === 0 && exported.includes("@ghost = 999"), "Copy program exports the comment transport", exported.slice(0, 120));
    if (fld) { propsOf(fld).editor.SetText(exported); await tick(); }
    const t3 = idlg.render(null, {});
    ok(has(t3, "imp=999"), "exported program re-imports and previews", textOf(t3).slice(0, 200)); }
  // ---- expanded dialog padding and BetterUI panel/menu naming
  { const s = session(); const code = 'root = Card("Pad", [Text("hola")])';
    s.render(code); await s.press(code, "Expand");
    const dlg = s.reg.dialogs.find((d) => d.id === "expand");
    const opened = s.openedDialogs.filter((d) => d.id === "expand").pop();
    const tr = dlg.render(null, opened.props);
    const wrap = [...walk(tr)].find((n) => n.__node === "col" && propsOf(n).key === "betterui.expand");
    const wp = wrap ? propsOf(wrap) : {};
    ok(!!wrap && wp.pad >= 16 && wp.pad <= 20, "expanded dialog content has inner padding", JSON.stringify(wp));
    await s.press(code, "Pin");
    const panel = s.reg.panels.find((p) => p.id === "saved");
    const pt = panel.render(null, { sessionId: "s1" });
    const openBtn = pressables(pt).filter((x) => x.text.includes("Open")).pop();
    if (openBtn) { openBtn.p[openBtn.k]({}); await tick(); }
    const openedSaved = s.openedDialogs.filter((d) => d.id === "expand" && d.props && d.props.savedId).pop();
    const savedTr = dlg.render(null, openedSaved.props);
    const savedWrap = [...walk(savedTr)].find((n) => n.__node === "col" && propsOf(n).key === "betterui.expand");
    const swp = savedWrap ? propsOf(savedWrap) : {};
    ok(!!savedWrap && swp.pad >= 16 && swp.pad <= 20, "saved card dialog opened from the panel has inner padding", JSON.stringify(swp)); }
  { const s = session(); const code = 'root = Card("Box", [Text("box")], {card: true})';
    s.render(code); await s.press(code, "Expand");
    const dlg = s.reg.dialogs.find((d) => d.id === "expand");
    const opened = s.openedDialogs.filter((d) => d.id === "expand").pop();
    const tr = dlg.render(null, opened.props);
    const wrap = [...walk(tr)].find((n) => n.__node === "col" && propsOf(n).key === "betterui.expand");
    const wp = wrap ? propsOf(wrap) : {};
    const P = require("../palette").P;
    const surfaces = (tree) => [...walk(tree)].filter((n) => n.__node === "frame" && propsOf(n).border === P.panelLine && propsOf(n).fill === P.panel).length;
    ok(wp.pad === 18 && surfaces(tr) === 0, "the dialog is the card's surface: one padding, no box inside a box", JSON.stringify({ wrap: wp, surfaces: surfaces(tr) }));
    ok(surfaces(s.render(code)) === 1 && surfaces(s.render('root = Card("Def", [Text("x")])')) === 0, "a card is flat by default and draws one pane with {card: true}"); }
  { const { photo } = require("./host"); photo(true); const s = session(); const P = require("../palette").P;
    const body = '[Notice("N", "b"), Table(["A", "B"], [["x", 1], ["y", 2]]), KeyValue([["k", "v"]]), Metrics([Metric("m", 1), Metric("n", 2)]), Weather("Oslo", 3, "sol"), Ticker("AB", 3, 1), DataTable(["A"], [["x"]])]';
    const boxes = (tree) => [...walk(tree)].filter((n) => ["frame", "col", "box"].includes(n.__node) && (propsOf(n).radius || 0) >= 12 && (propsOf(n).fill || (propsOf(n).border && !propsOf(n).borderSides)) && propsOf(n).radius < 100);
    const tree = s.render('root = Card("Photo", ' + body + ')'); const found = boxes(tree);
    const nested = found.filter((n) => [...walk(n)].some((x) => x !== n && found.includes(x)));
    const card = [...walk(tree)].find((n) => propsOf(n).maxW === 760);
    ok(P.photo === true && !!card && !propsOf(card).fill && !propsOf(card).border && !propsOf(card).radius, "over a photo the card stays flat in the chat", JSON.stringify(card && propsOf(card)));
    ok(found.length === 4 && nested.length === 0 && found.every((n) => propsOf(n).fill === P.panel), "tables and widgets are single opaque surfaces, none inside another", JSON.stringify(found.map((n) => propsOf(n).key)));
    photo(false); }
  { const Pal = require("../palette"); const solid = (c) => /^#[0-9a-f]{6}$/i.test(c); const bad = [];
    for (const dark of [true, false]) for (const id of Pal.stylesFor(dark)) for (const over of [false, true]) {
      Pal.useStyle(dark, id, over); if (!solid(Pal.P.panel) || Pal.P.primary !== Pal.THEMES[id].primary || (over && !solid(Pal.P.tile))) bad.push(id); }
    ok(!bad.length, "every style keeps its own accent and gives tables an opaque surface, over a photo too", bad.join());
    Pal.useStyle(true, "mono-ink", true); const v = [1, 3, 5].map((i) => parseInt(Pal.P.panel.slice(i, i + 2), 16));
    ok(Math.max(...v) - Math.min(...v) <= 2, "mono-ink tables are neutral grey, not brown", Pal.P.panel);
    Pal.useStyle(true, "dark", false); }
  { const s = session(); const t = s.render('root = Card("Sfx", [Table(["M", "Ctx"], [["a", "128K"], ["b", "1M"]], {highlight: "max"})])');
    const w = (x) => { const n = [...walk(t)].find((k) => k.__node === "text" && textOf(k) === x); return n && propsOf(n).weight; };
    ok(w("1M") === "semibold" && w("128K") === "regular", "highlight reads K, M and B as magnitudes", w("1M") + " " + w("128K")); }
  { const s = session(); const panel = s.reg.panels.find((p) => p.id === "saved"); const menu = s.reg.menuItems.find((m) => m.id === "saved");
    const enL = require("../locales/en.json"); const esL = require("../locales/es.json");
    ok(!!panel && panel.title === "BetterUI" && panel.mobile && panel.mobile.title === "BetterUI" && panel.tabTitle() === "BetterUI", "saved panel title is BetterUI", JSON.stringify(panel && [panel.title, panel.mobile && panel.mobile.title, panel.tabTitle && panel.tabTitle()]));
    ok(!!menu && menu.title === "BetterUI", "new-tab menu entry title is BetterUI", menu && menu.title);
    const pt = panel.render(null, { sessionId: "s1" });
    const sec = [...walk(pt)].find((n) => propsOf(n).key === "betterui.saved.title");
    ok(!!sec && textOf(sec) === "Saved", "saved section keeps its internal Saved title", sec ? textOf(sec) : "missing");
    ok(enL.savedPanelTitle === "BetterUI" && esL.savedPanelTitle === "BetterUI" && enL.savedTitle === "Saved" && esL.savedTitle === "Guardadas", "en/es locales carry panel and section titles"); }
  // ---- rune-betterui#1: a message read that fails on a cold start is read again
  { const versions = [];
    const list = [{ id: "a1", role: "assistant", text: '<!--betterui\nroot = Card("Frio", [])\n-->' }, { id: "u1", role: "user", text: "hola" }];
    let up = false;
    const s = loadPlugin({ resource: (url, v) => { versions.push(v); return up ? { status: "ready", json: list } : { status: "error" }; } });
    const footer = s.reg.slots.find((x) => x.id === "betterui-footer");
    ok(footer.render({}, { sessionId: "s1", messageId: "a1" }) === null, "no card while the server is down");
    up = true;
    s.connected.Fire(true);
    const card = footer.render({}, { sessionId: "s1", messageId: "a1" });
    ok(!!card && versions[versions.length - 1] !== versions[0], "a failed read is asked again under a new version", versions.join(" ")); }
  // ---- accessibility and i18n: announcements for copy, translated fallbacks, chart series labels
  { const s = session(); const code = 'root = Card("C", [x])\nx = Code("const x = 1", "ts")';
    await s.press(code, "Copy");
    ok(s.announcements.some((a) => a.message === "Copied" && a.politeness === "polite"), "copy result is announced", JSON.stringify(s.announcements)); }
  { const s = session({ noSystemCopy: true }); const code = 'root = Card("C", [x])\nx = Code("const x = 1", "ts")';
    await s.press(code, "Copy");
    ok(s.announcements.some((a) => a.message === "Couldn't copy to the clipboard" && a.politeness === "assertive"), "failed copy is announced assertively", JSON.stringify(s.announcements)); }
  { const s = session(); const code = 'root = Card("I18n", [st, ch, img, vid])\n$n = 1\nst = Stepper("N", $n)\nch = LineChart(["a", "b"], [[1, 2], [2, 3]])\nimg = Image("https://example.com/a.png")\nvid = Video("https://example.com/v.mp4")';
    const t = s.render(code);
    const labels = [...walk(t)].map((n) => ({ node: n.__node, p: propsOf(n) }));
    const stepperLabels = labels.filter((x) => x.node === "iconButton" && /\.(m|p)$/.test(String(x.p.key || ""))).map((x) => x.p.label);
    ok(stepperLabels.includes("Decrease") && stepperLabels.includes("Increase"), "Stepper buttons have translated labels", JSON.stringify(stepperLabels));
    ok(has(t, "Series 1") && has(t, "Series 2"), "unnamed chart series use the translated Series label", textOf(t).slice(0, 200));
    const mediaLabels = labels.filter((x) => x.node === "image" || x.node === "video").map((x) => x.p.label);
    ok(mediaLabels.includes("Image") && (contract === "1.21" ? true : mediaLabels.includes("Video")), "image and video fallbacks use translated labels", JSON.stringify(mediaLabels));
    const enL = require("../locales/en.json"), esL = require("../locales/es.json");
    ok(enL.altStepperDec === "Decrease" && esL.altStepperDec === "Disminuir" && enL.altSeries === "Series {{n}}" && esL.altSeries === "Serie {{n}}" && enL.altImage === "Image" && esL.altImage === "Imagen", "new accessible labels exist in both locales", JSON.stringify([enL.altStepperDec, esL.altStepperDec, enL.altSeries, esL.altSeries])); }
  // ---- table row cap: 200 rows plus a "+N more" row, preserving the total row
  { const s = session(); const data = Array.from({ length: 205 }, (_, i) => '["Row' + i + '", ' + i + ']').join(", ");
    const t = s.render('root = Card("Big", [Table(["Name", "N"], [' + data + '])])');
    const txt = textOf(t);
    ok(txt.includes("+5 more") && txt.includes("Row199") && !txt.includes("Row200"), "Table caps at 200 rows and says how many are hidden", txt.slice(-160));
    const rowKeys = [...walk(t)].filter((n) => n.__node === "frame" && /\.r\d+$/.test(String(propsOf(n).key || ""))).length;
    ok(rowKeys === 201, "Table draws header plus 200 rows", String(rowKeys)); }
  { const s = session(); const data = Array.from({ length: 205 }, (_, i) => '["Row' + i + '", ' + i + ']').concat('[["Total", 0]]').join(", ");
    const t = s.render('root = Card("BigT", [Table(["Name", "N"], [' + data + '], {total: true})])');
    const txt = textOf(t);
    ok(txt.includes("+5 more") && txt.includes("Total") && !txt.includes("Row200"), "Table keeps the total row and caps data rows", txt.slice(-180)); }
  { const s = session(); const data = Array.from({ length: 210 }, (_, i) => '["Row' + i + '", ' + i + ']').join(", ");
    const t = s.render('root = Card("BigDT", [DataTable(["Name", "N"], [' + data + '], {pageSize: 0})])');
    const txt = textOf(t);
    ok(txt.includes("+10 more") && txt.includes("Row199") && !txt.includes("Row200"), "DataTable caps one page at 200 rows and says how many are hidden", txt.slice(-160));
    const rowKeys = [...walk(t)].filter((n) => n.__node === "frame" && /\.r\d+$/.test(String(propsOf(n).key || ""))).length;
    ok(rowKeys === 201, "DataTable draws header plus 200 rows", String(rowKeys)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
