#!/bin/sh
# Dependency-free check for BetterUI: runs the offline test suites and verifies the manifest.
# It never launches Rune and touches no Rune data.   sh dev/check.sh
set -eu
script_dir=$(CDPATH= cd "$(dirname "$0")" && pwd)
repo_dir=$(dirname "$script_dir")
plugin_dir="$repo_dir/betterui"
fail() { echo "dev/check.sh: $*" >&2; exit 1; }
[ -f "$plugin_dir/plugin.toml" ] || fail "no plugin.toml under $plugin_dir"
grep -q '^id = "betterui"' "$plugin_dir/plugin.toml" || fail "plugin id is not betterui"
grep -q '^capabilities = \["server-write", "embeds", "network", "secrets"\]' "$plugin_dir/plugin.toml" || fail "capabilities changed: review before release"
ver=$(sed -n 's/^version = "\(.*\)"/\1/p' "$plugin_dir/plugin.toml" | head -1)
grep -q '^contract = "1.22"' "$plugin_dir/plugin.toml" || fail "contract is not 1.22: update the docs too"
grep -q "Provide(\"betterui\", { version: \"$ver\"" "$plugin_dir/init.js" || fail "init.js Contracts.Provide version is not $ver"
grep -q "^## $ver " "$plugin_dir/CHANGELOG.md" || fail "CHANGELOG.md has no entry for $ver"
node - "$repo_dir" <<'NODE'
const fs = require("fs"), path = require("path");
const root = process.argv[2], fail = (m) => { console.error("dev/check.sh: " + m); process.exit(1); };
let pkg;
try { pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")); } catch (e) { fail("package.json: " + e.message); }
const toml = fs.readFileSync(path.join(root, "betterui", "plugin.toml"), "utf8");
const ver = (/^version = "([^"]+)"/m.exec(toml) || [])[1];
if (pkg.version !== ver) fail("package.json version " + pkg.version + " differs from plugin.toml " + ver);
const exp = pkg.exports || {};
for (const key of [".", "./gui-experimental"]) {
  const target = exp[key];
  if (typeof target !== "string" || !target) fail("package.json exports[" + key + "] is missing");
  if (!fs.existsSync(path.resolve(root, target))) fail("package.json exports[" + key + "] target is missing: " + target);
}
if (path.basename(exp["./gui-experimental"] || "") !== "plugin.toml") fail("package.json ./gui-experimental does not point to plugin.toml");
if (!Array.isArray(pkg.files) || pkg.files.length === 0) fail("package.json has no files list");
if (!pkg.dependencies || !pkg.dependencies["@opencode/plugin"]) fail("package.json has no @opencode/plugin dependency");
NODE
for suite in smoke.js cards.js behavior.js regression.js board.js memes.js reactions.js review.js server.mjs loose.mjs; do
  node "$plugin_dir/test/$suite"
done
echo "ok: BetterUI $ver"
