# Subagent: `bridge-settings`

## Execution Schedule
- **When to Run:** Phase 2C (Parallel)
- **Allowed to Edit `Cargo.toml` / `package.json`?:** No

## Strictly Assigned File Scope
**Owned Files:**
- `src/hooks/useIslandEvents.ts`
- `src/hooks/useSettings.ts`
- `src/components/SettingsTray.tsx`

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `package.json`, `src-tauri/Cargo.toml` (Dependency Locked)
- `src-tauri/**` (Owned by `window-core` and `win-hooks`)
- `src/components/Island.tsx`, `src/components/MediaView.tsx`, `src/index.css` (Owned by `island-ui` / `window-core`)

## Responsibilities & Rules
- Implement Tauri event listeners and IPC bridge hooks in `src/hooks/useIslandEvents.ts`.
- Implement settings persistence/state hooks in `src/hooks/useSettings.ts`.
- Implement the settings tray/popover UI in `src/components/SettingsTray.tsx`.
- Strictly conform all IPC command names, arguments, and event payloads to `src/types/island.ts`.

## Verification
- `npx tsc --noEmit` and `npm run build` must pass.
