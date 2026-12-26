#!/usr/bin/env node
// Dependency-free release check for an OpenCode Desktop GUI plugin package.
// It never launches OpenCode and touches no OpenCode data.
//
//   node dev/verify.mjs
//
// 1. package.json points ./gui-experimental at a plugin.toml, and both carry the same version.
// 2. The manifest targets contract 1.22 or later and its entry file exists.
// 3. Every .js/.mjs/.cjs file in the plugin folder parses (node --check).
// 4. Every locale file is valid JSON with exactly the keys of locales/en.json.
// 5. No unexpected bundled font files: the host theme supplies the font. The board's own chalk
//    font (betterui/board/src/hand.woff2, Excalifont) is part of the board and allowed.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve, extname, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const fail = (msg) => errors.push(msg);

if (!existsSync(join(root, "package.json"))) {
  console.error("verify: package.json is missing");
  process.exit(1);
}
let pkg;
try {
  pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
} catch (err) {
  console.error("verify: package.json: " + err.message);
  process.exit(1);
}
const target = pkg.exports?.["./gui-experimental"];
if (typeof target !== "string" || !target.endsWith("plugin.toml")) fail(`package.json: exports["./gui-experimental"] must name a plugin.toml (got ${JSON.stringify(target)})`);
const manifestPath = join(root, target ?? "plugin.toml");
if (!existsSync(manifestPath)) {
  console.error(`verify: ${relative(root, manifestPath)} does not exist`);
  process.exit(1);
}
const pluginDir = dirname(manifestPath);
const toml = readFileSync(manifestPath, "utf8");
const field = (name) => toml.match(new RegExp(`^${name}\\s*=\\s*"([^"]*)"`, "m"))?.[1];

const version = field("version");
if (version !== pkg.version) fail(`version mismatch: package.json ${pkg.version} vs plugin.toml ${version}`);
const contract = field("contract") ?? "";
const [major, minor] = contract.split(".").map(Number);
if (!(major > 1 || (major === 1 && minor >= 22))) fail(`plugin.toml: contract "${contract}" is older than 1.22`);
for (const [name, file] of [["entry", field("entry") ?? "init.js"], ["app", field("app")]]) {
  if (file && !existsSync(join(pluginDir, file))) fail(`plugin.toml: ${name} "${file}" not found`);
}

const skip = new Set(["node_modules", ".git", "__pycache__"]);
const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
};
const files = walk(pluginDir);
const rel = (f) => relative(root, f).split(sep).join("/");

for (const file of files.filter((f) => [".js", ".mjs", ".cjs"].includes(extname(f)))) {
  const res = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (res.status !== 0) fail(`syntax: ${rel(file)}\n${(res.stderr || "").trim().split("\n").slice(0, 4).join("\n")}`);
}

const flatten = (obj, prefix = "", out = new Set()) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else out.add(key);
  }
  return out;
};
const localeDir = join(pluginDir, "locales");
if (existsSync(localeDir)) {
  const read = (name) => {
    try {
      return flatten(JSON.parse(readFileSync(join(localeDir, name), "utf8")));
    } catch (err) {
      fail(`locales/${name}: ${err.message}`);
      return new Set();
    }
  };
  if (!existsSync(join(localeDir, "en.json"))) fail("locales/en.json is missing");
  const base = read("en.json");
  for (const name of readdirSync(localeDir).filter((n) => n.endsWith(".json") && n !== "en.json")) {
    const keys = read(name);
    const missing = [...base].filter((k) => !keys.has(k));
    const extra = [...keys].filter((k) => !base.has(k));
    if (missing.length) fail(`locales/${name}: missing ${missing.length} key(s): ${missing.slice(0, 8).join(", ")}`);
    if (extra.length) fail(`locales/${name}: ${extra.length} key(s) not in en.json: ${extra.slice(0, 8).join(", ")}`);
  }
}

// The board ships Excalifont for its own chalk; the rest of the UI uses the host theme font.
const ALLOWED_FONTS = new Set(["betterui/board/src/hand.woff2"]);
const fonts = files.filter((f) => [".ttf", ".otf", ".woff", ".woff2"].includes(extname(f).toLowerCase()) && !ALLOWED_FONTS.has(rel(f)));
if (fonts.length) fail(`unexpected bundled fonts (the host supplies the font): ${fonts.map(rel).join(", ")}`);

if (errors.length) {
  console.error(`verify: ${errors.length} problem(s)\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`verify: ok (${pkg.name} ${pkg.version}, contract ${contract}, ${files.length} files)`);
