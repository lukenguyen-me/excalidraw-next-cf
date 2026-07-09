## Context

The project is a Next.js 16 app with a small app-owned UI surface around `@excalidraw/excalidraw`: an authenticated drawing list, editor header, share dialog, public share viewer, auth modal, loading states, and errors. Most current styling lives in `src/app/globals.css`; React components mostly use semantic class names and lucide icons.

The new repository-level `DESIGN.md` defines an Apple-inspired light design system with explicit CSS custom properties, typography, spacing, radii, and component rules. The current implementation conflicts with it through a warm beige/green palette, 8px buttons, heavier font weights, card shadows, tinted panels, and off-system hardcoded colors.

## Goals / Non-Goals

**Goals:**

- Make all app-owned UI visuals conform to `DESIGN.md`.
- Centralize design-system tokens in `src/app/globals.css` and map Tailwind theme values to those tokens.
- Use Apple Blue only for filled primary actions and selected/active states.
- Use Link Blue for outlined buttons and links.
- Use `#ff3b30` as the project destructive/error red, with a pale soft surface for notices and validation errors.
- Remove shadows from app-owned buttons, panels, cards, dialogs, table wrappers, and navigation.
- Preserve the existing app behavior and component structure where possible.

**Non-Goals:**

- Restyling the built-in `@excalidraw/excalidraw` canvas UI.
- Changing drawing APIs, storage, authentication semantics, share-token behavior, autosave behavior, import behavior, or data models.
- Adding marketing/product imagery that does not exist in the app.
- Introducing a broad design component library.

## Decisions

### Use `DESIGN.md` custom properties as the styling source of truth

`src/app/globals.css` should define the documented color, typography, spacing, radius, surface, and shadow tokens from `DESIGN.md`. Existing aliases such as `--background`, `--foreground`, `--muted`, `--line`, `--panel`, and `--accent` may remain only if they point to design-system tokens for compatibility with existing class rules.

Alternative considered: Replace every class rule with inline Tailwind utilities. That would scatter design decisions across components and make future design-system edits harder.

### Add explicit destructive tokens outside the base Apple palette

The base design system does not define a red. The implementation should add:

- `--color-danger-red: #ff3b30`
- `--color-danger-soft: #fff2f2`

These tokens are limited to destructive actions, validation errors, save failures, missing shared drawings, and error notices.

Alternative considered: Keep the existing muted red. That would preserve the current warm palette and conflict with the clearer system-red decision.

### Treat app chrome as mini-nav and utility surfaces

The editor and public share headers should map to the Sticky Mini-Nav pattern: white background, 1px `#d2d2d7` hairline border, compact 14px action text, and a 21px title where layout allows. The drawing list should use a full-bleed Frost page canvas with internally constrained content, flat table hairlines, and typographic hierarchy instead of shadowed panels.

Alternative considered: Rebuild the list page as a product hero. That would follow the reference literally but would make a repeated-use workspace less efficient.

### Use flat surfaces, not elevation

App-owned modal panels, table wrappers, empty states, notices, and headers must not use box shadows. Hierarchy should come from Frost/Ice/Pebble surface shifts, 1px hairline borders, typography scale, and spacing. `--shadow-xl` from `DESIGN.md` is reserved for product imagery, which this app does not currently use.

Alternative considered: Keep modal shadows for depth. That conflicts with the stated elevation philosophy and would preserve a major visual mismatch.

### Preserve Excalidraw internals

Only wrappers around `ExcalidrawCanvas` should be styled. The imported Excalidraw stylesheet and its built-in toolbar/canvas controls remain untouched, because overriding third-party internal UI would add maintenance risk and is explicitly out of scope.

Alternative considered: Override Excalidraw CSS variables/selectors to match the system. That increases risk of visual regressions across library upgrades.

## Risks / Trade-offs

- Layout density may feel too sparse for a workspace if Apple marketing spacing is applied literally. Mitigation: apply the system's color, type, surface, and control rules while keeping dense table interactions usable.
- Button role mapping may be ambiguous for existing `.tool-button` usage. Mitigation: define `.primary-button` as filled, `.tool-button` as outlined/secondary, `.name-button` and retry controls as ghost links, and `.danger-button` as destructive filled red.
- Current Geist font setup differs from the SF Pro/Inter substitute guidance. Mitigation: use `system-ui`, `-apple-system`, and existing font variables only as fallbacks, or replace Geist with Inter if implementation confirms the dependency path is acceptable.
- Visual regressions can be subtle because this is mostly CSS. Mitigation: verify desktop and mobile screenshots for every app-owned state listed in the proposal.

## Migration Plan

1. Update `src/app/globals.css` tokens to match `DESIGN.md`, including the project danger tokens.
2. Remap global body typography, links, buttons, icon buttons, inputs, focus states, notices, dialogs, tables, loading states, and editor chrome to the new tokens.
3. Make minimal JSX class-name changes only where a control's visual role is currently ambiguous or cannot be expressed by existing classes.
4. Verify the app with lint/typecheck and browser screenshots for list, empty, auth, editor, share dialog, public share, loading, error, and mobile states.
5. Roll back by reverting the CSS and any small JSX class-name adjustments; no data migration is required.

## Open Questions

- Whether to keep the current Geist font package as a fallback path or switch layout font loading to Inter/system fonts during implementation.
