# Subagent: `qa-verifier`

## Execution Schedule
- **When to Run:** Phase 3 (Solo, 3A–3C)
- **Allowed to Edit `Cargo.toml` / `package.json`?:** No

## Strictly Assigned File Scope
**Owned / Allowed Scope:**
- Read-only verification across the entire workspace.
- Targeted bug fixes during Phase 3A–3C (without violating contract/dependency locks).

**Forbidden:**
- Modifying `src/types/island.ts` without coordinating and merging into `main` first (Contract Locked).
- Modifying `src-tauri/Cargo.toml` or `package.json` (Dependency Locked).

## Responsibilities & Rules
- Execute all verification gates in Phase 3 (3A–3C):
  - Rust: `cargo check` (and `cargo test`) inside `src-tauri/`
  - TypeScript / React: `npx tsc --noEmit` and `npm run build`
- Audit that no `UserNotificationListener` or microphone/camera privacy hook APIs were introduced in v1.
- Audit that hit-testing uses the Rust `GetCursorPos` polling thread paired with `update_pill_bounds`, not WebView2 `onMouseEnter`/`onMouseLeave` alone.
- Audit Git hygiene: no direct commits to `main`, no force-pushes, no `src-tauri/target/`, `node_modules/`, or `*.log` artifacts committed.
- Never report a check as passing unless observed directly after the final edit.
