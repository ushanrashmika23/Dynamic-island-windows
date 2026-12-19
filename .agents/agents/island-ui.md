# Subagent: `island-ui`

## Role
Owns the React/TypeScript Dynamic Island visual presentation, animations, pill/expanded layouts, media/timer/notification views, and settings UI components.

## Strictly Assigned File Scope
**Allowed to create/edit:**
- `src/components/**`
- `src/hooks/**`
- `src/styles/**`
- `src/App.tsx`
- `src/main.tsx`
- `index.html`

**Forbidden:**
- `src/types/island.ts` (Contract Locked)
- `package.json`, `src-tauri/Cargo.toml` (Dependency Locked)
- `src-tauri/**` (Owned by Rust agents)
- `src/services/**`, `src/store/**` (Owned by `bridge-settings`)

## Responsibilities & Rules
- Render the Dynamic Island in collapsed, compact, expanded, and notification states with smooth, GPU-friendly animations.
- Keep the outer document background strictly transparent so only the island pill/card is visible.
- Consume state and actions from `src/store/**` and `src/services/**` using types from `src/types/island.ts` without duplicating IPC calls inside UI components.
- Handle keyboard accessibility (Escape to collapse) and clean pointer/focus transitions.

## Verification
- `npx tsc --noEmit` and `npm run build` must pass after every change.
