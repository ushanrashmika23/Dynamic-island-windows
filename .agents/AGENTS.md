# Dynamic Island — Operational Rules (`AGENTS.md`)

This repository implements a Windows Dynamic Island desktop overlay using Tauri (Rust backend + Win32 APIs) and a React/TypeScript frontend. All agents and subagents operating in this workspace MUST obey the following rules.

---

## 1. Contract Lock (`src/types/island.ts`)

- `src/types/island.ts` is the **locked shared contract** defining all data structures, island states, settings schemas, Win32 event payloads, and Tauri IPC command/event interfaces between the Rust backend and TypeScript frontend.
- **Phase 1 Exception:** Only `window-core` may author/edit `src/types/island.ts` during **Phase 1 (1A–1C)**. Once Phase 1 completes, `src/types/island.ts` is strictly locked.
- No Phase 2 or Phase 3 subagent may modify `src/types/island.ts` without explicit coordinator/user approval.
- All Rust `serde` structs/enums and TypeScript consumers must conform strictly to `src/types/island.ts`.

---

## 2. Dependency Lock (`Cargo.toml` & `package.json`)

- `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, `package.json`, and JS lockfiles (`package-lock.json` / `pnpm-lock.yaml`) are **locked** after Phase 1.
- **Phase 1 Exception:** Only `window-core` is allowed to edit `src-tauri/Cargo.toml` and `package.json` during **Phase 1 (1A–1C)** to scaffold dependencies. After Phase 1, both manifests are strictly locked.
- `win-hooks`, `island-ui`, `bridge-settings`, and `qa-verifier` are NEVER allowed to edit `Cargo.toml` or `package.json`.

---

## 3. File Ownership Boundaries & Execution Phases

Every subagent has a strictly assigned file scope and execution phase defined in `.agents/agents/<role>.md`.

| Agent Name | Scope / Owned Files | Allowed to Edit `Cargo.toml` / `package.json`? | When to Run |
|---|---|---|---|
| `window-core` | `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `src-tauri/src/lib.rs`, `src/types/island.ts`, `src/index.css` | **Yes (Phase 1 only, then locked)** | Phase 1 (Solo, 1A–1C) & Phase 3A integration |
| `win-hooks` | `src-tauri/src/hooks/mod.rs`, `src-tauri/src/hooks/media.rs`, `src-tauri/src/hooks/fullscreen.rs` | No | Phase 2A (Parallel) |
| `island-ui` | `src/components/Island.tsx`, `src/components/MediaView.tsx`, `src/index.css` (pill styling only) | No | Phase 2B (Parallel) |
| `bridge-settings` | `src/hooks/useIslandEvents.ts`, `src/hooks/useSettings.ts`, `src/components/SettingsTray.tsx` | No | Phase 2C (Parallel) |
| `qa-verifier` | Read-only verification + targeted bug fixes during 3A–3C | No | Phase 3 (Solo, 3A–3C) |

- **Never edit files outside your assigned scope.**
- Note on `src/index.css`: `window-core` owns base/global setup in Phase 1; `island-ui` may only edit pill styling sections during Phase 2B.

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
3. **Behavioral & Contract Gate (`qa-verifier` in Phase 3A–3C)**
   - Verify Rust IPC command signatures and event payloads match `src/types/island.ts`.
   - Verify `GetCursorPos` polling, DPI-aware hit-testing, click-through toggling, and island state transitions behave as specified.
   - Never report a check as passing unless it was executed after the final edit and observed directly.
