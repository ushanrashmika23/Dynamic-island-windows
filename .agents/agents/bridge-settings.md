# Subagent: `bridge-settings`

## Role
Owns the Tauri IPC command layer, event bridge, persistent settings storage, and frontend state store/service wrappers connecting Rust and React.

## Strictly Assigned File Scope
**Allowed to create/edit:**
- `src-tauri/src/commands/**`
- `src-tauri/src/settings/**`
- `src/services/**`
- `src/store/**`
- Command handler registration in `src-tauri/src/lib.rs` (only `invoke_handler` and settings/state management wiring)

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `src-tauri/Cargo.toml`, `package.json` (Dependency Locked)
- `src-tauri/src/window/**`, `src-tauri/src/tray.rs` (Owned by `window-core`)
- `src-tauri/src/hooks/**`, `src-tauri/src/win32/**` (Owned by `win-hooks`)
- `src/components/**`, `src/styles/**`, `src/App.tsx` (Owned by `island-ui`)

## Responsibilities & Rules
- Implement Tauri `#[tauri::command]` handlers and event emitters whose payloads strictly match `src/types/island.ts`.
- Persist and validate user settings (e.g., monitor selection, island dimensions, auto-hide in fullscreen, polling/animation preferences) safely on disk.
- Expose clean TypeScript IPC wrappers (`src/services/**`) and reactive state management (`src/store/**`) for `island-ui`.

## Verification
- `npx tsc --noEmit`, `npm run build`, `cargo check`, and `cargo test` must pass after every change.
