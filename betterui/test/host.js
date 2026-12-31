// Fake OpenCode Desktop host for BetterUI tests: loads the real init.js, records ui.* calls, checks props
// against the host's types (opencode.d.ts) and keeps every press handler.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
// ---- props per ui.* method, from the d.ts
const dts = process.argv[2] || process.env.BETTERUI_DTS;
let allowed = null;
if (dts && fs.existsSync(dts)) {
  const src = fs.readFileSync(dts, "utf8").split(/\r?\n/);
  const ifaces = {};
  for (let i = 0; i < src.length; i++) {
    const m = /^(?:declare )?interface (\w+)(?:<[^>]*>)?(?: extends ([\w, <>]+))? \{/.exec(src[i]);
    if (!m) continue;
    const members = new Set(); let depth = 1;
    for (let j = i + 1; j < src.length && depth > 0; j++) {
      const line = src[j];
      if (depth === 1) { const mm = /^    (?:readonly )?["']?([\w-]+)["']?\??\s*[:(]/.exec(line); if (mm) members.add(mm[1]); }
      for (const ch of line.replace(/\/\/.*$/, "").replace(/"[^"]*"|'[^']*'|`[^`]*`/g, "")) { if (ch === "{") depth++; else if (ch === "}") depth--; }
    }
    ifaces[m[1]] = { members, ext: m[2] ? m[2].split(",").map((s) => s.trim().replace(/<.*$/, "")) : [] };
  }
  const resolve = (n, seen = new Set()) => { const f = ifaces[n]; if (!f || seen.has(n)) return new Set(); seen.add(n); const out = new Set(f.members); for (const e of f.ext) for (const k of resolve(e, seen)) out.add(k); return out; };
  allowed = {};
  const lib = src.findIndex((l) => /^interface UiLibrary \{/.test(l));
  for (let j = lib + 1; j < src.length && !/^\}/.test(src[j]); j++) {
    const mm = /^    (\w+)\((.*)$/.exec(src[j]); if (!mm) continue;
    const set = allowed[mm[1]] || (allowed[mm[1]] = new Set());
    for (const t of mm[2].match(/Ui\w*Props\b/g) || []) for (const k of resolve(t)) set.add(k);
  }
}

// ---- fake ui
// The 1.21 host has no slider/tabs/collapsible/dragItem/dropZone/video/rich/diffView/genUi:
// loadPlugin({contract: "1.21"}) or BETTERUI_CONTRACT=1.21 hides them to exercise the fallbacks.
const HIDE_121 = ["slider", "tabs", "collapsible", "dragItem", "dropZone", "video", "rich", "diffView", "genUi"];
const ENV_CONTRACT = process.env.BETTERUI_CONTRACT || "1.22";
let hidden = ENV_CONTRACT === "1.21" ? new Set(HIDE_121) : new Set();
const problems = [];
const pressables = [];
const isPlain = (v) => v && typeof v === "object" && !Array.isArray(v) && !v.__node;
const ui = new Proxy({}, {
  get(_, name) {
    if (typeof name !== "string") return undefined;
    if (hidden.has(name)) return undefined;
    return (...args) => {
      if (allowed && !allowed[name]) problems.push(`ui.${name} does not exist in the host types`);
      for (const a of args) if (isPlain(a)) {
        if (allowed && allowed[name] && allowed[name].size) for (const k of Object.keys(a)) if (a[k] !== undefined && !allowed[name].has(k)) problems.push(`ui.${name}: unknown prop "${k}"`);
        for (const k of ["onPress", "onChange", "onSubmit", "onToggle"]) if (typeof a[k] === "function") pressables.push({ name, k, fn: a[k], key: a.key });
        if (a.textAlign && !["start", "center", "end"].includes(a.textAlign)) problems.push(`ui.${name}: textAlign "${a.textAlign}"`);
      }
      return { __node: name, args };
    };
  },
});

// ---- load the real init.js with a fake host
const Module = require("module");
const origLoad = Module._load;
Module._load = function (req, parent, isMain) {
  if (req === "@opencode/plugin") return { defineWindow: (fn) => fn };
  if (req === "@opencode/ui") return ui;
  return origLoad.apply(this, arguments);
};
function loadPlugin(opts) {
  opts = opts || {};
  const contract = opts.contract || process.env.BETTERUI_CONTRACT || "1.22";
  hidden = contract === "1.21" ? new Set(HIDE_121) : new Set();
  for (const k of Object.keys(require.cache)) if (k.startsWith(ROOT) && !k.includes(path.sep + "test" + path.sep)) delete require.cache[k];
  const factory = require(path.join(ROOT, "init"));
  const reg = { blocks: [], slots: [], actions: [], settings: [], pills: [], pages: [], panels: [], dialogs: [], commands: [], menuItems: [] };
  const prompts = [];
  const pendingPrompts = [];
  const announcements = [], provided = {};
  const copies = [];
  const clipboardCopies = [];
  const toasts = [];
  const openedDialogs = [];
  const openedPanels = [];
  const submittedFns = [];
  const store = opts.store || {};
  const named = opts.named || {};
  const calls = { savedGets: 0, released: [], svgs: 0, warns: [], promptCalls: 0 };
  const redraws = signal();
  const routedChanged = signal();
  const connected = signal();
  const themeChanged = signal();
  const localeChanged = signal();
  const events = [];
  const host = { locale: "en", images: {}, videoFailed: {}, routed: null, session: { messagesVersion: 1, busy: false } };
  const services = {
    // promptResult: ServerResponse the POST /prompt returns (e.g. {ok:false, status:500} to simulate a
    // failed send); holdPrompt: keep prompt POSTs pending until resolvePrompts() lets them finish.
    Server: {
      EncodeUri: encodeURIComponent,
      RequestAsync: (method, url, body) => {
        if (!/\/prompt$/.test(url)) return Promise.resolve({ ok: true, status: 200, json: {} });
        calls.promptCalls++;
        const res = typeof opts.promptResult === "function" ? opts.promptResult(body) : (opts.promptResult || { ok: true, status: 200, json: {} });
        const finish = () => {
          if (res instanceof Error) throw res;
          if (res && res.ok !== false && !(typeof res.status === "number" && res.status >= 400)) prompts.push(body && body.text);
          return res;
        };
        if (opts.holdPrompt) return new Promise((resolve, reject) => { pendingPrompts.push(() => { try { resolve(finish()); } catch (e) { reject(e); } }); });
        return Promise.resolve().then(finish);
      },
      CanWrite: () => (typeof opts.canWrite === "function" ? !!opts.canWrite() : opts.canWrite !== false),
      Resource: opts.resource || (() => ({ Value: () => null, Loading: () => false })),
      Invalidate: opts.invalidate,
      Connected: connected,
      OnEvent: (prefix) => { const s = signal(); events.push({ prefix, fire: s.Fire }); return s; },
    },
    Sessions: opts.noRouted ? { Get: () => host.session } : { Get: () => host.session, Routed: () => host.routed ? { id: host.routed } : null, RoutedChanged: routedChanged },
    Store: {
      SessionValue: (name, def) => {
        const box = name === "blocks" ? store : (named["s:" + name] = named["s:" + name] || {});
        let ver = 0; const cbs = [];
        return { Get: (sid) => (box[sid] === undefined ? def : box[sid]), Set: (sid, v) => { box[sid] = JSON.parse(JSON.stringify(v)); ver++; for (const f of cbs) f(sid, v); }, Version: () => ver, Changed: { Connect: (f) => { cbs.push(f); return {}; } } };
      },
      Value: (name, def) => {
        let ver = 0; const cbs = [];
        const get = () => (named[name] === undefined ? def : named[name]);
        return { Get: () => { if (name === "saved") calls.savedGets++; return get(); }, Set: (v) => { named[name] = v; ver++; for (const f of cbs) f(v); }, Version: () => ver, Changed: { Connect: (f) => { cbs.push(f); return {}; } } };
      },
    },
    Theme: { IsDark: () => darkNow, Current: () => ({ id: photoNow ? "minimal-pond:minimal" : "opencode" }), Resolve: (t) => "#888888", Changed: themeChanged },
    Images: { FromSvg: () => "img" + ++calls.svgs, Create: () => "img", Load: (src) => src, Release: (id) => { calls.released.push(id); }, State: (id) => ({ status: host.images[id] || "ready" }), VideoFailed: (src) => !!host.videoFailed[src] },
    Video: opts.video || null,
    System: opts.noSystemCopy ? {} : { CopyText: (s) => { copies.push(String(s)); } },
    Clipboard: opts.clipboard ? { CopyText: (s) => { clipboardCopies.push(String(s)); }, SetText: (s) => { clipboardCopies.push(String(s)); } } : null,
    Toast: { Success: (...a) => { toasts.push({ ok: true, args: a }); }, Error: (...a) => { toasts.push({ ok: false, args: a }); } },
    Dialog: { Open: (id, props) => { openedDialogs.push({ id, props: props || {} }); }, Close: () => {} },
    Layout: { OpenPanel: (id) => { openedPanels.push(id); }, TogglePanel: (id) => { openedPanels.push(id); }, PanelState: () => "closed" },
    Composer: opts.noComposer ? null : { Submitted: { Connect: (f) => { submittedFns.push(f); return { Disconnect() {} }; } } },
    Embeds: opts.embeds || null, I18n: null,
    App: {
      Locale: () => host.locale, ReducedMotion: () => false,
      Announce: (message, politeness) => { announcements.push({ message: String(message), politeness: politeness || "polite" }); },
      LocaleChanged: localeChanged,
    },
    Console: { Log() {}, Warn: (m) => { pluginWarns.push(String(m)); calls.warns.push(String(m)); } }, Contracts: { Provide: (name, value) => { provided[name] = value; } },
  };
  const ctx = {
    GetService: (n) => services[n] || null,
    CreateSignal: () => redraws,
    CreateEditor: (s) => { let txt = typeof opts.editorText === "string" ? opts.editorText : (s && (s.Text || s.text || s.text)) || (typeof s === "string" ? s : ""); let ver = 0; const cbs = []; return { Text: () => txt, Version: () => ver, SetText: (v) => { txt = String(v); ver++; for (const f of cbs) f(txt); }, Changed: { Connect: (f) => { cbs.push(f); return { Disconnect() {} }; } }, Focus() {}, Focused: () => false, Blur() {} }; },
    AddCodeBlock: (d) => reg.blocks.push(d), AddSlot: (d) => reg.slots.push(d), AddCodeBlockAction: (d) => reg.actions.push(d),
    AddSetting: (d) => reg.settings.push(d), AddComposerPill: (d) => reg.pills.push(d), AddSettingsPage: (d) => reg.pages.push(d),
    AddPanel: (d) => reg.panels.push(d), AddDialog: (d) => reg.dialogs.push(d), AddCommand: (d) => reg.commands.push(d), AddMenuItem: (d) => reg.menuItems.push(d),
  };
  factory(ctx);
  const submit = (ev) => { for (const f of submittedFns) f(ev); };
  const resolvePrompts = async () => {
    for (let round = 0; round < 5 && pendingPrompts.length; round++) {
      const batch = pendingPrompts.splice(0);
      for (const done of batch) done();
      await tick(); await tick();
    }
  };
  return { reg, provided, prompts, store, named, copies, clipboardCopies, toasts, openedDialogs, openedPanels, submit, resolvePrompts, calls, host, redraws, connected, themeChanged, localeChanged, events, routedChanged, announcements, contract };
}
function signal() {
  let ver = 0; const cbs = [];
  return { Version: () => ver, Fire: (...a) => { ver++; for (const f of cbs) f(...a); }, Connect: (f) => { cbs.push(f); return { Disconnect() {} }; } };
}
// One surface's view: Memo keeps what a key drew until its version changes, as the host does.
function newView() {
  const kept = new Map();
  const view = { builds: 0, Memo: (key, version, build) => {
    const old = kept.get(key);
    if (old && old.version === version) return old.node;
    view.builds++;
    const node = build();
    kept.set(key, { version, node });
    return node;
  } };
  return view;
}
let darkNow = true;
let photoNow = false;
const pluginWarns = [];
const tick = () => new Promise((r) => setImmediate(r));

module.exports = { loadPlugin, newView, problems, pressables, pluginWarns, tick, setDark: (d) => { darkNow = d; }, photo: (on) => { photoNow = on; }, ROOT, contract: ENV_CONTRACT };
