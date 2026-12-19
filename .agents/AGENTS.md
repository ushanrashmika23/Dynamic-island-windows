# Antigravity Multi-Agent Operational Rules

This repository implements a Windows Dynamic Island desktop overlay using Tauri (Rust backend + Win32 APIs) and a React/TypeScript frontend. All agents and subagents operating in this workspace MUST obey the following rules.

---

## 1. Contract Lock
- `src/types/island.ts` is the single source of truth for all event names (`island:media`, `island:fullscreen`, `island:hover`, `island:bounds`), payload types, and Tauri command names.
- Never rename or alter existing type contracts during Phase 2 without coordinating and merging into `main` first.
- **Phase 1 Exception:** Only `window-core` authors/edits `src/types/island.ts` during **Phase 1 (1A–1C)**.

## 2. Dependency Lock
- Do not modify `src-tauri/Cargo.toml` or `package.json` outside Phase 1 (`window-core`).
- All required `windows` v0.58 crate features are pre-declared during 1A.
- `win-hooks`, `island-ui`, `bridge-settings`, and `qa-verifier` are NEVER allowed to edit `Cargo.toml` or `package.json`.

## 3. File Ownership Isolation
- Subagents must strictly confine modifications to their assigned owned files.
- Never touch, rename, or delete files owned by another agent track.

| Agent Name | Scope / Owned Files | Allowed to Edit `Cargo.toml` / `package.json`? | When to Run |
|---|---|---|---|
| `window-core` | `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `src-tauri/src/lib.rs`, `src/types/island.ts`, `src/index.css` | **Yes (Phase 1 only, then locked)** | Phase 1 (Solo, 1A–1C) & Phase 3A integration |
| `win-hooks` | `src-tauri/src/hooks/mod.rs`, `src-tauri/src/hooks/media.rs`, `src-tauri/src/hooks/fullscreen.rs` | No | Phase 2A (Parallel) |
| `island-ui` | `src/components/Island.tsx`, `src/components/MediaView.tsx`, `src/index.css` (pill styling only) | No | Phase 2B (Parallel) |
| `bridge-settings` | `src/hooks/useIslandEvents.ts`, `src/hooks/useSettings.ts`, `src/components/SettingsTray.tsx` | No | Phase 2C (Parallel) |
| `qa-verifier` | Read-only verification + targeted bug fixes during 3A–3C | No | Phase 3 (Solo, 3A–3C) |

## 4. No Unpackaged Fragile APIs in v1
- Do not introduce `UserNotificationListener` or microphone/camera privacy hook APIs in v1 to avoid MSIX packaged identity issues.

## 5. Hit-Testing Rule
- Never rely solely on WebView2 `onMouseEnter`/`onMouseLeave` for frameless click-through canvases.
- Maintain hit-testing via the Rust `GetCursorPos` polling thread paired with `update_pill_bounds`.

## 6. Verification Gate
- Every subphase commit must pass clean verification:
  - Rust changes: `cargo check` inside `src-tauri/` (and `cargo test` in Phase 3)
  - TypeScript / React changes: `npx tsc --noEmit && npm run build` (note: in PowerShell, use `;` and check `$LASTEXITCODE`)

## 7. Git Hygiene
- Never commit directly to `main`.
- Never force-push (`git push -f`).
- Never commit `src-tauri/target/`, `node_modules/`, or temporary debug log artifacts.

---

## 8. Execution Rules & Module Ownership
- **Phase 1 (Solo):** Run `window-core` first and merge to `main` before starting Phase 2. Lock all `windows` crate features in `src-tauri/Cargo.toml` and all event/command contracts in `src/types/island.ts` so parallel agents do not collide.
- **Phase 2 (Parallel):** Run `win-hooks`, `island-ui`, and `bridge-settings` on separate branches (`feat/<module>-<subphase>`) off `main`.
- **Phase 3 (Solo):** Merge PRs in order (`win-hooks` -> `bridge-settings` -> `island-ui`), wire registration in `lib.rs` and `App.tsx`, and verify on desktop.
- **Scope Guard:** Skip Windows notifications (`UserNotificationListener`) and mic/cam status for v1 to avoid MSIX packaged identity friction. Focus on SMTC media + fullscreen auto-hide first.
