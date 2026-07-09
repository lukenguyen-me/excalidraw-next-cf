## Why

The app currently uses a warm beige and green visual system that no longer matches the new Apple-inspired `DESIGN.md` design system. This change aligns the app-owned UI chrome with the documented tokens, typography, spacing, surfaces, and interaction rules so every non-Excalidraw visual follows one coherent system.

## What Changes

- Replace the current app color tokens with the `DESIGN.md` Apple-style palette: Frost canvas, Carbon text, Apple Blue primary actions, Link Blue secondary actions, neutral gray hairlines, and Pebble/Ice surfaces.
- Add project-specific destructive and error tokens using Apple system red (`#ff3b30`) and a pale danger surface for delete, revoke, and error states.
- Restyle app-owned buttons, links, inputs, dialogs, notices, loading states, table/list views, editor header, share dialog, auth modal, and public share chrome to follow the design system.
- Remove visual elevation from app-owned cards, panels, buttons, and navigation; hierarchy will use hairline borders and surface color shifts.
- Preserve the built-in `@excalidraw/excalidraw` canvas UI exactly as provided by the library.
- Keep API behavior, storage behavior, sharing behavior, and drawing editing behavior unchanged.

## Capabilities

### New Capabilities
- `design-system-compliance`: Defines how app-owned UI must conform to `DESIGN.md`, including tokens, typography, button styles, surfaces, danger states, and the boundary around third-party Excalidraw UI.

### Modified Capabilities
- None.

## Impact

- Affected UI files include `src/app/globals.css`, `src/app/layout.tsx`, and app-owned React components under `src/components/`.
- No backend API, database, storage, import, or drawing scene data changes are expected.
- No new runtime dependencies are expected unless implementation chooses to replace the current font setup with a local or packaged Inter/SF Pro substitute.
- Visual verification should cover the drawing list, empty state, auth modal, editor header, share dialog, public share page, loading states, errors, and responsive mobile layouts.
