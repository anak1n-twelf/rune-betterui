// Smoke test: renders every BetterUI program with a fake host, checks each ui.* prop against the
// host's types (context d.ts), and presses every button/option to catch thrown errors.
// Run: node test/smoke.js [path/to/opencode.d.ts]
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");

const { loadPlugin, problems, pressables, pluginWarns, tick, setDark } = require("./host");

function programsIn(text) {
  const out = []; const re = /<!--betterui\s*\n([\s\S]*?)\n-->/g; let m;
  while ((m = re.exec(text))) out.push(m[1]);
  return out;
}

const sources = [];
for (const f of ["skill/betterui/SKILL.md", "README.md", "docs/REFERENCE.md", "../README.md"]) { const p = path.join(ROOT, f); if (fs.existsSync(p)) programsIn(fs.readFileSync(p, "utf8")).forEach((c, i) => sources.push([`${f}#${i + 1}`, c])); }
const progDir = path.join(__dirname, "programs");
if (fs.existsSync(progDir)) for (const f of fs.readdirSync(progDir).sort()) if (f.endsWith(".txt")) sources.push([`programs/${f}`, fs.readFileSync(path.join(progDir, f), "utf8")]);

let fails = 0;
(async () => {
  for (const dark of [true, false]) {
    setDark(dark);
    for (const [name, code] of sources) {
      problems.length = 0; pressables.length = 0; pluginWarns.length = 0;
      const { reg, prompts } = loadPlugin();
      const cb = reg.blocks[0];
      const props = { code, language: "ui", sessionId: "s1", streaming: false };
      const warns = [];
      let node = null;
      try { node = cb.render(null, props); } catch (e) { warns.push("render threw: " + e.message); }
      // streaming halves must not throw either
      for (const cut of [0.3, 0.6]) { try { cb.render(null, { code: code.slice(0, Math.floor(code.length * cut)), language: "ui", sessionId: "s1", streaming: true }); } catch (e) { warns.push(`streaming ${cut} threw: ${e.message}`); } }
      const presses = pressables.slice();
      for (const p of presses) { try { p.fn({ value: "x", checked: true, text: "x" }); await tick(); cb.render(null, props); } catch (e) { warns.push(`press ${p.name}.${p.k} (${p.key}): ${e.message}`); } }
      const issues = [...new Set(problems)].concat(warns, pluginWarns);
      if (!node) issues.unshift("rendered nothing");
      if (issues.length) { fails++; console.log(`FAIL ${dark ? "dark" : "light"} ${name}\n  - ${issues.slice(0, 12).join("\n  - ")}`); }
      else if (dark) console.log(`ok   ${name} (${presses.length} presses, sent: ${JSON.stringify(prompts).slice(0, 90)})`);
    }
  }
  console.log(fails ? `\n${fails} failing` : `\nall ${sources.length} programs ok in dark and light`);
  process.exit(fails ? 1 : 0);
})();
