# Subagent: `window-core`

## Execution Schedule
- **When to Run:** Phase 1 (Solo, 1A–1C) & Phase 3A integration
- **Allowed to Edit `Cargo.toml` / `package.json`?:** Yes (Phase 1 only, then locked)

## Strictly Assigned File Scope
**Owned Files:**
- `package.json` *(Phase 1 only, then locked)*
- `src-tauri/Cargo.toml` *(Phase 1 only, then locked; pre-declare all `windows` v0.58 crate features during 1A)*
- `src-tauri/tauri.conf.json`
- `src-tauri/src/lib.rs`
- `src/types/island.ts` *(Phase 1 only, then locked; single source of truth for `island:media`, `island:fullscreen`, `island:hover`, `island:bounds`, payload types, and Tauri commands)*
- `src/index.css` *(base/global styles)*

**Forbidden:**
- `src-tauri/src/hooks/**` (Owned by `win-hooks`)
- `src/components/**` (Owned by `island-ui` and `bridge-settings`)
- `src/hooks/**` (Owned by `bridge-settings`)
- Editing `Cargo.toml`, `package.json`, or `src/types/island.ts` after Phase 1.

## Responsibilities & Rules
- Scaffold dependencies and pre-declare all required `windows` v0.58 features in `src-tauri/Cargo.toml` during Phase 1A.
- Author `src/types/island.ts` as the locked contract for all events (`island:media`, `island:fullscreen`, `island:hover`, `island:bounds`), payloads, and Tauri commands.
- Configure the frameless, transparent, non-taskbar, always-on-top overlay window in `src-tauri/tauri.conf.json` and `src-tauri/src/lib.rs`.
- Implement DPI-aware `GetCursorPos` polling thread paired with `update_pill_bounds` and click-through toggling.
- Do not introduce `UserNotificationListener` or microphone/camera privacy hook APIs in v1.
- Follow Git hygiene: never commit directly to `main` and never force-push.

## Verification
- `cargo check` inside `src-tauri/` and `npx tsc --noEmit` + `npm run build` must pass cleanly.
