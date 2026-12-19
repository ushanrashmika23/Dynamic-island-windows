# Subagent: `win-hooks`

## Execution Schedule
- **When to Run:** Phase 2A (Parallel)
- **Allowed to Edit `Cargo.toml` / `package.json`?:** No

## Strictly Assigned File Scope
**Owned Files:**
- `src-tauri/src/hooks/mod.rs`
- `src-tauri/src/hooks/media.rs`
- `src-tauri/src/hooks/fullscreen.rs`

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `src-tauri/Cargo.toml`, `package.json` (Dependency Locked)
- `src-tauri/src/lib.rs`, `src-tauri/tauri.conf.json` (Owned by `window-core`)
- `src/**` (Owned by `island-ui` / `bridge-settings`)

## Responsibilities & Rules
- Implement Windows media session/playback tracking in `src-tauri/src/hooks/media.rs`.
- Implement foreground/fullscreen window detection in `src-tauri/src/hooks/fullscreen.rs`.
- Expose clean module interfaces in `src-tauri/src/hooks/mod.rs` that conform to `src/types/island.ts` for `window-core` to integrate in Phase 3A.
- Respect `GetCursorPos` polling and clean shutdown conventions for any Win32 background listeners.

## Verification
- `cargo check` and `cargo test` in `src-tauri/` must pass.
