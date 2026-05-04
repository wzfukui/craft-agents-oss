# Prajna Handoff

Last updated: 2026-05-04

## Purpose

This document captures the current Prajna fork state and the rules to follow when continuing the rename, packaging, or release work.

Prajna is a fork/rebrand that must keep clear upstream attribution:

```text
Prajna, based on craft-Agents-oss.
```

Ownership-facing metadata should use:

```text
wzfukui
```

Do not use the old `Super` + `Body` owner spelling in source, docs, package metadata, install scripts, release URLs, or security contact text.

## Current State

Implemented:

- User-facing product name is `Prajna` across README, Electron UI strings, onboarding text, app title, docs, installer scripts, build scripts, CLI descriptions, and Electron package metadata.
- Attribution wording is `Prajna, based on craft-Agents-oss.`
- Copyright and maintainer metadata now use `wzfukui`.
- Release/install URLs point at `https://github.com/wzfukui/prajna-agents-oss`.
- The app package metadata uses:
  - `productName: Prajna`
  - `appId: ai.prajna.desktop`
  - artifact names like `Prajna-${arch}.${ext}`
  - `copyright: Copyright © 2026 wzfukui`
  - `maintainer: "wzfukui"`

Compatibility names intentionally remain unchanged for now:

- `@craft-agent/*` package scopes and imports
- `~/.craft-agent`
- `CRAFT_*` environment variables
- `craftagents://`
- `craft-cli` and `craft-agent` command compatibility references where they are real runtime commands

Changing those compatibility surfaces should be a separate migration with storage/import/backward-compatibility handling.

## Pi Server Packaging Fix

The packaged app initially failed API setup with:

```text
piServerPath not configured. Cannot spawn Pi subprocess.
```

Root cause:

- Packaged Electron runtime expects the Pi subprocess at `dist/resources/pi-agent-server/index.js`.
- The generic asset copy script only copied static `resources/`.
- Built server outputs from `packages/pi-agent-server/dist` and `packages/session-mcp-server/dist` were not copied into packaged app resources.
- The Pi server also needs the native `koffi` runtime dependency.

Fix:

- `apps/electron/scripts/copy-assets.ts` now copies:
  - `packages/session-mcp-server/dist/index.js`
  - `packages/pi-agent-server/dist/index.js`
  - the platform-specific `node_modules/koffi` native runtime files required by the Pi server

For the already-built local app, those resources were manually seeded into:

```text
apps/electron/release/mac-arm64/Prajna.app/Contents/Resources/app/dist/resources/
```

The packaged app also needed a bundled Bun runtime at:

```text
apps/electron/release/mac-arm64/Prajna.app/Contents/Resources/app/vendor/bun/bun
```

The full release scripts already download/copy Bun before packaging. If using a direct electron-builder flow, verify `vendor/bun/bun` exists before testing a packaged app.

## Live Verification

Passed:

```bash
PATH="$HOME/.bun/bin:$PATH" bun run lint:i18n:parity
PATH="$HOME/.bun/bin:$PATH" bun run typecheck:all
PATH="$HOME/.bun/bin:$PATH" bun run electron:build
git diff --check
```

Package verification passed for macOS using electron-builder directly after the app build:

```bash
cd apps/electron
PATH="$HOME/.bun/bin:$PATH" CSC_IDENTITY_AUTO_DISCOVERY=false ../../node_modules/.bin/electron-builder --config electron-builder.yml --mac --arm64
```

Artifacts produced:

```text
apps/electron/release/Prajna-arm64.dmg
apps/electron/release/Prajna-arm64.zip
apps/electron/release/Prajna-x64.dmg
apps/electron/release/Prajna-x64.zip
```

Computer Use verification passed against the packaged app:

- App launched as `Prajna`.
- Onboarding accepted custom OpenAI-compatible provider settings.
- Base URL used: `https://dashscope.aliyuncs.com/compatible-mode/v1`
- Model used: `qwen3.6-plus`
- API setup reached `一切就绪!`.
- A real in-app session was created.
- The live model response returned:

```text
Prajna DashScope OK
```

Do not write API keys into repo files, docs, shell history snippets, screenshots, or test fixtures. Use a fresh operator-provided key for future live tests.

## Branding Checks

After branding changes, run:

```bash
old_owner_upper='Super''Body'
old_owner_title='Super''body'
old_owner_lower='super''body'
old_attr='Craft Agents ''technology'
rg -n "$old_owner_upper|$old_owner_title|$old_owner_lower|$old_attr" \
  . \
  -g '!**/node_modules/**' \
  -g '!**/dist/**' \
  -g '!**/release/**' \
  -g '!**/.git/**'
```

Expected result:

```text
no matches
```

Also verify attribution and owner text:

```bash
rg -n "based on craft-Agents-oss|Copyright © 2026 wzfukui|Copyright 2026 wzfukui|wzfukui" \
  NOTICE README.md package.json apps/electron/package.json apps/electron/electron-builder.yml \
  Dockerfile.server docs scripts packages/shared/src/version/manifest.ts
```

Expected result:

- Active package/docs/install metadata should use `wzfukui`.
- Active visible attribution should use `based on craft-Agents-oss`.

## Known Caveats

- Historical release notes and upstream docs links can still mention Craft where they refer to upstream history or real upstream services.
- Some upstream `agents.craft.do` URLs remain intentionally:
  - upstream demo links in README, labeled as upstream
  - upstream documentation links
  - OAuth relay, viewer, or compatibility services if they are real runtime endpoints
- Internal component names like `CraftAgentsLogo` may remain until visual identity replacement is done.
- Runtime compatibility names remain intentionally unchanged, as listed above.
- `pwsh` was not installed locally, so PowerShell syntax validation was skipped.

## Recommended Next Work

1. Replace visual identity assets.
   - Replace app icons and any remaining Craft-shaped logo assets.
   - Rename internal icon component files only if doing so does not create broad churn.

2. Rebuild packaged artifacts after the Pi packaging fix.
   - Prefer release scripts such as `apps/electron/scripts/build-dmg.sh`.
   - Confirm `vendor/bun/bun` and `dist/resources/pi-agent-server/index.js` are present in the packaged app.

3. Decide whether to migrate compatibility surfaces.
   - Candidates: `~/.craft-agent`, `CRAFT_*`, `craftagents://`, `@craft-agent/*`.
   - Treat this as a separate migration with aliases and upgrade handling.

4. Update public release metadata after the GitHub repository exists under `wzfukui`.
   - Confirm release assets match installer expectations:
     - `latest-mac.yml`
     - `latest-linux.yml`
     - `latest.yml`
     - `Prajna-${arch}.dmg`
     - `Prajna-${arch}.zip`
     - `Prajna-x64.AppImage`
     - `Prajna-x64.exe`

## Creating A New Handoff

Prefer updating this file while the task is still about Prajna rename/release readiness.

Create a new handoff only when the next task has a distinct scope, for example:

- `docs/prajna-release-handoff.md` for release publishing.
- `docs/prajna-identity-handoff.md` for icon/logo/visual identity.
- `docs/prajna-compat-migration-handoff.md` for renaming runtime compatibility surfaces.

Use this structure for any new handoff:

```markdown
# <Task> Handoff

Last updated: YYYY-MM-DD

## Goal

One paragraph describing what the work is trying to finish.

## Current State

- What has already changed.
- What is intentionally unchanged.
- Any local-only manual setup.

## Files Changed

- Important source files and why they changed.

## Verification

- Commands run.
- Manual app/browser tests run.
- Known skipped checks and why.

## Caveats

- Risks, incomplete work, hidden assumptions.

## Next Work

1. Concrete next step.
2. Concrete next step.
3. Concrete next step.
```

Keep handoff documents operational. They should tell the next engineer what to change, what not to change, how to verify it, and which assumptions are still unresolved.
