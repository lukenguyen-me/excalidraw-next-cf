## 1. Preflight

- [x] 1.1 Read the relevant local Next.js 16 docs under `node_modules/next/dist/docs/` for global CSS, app layout, and font usage before editing app code.
- [x] 1.2 Review `DESIGN.md`, `src/app/globals.css`, `src/app/layout.tsx`, and app-owned components under `src/components/` to confirm current styling entry points.
- [x] 1.3 Confirm the implementation scope excludes `@excalidraw/excalidraw` built-in toolbar, canvas controls, and library-owned UI internals.

## 2. Token And Typography Foundation

- [x] 2.1 Replace the current warm/green root tokens in `src/app/globals.css` with the documented `DESIGN.md` color, typography, spacing, radius, surface, and shadow custom properties.
- [x] 2.2 Add project danger tokens `--color-danger-red: #ff3b30` and `--color-danger-soft: #fff2f2` for destructive and error states.
- [x] 2.3 Map compatibility aliases such as `--background`, `--foreground`, `--muted`, `--line`, `--panel`, and `--accent` to the new design-system tokens.
- [x] 2.4 Update Tailwind v4 `@theme` values to reference the design-system color and font tokens.
- [x] 2.5 Align body, heading, button, label, caption, table, and utility text styles with the documented type scale and maximum heading weight rules.

## 3. Shared Controls And States

- [x] 3.1 Restyle `.primary-button` as the filled Apple Blue 980px-radius pill with regular-weight 17px text and no shadow.
- [x] 3.2 Restyle `.tool-button` and ghost/retry/name actions as Link Blue outlined or ghost controls with 980px radius and no shadow.
- [x] 3.3 Restyle `.danger-button`, `.icon-button.danger`, `.form-error`, `.error-notice`, `.editor-error`, and `.status-error` with the project danger tokens.
- [x] 3.4 Restyle `.icon-button`, status pills, view-only badges, sort controls, and row actions to use neutral gray icon/text colors, stable hit areas, and no off-system fills.
- [x] 3.5 Restyle inputs and focus states to use 8px radius, neutral hairline borders, Frost/Ice fills, and a 2px Apple Blue focus indication.
- [x] 3.6 Restyle loading spinners, skeletons, and disabled states with design-system neutral and Pebble tokens.

## 4. App-Owned Screens

- [x] 4.1 Restyle the drawing list page as a full-bleed Frost workspace with internally constrained content, design-system heading hierarchy, and no shadowed section containers.
- [x] 4.2 Restyle the drawing table with flat white or Frost/Ice surfaces, 1px neutral hairline dividers, 12px/14px table text, and no box shadow.
- [x] 4.3 Restyle the empty state to use flat hairline structure, design-system typography, and Apple Blue primary action treatment.
- [x] 4.4 Restyle the editor and public share headers as Sticky Mini-Nav style chrome with white background, compact actions, title hierarchy, and a 1px neutral bottom border.
- [x] 4.5 Restyle the auth modal and share dialog with 8px radius, neutral hairline borders, flat light surfaces, design-system typography, and no panel shadow.
- [x] 4.6 Restyle the sign-out control, notices, not-found state, share URL field, and public share chrome to use the new token set.
- [x] 4.7 Make only minimal JSX class-name changes where existing classes cannot express the required visual role.

## 5. Verification

- [x] 5.1 Run lint and typecheck for the Next.js app.
- [x] 5.2 Start the local dev server and visually verify desktop states for the drawing list, empty state, auth modal, editor header, share dialog, public share page, loading states, and error states.
- [x] 5.3 Visually verify mobile layouts for non-overlapping text, controls, dialogs, table/list overflow, editor header, and public share chrome.
- [x] 5.4 Confirm no CSS overrides target Excalidraw's built-in toolbar, canvas controls, or library-owned internals.
- [x] 5.5 Scan app-owned CSS for leftover warm/green palette values, off-system hardcoded colors, and box shadows on cards, panels, buttons, tables, dialogs, or navigation.
