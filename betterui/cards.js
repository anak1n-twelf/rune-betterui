// Cards for other plugins (contract "betterui.cards"). A node built here arrives empty in another plugin, but plain data
// and functions cross. So the catalog draws with a `ui` that only writes down what it was asked for, and the plugin that
// shows the card repeats those calls with its own `ui`. Nothing here is visible by itself: no menu, setting or command.
//
// A recorded node is { $ui: "row", a: [arguments] } and a handler { $on: n }, run here by fire(). Not for these cards:
// text fields (an editor belongs to the plugin that made it) and videos. A reply is handed back to the caller, not sent.

const NAMES = ["box", "row", "col", "frame", "spacer", "divider", "text", "rich", "icon", "image", "metric", "button", "iconButton", "switch", "checkbox", "radio",
  "select", "segmented", "loader", "progressCircle", "progressBar", "tabs", "collapsible", "slider", "table", "chart", "pill", "badge", "code", "markdown",
  "shimmer", "dragItem", "dropZone", "canvas", "tooltip"];

const picture = (svg) => "data:image/svg+xml;utf8," + encodeURIComponent(svg);

/** What the recorded tree looks like as plain data; its handlers go to `handlers`, in order. */
function pack(value, handlers) {
  if (typeof value === "function") return { $on: handlers.push(value) - 1 };
  if (Array.isArray(value)) return value.filter((item) => item !== undefined && item !== null && item !== false).map((item) => pack(item, handlers));
  if (value === null || typeof value !== "object") return value;
  const out = {};
  for (const key of Object.keys(value)) {
    if (value[key] !== undefined) out[key] = pack(value[key], handlers);
  }
  return out;
}

function recorder(real) {
  const out = { hex: (color) => (typeof real.hex === "function" ? real.hex(color) : color) };
  for (const name of NAMES) {
    // The catalog asks if a control exists before it uses it.
    if (typeof real[name] !== "function") continue;
    out[name] = (...a) => {
      if (name === "image" && a[0] && typeof a[0].image === "string" && a[0].image.indexOf("data:") === 0) {
        a[0] = Object.assign({}, a[0], { src: a[0].image, image: undefined });
      }
      // The chat's reading width; on a dashboard the card has a width of its own.
      if (name === "frame" && a[0] && a[0].maxW === 760) a[0] = Object.assign({}, a[0], { maxW: undefined });
      return { $ui: name, a };
    };
  }
  return out;
}

/**
 * @param {any} host { ui, changed, look(), programFor(code), newCard(key, code), render(card, prog), warn(what, error) }
 */
module.exports = function createCards(host) {
  const MAX = 64;
  const cards = new Map(); // key -> { block, code, handlers, said, refused }
  const ui = recorder(host.ui);
  let trying = 0;

  function cardFor(key, code) {
    let card = cards.get(key);
    if (card && card.code === code) { cards.delete(key); cards.set(key, card); return card; }
    if (card) host.drop(card.block);
    card = { block: host.newCard("cards:" + key, code), code, handlers: [], said: null, refused: null };
    cards.set(key, card);
    while (cards.size > MAX) {
      const [old, gone] = cards.entries().next().value;
      cards.delete(old);
      host.drop(gone.block);
    }
    return card;
  }

  // What rendererFor puts over its handlers for the block of one of these cards; undefined for any other block.
  function parts(block) {
    for (const card of cards.values()) {
      if (card.block !== block) continue;
      const refuse = (what) => { card.refused = what; throw new Error(what); };
      return {
        ui,
        svg: picture,
        createEditor: () => refuse("text fields do not work here; use choices or buttons"),
        videoOpen: () => refuse("videos do not work here"),
        sawImage: () => { }, sawEditor: () => { }, sawVideo: () => { },
      };
    }
    return undefined;
  }

  function draw(key, code) {
    const card = cardFor(String(key), String(code || ""));
    card.refused = null;
    const prog = host.programFor(card.code);
    if (prog.tooBig) return { error: "the program is too large" };
    if (prog.broken.length) return { error: "line " + prog.broken[0].line + " could not be read: " + String(prog.broken[0].text).slice(0, 160) };
    let node = null;
    try { node = host.render(card.block, prog); }
    catch (e) { if (!card.refused) { host.warn("cards", e); return { error: String((e && e.message) || e) }; } }
    if (card.refused) return { error: card.refused };
    if (!node) return { error: "it draws nothing: it needs a root component" };
    card.handlers = [];
    return { tree: pack(node, card.handlers) };
  }

  return {
    parts,
    /** A reply of one of these cards: kept for fire(). False for a card of the chat. */
    said(block, text) {
      for (const card of cards.values()) if (card.block === block) { card.said = text; return true; }
      return false;
    },
    contract: {
      version: 1,
      /** What is wrong with a program, for the model that wrote it; "" when it can be drawn. */
      check(code) {
        const key = "check:" + (++trying);
        try { return draw(key, code).error || ""; }
        finally { const card = cards.get(key); cards.delete(key); if (card) host.drop(card.block); }
      },
      /** { tree } or { error }. */
      draw(key, code) { return draw(key, code); },
      /** Runs handler `n` of the last draw. The text the card answers with, or "". */
      fire(key, n, event) {
        const card = cards.get(String(key));
        if (!card || typeof card.handlers[n] !== "function") return "";
        card.said = null;
        try { card.handlers[n](event || {}); } catch (e) { host.warn("cards press", e); }
        return card.said || "";
      },
      /** Another value when the card has to be drawn again. */
      revision(key, code) {
        const card = cardFor(String(key), String(code || ""));
        return card.block.uid + "." + card.block.rev + "." + host.look();
      },
      /** Calls `run` when some card may have to be drawn again, not at every redraw of the chat. */
      watch(run) {
        const now = () => host.look() + "|" + Array.from(cards.values(), (card) => card.block.uid + "." + card.block.rev).join();
        let last = now();
        host.changed.Connect(() => {
          const next = now();
          if (next === last) return;
          last = next;
          try { run(); } catch (e) { host.warn("cards watch", e); }
        });
      },
    },
  };
};
