## Purpose

Define how app-owned UI conforms to the project design system while preserving third-party Excalidraw UI ownership.

## Requirements

### Requirement: App-owned UI uses design-system tokens
The system SHALL define and use the visual tokens from `DESIGN.md` for app-owned UI colors, typography, spacing, radii, surfaces, and Tailwind theme mappings.

#### Scenario: Root tokens match design system
- **WHEN** app-owned styles are loaded
- **THEN** the root stylesheet exposes the documented Apple Blue, Link Blue, Signal Blue, Carbon, Frost, Ice, Smoke, Graphite, Ash, Mist, Onyx, Pebble, typography, spacing, and radius tokens.

#### Scenario: Legacy palette is not visually exposed
- **WHEN** app-owned UI is rendered
- **THEN** the previous warm beige and green palette is not used for visible backgrounds, foreground text, borders, or action states.

### Requirement: Destructive and error states use project red
The system SHALL use `#ff3b30` for app-owned destructive actions and error states, with a pale danger surface for error messages and notices.

#### Scenario: Destructive action styling
- **WHEN** a user sees delete or revoke controls
- **THEN** those controls use the project danger red for destructive emphasis instead of Apple Blue, Link Blue, or the old muted red.

#### Scenario: Error message styling
- **WHEN** the app displays validation errors, loading failures, save failures, or missing shared drawing errors
- **THEN** the error text and surfaces use the project danger tokens and remain legible on the light canvas.

### Requirement: Action controls follow pill button roles
The system SHALL style app-owned primary, secondary, ghost, icon, and destructive controls according to `DESIGN.md` button role rules.

#### Scenario: Primary action styling
- **WHEN** the app renders a primary action such as creating a drawing, continuing auth, or generating a share link
- **THEN** the control is a 980px-radius filled pill using Apple Blue background, Ice/white text, 17px regular text, and no shadow.

#### Scenario: Secondary action styling
- **WHEN** the app renders a secondary action such as Back, Share, Copy, or Retry
- **THEN** the control uses the outlined or ghost Link Blue treatment appropriate to its visual weight and no shadow.

#### Scenario: Icon action styling
- **WHEN** the app renders row or header icon buttons
- **THEN** the buttons use minimal line-based icons, neutral gray default color, pill or circular hit areas, and no off-system decorative fills.

### Requirement: App surfaces remain flat and Apple-like
The system SHALL use Frost, Ice, Pebble, white surfaces, and 1px hairline borders to create hierarchy in app-owned UI, without box shadows on panels, tables, dialogs, cards, buttons, or navigation.

#### Scenario: Table and empty state surfaces
- **WHEN** the drawing list displays drawings or an empty state
- **THEN** the page uses a full-bleed Frost canvas, flat hairline-divided content, and no shadowed card container.

#### Scenario: Dialog surfaces
- **WHEN** the auth modal or share dialog is displayed
- **THEN** the dialog uses an 8px radius, a design-system hairline border, a flat light surface, and no panel shadow.

#### Scenario: Editor chrome
- **WHEN** the editor or public share page header is displayed
- **THEN** the header follows the mini-nav pattern with white background, compact typography, and a 1px neutral hairline border.

### Requirement: Typography follows the documented scale
The system SHALL apply the `DESIGN.md` typography scale and weights to app-owned headings, body copy, captions, labels, table text, buttons, and navigation.

#### Scenario: Workspace heading hierarchy
- **WHEN** the drawing list header is displayed
- **THEN** the title uses the design-system heading scale, Carbon text, and a maximum weight of 600 for product/workspace naming.

#### Scenario: Utility text hierarchy
- **WHEN** labels, captions, table headers, status pills, and secondary copy are displayed
- **THEN** they use the documented 12px or 14px text sizes, neutral gray tokens, and regular or semibold weights as appropriate.

### Requirement: Excalidraw built-in UI is preserved
The system SHALL not restyle the internal toolbar, canvas controls, or built-in UI provided by `@excalidraw/excalidraw`.

#### Scenario: Canvas internals remain library-owned
- **WHEN** the editor canvas or public shared canvas is rendered
- **THEN** app-owned styling is limited to the surrounding page shell and wrapper states, while Excalidraw's built-in UI remains controlled by the library stylesheet.

### Requirement: Visual compliance is verified across states
The system SHALL verify the design-system migration across app-owned screens, interaction states, and responsive layouts.

#### Scenario: Desktop visual verification
- **WHEN** implementation is complete
- **THEN** desktop verification covers the drawing list, empty state, auth modal, editor header, share dialog, public share page, loading states, and error states.

#### Scenario: Mobile visual verification
- **WHEN** implementation is complete
- **THEN** mobile verification confirms controls, text, dialogs, table/list overflow, editor header, and public share chrome remain readable and non-overlapping.
