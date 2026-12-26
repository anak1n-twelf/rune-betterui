#!/bin/sh
# Dependency-free check for BetterUI: runs the offline test suites and verifies the manifest.
# It never launches OpenCode Desktop and touches no OpenCode data.   sh dev/check.sh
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
node "$script_dir/verify.mjs"
if [ -n "${OPENCODE_DTS:-${BETTERUI_DTS:-}}" ]; then
  BETTERUI_DTS="${OPENCODE_DTS:-${BETTERUI_DTS}}"
  export BETTERUI_DTS
fi
for contract in 1.22 1.21; do
  BETTERUI_CONTRACT="$contract" node "$plugin_dir/test/smoke.js"
  BETTERUI_CONTRACT="$contract" node "$plugin_dir/test/behavior.js"
done
for suite in regression.js board.js memes.js reactions.js review.js server.mjs; do
  node "$plugin_dir/test/$suite"
done
echo "ok: BetterUI $ver"
