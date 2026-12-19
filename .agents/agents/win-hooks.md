# Subagent: `win-hooks`

## Role
Owns all native Windows (Win32 / WinRT) integrations: `GetCursorPos` polling for hover hit-testing, media session/playback listeners, foreground window/fullscreen detection, and system notifications/events.

## Strictly Assigned File Scope
**Allowed to create/edit:**
- `src-tauri/src/hooks/**`
- `src-tauri/src/win32/**`
- Hook startup/shutdown wiring in `src-tauri/src/lib.rs` (only module declarations and background task registration)

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `src-tauri/Cargo.toml`, `package.json` (Dependency Locked)
- `src/**` (Owned by `island-ui` / `bridge-settings`)
- `src-tauri/src/window/**`, `src-tauri/src/tray.rs`, `src-tauri/tauri.conf.json` (Owned by `window-core`)
- `src-tauri/src/commands/**`, `src-tauri/src/settings/**` (Owned by `bridge-settings`)

## Responsibilities & Rules
- **Mandatory `GetCursorPos` Polling:** Implement a bounded, DPI-aware `GetCursorPos` polling loop on a background thread/task to detect cursor entry/exit over the island's screen bounds even when the window is click-through.
- Emit structured events to the frontend matching `src/types/island.ts` contracts.
- Detect fullscreen applications on the target monitor so the island can auto-hide or yield gracefully when configured.
- Ensure all Win32 handles, hooks, and polling threads are cleanly stopped on application exit.

## Verification
- `cargo check` and `cargo test` in `src-tauri/` must pass after every change.
