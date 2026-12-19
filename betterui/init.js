// BetterUI: generative UI for OpenCode Rune replies, complementing the built-in Rune UI.
// Rune UI sketches static interfaces in ```ui fences; BetterUI renders live data and interactive
// choices from a small program in a hidden <!--betterui … --> comment. The plugin checks it against
// a closed catalog (components.js), renders it with the host's native parts, keeps $state in the
// plugin (and in a per-session store, so a pick survives a restart), and sends the user's next
// message only through reply() actions or a choice the user presses.
//
//   root = Card("Trip budget", "3 nights in Lisbon", [stats, chart, pick])
//   stats = Metrics([Metric("Total", money(1240), "-8%"), Metric("Per day", money(413))])
//   chart = BarChart([["Flights", 420], ["Hotel", 560], ["Food", 260]])
//   pick = Choice("What next?", [Option("Find cheaper flights", "Same dates, ±1 day", "globe"), "Book the hotel"])
//
// Nothing from the model runs as code: the language has no loops, functions or host access, and
// anything that does not parse or is not in the catalog is left out while the rest still renders.

const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");
const L = require("./lang");
const Components = require("./components");
const Palette = require("./palette");

const MAX_BLOCKS = 160;
const MAX_SAVED = 60;
const MAX_SVGS = 240;

module.exports = plugin.defineWindow((ctx) => {
  const svc = (name) => { try { return ctx.GetService(name); } catch (e) { return null; } };
  const Server = svc("Server");
  const Store = svc("Store");
  const Theme = svc("Theme");
  const App = svc("App");
  const Images = svc("Images");
  const System = svc("System");
  const I18n = svc("I18n");
  const Toast = svc("Toast");
  const Console = svc("Console");
  const DialogSvc = svc("Dialog");
  const Layout = svc("Layout");
  const Composer = svc("Composer");

  // Tells other plugins that BetterUI cards render in this window.
  try { const Contracts = svc("Contracts"); if (Contracts) Contracts.Provide("betterui", { version: "0.7.2", comment: "betterui", footer: true }); } catch (e) { }

  const changed = ctx.CreateSignal();
  let renderVersion = 0;
  const blocks = new Map();

  // ---------------------------------------------------------------- persistence
  let saved = null;
  try { saved = Store ? Store.SessionValue("blocks", {}) : null; } catch (e) { saved = null; }
  let savedShared = null;
  try { savedShared = Store ? Store.SessionValue("shared", {}) : null; } catch (e) { savedShared = null; }
  const sessionShared = new Map();
  // Transient blocks (saved snapshots, import previews, programInfo probes) carry a
  // throwaway @shared box on the block itself (transientBlock): never persisted, so
  // previewing or opening a saved card can never move the live session's @state.
  function publicVars(vars, secrets) {
    const out = {};
    if (vars) for (const k of Object.keys(vars)) if (!(secrets && secrets[k])) out[k] = vars[k];
    return out;
  }
  const dirty = new Set();
  let saveQueued = false;
  function queueSave(block) {
    if (!saved || !block.sessionId || block.streaming || block.transient) return;
    dirty.add(block);
    if (saveQueued) return;
    saveQueued = true;
    const flush = () => {
      saveQueued = false;
      const bySession = new Map();
      for (const b of dirty) { if (!bySession.has(b.sessionId)) bySession.set(b.sessionId, []); bySession.get(b.sessionId).push(b); }
      dirty.clear();
      for (const [sid, list] of bySession) {
        try {
          const cur = Object.assign({}, saved.Get(sid) || {});
          for (const b of list) cur[b.id] = { vars: publicVars(b.vars, b.secrets), local: b.localState, answered: b.answered || null, secrets: Object.keys(b.secrets || {}), at: Date.now() };
          const keys = Object.keys(cur);
          if (keys.length > MAX_SAVED) keys.sort((x, y) => (cur[x].at || 0) - (cur[y].at || 0)).slice(0, keys.length - MAX_SAVED).forEach((k) => delete cur[k]);
          saved.Set(sid, cur);
        } catch (e) { warn("save", e); }
      }
    };
    try { if (typeof task !== "undefined" && task.delay) task.delay(0.4, flush); else flush(); } catch (e) { flush(); }
  }
  function restore(block) {
    if (!saved || !block.sessionId) return;
    try {
      const rec = (saved.Get(block.sessionId) || {})[block.id];
      if (!rec) return;
      if (rec.vars) Object.assign(block.vars, rec.vars);
      if (rec.local) Object.assign(block.localState, rec.local);
      if (Array.isArray(rec.secrets)) for (const n of rec.secrets) { if (!block.secrets) block.secrets = {}; block.secrets[String(n).replace(/^[@$]/, "")] = true; }
      if (rec.answered) block.answered = Object.assign({}, rec.answered, { undo: rec.answered.undo === undefined ? true : rec.answered.undo, mode: rec.answered.mode === "multi" ? "multi" : "once" });
    } catch (e) { }
  }

  // ------------------------------------------------- shared (@name) session state
  // One plain-data box per session (keyed by sessionId, "local" without one), kept in this
  // closure — never on a block — and persisted under Store "shared", secret names excluded.
  function cleanName(name) { return String(name || "").replace(/^[@$]/, ""); }
  function sharedBox(key, sid) {
    let box = sessionShared.get(key);
    if (box) return box;
    box = { vars: {}, initials: {}, secrets: {}, sid: sid || null };
    sessionShared.set(key, box);
    if (sid && savedShared) {
      try {
        const rec = savedShared.Get(sid);
        if (rec && typeof rec === "object") {
          if (rec.vars && typeof rec.vars === "object") Object.assign(box.vars, rec.vars);
          if (rec.initials && typeof rec.initials === "object") Object.assign(box.initials, rec.initials);
          const secs = Array.isArray(rec.secrets) ? rec.secrets : (rec.secrets && typeof rec.secrets === "object" ? Object.keys(rec.secrets) : []);
          for (const n of secs) box.secrets[cleanName(n)] = true;
        }
      } catch (e) { }
    }
    while (sessionShared.size > MAX_BLOCKS) sessionShared.delete(sessionShared.keys().next().value);
    return box;
  }
  const sharedDirty = new Set();
  let sharedSaveQueued = false;
  function queueSaveShared(sid) {
    if (!savedShared || !sid) return;
    sharedDirty.add(sid);
    if (sharedSaveQueued) return;
    sharedSaveQueued = true;
    const flush = () => {
      sharedSaveQueued = false;
      const list = Array.from(sharedDirty);
      sharedDirty.clear();
      for (const s of list) {
        const box = sessionShared.get(s);
        if (!box) continue;
        try { savedShared.Set(s, { vars: publicVars(box.vars, box.secrets), initials: publicVars(box.initials, box.secrets), secrets: Object.keys(box.secrets || {}), at: Date.now() }); } catch (e) { warn("save shared", e); }
      }
    };
    try { if (typeof task !== "undefined" && task.delay) task.delay(0.4, flush); else flush(); } catch (e) { flush(); }
  }
  // The accessor handed to lang.evaluateProgram for one block's session.
  function sharedApiFor(block) {
    if (block && block.transient) {
      const box = block.sharedBox || (block.sharedBox = { vars: {}, initials: {}, secrets: {}, sid: null });
      const hasOwnT = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
      return {
        box, sid: null,
        get: (n) => hasOwnT(box.vars, n) ? box.vars[n] : undefined,
        has: (n) => hasOwnT(box.vars, n),
        set: (n, v) => { box.vars[n] = v; },
        setInitial: (n, v) => { if (!hasOwnT(box.initials, n)) box.initials[n] = v; },
        getInitial: (n) => box.initials[n],
        hasInitial: (n) => hasOwnT(box.initials, n),
      };
    }
    const sid = block && block.sessionId ? String(block.sessionId) : null;
    const box = sharedBox(sid || "local", sid);
    return {
      box, sid,
      get: (n) => Object.prototype.hasOwnProperty.call(box.vars, n) ? box.vars[n] : undefined,
      has: (n) => Object.prototype.hasOwnProperty.call(box.vars, n),
      set: (n, v) => { box.vars[n] = v; queueSaveShared(sid); },
      setInitial: (n, v) => { if (!Object.prototype.hasOwnProperty.call(box.initials, n)) box.initials[n] = v; },
      getInitial: (n) => box.initials[n],
      hasInitial: (n) => Object.prototype.hasOwnProperty.call(box.initials, n),
    };
  }
  function setSharedVar(block, name, value) {
    const n = cleanName(name);
    if (!n || !block) return;
    sharedApiFor(block).set(n, value);
    if (!block.sharedNames || typeof block.sharedNames !== "object") block.sharedNames = {};
    block.sharedNames[n] = true;
    bump();
  }
  function getSharedVar(block, name) {
    const v = sharedApiFor(block).get(cleanName(name));
    return v === undefined ? null : v;
  }
  function resetSharedVar(block, name) {
    const n = cleanName(name);
    const api = sharedApiFor(block);
    const init = api.getInitial(n);
    api.set(n, init === undefined ? null : init);
  }
  function declaredSharedNames(block) {
    const out = [];
    if (block && Array.isArray(block.stmts)) for (const s of block.stmts) if (s && s.shared && out.indexOf(s.name) < 0) out.push(s.name);
    if (block && block.sharedDecls) for (const n of Object.keys(block.sharedDecls)) if (out.indexOf(n) < 0) out.push(n);
    return out;
  }
  function resetDeclaredShared(block) { for (const n of declaredSharedNames(block)) resetSharedVar(block, n); }
  // Bound editors write block.vars[bind] directly (components' editorFor) and bindingOf gives
  // "@nombre" for shared state: move those writes into the session box here, on changed().
  function syncSharedFromBlock(block) {
    if (!block || !block.vars) return;
    const api = sharedApiFor(block);
    for (const k of Object.keys(block.vars)) {
      if (k[0] !== "@") continue;
      const n = k.slice(1);
      if (n && api.get(n) !== block.vars[k]) api.set(n, block.vars[k]);
      delete block.vars[k];
    }
  }
  // h.secret(nombre): the named state (block or shared, name may carry a sigil or be a binding)
  // is kept out of the Store from now on; the first marking re-saves without the value.
  function markSecret(block, name) {
    if (!block || name === undefined || name === null) return;
    const n = cleanName(name && typeof name === "object" ? String(name.bind || "") : String(name));
    if (!n) return;
    if (!block.secrets || typeof block.secrets !== "object") block.secrets = {};
    const firstBlock = !block.secrets[n];
    block.secrets[n] = true;
    const api = sharedApiFor(block);
    const firstShared = !api.box.secrets[n];
    api.box.secrets[n] = true;
    if (firstBlock || firstShared) { queueSave(block); queueSaveShared(api.sid); }
  }
  function isLocked(block) { return !!(block && (block.retired || (block.answered && block.answered.mode !== "multi"))); }

  // ---------------------------------------------------------------- helpers
  function warn(what, e) { try { if (Console) Console.Warn("betterui: " + what + ": " + (e && e.message ? e.message : e)); } catch (x) { } }
  function bump() { renderVersion++; try { changed.Fire(); } catch (e) { } }
  function t(key, vars) {
    try { if (I18n) { const s = I18n.T(key, vars || {}); if (s && s !== key) return s; } } catch (e) { }
    const en = { sent: "Sent: {{text}}", change: "Change", choose: "Choose…", total: "total", ofTotal: "{{done}} of {{total}}", building: "Building view…", copied: "Copied", sendFailed: "Couldn't send the reply", reset: "Reset", send: "Send", next: "Next", previous: "Previous", search: "Search…", noResults: "No results", noData: "No data", errRequired: "This field is required.", errEmail: "Enter a valid email.", errUrl: "Enter a valid URL.", errNumber: "Enter a valid number.", errHhmm: "Use the HH:MM format.", errMinLen: "At least {{n}} characters.", errMaxLen: "At most {{n}} characters.", errMin: "At least {{n}}.", errMax: "At most {{n}}.", styleDefault: "Apple (default)", styleDarkTitle: "Style in dark mode", styleDarkDesc: "Colors of BetterUI cards while the app is dark.", styleLightTitle: "Style in light mode", styleLightDesc: "Colors of BetterUI cards while the app is light.", styleGallery: "Styles", styleGalleryDesc: "Each style on its own background. Click one to use it in its mode.", stylePageDesc: "How BetterUI cards look in the chat", copy: "Copy", copyCsv: "Copy CSV", expand: "Expand", pin: "Pin", unpin: "Unpin", copyProgram: "Copy program", savedTitle: "Saved", savedPanelTitle: "BetterUI", savedDesc: "BetterUI cards you pinned, in any chat.", savedEmpty: "No saved cards yet. Pin one from its card.", savedUntitled: "Untitled card", pinned: "Pinned", unpinned: "Unpinned", delete: "Delete", deleted: "Deleted", open: "Open", close: "Close", importTitle: "Import program", importDesc: "Paste a BetterUI program (comment or ui fence) to preview and save it.", importSave: "Save", importInvalid: "That program doesn't look valid.", copyFailed: "Couldn't copy to the clipboard", unavailable: "Not available here", savedCommand: "Open saved cards", importCommand: "Import a BetterUI program", preview: "Preview", scrollHint: "Scroll for more", minPickOne: "Choose at least {{n}} option.", minPick: "Choose at least {{n}} options.", columnN: "Column {{n}}", changes: "Changes", before: "Before", after: "After", rowsCount: "{{shown}} of {{total}} rows", reviews: "{{n}} reviews", buy: "Buy", movePrev: "Move to the previous column", moveNext: "Move to the next column", noCards: "No cards", cardClosed: "Closed", cardClosedTip: "Locked after a new message. Still readable; you can expand, pin or copy it.", stylePreviewTitle: "Live preview", stylePreviewSample: "Sample card", stylePreviewSub: "How cards appear in your chat", stylePreviewAction: "Apply" };
    return String(en[key] || key).replace(/\{\{(\w+)\}\}/g, (_, k) => (vars && vars[k] !== undefined ? String(vars[k]) : ""));
  }

  function fnv(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }

  // ---------------------------------------------------------------- the user's style
  // Precedence: a theme the card itself names (the user asked for it in the chat) > this chat's
  // style (kept per session; no picker yet) > the user's style for the mode (BetterUI settings page) > the host's.
  // A style of the other mode never applies (its text would be unreadable on the host's tokens).
  // The model never sees any of it: picking a style costs no context.
  const storeValue = (name, def) => { try { return Store && typeof Store.Value === "function" ? Store.Value(name, def) : null; } catch (e) { return null; } };
  const styleDark = storeValue("styleDark", "dark");
  const styleLight = storeValue("styleLight", "light");
  let styleChat = null;
  try { styleChat = Store && typeof Store.SessionValue === "function" ? Store.SessionValue("style", "") : null; } catch (e) { styleChat = null; }
  const known = (name, dark) => !!(name && Palette.THEMES[name] && Palette.THEMES[name].dark === !!dark);
  function globalStyle(dark) {
    let v = null;
    try { const s = dark ? styleDark : styleLight; v = s ? s.Get() : null; } catch (e) { }
    return known(v, dark) ? v : (dark ? "dark" : "light");
  }
  function chatStyle(sid) {
    if (!styleChat || !sid) return "";
    try { return String(styleChat.Get(String(sid)) || ""); } catch (e) { return ""; }
  }
  function styleFor(sid, dark) {
    const c = chatStyle(sid);
    return known(c, dark) ? c : globalStyle(dark);
  }
  function styleName(id) {
    if (id === "dark" || id === "light") return t("styleDefault");
    return String(id).split("-").map((w) => (w === "eva" ? "EVA" : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  }
  function styleVersion() {
    let v = 0;
    for (const s of [styleDark, styleLight, styleChat]) { try { if (s) v += s.Version(); } catch (e) { } }
    return v;
  }
  for (const s of [styleDark, styleLight, styleChat]) { try { if (s && s.Changed) s.Changed.Connect(() => bump()); } catch (e) { } }

  // Theme colors for SVG charts, resolved once per theme.
  let themeVersion = 0;
  const colorCache = new Map();
  try { if (Theme && Theme.Changed) Theme.Changed.Connect(() => { colorCache.clear(); themeVersion++; bump(); }); } catch (e) { }
  function color(token) {
    if (typeof token === "string" && token[0] === "#") return token.length === 7 ? token + "ff" : token;
    if (colorCache.has(token)) return colorCache.get(token);
    let c = "#8a8a8aff";
    try { if (Theme) c = Theme.Resolve(token) || c; } catch (e) { }
    colorCache.set(token, c);
    return c;
  }

  // SVG → image ids, with a small LRU so a theme switch or a long session doesn't pile them up.
  const svgCache = new Map();
  function svgImage(svg) {
    if (!Images) return null;
    if (svgCache.has(svg)) { const id = svgCache.get(svg); svgCache.delete(svg); svgCache.set(svg, id); return id; }
    let id = null;
    try { id = Images.FromSvg(svg); } catch (e) { warn("svg", e); }
    if (!id) return null;
    svgCache.set(svg, id);
    while (svgCache.size > MAX_SVGS) {
      const [k, old] = svgCache.entries().next().value;
      svgCache.delete(k);
      try { Images.Release(old); } catch (e) { }
    }
    return id;
  }

  let motion = true;
  try { motion = !(App && App.ReducedMotion && App.ReducedMotion()); if (App && App.ReducedMotionChanged) App.ReducedMotionChanged.Connect((r) => { motion = !r; bump(); }); } catch (e) { }

  // ---------------------------------------------------------------- blocks
  // Stable card id: Card(…, {id: "viaje"}) is the same block across messages of one chat
  // (key sid + ":id:" + id, store key "id:viaje"), so its $state/answered carry over when a
  // later program reuses the id. Extracted statically from the code and cached by code text.
  const idCache = new Map();
  function stableIdOf(code) {
    const text = String(code || "");
    if (idCache.has(text)) return idCache.get(text);
    let id = null;
    try { id = L.stableCardId ? L.stableCardId(text) : null; } catch (e) { id = null; }
    if (idCache.size > MAX_BLOCKS) idCache.delete(idCache.keys().next().value);
    idCache.set(text, id);
    return id;
  }
  function keyFor(sid, code) {
    const stable = stableIdOf(code);
    const base = sid || "local";
    return stable ? base + ":id:" + stable : base + ":" + fnv(String(code || "")) + "." + String(code || "").length;
  }
  function blockFor(props) {
    const code = String(props.code || "");
    const sid = props.sessionId || null;
    const streaming = !!props.streaming;
    const stable = stableIdOf(code);
    const id = stable ? "id:" + stable : fnv(code) + "." + code.length;
    const key = stable ? (sid || "local") + ":id:" + stable : (sid || "local") + ":" + id;
    let b = blocks.get(key);
    if (!b) {
      b = { key, id, sessionId: sid, code: null, stmts: null, vars: {}, initials: {}, editors: {}, localState: {}, answered: null, env: null, secrets: {}, sharedNames: {}, sharedDecls: {}, retired: false };
      blocks.set(key, b);
      if (!streaming) restore(b);
      while (blocks.size > MAX_BLOCKS) blocks.delete(blocks.keys().next().value);
    } else { blocks.delete(key); blocks.set(key, b); }
    if (streaming && b.retired) b.retired = false;
    b.streaming = streaming;
    if (b.code !== code) { b.stmts = L.parseProgram(code); b.code = code; }
    return b;
  }

  async function sendPrompt(block, text) {
    const s = String(text || "").trim();
    if (!s || !block.sessionId || !Server) return false;
    try {
      await Server.RequestAsync("POST", "/api/session/" + encodeURIComponent(block.sessionId) + "/prompt", { text: s, metadata: { displayText: s.slice(0, 120), source: "betterui" } });
      return true;
    } catch (e) { warn("prompt", e); return false; }
  }

  // reply(texto, "once"|"multi"): "once" (default) locks the card until undo/reset;
  // "multi" records the answer but does not lock, so the card can reply again. Either way
  // answered.undo is set so the footer shows the Change button (components paint it).
  function reply(block, text, choice, mode) {
    if (block && block.retired) return;
    const s = L.str(text).trim();
    if (!s) return;
    const m = mode === "multi" ? "multi" : "once";
    if (block.answered && block.answered.mode !== "multi") return;
    const prev = block.answered || null;
    const mine = { text: s.length > 140 ? s.slice(0, 137) + "…" : s, choice: choice !== undefined ? L.str(choice) : s, undo: true, mode: m };
    block.answered = mine;
    bump(); queueSave(block);
    sendPrompt(block, s).then((ok) => {
      if (ok) return;
      if (block.answered === mine) block.answered = prev;
      bump(); queueSave(block);
      try { if (Toast) Toast.Error(t("sendFailed")); } catch (e) { }
    });
  }

  function isReply(action) {
    if (typeof action === "string") return true;
    const call = action && action.action;
    if (!call) return false;
    if (call.name === "reply") return true;
    if (call.name === "seq") return call.args.some((a) => a && a.k === "call" && a.name === "reply");
    return false;
  }

  // Shared by the copy() language action and the Code/DiffCard/DataTable copy buttons:
  // probe a Clipboard service first, then System.CopyText; with neither, an error toast
  // (copyFailed) and false — callers never throw on a missing clipboard service.
  function copy(s) {
    if (!s) return false;
    let done = false;
    try {
      const Clip = svc("Clipboard");
      if (Clip && typeof Clip.CopyText === "function") { Clip.CopyText(s); done = true; }
      else if (Clip && typeof Clip.SetText === "function") { Clip.SetText(s); done = true; }
    } catch (e) { }
    if (!done) { try { if (System && typeof System.CopyText === "function") { System.CopyText(s); done = true; } } catch (e) { } }
    try {
      if (done) { if (Toast) Toast.Success(t("copied"), s.length > 80 ? s.slice(0, 77) + "…" : s); }
      else if (Toast) Toast.Error(t("copyFailed"));
    } catch (e) { }
    return done;
  }
  // Copies a whole program (its hidden-comment transport). Probes a Clipboard service first,
  // then System.CopyText; when neither is available the fallback is an error toast.
  function copyProgram(code) {
    const s = programText(code);
    if (!s) return false;
    let done = false;
    try {
      const Clip = svc("Clipboard");
      if (Clip && typeof Clip.CopyText === "function") { Clip.CopyText(s); done = true; }
      else if (Clip && typeof Clip.SetText === "function") { Clip.SetText(s); done = true; }
    } catch (e) { }
    if (!done) { try { if (System && typeof System.CopyText === "function") { System.CopyText(s); done = true; } } catch (e) { } }
    try {
      if (done) { if (Toast) Toast.Success(t("copied")); }
      else if (Toast) Toast.Error(t("copyFailed"));
    } catch (e) { }
    return done;
  }

  // setVar routes "@nombre" (and any name this program uses as @name) to the session box and
  // everything else to the card: components hand us bindingOf() output unchanged.
  function setVar(block, name, value) {
    if (typeof name === "string" && name[0] === "@") { setSharedVar(block, name, value); return; }
    if (block.sharedNames && block.sharedNames[name]) { setSharedVar(block, name, value); return; }
    block.vars[name] = value; bump(); queueSave(block);
  }

  function run(block, action, label) {
    if (block && block.retired) return;
    if (action === undefined || action === null) return;
    action = L.unbind(action);
    if (typeof action === "string" || typeof action === "number") { reply(block, String(action), label !== undefined ? label : action); return; }
    const call = action.action;
    if (!call) return;
    let c = null;
    try { if (block.stmts) c = L.evaluateProgram(block.stmts, block, sharedApiFor(block)).ctx; } catch (e) { }
    if (!c) return;
    const ev = (x) => L.evalAst(x, c, []);
    const a0 = call.args[0];
    // Action targets: $state (card) or @state (session), with the same read/write verbs.
    const targetOf = (a) => (a && a.k === "state" ? { name: a.name, shared: false } : a && a.k === "shared" ? { name: a.name, shared: true } : null);
    const readOf = (t) => t.shared ? (typeof c.getShared === "function" ? c.getShared(t.name) : getSharedVar(block, t.name)) : c.getState(t.name);
    const writeOf = (t, v) => { if (t.shared) setSharedVar(block, t.name, v); else setVar(block, t.name, v); };
    try {
      switch (call.name) {
        case "set": { const t = targetOf(a0); if (t) writeOf(t, ev(call.args[1])); return; }
        case "toggle": { const t = targetOf(a0); if (t) writeOf(t, !readOf(t)); return; }
        case "push": { const t = targetOf(a0); if (t) writeOf(t, L.listOf(readOf(t)).concat([ev(call.args[1])])); return; }
        case "toggleIn": { const t = targetOf(a0); if (!t) return; const v = ev(call.args[1]); const list = L.listOf(readOf(t)); writeOf(t, list.some((x) => x == v) ? list.filter((x) => !(x == v)) : list.concat([v])); return; }
        case "remove": { const t = targetOf(a0); if (!t) return; const v = ev(call.args[1]); writeOf(t, L.listOf(readOf(t)).filter((x) => !(x == v))); return; }
        case "reset": {
          const t = targetOf(a0);
          if (t && t.shared) resetSharedVar(block, t.name);
          else if (t) block.vars[t.name] = block.initials[t.name];
          else { block.vars = Object.assign({}, block.initials); block.localState = {}; block.answered = null; block.retired = false; resetDeclaredShared(block); for (const k of Object.keys(block.editors)) { try { block.editors[k].SetText(""); } catch (e) { } } }
          bump(); queueSave(block); return;
        }
        case "reply": reply(block, L.str(ev(a0)), label, call.args[1] !== undefined ? L.str(ev(call.args[1])) : undefined); return;
        case "open": { const url = L.str(ev(a0)); if (/^https?:\/\//i.test(url)) copy(url); return; }  // inline only: no browser
        case "copy": copy(L.str(ev(a0))); return;
        case "seq": for (const x of call.args) { const v = ev(x); if (v && v.action) run(block, v, label); } return;
      }
    } catch (e) { warn("action " + call.name, e); }
  }

  // ---------------------------------------------------------------- render
  const h = {
    ui, t, color, svg: svgImage, block: null, streaming: false, motion,
    run, reply, isReply,
    // h.locked(): this card already answered in "once" mode. `this` is the per-block context
    // (rendererFor overrides both below), so no argument is needed from components.
    locked: function () { return isLocked(this && this.block ? this.block : h.block); },
    isLocked: (block) => isLocked(block),
    secret: function (name) { const b = (this && this.block) || h.block; if (b) markSecret(b, name); },
    createEditor: (s) => ctx.CreateEditor(s),
    changed: (block) => { bump(); queueSave(block); },
    undoAnswer: (block) => { block.answered = null; bump(); queueSave(block); },
    copy,
    warn,
  };
  // One renderer per block: its handlers keep that block, whatever renders after it. Kept beside
  // the block, never on it: the host refuses an assignment that makes a cycle (block ↔ handlers).
  const renderers = new Map();
  function rendererFor(block) {
    let r = renderers.get(block.key);
    if (!r || r.block !== block) {
      const bh = Object.create(h);
      bh.block = block;
      bh.setVar = (name, v) => setVar(block, name, v);
      bh.setShared = (name, v) => setSharedVar(block, name, v);
      bh.getShared = (name) => getSharedVar(block, name);
      bh.locked = () => isLocked(block);
      bh.isLocked = (b) => isLocked(b || block);
      bh.secret = (name) => markSecret(block, name);
      bh.changed = (b) => { const bb = b || block; syncSharedFromBlock(bb); bump(); queueSave(bb); };
      bh.local = (path, k) => { const o = block.localState[path]; return o ? o[k] : undefined; };
      bh.setLocal = (path, k, v) => { block.localState[path] = Object.assign({}, block.localState[path] || {}, { [k]: v }); bump(); queueSave(block); };
      r = { block, h: bh, R: Components.create(bh) };
      renderers.set(block.key, r);
      while (renderers.size > MAX_BLOCKS) renderers.delete(renderers.keys().next().value);
    }
    r.h.streaming = block.streaming;
    r.h.motion = motion;
    return r.R;
  }
  const C_TOP = new Set(Object.keys(Components.create(h).C));

  // Shown while the fence streams and nothing renders yet: the card's outline with a shimmer.
  function skeleton() {
    return ui.frame({ key: "betterui.sk", w: "full", maxW: 760, gradient: [Palette.P.glassTop, Palette.P.glass], angle: 165, border: Palette.P.line, radius: 18, pad: 18, gap: 12, enter: motion ? "fade" : "none" }, [
      ui.row({ key: "betterui.sk.h", gap: 10, align: "center" }, [
        ui.box({ key: "betterui.sk.i", w: 30, h: 30, radius: 9, fill: Palette.P.track, loop: motion ? "blink:1.4:0.45" : undefined }),
        ui.shimmer(t("building"), { size: 13, color: "text-weak" }),
      ]),
      ui.box({ key: "betterui.sk.a", w: "full", h: 10, radius: 5, fill: Palette.P.track, loop: motion ? "blink:1.4:0.45" : undefined }),
      ui.box({ key: "betterui.sk.b", w: 220, h: 10, radius: 5, fill: Palette.P.track, loop: motion ? "blink:1.4:0.45" : undefined }),
    ]);
  }

  function isDark() { try { return Theme ? Theme.IsDark() !== false : true; } catch (e) { return true; } }
  function build(block) {
    const dark = isDark();
    Palette.useStyle(dark, known(block.savedTheme, dark) ? block.savedTheme : styleFor(block.sessionId, dark));
    if (!block.stmts || block.stmts.length === 0) return block.streaming ? skeleton() : null;
    const env = L.evaluateProgram(block.stmts, block, sharedApiFor(block)).env;
    let root = env.root;
    if (!(root && root.comp)) {
      // No root yet: the first card-like value, else the first component.
      for (const name of Object.keys(env)) { const v = env[name]; if (v && (v.comp === "Surface" || v.comp === "Card")) { root = v; break; } }
      if (!(root && root.comp)) for (const name of Object.keys(env)) { const v = env[name]; if (v && v.comp && C_TOP.has(v.comp)) { root = v; break; } }
    }
    if (!(root && root.comp)) return block.streaming ? skeleton() : null;
    // A bare component (not a card) gets a card around it, so every surface looks the same.
    if (root.comp !== "Surface" && root.comp !== "Card") root = { comp: "Surface", args: [[root]] };
    const cardNode = rendererFor(block).comp(root, "g");
    if (!cardNode) return block.streaming ? skeleton() : null;
    return withCardActions(block, cardNode);
  }

  // ---------------------------------------------------------- card actions, saved cards, dialogs
  // Additive layer over the card render above: a discreet row under the card (expand / pin /
  // copy program), the same card opened in a large native dialog, and a global "saved" store
  // (plugin.toml) whose snapshots feed the "Saved" panel. Nothing here changes the card itself:
  // the catalog render, its state and its themes are untouched.
  const MAX_PINNED = 60;
  const pinnedStore = storeValue("saved", { items: [] });
  let memSavedCards = null;
  let inDialogKey = null;
  let expandedKey = null;
  let expandedSavedId = null;
  let panelSessionId = null;
  let savedSearchEd = null;
  let importEd = null;
  const savedBlockCache = new Map();
  const previewBlockCache = new Map();

  function programText(code) {
    const c = String(code || "").trim();
    return c ? "<!--betterui\n" + c + "\n-->" : "";
  }
  function unwrapProgram(text) {
    const s = String(text || "").trim();
    if (!s) return "";
    let m = /<!--\s*betterui\b([\s\S]*?)-->/i.exec(s);
    if (m) return m[1].replace(/^\s*\n/, "").trim();
    m = /\x60{3}[^\n]*\n([\s\S]*?)\x60{3}/.exec(s);
    if (m) return m[1].trim();
    return s;
  }
  function clonePlain(v) { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } }
  function loadSavedCards() {
    if (!pinnedStore) return clonePlain(memSavedCards || []);
    let items = [];
    try {
      const v = pinnedStore.Get();
      const list = v && Array.isArray(v.items) ? v.items : (Array.isArray(v) ? v : []);
      items = list.filter((s) => s && typeof s.code === "string" && s.code.trim()).map((s) => ({
        id: String(s.id || ""), title: String(s.title || ""), kind: String(s.kind || "Card"), code: String(s.code || ""),
        vars: s.vars && typeof s.vars === "object" ? clonePlain(s.vars) : {}, theme: s.theme || null,
        sessionId: s.sessionId || null, createdAt: s.createdAt || 0, sourceBlockId: s.sourceBlockId || null,
      }));
    } catch (e) { }
    memSavedCards = items;
    return clonePlain(items);
  }
  function persistSavedCards(items) {
    const clean = (items || []).filter((s) => s && String(s.code || "").trim()).map((s) => ({
      id: String(s.id || ""), title: String(s.title || ""), kind: String(s.kind || "Card"), code: String(s.code || ""),
      vars: s.vars && typeof s.vars === "object" ? clonePlain(s.vars) : {}, theme: s.theme || null,
      sessionId: s.sessionId || null, createdAt: s.createdAt || Date.now(), sourceBlockId: s.sourceBlockId || null,
    })).slice(0, MAX_PINNED);
    memSavedCards = clean;
    try { if (pinnedStore && pinnedStore.Set) pinnedStore.Set({ items: clonePlain(clean) }); } catch (e) { warn("saved cards", e); }
    bump();
  }
  function dedupeKeyOf(s) { return String(s.sessionId || "") + "|" + String(s.sourceBlockId || "") + "|" + fnv(String(s.code || "")); }
  function snapshotVars(block) {
    const vars = publicVars(block.vars, block.secrets);
    for (const k of Object.keys(vars)) if (k[0] === "@") delete vars[k];
    return clonePlain(vars);
  }
  // A stand-alone block for a saved snapshot or an import preview: same fields build() and the
  // components read, but never registered in `blocks`, so opening it cannot move a live card.
  // Read-only previews carry a text-less answered lock, which disables every control without
  // drawing the "Sent:" row (that row needs answered.text).
  function transientBlock(code, sessionId, key, vars, lockedReadOnly, themeName) {
    const b = { key, id: key, sessionId: sessionId || null, code: null, stmts: null, vars: Object.assign({}, vars || {}), initials: {}, editors: {}, localState: {}, answered: lockedReadOnly ? { mode: "once", undo: false } : null, env: null, secrets: {}, sharedNames: {}, sharedDecls: {}, streaming: false, transient: true, savedTheme: themeName || null, sharedBox: { vars: {}, initials: {}, secrets: {}, sid: null } };
    b.stmts = L.parseProgram(String(code || ""));
    b.code = String(code || "");
    return b;
  }
  // Static title/theme (literal Card/Surface args) plus a probe evaluation for the kind and to
  // tell a renderable program from text that merely looks like one. Never throws.
  function programInfo(code, sessionId, stmtsOpt) {
    const text = String(code || "");
    const stmts = stmtsOpt || L.parseProgram(text);
    let title = null, themeName = null;
    for (const s of stmts) L.walkAst(s && s.ast, (n) => {
      if (!n || n.k !== "call" || !Array.isArray(n.args) || (n.name !== "Card" && n.name !== "Surface")) return;
      if (title === null && n.args[0] && n.args[0].k === "lit" && n.args[0].v !== null && n.args[0].v !== undefined && String(n.args[0].v) !== "") title = String(n.args[0].v);
      if (themeName === null) for (const a of n.args) {
        if (a && a.k === "map" && Array.isArray(a.entries)) for (const e of a.entries)
          if (e.key === "theme" && e.value && e.value.k === "lit" && e.value.v) themeName = String(e.value.v);
      }
    });
    let kind = "Card", ok = false;
    try {
      const probe = transientBlock(text, sessionId, "betterui.probe", {}, false);
      probe.stmts = stmts;
      const env = L.evaluateProgram(stmts, probe, sharedApiFor(probe)).env;
      let root = env.root;
      if (!(root && root.comp)) for (const name of Object.keys(env)) { const v = env[name]; if (v && (v.comp === "Surface" || v.comp === "Card")) { root = v; break; } }
      if (!(root && root.comp)) for (const name of Object.keys(env)) { const v = env[name]; if (v && v.comp && C_TOP.has(v.comp)) { root = v; break; } }
      if (root && root.comp) { ok = true; kind = root.comp; if (title === null && root.args && typeof root.args[0] === "string" && root.args[0]) title = root.args[0]; }
    } catch (e) { }
    return { ok, title: title || t("savedUntitled"), kind, theme: themeName ? themeName.trim().toLowerCase().replace(/_/g, "-") : styleFor(sessionId, isDark()), code: text };
  }
  function snapshotForBlock(block) {
    const info = programInfo(block.code, block.sessionId, block.stmts);
    return {
      id: "sv-" + fnv(block.key + block.code) + "-" + Date.now().toString(36),
      title: info.title, kind: info.kind, code: block.code, vars: snapshotVars(block),
      theme: info.theme, sessionId: block.sessionId || null, createdAt: Date.now(), sourceBlockId: block.key,
    };
  }
  function isPinned(block) {
    const k = dedupeKeyOf({ sessionId: block.sessionId, sourceBlockId: block.key, code: block.code });
    return loadSavedCards().some((s) => dedupeKeyOf(s) === k);
  }
  function addSavedSnapshot(snap) {
    const items = loadSavedCards();
    const k = dedupeKeyOf(snap);
    const at = items.findIndex((s) => dedupeKeyOf(s) === k);
    if (at >= 0) { snap.id = items[at].id || snap.id; snap.createdAt = items[at].createdAt || snap.createdAt; items[at] = snap; }
    else items.unshift(snap);
    persistSavedCards(items.slice(0, MAX_PINNED));
    return snap;
  }
  function togglePin(block) {
    const k = dedupeKeyOf({ sessionId: block.sessionId, sourceBlockId: block.key, code: block.code });
    const items = loadSavedCards();
    const at = items.findIndex((s) => dedupeKeyOf(s) === k);
    try {
      if (at >= 0) { items.splice(at, 1); persistSavedCards(items); if (Toast) Toast.Success(t("unpinned")); }
      else { addSavedSnapshot(snapshotForBlock(block)); if (Toast) Toast.Success(t("pinned")); }
    } catch (e) { warn("pin", e); }
  }
  function removeSavedCard(id) {
    persistSavedCards(loadSavedCards().filter((s) => s.id !== id));
    try { if (Toast) Toast.Success(t("deleted")); } catch (e) { }
  }
  function savedBlockFor(snap) {
    let b = savedBlockCache.get(snap.id);
    if (!b || b.code !== snap.code) {
      b = transientBlock(snap.code, snap.sessionId, "betterui.savedblk." + snap.id, snap.vars, true, snap.theme);
      savedBlockCache.set(snap.id, b);
      while (savedBlockCache.size > 20) savedBlockCache.delete(savedBlockCache.keys().next().value);
    }
    return b;
  }
  function previewBlockFor(code, sessionId) {
    const key = "betterui.preview." + fnv(code);
    let b = previewBlockCache.get(key);
    if (!b || b.code !== code) {
      b = transientBlock(code, sessionId, key, {}, true);
      previewBlockCache.set(key, b);
      while (previewBlockCache.size > 4) previewBlockCache.delete(previewBlockCache.keys().next().value);
    }
    return b;
  }
  function openSavedPanel() {
    try { if (Layout && typeof Layout.OpenPanel === "function") { Layout.OpenPanel("saved"); return; } } catch (e) { warn("panel", e); }
    try { if (Toast) Toast.Error(t("unavailable")); } catch (e) { }
  }
  // The host hands a dialog render DialogProps { data } (what Dialog:Open passed); older
  // shapes may pass the data flat. Accept both, with the closure fallbacks below as last resort.
  function dialogData(props) { return (props && props.data && typeof props.data === "object") ? props.data : (props || {}); }
  function closeDialog() { try { if (DialogSvc && typeof DialogSvc.Close === "function") DialogSvc.Close(); } catch (e) { } }
  function openDialog(id, props) {
    try { if (DialogSvc && typeof DialogSvc.Open === "function") { DialogSvc.Open(id, props || {}); return true; } } catch (e) { warn("dialog", e); }
    try { if (Toast) Toast.Error(t("unavailable")); } catch (e) { }
    return false;
  }
  function expandBlock(block) { expandedKey = block.key; expandedSavedId = null; openDialog("expand", { key: block.key }); }
  function openSavedCard(snap) { expandedSavedId = snap.id; expandedKey = null; openDialog("expand", { savedId: snap.id }); }
  function openImportDialog(sessionId) { if (sessionId) panelSessionId = sessionId; openDialog("import", { sessionId: panelSessionId || null }); }
  function withCardActions(block, node) {
    if (!node || block.streaming || !block.code) return node;
    if (inDialogKey === block.key) return node;
    if (blocks.get(block.key) !== block) return node;
    const pinned = isPinned(block);
    const closed = !!(block.retired && !block.answered);
    const k = block.id;
    const left = closed
      ? ui.row({ key: "betterui.act.closed." + k, gap: 5, align: "center", help: t("cardClosedTip") }, [
          ui.icon("lock", { size: 12, color: "icon-weak" }),
          ui.text(t("cardClosed"), { size: 11, color: "text-weaker", noWrap: true }),
        ])
      : null;
    const right = ui.row({ key: "betterui.act.r." + k, gap: 6, align: "center" }, [
      ui.iconButton({ key: "betterui.act.expand." + k, icon: "expand", label: t("expand"), help: t("expand"), variant: "ghost-muted", size: "small", onPress: () => expandBlock(block) }),
      ui.iconButton({ key: "betterui.act.pin." + k, icon: pinned ? "check" : "archive", label: t(pinned ? "unpin" : "pin"), help: t(pinned ? "unpin" : "pin"), variant: "ghost-muted", size: "small", pressed: pinned, onPress: () => togglePin(block) }),
      ui.iconButton({ key: "betterui.act.copy." + k, icon: "copy", label: t("copyProgram"), help: t("copyProgram"), variant: "ghost-muted", size: "small", onPress: () => { copyProgram(block.code); } }),
    ]);
    const row = ui.row({ key: "betterui.act." + k, gap: 6, align: "center", w: "full", justify: left ? "between" : "end" }, [left, right].filter(Boolean));
    return ui.col({ key: "betterui.wrap." + k, gap: 8, w: "full" }, [node, row]);
  }
  function savedSearchEditor() {
    if (!savedSearchEd) { savedSearchEd = ctx.CreateEditor(""); try { savedSearchEd.Changed.Connect(() => bump()); } catch (e) { } }
    return savedSearchEd;
  }
  function importEditor() {
    if (!importEd) { importEd = ctx.CreateEditor(""); try { importEd.Changed.Connect(() => bump()); } catch (e) { } }
    return importEd;
  }
  // True when the program's root Card/Surface uses the boxed look ({card: true}), whose frame
  // already pads its content (components.js C.Surface). The expand dialog then skips its own
  // padding around the node so the card is not padded twice.
  function rootCardBoxed(block) {
    const stmts = block && block.stmts;
    if (!Array.isArray(stmts)) return false;
    const defs = {};
    for (const s of stmts) if (s && s.name && !s.state && !s.shared) defs[s.name] = s.ast;
    const seen = new Set();
    const resolve = (n) => {
      while (n && n.k === "ref" && !seen.has(n.name) && defs[n.name] !== undefined) { seen.add(n.name); n = defs[n.name]; }
      return n;
    };
    let root = resolve(defs.root);
    if (!(root && root.k === "call")) {
      for (const s of stmts) { const ast = resolve(s && s.ast); if (ast && ast.k === "call" && (ast.name === "Card" || ast.name === "Surface")) { root = ast; break; } }
    }
    if (!root || root.k !== "call" || (root.name !== "Card" && root.name !== "Surface")) return false;
    const why = resolve(root.args && root.args.length > 1 ? root.args[root.args.length - 1] : null);
    if (!why || why.k !== "map") return false;
    const e = why.entries.find((x) => x.key === "card");
    const v = e && e.value;
    return !!(v && v.k === "lit" && (v.v === true || v.v === 1 || String(v.v).toLowerCase() === "true"));
  }
  // The expand dialog: the very same block (same render and state) for a live card, or the
  // locked snapshot block for a saved one. inDialogKey hides the actions row inside it.
  function renderExpandedDialog(view, props) {
    props = props || {};
    try { changed.Version(); } catch (e) { }
    let block = null, snap = null;
    const data = dialogData(props);
    const savedId = data.savedId || expandedSavedId;
    if (savedId) { snap = loadSavedCards().find((s) => s.id === savedId) || null; if (snap) block = savedBlockFor(snap); }
    if (!block) { const k = data.key || expandedKey; if (k && blocks.get(k)) block = blocks.get(k); }
    if (!block) return ui.col({ key: "betterui.expand.empty", gap: 8, w: "full", pad: 18 }, [ui.text(t("noResults"), { size: 13, color: "text-weak" })]);
    const prev = inDialogKey;
    inDialogKey = block.key;
    let node = null;
    try { node = safeBuild(block); } finally { inDialogKey = prev; }
    let title = t("expand");
    try { title = snap ? snap.title : (block.code ? programInfo(block.code, block.sessionId, block.stmts).title : title); } catch (e) { }
    // Pad the dialog body like a normal card (18pt) so the content does not touch the dialog
    // edges. A boxed card already pads its own frame, so only the header gets the inset there.
    const boxed = rootCardBoxed(block);
    // The body scrolls on its own (maxH) and always keeps 18pt below the last element, so a tall
    // card (chips, tables) is never cut off or flush against the dialog's bottom edge.
    const wrap = { key: "betterui.expand", gap: 10, w: "full", minW: 0, maxH: 600, scrollY: true };
    if (!boxed) wrap.pad = 18; else wrap.pb = 18;
    const head = { key: "betterui.expand.head", gap: 8, align: "center", w: "full" };
    if (boxed) { head.px = 18; head.pt = 18; }
    // A long card scrolls inside the dialog and the host's bar only shows on hover, so say so. The
    // height of a card is unknown here: guess from how much heavy content its program holds.
    const code = block.code || (snap && snap.code) || "";
    const heavy = (code.match(/\b(?:[A-Za-z]*Chart|Heatmap|DataTable|Table|Gallery|Carousel|Video|Kanban|Timeline|Steps|Wizard|Form|Weather|ProductCard)\(/g) || []).length;
    const tall = heavy >= 3 || code.split("\n").length >= 14;
    return ui.col(wrap, [
      ui.row(head, [
        ui.text(title, { key: "betterui.expand.title", size: 14, weight: "semibold", color: "text-strong", truncate: true, noWrap: true, grow: 1, shrink: true }),
        tall ? ui.text("↓ " + t("scrollHint"), { key: "betterui.expand.hint", size: 11, color: "text-weaker", noWrap: true }) : null,
        ui.button({ key: "betterui.expand.close", text: t("close"), variant: "ghost-muted", size: "small", onPress: () => closeDialog() }),
      ]),
      node,
    ].filter(Boolean));
  }
  // The "Saved" panel: searchable list of pinned snapshots, each openable (read-only), copyable
  // and deletable, plus the way in to importing a program.
  function renderSavedPanel(view, props) {
    props = props || {};
    try { changed.Version(); if (pinnedStore && pinnedStore.Version) pinnedStore.Version(); } catch (e) { }
    if (props.sessionId) panelSessionId = props.sessionId;
    const ed = savedSearchEditor();
    let q = "";
    try { q = String(ed.Text() || "").trim().toLowerCase(); } catch (e) { }
    const items = loadSavedCards().filter((s) => !q || (s.title + " " + s.kind + " " + s.code).toLowerCase().indexOf(q) >= 0);
    const kids = [
      ui.text(t("savedTitle"), { key: "betterui.saved.title", size: 16, weight: "semibold", color: "text-strong" }),
      ui.text(t("savedDesc"), { key: "betterui.saved.desc", size: 12, color: "text-weak", wrap: true }),
      ui.field({ key: "betterui.saved.search", editor: ed, placeholder: t("search"), icon: "magnifying-glass", w: "full" }),
      ui.row({ key: "betterui.saved.tools", gap: 8, align: "center", w: "full", justify: "end" }, [
        ui.button({ key: "betterui.saved.import", text: t("importTitle"), variant: "ghost-muted", size: "small", onPress: () => openImportDialog(panelSessionId) }),
      ]),
    ];
    if (!items.length) kids.push(ui.text(t("savedEmpty"), { key: "betterui.saved.empty", size: 12, color: "text-weak", wrap: true }));
    for (const s of items) {
      let meta = s.kind;
      try { if (s.createdAt) meta += " · " + new Date(s.createdAt).toLocaleDateString(); } catch (e) { }
      kids.push(ui.frame({ key: "betterui.saved.row." + s.id, w: "full", direction: "col", pad: 10, radius: 12, border: Palette.P.line }, [
        ui.row({ key: "betterui.saved.rowin." + s.id, gap: 4, align: "center", w: "full" }, [
          ui.col({ key: "betterui.saved.txt." + s.id, gap: 1, grow: 1, shrink: true, minW: 0 }, [
            ui.text(s.title || t("savedUntitled"), { key: "betterui.saved.t." + s.id, size: 13, weight: "medium", color: "text-strong", truncate: true, noWrap: true }),
            ui.text(meta, { key: "betterui.saved.m." + s.id, size: 11, color: "text-weak", noWrap: true }),
          ]),
          ui.button({ key: "betterui.saved.open." + s.id, text: t("open"), variant: "ghost-muted", size: "small", onPress: () => openSavedCard(s) }),
          ui.iconButton({ key: "betterui.saved.copy." + s.id, icon: "copy", label: t("copyProgram"), help: t("copyProgram"), variant: "ghost-muted", size: "small", onPress: () => { copyProgram(s.code); } }),
          ui.iconButton({ key: "betterui.saved.del." + s.id, icon: "trash", label: t("delete"), help: t("delete"), variant: "ghost-muted", size: "small", onPress: () => removeSavedCard(s.id) }),
        ]),
      ]));
    }
    return ui.col({ key: "betterui.saved", gap: 12, w: "full", pad: 12 }, kids);
  }
  // Import: paste a program (comment, ui fence or raw code), preview it locked, save it.
  function renderImportDialog(view, props) {
    props = props || {};
    try { changed.Version(); } catch (e) { }
    const idata = dialogData(props);
    if (idata.sessionId) panelSessionId = idata.sessionId;
    const ed = importEditor();
    let raw = "";
    try { raw = String(ed.Text() || ""); } catch (e) { }
    const code = unwrapProgram(raw);
    const info = code ? programInfo(code, panelSessionId || null) : null;
    const valid = !!(info && info.ok);
    const kids = [
      ui.text(t("importTitle"), { key: "betterui.import.title", size: 16, weight: "semibold", color: "text-strong" }),
      ui.text(t("importDesc"), { key: "betterui.import.desc", size: 12, color: "text-weak", wrap: true }),
      ui.field({ key: "betterui.import.field", editor: ed, placeholder: t("importTitle"), multiline: true, minH: 120, w: "full" }),
    ];
    if (code && !valid) kids.push(ui.text(t("importInvalid"), { key: "betterui.import.err", size: 12, color: "text-weak", wrap: true }));
    if (valid) {
      const pb = previewBlockFor(code, panelSessionId || null);
      const prev = inDialogKey;
      inDialogKey = pb.key;
      let node = null;
      try { node = safeBuild(pb); } finally { inDialogKey = prev; }
      kids.push(ui.text(t("preview"), { key: "betterui.import.preview.t", size: 13, weight: "semibold", color: "text-strong" }));
      if (node) kids.push(node);
    }
    kids.push(ui.row({ key: "betterui.import.tools", gap: 8, align: "center", w: "full", justify: "end" }, [
      ui.button({ key: "betterui.import.close", text: t("close"), variant: "ghost-muted", size: "small", onPress: () => closeDialog() }),
      ui.button({
        key: "betterui.import.save", text: t("importSave"), variant: "ghost-muted", size: "small", disabled: valid ? undefined : true,
        onPress: () => {
          if (!valid) return;
          addSavedSnapshot({ id: "sv-" + fnv(code + (panelSessionId || "")) + "-" + Date.now().toString(36), title: info.title, kind: info.kind, code, vars: {}, theme: info.theme, sessionId: panelSessionId || null, createdAt: Date.now(), sourceBlockId: "import:" + fnv(code) });
          try { if (Toast) Toast.Success(t("pinned")); } catch (e) { }
          closeDialog();
        },
      }),
    ]));
    return ui.col({ key: "betterui.import", gap: 12, w: "full", pad: 12 }, kids);
  }

  // BetterUI complements the built-in Rune UI: Rune UI owns static interface mockups in ```ui fences,
  // while BetterUI renders live data and interactive choices from <!--betterui … --> comments.
  // If a BetterUI program (with assignments) still arrives inside a ```ui fence and Rune UI is off,
  // it renders here; otherwise non-program ```ui blocks go straight to the host's own outline view.
  const LANGS = ["ui", "gptui", "genui", "gen-ui"];
  const claimed = new Set();
  const ASSIGN = /^\s*[\$@]?[A-Za-z_][A-Za-z0-9_]*\s*=/m;
  function isProgram(props) {
    const lang = String(props.language || "").toLowerCase();
    if (lang && lang !== "ui") return true;
    return ASSIGN.test(String(props.code || ""));
  }
  function outline(props) {
    try { if (typeof ui.genUi === "function") return ui.genUi({ source: String(props.code || ""), streaming: !!props.streaming }); } catch (e) { warn("outline", e); }
    return null;
  }

  ctx.AddCodeBlock({
    id: "betterui",
    languages: LANGS,
    render(view, props) {
      props = props || {};
      if (!isProgram(props)) return outline(props);
      try { changed.Version(); } catch (e) { }
      const block = blockFor(props);
      claimed.add(block.key);
      const version = renderVersion + ":" + themeVersion + ":" + styleVersion() + ":" + (block.streaming ? 1 : 0) + ":" + block.id + ":" + fnv(block.code || "");
      try {
        if (view && typeof view.Memo === "function") return view.Memo("betterui", version, () => safeBuild(block));
      } catch (e) { warn("memo", e); }
      return safeBuild(block);
    },
  });

  function safeBuild(block) {
    try { return build(block); } catch (e) { warn("render", e); return null; }
  }

  // ---------------------------------------------------------------- beside Rune UI
  // With the built-in Rune UI on, it owns every ```ui fence (the host hands a language to one
  // plugin only), so a program can't travel in a fence. It travels in a hidden comment instead,
  //   <!--betterui
  //   root = Card(…)
  //   -->
  // which the chat doesn't show, and the card draws under the reply in its message footer.
  const COMMENT = /<!--\s*betterui\b([\s\S]*?)-->/gi;
  const FENCE = /^[ \t]*```+[ \t]*ui[ \t]*\n([\s\S]*?)\n[ \t]*```+[ \t]*$/gim;
  let listTick = 0;
  const missing = new Map();
  const waiting = new Map();
  let tickQueued = false;
  function tick() {
    if (tickQueued) return;
    tickQueued = true;
    const go = () => { tickQueued = false; listTick++; bump(); };
    try { if (typeof task !== "undefined" && task.delay) task.delay(0.8, go); else go(); } catch (e) { go(); }
  }
  let redrawQueued = false;
  function redrawSoon() {
    if (redrawQueued) return;
    redrawQueued = true;
    const go = () => { redrawQueued = false; bump(); };
    try { if (typeof task !== "undefined" && task.delay) task.delay(0.5, go); else go(); } catch (e) { go(); }
  }
  try {
    if (Server && Server.OnEvent) {
      for (const ev of ["message.", "session.idle", "session.execution."]) {
        const s = Server.OnEvent(ev);
        if (s && s.Connect) s.Connect(tick);
      }
    }
  } catch (e) { warn("events", e); }
  // A prompt typed in the composer (not a card reply, which posts directly) retires the
  // session's old cards that nobody answered: they stay visible (charts, tables, forecasts are
  // still worth reading) but lock, so a late click can no longer send an answer.
  try {
    if (Composer && Composer.Submitted && typeof Composer.Submitted.Connect === "function") {
      Composer.Submitted.Connect((ev) => {
        try {
          const sid = ev && ev.sessionId ? String(ev.sessionId) : "";
          if (!sid) return;
          let hit = false;
          for (const b of blocks.values()) {
            if (!b || b.transient || b.streaming || b.retired) continue;
            if (String(b.sessionId || "") !== sid) continue;
            if (b.answered) continue;
            b.retired = true;
            hit = true;
          }
          if (hit) bump();
        } catch (e) { warn("submitted", e); }
      });
    }
  } catch (e) { warn("composer", e); }

  function textOf(m) {
    if (!m || typeof m !== "object") return "";
    if (typeof m.text === "string") return m.text;
    const out = [];
    for (const field of ["content", "parts"]) {
      const list = m[field];
      if (list && typeof list === "object") for (const p of Object.values(list)) if (p && p.type === "text" && typeof p.text === "string") out.push(p.text);
    }
    if (out.length) return out.join("\n");
    return typeof m.content === "string" ? m.content : "";
  }
  const idOf = (m) => (m && (m.id || (m.info && m.info.id))) || "";
  const roleOf = (m) => String((m && (m.role || m.type || (m.info && m.info.role))) || "");

  // The programs in the hidden comments of one reply: every message of the turn the footer is on.
  function programsOf(sid, mid) {
    if (!Server || !sid || !mid) return [];
    let res;
    try { res = Server.Resource("/api/session/" + Server.EncodeUri(sid) + "/message?limit=100&order=desc", "betterui:" + listTick); } catch (e) { warn("messages", e); return []; }
    if (!res || res.status === "error") return [];
    if (!res.json) {
      // Still loading: the footer isn't drawn again when it lands, so ask for a redraw.
      const n = waiting.get(sid) || 0;
      if (n < 20) { waiting.set(sid, n + 1); redrawSoon(); }
      return [];
    }
    waiting.delete(sid);
    let list = res.json.data && typeof res.json.data === "object" ? res.json.data : res.json;
    list = Array.isArray(list) ? list : Object.values(list || {});
    const at = list.findIndex((m) => idOf(m) === mid);
    if (at < 0) {
      // The list predates this reply: read it again, a few times at most per message.
      const n = missing.get(mid) || 0;
      if (n < 6) { missing.set(mid, n + 1); tick(); }
      return [];
    }
    missing.delete(mid);
    // Rune draws one footer per turn, on its first assistant message; the program can be in any of
    // the turn's messages. The list is newest first: older ones up to the user's message, then newer.
    // A user or system message starts a turn (a plugin's Chat.send can land as a system notice).
    const starts = (m) => { const r = roleOf(m); return r === "user" || r === "system"; };
    if (starts(list[at])) return [];
    let from = at, to = at;
    while (from + 1 < list.length && !starts(list[from + 1])) from++;
    if (from !== at) return [];  // not the turn's first message: that one's footer has the cards
    while (to - 1 >= 0 && !starts(list[to - 1])) to--;
    const texts = [];
    for (let i = from; i >= to; i--) texts.push(textOf(list[i]));
    const out = [];
    for (const text of texts) {
      COMMENT.lastIndex = 0;
      let m;
      while ((m = COMMENT.exec(text))) { const code = m[1].replace(/^\s*\n/, "").trim(); if (code) out.push(code); }
      // A program in a ```ui fence that Rune UI owns (it shows it as code): its card goes here too.
      FENCE.lastIndex = 0;
      while ((m = FENCE.exec(text))) {
        const code = m[1].replace(/\s+$/, "");
        if (code && ASSIGN.test(code) && !claimed.has(keyFor(sid, code))) out.push(code);
      }
    }
    return out;
  }

  ctx.AddSlot && ctx.AddSlot({
    id: "betterui-footer",
    at: "session.message.footer",
    order: -10,
    render(view, props) {
      props = props || {};
      try { changed.Version(); } catch (e) { }
      const codes = programsOf(props.sessionId, props.messageId);
      if (!codes.length) return null;
      const cards = [];
      for (const code of codes) {
        const block = blockFor({ code, sessionId: props.sessionId, streaming: false });
        const node = safeBuild(block);
        if (node) cards.push(ui.frame({ key: "betterui.f." + block.id, w: "full" }, [node]));
      }
      if (!cards.length) return null;
      return ui.frame({ key: "betterui.footer." + props.messageId, w: "full", gap: 12, pad: 0 }, cards);
    },
  });

  ctx.AddCodeBlockAction && ctx.AddCodeBlockAction({
    id: "betterui-reset", languages: LANGS, icon: "reset", title: t("reset"), order: 10,
    run(props) {
      if (!isProgram(props || {})) return;
      const b = blockFor(props);
      try { if (b.stmts) L.evaluateProgram(b.stmts, b, sharedApiFor(b)); } catch (e) { }
      b.vars = Object.assign({}, b.initials); b.localState = {}; b.answered = null; b.retired = false;
      resetDeclaredShared(b);
      for (const k of Object.keys(b.editors)) { try { b.editors[k].SetText(""); } catch (e) { } }
      bump(); queueSave(b);
    },
  });

  // ---------------------------------------------------------------- style pickers
  // The BetterUI settings page: the user's style for each mode, as a select and a gallery.
  function styleSelect(dark) {
    const store = dark ? styleDark : styleLight;
    return ui.select({
      key: dark ? "betterui.style.dark" : "betterui.style.light",
      value: globalStyle(dark),
      options: Palette.stylesFor(dark).map((id) => ({ value: id, label: styleName(id) })),
      onChange: (event) => { try { if (store && known(event && event.value, dark)) store.Set(event.value); } catch (e) { warn("style", e); } },
    });
  }
  // A gallery tile: the style's own background, its accent and series, its name; a click picks it.
  function styleTile(id, dark, current) {
    const th = Palette.THEMES[id];
    const store = dark ? styleDark : styleLight;
    const picked = id === current;
    const ink = dark ? "#f2f2f2" : "#1d1d1f";
    const dots = [th.primary].concat(th.series.slice(1, 5)).map((c, i) => ui.box({ key: "betterui.tile." + id + ".d" + i, w: 12, h: 12, radius: 6, fill: c }));
    return ui.frame({
      key: "betterui.tile." + id, direction: "col", w: 176, gap: 10, pad: 12, radius: 12, fill: th.chartBg,
      border: picked ? th.primary : (dark ? "#ffffff1f" : "#0000001a"), borderWidth: picked ? 2 : 1,
      role: "button", focusable: true, label: styleName(id), pressScale: 0.98,
      onPress: () => { try { if (store) store.Set(id); } catch (e) { warn("style", e); } },
    }, [
      ui.row({ key: "betterui.tile." + id + ".top", gap: 6, align: "center", w: "full" }, [
        ui.row({ key: "betterui.tile." + id + ".dots", gap: 4, align: "center", grow: 1 }, dots),
        picked ? ui.icon("check", { size: 14, color: th.primaryInk }) : null,
      ].filter(Boolean)),
      ui.row({ key: "betterui.tile." + id + ".bar", gap: 4, w: "full" }, th.series.slice(0, 4).map((c, i) => ui.box({ key: "betterui.tile." + id + ".b" + i, h: 4, grow: 4 - i, radius: 2, fill: c }))),
      ui.text(styleName(id), { size: 12, weight: "medium", color: ink, truncate: true }),
    ]);
  }
  function styleGallery(dark) {
    const current = globalStyle(dark);
    return ui.col({ key: dark ? "betterui.gal.dark" : "betterui.gal.light", w: "full", gap: 8 }, [
      ui.text(t(dark ? "styleDarkTitle" : "styleLightTitle"), { size: 13, weight: "medium", color: "text-strong" }),
      ui.row({ key: dark ? "betterui.gal.dark.r" : "betterui.gal.light.r", gap: 10, wrap: true, w: "full" }, Palette.stylesFor(dark).map((id) => styleTile(id, dark, current))),
    ]);
  }
  // Live mini-card preview in the Settings page so clicking a style tile gives immediate feedback.
  function styleLivePreview(dark) {
    const id = globalStyle(dark);
    const th = Palette.THEMES[id] || Palette.THEMES[dark ? "dark" : "light"];
    const ink = dark ? "#f2f2f2" : "#1d1d1f";
    const weak = dark ? "#b8b8be" : "#5f5f66";
    const bars = [38, 62, 50, 84, 72].map((pct, i) =>
      ui.box({ key: "betterui.prev.b" + i, grow: 1, h: Math.round(pct * 0.42), radius: 3, fill: i === 3 ? th.primary : th.series[i % th.series.length] })
    );
    return ui.frame({
      key: "betterui.preview", direction: "col", w: "full", gap: 12, pad: 16, radius: 14,
      fill: th.chartBg, border: dark ? "#ffffff1a" : "#00000014", borderWidth: 1,
    }, [
      ui.row({ key: "betterui.prev.head", gap: 10, align: "center", w: "full" }, [
        ui.icon("window-analytics", { size: 16, color: th.primaryInk }),
        ui.col({ key: "betterui.prev.hw", gap: 1, grow: 1, shrink: true }, [
          ui.text(t("stylePreviewSample"), { size: 13.5, weight: "semibold", color: ink, truncate: true }),
          ui.text(t("stylePreviewSub"), { size: 11.5, color: weak, truncate: true }),
        ]),
        ui.box({ key: "betterui.prev.badge", radius: 999, px: 8, h: 20, fill: th.successSoft, center: true }, [
          ui.text("+12.4%", { size: 11, weight: "medium", color: th.success, mono: true, noWrap: true }),
        ]),
      ]),
      ui.row({ key: "betterui.prev.mid", gap: 16, align: "end", w: "full" }, [
        ui.col({ key: "betterui.prev.kpi", gap: 2, shrink: true }, [
          ui.text("€48,210", { size: 24, weight: "semibold", color: ink, tabular: true, mono: true, noWrap: true }),
          ui.text(styleName(id), { size: 11, color: weak, noWrap: true }),
        ]),
        ui.row({ key: "betterui.prev.bars", gap: 5, align: "end", grow: 1, h: 38 }, bars),
      ]),
      ui.row({ key: "betterui.prev.foot", gap: 8, align: "center", w: "full", justify: "between" }, [
        ui.row({ key: "betterui.prev.dots", gap: 5, align: "center" }, th.series.slice(0, 5).map((c, i) => ui.box({ key: "betterui.prev.sd" + i, w: 8, h: 8, radius: 4, fill: c }))),
        ui.box({ key: "betterui.prev.btn", radius: 8, px: 12, h: 26, fill: th.primary, center: true }, [
          ui.text(t("stylePreviewAction"), { size: 11.5, weight: "medium", color: th.onPrimary, noWrap: true }),
        ]),
      ]),
    ]);
  }
  function renderStylePage() {
    styleVersion();
    const dark = isDark();
    return ui.col({ key: "betterui.page", w: "full", gap: 24 }, [
      ui.settingsList({}, [
        styleDark ? ui.settingsRow({ id: "betterui-style-dark", title: t("styleDarkTitle"), description: t("styleDarkDesc") }, styleSelect(true)) : null,
        styleLight ? ui.settingsRow({ id: "betterui-style-light", title: t("styleLightTitle"), description: t("styleLightDesc") }, styleSelect(false)) : null,
      ]),
      ui.col({ key: "betterui.prev.wrap", w: "full", gap: 8 }, [
        ui.text(t("stylePreviewTitle"), { size: 13, weight: "medium", color: "text-strong" }),
        styleLivePreview(dark),
      ]),
      ui.col({ key: "betterui.gallery", w: "full", gap: 16 }, [
        ui.text(t("styleGallery"), { size: 14, weight: "medium", color: "text-strong" }),
        ui.text(t("styleGalleryDesc"), { size: 12, color: "text-weak", wrap: true }),
        styleGallery(dark),
        styleGallery(!dark),
      ]),
    ]);
  }
  if (styleDark || styleLight) {
    try {
      if (typeof ctx.AddSettingsPage === "function") {
        ctx.AddSettingsPage({
          id: "betterui", title: "BetterUI", description: t("stylePageDesc"), icon: "appearance",
          entries: [
            { id: "betterui-style-dark", title: t("styleDarkTitle"), keywords: "betterui style theme colors dark estilo tema" },
            { id: "betterui-style-light", title: t("styleLightTitle"), keywords: "betterui style theme colors light estilo tema" },
          ],
          render: () => renderStylePage(),
        });
      } else if (typeof ctx.AddSetting === "function") {
        ctx.AddSetting({ id: "betterui-style-dark", title: t("styleDarkTitle"), description: t("styleDarkDesc"), render: () => (styleDark ? styleSelect(true) : null) });
        ctx.AddSetting({ id: "betterui-style-light", title: t("styleLightTitle"), description: t("styleLightDesc"), render: () => (styleLight ? styleSelect(false) : null) });
      }
    } catch (e) { warn("settings", e); }
  }

  // ---------------------------------------------------------- saved panel, dialogs, commands
  try {
    if (typeof ctx.AddDialog === "function") {
      ctx.AddDialog({ id: "expand", title: t("expand"), size: "large", render: (view, props) => renderExpandedDialog(view, props) });
      ctx.AddDialog({ id: "import", title: t("importTitle"), size: "large", render: (view, props) => renderImportDialog(view, props) });
    }
  } catch (e) { warn("dialogs", e); }
  try {
    if (typeof ctx.AddPanel === "function") {
      ctx.AddPanel({
        id: "saved", title: t("savedPanelTitle"), description: t("savedDesc"), icon: "archive",
        launcher: false, order: 50, width: 460,
        mobile: { title: t("savedPanelTitle"), order: 50, kind: "drawer", icon: "archive" },
        tabTitle: () => t("savedPanelTitle"),
        render: (view, props) => renderSavedPanel(view, props),
      });
    }
  } catch (e) { warn("panel", e); }
  try {
    if (typeof ctx.AddCommand === "function") {
      ctx.AddCommand({ id: "saved", title: t("savedCommand"), description: t("savedDesc"), keywords: "betterui saved pin cards guardadas fijar", section: "general", run: () => openSavedPanel() });
      ctx.AddCommand({ id: "import", title: t("importCommand"), keywords: "betterui import program importar programa", section: "general", run: () => openImportDialog(panelSessionId) });
    }
  } catch (e) { warn("commands", e); }
  try {
    if (typeof ctx.AddMenuItem === "function") {
      ctx.AddMenuItem({
        menu: "session.panel", id: "saved", order: 50, title: t("savedPanelTitle"), icon: "archive",
        keybind: (ctx.id || "betterui") + ".saved",
        opened: () => { try { return !!(Layout && typeof Layout.PanelState === "function" && Layout.PanelState("saved") !== "closed"); } catch (e) { return false; } },
        run: () => openSavedPanel(),
      });
    }
  } catch (e) { warn("menu", e); }

});
