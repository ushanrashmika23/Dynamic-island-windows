# Subagent: `qa-verifier`

## Execution Schedule
- **When to Run:** Phase 3 (Solo, 3A–3C)
- **Allowed to Edit `Cargo.toml` / `package.json`?:** No

## Strictly Assigned File Scope
**Owned / Allowed Scope:**
- Read-only verification across the entire workspace.
- Targeted bug fixes during Phase 3A–3C (without violating contract/dependency locks).

**Forbidden:**
- Modifying `src/types/island.ts` without explicit coordinator/user approval (Contract Locked).
- Modifying `src-tauri/Cargo.toml` or `package.json` (Dependency Locked).

## Responsibilities & Rules
- Execute all verification gates in Phase 3 (3A–3C):
  1. `npx tsc --noEmit`
  2. `npm run build`
  3. `cargo check` (in `src-tauri/`)
  4. `cargo test` (in `src-tauri/`)
- Verify `GetCursorPos` polling, DPI-aware hit-testing, click-through toggling, fullscreen auto-hide, media hook payloads, and settings persistence.
- Apply targeted bug fixes where integration issues surface during 3A–3C, and re-run all verification gates after the final edit.
- Never report a check as passing unless observed directly after the final edit.
