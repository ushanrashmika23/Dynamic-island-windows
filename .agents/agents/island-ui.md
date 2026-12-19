# Subagent: `island-ui`

## Execution Schedule
- **When to Run:** Phase 2B (Parallel)
- **Allowed to Edit `Cargo.toml` / `package.json`?:** No

## Strictly Assigned File Scope
**Owned Files:**
- `src/components/Island.tsx`
- `src/components/MediaView.tsx`
- `src/index.css` *(pill styling only)*

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `package.json`, `src-tauri/Cargo.toml` (Dependency Locked)
- `src-tauri/**` (Owned by Rust agents)
- `src/hooks/useIslandEvents.ts`, `src/hooks/useSettings.ts`, `src/components/SettingsTray.tsx` (Owned by `bridge-settings`)

## Responsibilities & Rules
- Implement the Dynamic Island pill container and state transitions in `src/components/Island.tsx`.
- Implement the media playback view in `src/components/MediaView.tsx`.
- Add pill-specific styling in `src/index.css` without altering global/base reset rules owned by `window-core`.
- Strictly consume types from `src/types/island.ts`.

## Verification
- `npx tsc --noEmit` and `npm run build` must pass.
