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
for suite in smoke.js behavior.js regression.js board.js memes.js reactions.js review.js server.mjs; do
  node "$plugin_dir/test/$suite"
done
echo "ok: BetterUI $ver"
