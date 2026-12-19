# Subagent: `window-core`

## Execution Schedule
- **When to Run:** Phase 1 (Solo, 1A–1C) & Phase 3A integration
- **Allowed to Edit `Cargo.toml` / `package.json`?:** Yes (Phase 1 only, then locked)

## Strictly Assigned File Scope
**Owned Files:**
- `package.json` *(Phase 1 only, then locked)*
- `src-tauri/Cargo.toml` *(Phase 1 only, then locked)*
- `src-tauri/tauri.conf.json`
- `src-tauri/src/lib.rs`
- `src/types/island.ts` *(Phase 1 only, then locked)*
- `src/index.css` *(base/global styles)*

**Forbidden:**
- `src-tauri/src/hooks/**` (Owned by `win-hooks`)
- `src/components/**` (Owned by `island-ui` and `bridge-settings`)
- `src/hooks/**` (Owned by `bridge-settings`)
- Editing `Cargo.toml`, `package.json`, or `src/types/island.ts` after Phase 1.

## Responsibilities & Rules
- Scaffold the Tauri + React/TypeScript project configuration and lock `package.json`, `src-tauri/Cargo.toml`, and `src/types/island.ts` by the end of Phase 1.
- Configure the frameless, transparent, non-taskbar, always-on-top overlay window in `src-tauri/tauri.conf.json` and `src-tauri/src/lib.rs`.
- Implement DPI-aware top-of-screen positioning, `WS_EX_TRANSPARENT` / click-through toggling, and `GetCursorPos` polling integration in `src-tauri/src/lib.rs` (and Phase 3A integration with `win-hooks`).

## Verification
- `npx tsc --noEmit`, `npm run build`, `cargo check`, and `cargo test` must pass at the end of Phase 1 and Phase 3A.
