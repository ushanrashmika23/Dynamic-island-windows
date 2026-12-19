# Dynamic Island — Operational Rules (`AGENTS.md`)

This repository implements a Windows Dynamic Island desktop overlay using Tauri (Rust backend + Win32 APIs) and a React/TypeScript frontend. All agents and subagents operating in this workspace MUST obey the following rules.

---

## 1. Contract Lock (`src/types/island.ts`)

- `src/types/island.ts` is the **locked shared contract** defining all data structures, island states, settings schemas, Win32 event payloads, and Tauri IPC command/event interfaces between the Rust backend and TypeScript frontend.
- **No subagent may modify `src/types/island.ts`** without explicit coordinator/user approval.
- All Rust `serde` structs/enums and TypeScript consumers must conform strictly to `src/types/island.ts`. If a contract change is required, stop and escalate the proposed diff to the coordinator.

---

## 2. Dependency Lock (`Cargo.toml` & `package.json`)

- `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `package.json`, and JS lockfiles (`package-lock.json` / `pnpm-lock.yaml`) are **locked**.
- Subagents MUST NOT add, remove, or upgrade crates or npm packages without explicit coordinator/user approval.
- If a feature appears to require a new dependency, report the gap and propose options before modifying any manifest.

---

## 3. File Ownership Boundaries

Every implementation subagent has a strictly assigned file scope defined in `.agents/agents/<role>.md`.

| Agent | Assigned File Scope |
|---|---|
| `window-core` | `src-tauri/src/window/**`, `src-tauri/src/tray.rs`, `src-tauri/tauri.conf.json`, window/monitor lifecycle in `src-tauri/src/lib.rs` (coordinated) |
| `win-hooks` | `src-tauri/src/hooks/**`, `src-tauri/src/win32/**`, Win32 cursor/media/notification/foreground hooks |
| `island-ui` | `src/components/**`, `src/hooks/**`, `src/styles/**`, `src/App.tsx`, `src/main.tsx` |
| `bridge-settings` | `src-tauri/src/commands/**`, `src-tauri/src/settings/**`, `src/services/**`, `src/store/**` |
| `qa-verifier` | Read-only across codebase + test files (`src/**/*.test.*`, `src-tauri/tests/**`) |

- **Never edit files outside your assigned scope.**
- Shared entrypoints (`src-tauri/src/lib.rs`, `src-tauri/src/main.rs`) may only be updated to wire modules owned by the agent when coordinated; avoid overwriting another agent's registrations.

---

## 4. `GetCursorPos` Polling Requirement

- Because the Dynamic Island overlay is a transparent, always-on-top, click-through-capable Win32 window (`WS_EX_LAYERED`, `WS_EX_TRANSPARENT` when collapsed/idle), standard DOM/WebView pointer events (`mouseenter`, `mousemove`) do **not** reliably fire when the cursor enters the island region.
- **Requirement:** Cursor tracking and hover hit-testing MUST be driven by Win32 `GetCursorPos` polling on a dedicated, bounded Rust background loop/thread.
  - Convert physical screen coordinates from `GetCursorPos` using the target monitor's DPI scale factor before comparing against logical island bounds.
  - Toggle `WS_EX_TRANSPARENT` (or `set_ignore_cursor_events`) cleanly based on whether the cursor is within the active island hit-box or an interactive expanded state.
  - Ensure the polling loop sleeps appropriately (e.g., ~16ms–30ms when active/near-top, or adaptive backoff), avoids busy-waiting, and terminates cleanly on app shutdown.

---

## 5. Verification Gates

No task or milestone is considered complete until the following verification gates pass after the final edit:

1. **TypeScript & Frontend Build Gate**
   - `npx tsc --noEmit` passes with zero errors.
   - `npm run build` succeeds cleanly.
2. **Rust & Tauri Backend Gate**
   - `cargo check` (in `src-tauri/`) passes with zero errors.
   - `cargo test` (in `src-tauri/`) passes all unit and integration tests.
3. **Behavioral & Contract Gate (`qa-verifier`)**
   - Verify Rust IPC command signatures and event payloads match `src/types/island.ts`.
   - Verify `GetCursorPos` polling, DPI-aware hit-testing, click-through toggling, and island state transitions behave as specified.
   - Never report a check as passing unless it was executed after the final edit and observed directly.
