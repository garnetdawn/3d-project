# Wizard's Grand Library - Project Plan

**Status:** Draft for review  
**Project type:** Small experimental class project  
**Target scope:** Complete in about two weeks

## Vision

Create a wizard-owned library and storefront website that experiments with pixelated 3D imagery. Keep the page structure, navigation, product information, and readable text in semantic HTML and CSS. Use PixiJS for a full-page visual layer containing a decorative wizard's tower and three interactive 3D book models.

## Page layout

Follow the supplied sketch:

1. A solid navigation bar with Home, Store, and Apprenticeship links.
2. A hero section with a title and short introduction. A large decorative tower sits in the visual layer and may extend beyond the centered content bounds.
3. A solid Apprenticeship Applications banner.
4. A library/store section with a heading, category sidebar, and three book cards.
5. A solid footer.

The blue sketch lines mark invisible layout bounds, not visible borders. The checkerboard marks the canvas/background area; it is not a pattern to reproduce. Start with a black canvas background and solid gray HTML panels, with final colors open for later styling.

## Visual and interaction approach

- Keep the Pixi canvas fixed to the viewport behind the scrolling HTML. Do not make it as tall as the whole document.
- Let page scroll position drive which visual composition is shown and where the 3D views appear. Keep the tower free from clipping by the centered content wrapper; the viewport itself remains the rendering boundary.
- Use a Pixi pixelation filter for Pixi-rendered imagery. HTML text and layout remain crisp because Pixi filters do not process DOM content.
- Give the tower subtle cursor-responsive movement on desktop. It is decorative, not clickable; reduce or remove this motion on touch devices and when reduced motion is requested.
- Show the three book models in their product-card viewports. Dragging a book rotates it. Keep product text and navigation as HTML.
- Keep the product interaction limited to viewing/rotating models. No cart, checkout, accounts, or backend are in the initial scope.
- Use the solid HTML panels to cover the black canvas where the sketch calls for solid surfaces. Keep the product-view areas transparent so their 3D models show through.

## Technical direction

- Preserve the existing PixiJS v8 setup and add compatible versions of `@pixi/3d` and `pixi-filters`.
- Use the existing GLB assets: `3d/wizards_tower.glb`, `3d/book_1.glb`, `3d/book_2.glb`, and `3d/book_3.glb`.
- Use a small development/build setup (likely Vite) so browser code can import the project dependencies.
- Keep a single viewport-sized Pixi canvas. Align each product model's view with its HTML card viewport and synchronize placement on scroll and resize.
- Since HTML overlays sit above the background canvas, give the product viewports a transparent pointer-input surface that forwards drag interaction to the relevant 3D model. Keep decorative page areas from intercepting HTML controls.
- Check the pixelation filter API and package compatibility against the installed PixiJS version before implementation.

## Milestones

1. **Approve this plan:** Confirm the layout and interaction scope before code changes.
2. **Prepare the starter:** Set up the minimal dev/build workflow, add compatible 3D and filter dependencies, and correct the stylesheet link in `index.html`.
3. **Build the HTML/CSS structure:** Implement the navigation, hero copy, application banner, library heading/sidebar, three product cards, and footer.
4. **Build the Pixi visual layer:** Render the tower and book GLBs, apply pixelation to Pixi visuals, and align the scene with the viewport and product-card viewports.
5. **Add motion and input:** Add subtle hero response to pointer movement and drag-to-rotate product models.
6. **Test and refine:** Verify scrolling, resize behavior, input layering, model loading, filter appearance, and a usable mobile/reduced-motion experience.

## Completion criteria

- The page follows the supplied layout with solid HTML panels and no visible structural guide lines or checkerboard pattern.
- The Pixi canvas fills the viewport behind the page and does not clip the tower to the centered content bounds.
- Scrolling moves the composition from the hero toward the storefront without requiring a document-height canvas.
- Pixi-rendered 3D imagery is pixelated while HTML text remains crisp.
- The tower responds subtly to pointer movement without blocking page interaction.
- Each of the three book models appears in the storefront and can be rotated by dragging its viewer.
- Navigation and page layout work at desktop and mobile widths; motion is reduced appropriately where requested.
- The project can be started and built using documented package scripts.

## Scope and risks

- A full-screen 3D layer, filtering, and three product models can be costly on lower-powered devices. Load or update product views only when needed, keep rendering resolution reasonable, and test on a mobile-sized viewport.
- The canvas is behind HTML, so normal DOM hit-testing will reach HTML first. Product drag input must be handled through its dedicated transparent viewer surface rather than relying on pointer events passing through the page.
- Scroll-linked alignment must be checked after resize and when cards enter or leave the viewport.
- Product category behavior, application submission, routing to separate product pages, and checkout are not specified by the sketch and remain out of the initial scope.
