# Contributing

BetterUI is licensed under the MIT License in `LICENSE`. By submitting a contribution you agree that it may be
distributed under that license, and that you have the rights needed to submit it.

## Changes

- Keep the diff small and in the style of the surrounding code.
- Add every user-facing string to both `betterui/locales/en.json` and `betterui/locales/es.json`.
- A new component needs: its implementation in `betterui/components.js`, an entry in `betterui/skill/betterui/SKILL.md`
  (the model only uses what the skill documents), a program in `betterui/test/programs/`, and a line in the
  `CHANGELOG.md`.
- Run `node dev/verify.mjs` and `sh dev/check.sh` (offline tests, no OpenCode Desktop needed). On Windows, `dev/check.ps1`
  also loads the plugin in an isolated OpenCode Desktop instance. Then load it and look at the card you changed, in dark
  and light.
- Do not commit credentials, session ids, real chat content or personal absolute paths.

## Reports

Use the issue templates for bugs and feature requests. Report vulnerabilities through GitHub Security Advisories, as described
in `SECURITY.md`.
