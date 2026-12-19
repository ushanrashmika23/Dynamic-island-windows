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
- Implement Windows media session/playback hooks in `src-tauri/src/hooks/media.rs` emitting `island:media` payloads matching `src/types/island.ts`.
- Implement foreground/fullscreen window detection in `src-tauri/src/hooks/fullscreen.rs` emitting `island:fullscreen` payloads matching `src/types/island.ts`.
- Expose clean module interfaces in `src-tauri/src/hooks/mod.rs` for Phase 3A integration.
- **No Unpackaged Fragile APIs in v1:** Do NOT introduce `UserNotificationListener` or microphone/camera privacy hook APIs.
- Maintain hit-testing via the Rust `GetCursorPos` polling thread paired with `update_pill_bounds`.
- Follow Git hygiene: never commit directly to `main` and never force-push.

## Verification
- `cargo check` inside `src-tauri/` must pass cleanly before every subphase commit.
