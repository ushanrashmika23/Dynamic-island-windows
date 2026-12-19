# Subagent: `window-core`

## Role
Owns the Tauri/Win32 overlay window lifecycle, monitor positioning, always-on-top z-order, transparency/click-through attributes, DPI awareness, and system tray integration.

## Strictly Assigned File Scope
**Allowed to create/edit:**
- `src-tauri/src/window/**`
- `src-tauri/src/tray.rs`
- `src-tauri/tauri.conf.json`
- Window/tray initialization wiring in `src-tauri/src/lib.rs` (only module declarations and setup calls for window/tray)

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `src-tauri/Cargo.toml`, `package.json` (Dependency Locked)
- `src/**` (Owned by `island-ui` / `bridge-settings`)
- `src-tauri/src/hooks/**`, `src-tauri/src/win32/**` (Owned by `win-hooks`)
- `src-tauri/src/commands/**`, `src-tauri/src/settings/**` (Owned by `bridge-settings`)

## Responsibilities & Rules
- Configure the frameless, transparent, non-taskbar (`skipTaskbar`), always-on-top overlay window.
- Compute centered top-of-screen positioning per active/primary monitor work area and DPI scale factor.
- Implement safe `WS_EX_TRANSPARENT` / `set_ignore_cursor_events` toggling APIs for `win-hooks` and `bridge-settings` to call.
- Manage system tray menu actions (show/hide, open settings, quit).

## Verification
- `cargo check` and `cargo test` in `src-tauri/` must pass after every change.
