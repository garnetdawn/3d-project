# Styling Guide

This file records the current visual baseline and is the place to propose or edit styling choices. When these rules change, update the matching CSS in [styles/styles.css](./styles/styles.css) and, for canvas styling, the relevant values in [src/constants.js](./src/constants.js). Keep the DOM text crisp and outside the Pixi pixelation filter.

## Visual direction

- Early-web and old fantasy-game interface; playful and slightly rough rather than modern or polished.
- Crisp, square-edged HTML panels sit over the full-page Pixi canvas. Their black interiors stop at the torn edges in the supplied paper-top and paper-bottom images; transparent parts of those images reveal the canvas. Panels have no neon borders.

- The canvas contains the gradient and 3D models. DOM text, navigation, forms, and dialogs remain unpixelated.
- The looping `magic-sides.webm` and `magic-bottom.webm` overlays are fixed to the full canvas and use `screen` blending before the bloom and pixelation filters. The sides overlay renders above the book models; the bottom overlay renders above the tower and below the books. Both use `MAGIC_OVERLAY_ALPHA` (50%) together: as the bottom overlay fades in while Library is active, the sides overlay fades out, reversing when leaving Library. `MAGIC_BOTTOM_FADE_DURATION_MS` controls the crossfade. Screen blending visually blends dark areas into the scene; it does not add alpha transparency to the video.
- 

## Palette

These are the current CSS custom properties in `:root`. Reuse them rather than introducing new color literals.

| Variable | Value | Current use |
|---|---|---|
| `--color-deep-indigo` | `#020024` | Canvas gradient start |
| `--color-indigo-purple` | `#2c0979` | Canvas gradient middle |
| `--color-neon-purple` | `#c800ff` | Canvas gradient end and 3D lighting |
| `--color-near-black` | `#080015` | Header, footer, and fallback surfaces |
| `--color-box-fill` | `#00000068` | Translucent overlay color |
| `--color-neon-cyan` | `#01f1d9` | Links and link accents |
| `--color-dark-teal` | `#069398` | Visited links |
| `--color-bright-blue` | `#0091ff` | Taglines, dates, and active navigation |
| `--color-electric-blue` | `#0033ff` | Hovered links and buttons |
| `--color-neon-pink` | `#ff33ff` | Active links and form errors |
| `--color-white` | `#ffffff` | Main text |
| `--color-placeholder-magenta` | `#ff00ff` | Unfilled asset blocks |
| `--color-paper-black` | `#000` | Black panel and control surfaces |
| `--color-field-background` | `#202020` | Text input and textarea backgrounds |
| `--color-overlay` | `#c800ff66` | 40%-opacity bright-purple modal backdrop |
| `--color-popup-viewer-background` | `#c800ff66` | 40%-opacity bright-purple 3D book viewer background |

`--panel-background` maps to near-black, `--panel-text` and `--page-text` map to white, and `--color-overlay` maps to the bright-purple modal backdrop. `--box-background` also maps to box fill; paper panels use solid black for their interiors.

The Pixi canvas uses the same gradient stops: deep indigo at 0% and 25%, indigo-purple at 66%, and neon purple at 100%. The page itself remains transparent so the canvas shows through.

## Typography

- `--font-body` is `"broadsheet"` through the existing Typekit stylesheet, with `monospace` as fallback.
- `--font-heading` currently uses `--font-body`.
- `--font-size-body` is `1.25rem` (20px), with `1.5` body line height.
- Keep text crisp; do not apply image pixelation or `image-rendering` to text.

## Black-paper panel

The reusable `.paper-panel` component currently provides:

- White text with `1.25rem` of interior padding after each paper edge.
- A black interior that begins and ends where the edge images connect; the panel itself stays transparent around those images.
- The supplied [paper-top.png](./.assets/paper-top.png) and [paper-bottom.png](./.assets/paper-bottom.png) as the torn top and bottom shapes, with no neon border.
- `--paper-edge-height` controls both the displayed edge height and where the black interior begins and ends.

The book popup uses one outer paper panel for the complete product surface. The title, details, and borrow-loading content sit inside that shared surface rather than using nested paper panels.
The existing `magic-bottom.webm` asset renders behind the popup's 3D book in the viewer area. Its popup opacity is controlled by `POPUP_MAGIC_BOTTOM_ALPHA` (35%).

## Page and navigation

- The Pixi canvas is fixed to the viewport at `z-index: 0`; it does not intercept pointer events.
- Header, main content, and footer sit above the canvas at `z-index: 1`.
- The centered content width is `min(72rem, calc(100% - 2rem))`.
- The header is near-black, with brand and navigation arranged in a spaced flex row. Its inner row has a `2rem` gap and `1rem` vertical padding.
- Navigation uses `1.5rem` gaps and smooth native anchor scrolling.
- The current navigation link is bright blue and underlined in neon cyan.
- Landing content uses a `1fr 2fr` grid, a `1rem` gap, and `3rem` vertical padding. A transparent `34rem` spacer reserves the right column for a future logo, and the biography panel spans both columns beneath it.
- The landing logo slot displays `logo.gif`, centered in the right column with a maximum width and height of `28rem`.
- Landing uses `3rem` vertical padding. Apprenticeship starts with a transparent tower space totaling `60vh`, including the section gap; Library starts with a `40vh` transparent spacer.
- The tower has a landing-only vertical offset controlled by `TOWER_LANDING_Y_OFFSET`; lower values move it lower in the landing section.
- The apprenticeship and Library intro panels break out to the full viewport width, while their text uses page-width inner wrappers with matching panel padding to align with the content below. The application form and Greg message remain in their existing two-column layout.
- Apprenticeship content uses `minmax(0, 3fr)` and `minmax(14rem, 2fr)` columns with a `2rem` gap.
- The footer is centered with `1rem` padding.

## Forms and controls

- Inputs and textareas fill their column, use `0.65rem` padding, dark gray fill, no border, and inherited monospace font.
- The form and Greg message use grid layouts with `1.25rem` gaps; each form field uses a `0.5rem` gap.
- The terms box uses the paper top and bottom images; its inner content is capped at `12rem` high and scrolls vertically.
- Action buttons and the modal close button use solid black fill, neon-cyan text, no border, inherited font, and `0.65rem 1rem` padding.
- Button and link hover color is electric blue; hover changes text color but not the fill. Form errors use neon pink.
- Asset placeholders are flat magenta blocks with centered white labels.

## Library and dialogs

- The library store layout uses a narrow category sidebar and a wider product grid.
- The store uses `minmax(1rem, 1fr)` and `4fr` columns with a `1rem` gap and `2rem` top margin. The category sidebar is `9rem` wide.
- The product grid has three columns with `2rem` gaps; book viewers are square. Product details use a `1rem` gap.
- The book popup is at most `58rem` wide and scrolls when taller than the viewport.
- The popup details layout uses `minmax(16rem, 1.15fr)` and `minmax(14rem, 1fr)` columns with a `1.5rem` gap. Its 3D viewer has a `22rem` minimum height and a mid-opacity bright-purple background behind the transparent Pixi canvas; the details remain crisp DOM content.
- Modal surfaces use a `1rem` grid gap. The book and crystal-ball dialogs use the standard single outer paper-panel treatment.
- The modal backdrop uses 40%-opacity bright purple.
- The crystal-ball borrow and confirmation dialogs use the supplied looping `crystal-ball.webm`, sized to a maximum width and height of `16rem`.
- The shared crystal-ball confirmation dialog centers its title and message text.

## Debug and responsive rules

- Horizontal overflow is hidden on `html` and `body`.
- Existing breakpoints are `52rem` and `38rem`. At `52rem`, the store stacks and the product grid becomes two columns; at `38rem`, the header stacks and the product grid becomes one column.

## Editing workflow

Add or revise the desired appearance here first, including the target component and any changed token values. Keep new colors in the CSS custom properties and reuse the supplied assets. Then ask for the corresponding CSS update; this guide is the styling brief, not a stylesheet.
