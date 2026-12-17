# Greg the Sorcerer: Creative Direction & Project Rules

> Place this file at `.github/copilot-instructions.md` so Copilot reads it on every request.
> Items marked **[OWNER TO CONFIRM]** are open decisions. Ask me before assuming them.

---

## 1. What this project is

A one-page, scroll-driven redesign of a small personal website I made early in my web design studies. The original is a joke fantasy site for "Greg the Sorcerer" (https://garnetdawn.github.io/wizard-original/). The redesign keeps the content and humor, and replaces the look with a pixel-art, early-web, old-game fantasy-satire aesthetic. The closest reference for the overall feel is the indie game **YapYap**.

This is also a class project exploring AI in creative websites. The AI's role here is **a coding assistant only**. See rule 2.

## 2. Hard rules (never break these)

1. **Do not generate assets.** No images, textures, sprites, 3D models, fonts, icons, sounds, or SVG art. I provide every asset.
2. **Do not write copy.** No invented body text, blurbs, book descriptions, terms and conditions, or jokes. Use the original site's text (Appendix A) or my own text. Where text is missing, use a placeholder.
3. **Placeholders must be loud and trackable.**
   - In code, mark them with a comment: `// [[ASSET: id | type | what goes here | size/format]]` or `// [[TEXT: id | where it appears | notes]]`
   - In the browser, text placeholders render visibly as `⟦TEXT: id⟧` and asset placeholders render as a flat magenta (#ff00ff) block or checkerboard, so nothing is mistaken for finished.
   - Keep a running file `PLACEHOLDERS.md` listing every placeholder: id, file, line/location, what I need to supply. Update it in every change that adds or removes one.
4. **Do not rewrite what already exists.** The pixelation filter, the 3D tower model with its scroll movement, the basic Pixi + 3D setup, and the **Library book grid (interactive 3D book models)** are already implemented and working. Read them, extend them through clean hooks, and never replace or "improve" them unless I ask.
5. **Do not change files outside the scope of the current request.** At the end of every response, list exactly which files you created or modified.
6. **No mobile support.** Desktop only. Do not add responsive breakpoints or touch handling.

## 3. Tech stack

- **Vite** project, plain **JavaScript (ES modules)**. No React/Vue/Svelte, no TypeScript unless it is already in the repo.
- **Pixi.js** (including its newer 3D API, already set up) renders the canvas layer.
- **Plain HTML + CSS + JS** for all crisp text, nav, forms, and popups.
- Before using any Pixi API, **check which Pixi version is installed** in `package.json` and write to that version's API. Do not mix v7 and v8 patterns.
- Prefer built-in browser APIs and Pixi's own features over adding dependencies. Ask before adding any npm package.

## 4. Architecture: two layers plus one bridge

```
┌──────────────────────────────────────────┐
│  DOM overlay (HTML/CSS)    ← crisp, on top│
│  nav, text boxes, form, popups            │
├──────────────────────────────────────────┤
│  Pixi canvas               ← behind       │
│  backgrounds, 3D models, pixel filter,    │
│  liquid/distortion motion                 │
└──────────────────────────────────────────┘
        ▲ both talk through ▲
        src/bridge (shared state + events)
```

**The rule:** anything that uses the pixelated filter or complex motion lives in the canvas. Anything that must be sharp and readable (body text, nav, forms, popups) lives in the DOM and is **never** run through the pixel filter.

**The bridge** is a small module (e.g. `src/bridge.js`) that is the only place the two layers meet. It should expose:

- `scrollProgress` (0 to 1) and the current section id
- A tiny event emitter: `emit(name, data)`, `on(name, fn)`
- Events such as `section:change`, `book:open`, `book:close`, `modal:open`, `modal:close`, `borrow:start`, `borrow:done`

DOM code and Pixi code must not import each other directly. They both import the bridge.

## 5. Scroll behavior

- One page, three sections, **driven by native scroll**. Use a tall scroll container or spacer, read the scroll position, and normalize it to a 0 to 1 progress value.
- Smooth the value with a simple lerp in the Pixi ticker so the canvas feels weighty and liquid rather than snapping. Make the smoothing factor a named constant.
- Each section owns a progress range (named constants in one config file). The canvas uses these ranges to decide what is on screen and how it distorts.
- The nav links scroll smoothly to each section's start.

**Sections, in order:**

1. **Landing**: "Who is Greg?" box and a small "Site Updates" box.
2. **Apprenticeship**: begins with the big tower 3D model scrolling past (already built). Then the application form and the terms and conditions.
3. **Library**: replaces the old "spells" page. Interactive 3D books.

## 6. Visual language

**Overall:** early web meets old fantasy games, played as satire. Pixel art, pixelated 3D models, a CRT/old-tech feel from the pixel filter. Silly and sincere at once.

**Palette source:** taken directly from the original site's `styles.css`. These are final values. Do not invent new colors. If a role below has no value, ask me.

| Role | Value | Original use |
|---|---|---|
| Background gradient | `linear-gradient(175deg, #020024 25%, #2c0979 66%, #c800ff 100%)` | page background |
| Deep indigo (gradient start) | `#020024` | gradient start |
| Indigo-purple (gradient mid) | `#2c0979` | gradient mid |
| Neon purple (gradient end) | `#c800ff` | gradient end |
| Near-black panel | `#080015` | nav and legal bars |
| Box fill | `#00000068` (black at about 41% opacity) | content boxes |
| Neon cyan | `#01f1d9` | links |
| Dark teal | `#069398` | visited links |
| Bright blue | `#0091ff` | taglines and `.blue` highlights |
| Electric blue | `#0033ff` | link hover |
| Neon pink | `#ff33ff` | link active |
| Text | `#ffffff` | body text |

Notes for Copilot:
- The canvas background should be built from the gradient's three stops, so the DOM and the canvas share the same colors.
- The new design's black-paper text boxes (section below) replace the original translucent boxes, but the black stays consistent with `#080015`/`#00000068`.
- The original also had a beige box (`#d5c9c0`) and a brown nav color (`#3d332d`), which were leftovers and don't fit the new palette. Do not use them.
- The original body font was Georgia (serif). Do not carry it over, since the new font is still undecided (see Typography).

Put all colors in CSS custom properties (`:root`) and in one JS constants file for the canvas. Do not hard-code hex values elsewhere.

**Text boxes ("black paper"):**

- Body text is **white on black paper-textured boxes**. They look and behave like normal HTML `div`s.
- Texture comes from an image **I will supply** (`[[ASSET: paper-black-texture | image | seamless black paper | tileable]]`). Until then, use a flat near-black background with a subtle CSS noise fallback.
- Sharp edges, no rounded corners, a thin neon accent border or offset shadow is fine. Keep it "old UI window", not modern card.

**Typography:** not decided yet. I will supply the font(s) later. Until then use a clearly temporary system monospace fallback, mark it with `[[ASSET: font-main | font file | body/heading font | woff2]]`, and keep all font choices in CSS variables (`--font-body`, `--font-heading`) so swapping is a one-line change. Keep text crisp: set `image-rendering` only on images, never apply pixelation to text.

**Pixelation:** the pixel filter is already built. Do not alter its core. If I ask for adjustments, expose its pixel size as a named, easily tweakable value.

## 7. Motion principles

- Feel: **trippy, liquid, distorted.** Slow warping, wobbling, melting transitions, not snappy or corporate.
- Distortion should react to scroll velocity (faster scroll = stronger warp that settles back).
- Use Pixi filters (displacement maps, custom filters) for liquid effects. Order matters: distort first, **pixelate last**, so the distortion itself looks pixelated. Verify this against the existing filter chain before changing anything.
- All animation runs from the Pixi ticker or `requestAnimationFrame`. Use a single shared `time` value, not scattered timers.
- Every motion strength is a named constant at the top of its file (e.g. `WARP_STRENGTH`, `LERP_FACTOR`) so I can tune it.
- DOM elements may have simple CSS transitions (fade, step-animation). They must not be liquid-distorted.

## 8. Section specs

### 8.1 Landing

- **"Who is Greg?" box**: black paper box with the original text (Appendix A1). Includes a Greg's-tower image `[[ASSET: greg-tower-img | image | small tower picture from original | any]]` (the 3D tower in the canvas handles the big version).
- **"Site Updates" box**: small box with the list of updates from the original (Appendix A2). Render from a data array so I can add entries easily (`src/content/updates.js`: `{ date, text }`).
- **No credits page or link.** Instead, add a single-line **footer** at the bottom of the page with `⟦TEXT: footer-phrase⟧`. I will write the phrase when the project is finished.

### 8.2 Apprenticeship

- Opens with the tower scroll-through (existing; do not rebuild).
- **Form fields (from the original):** Full name, E-mail, "What are your sorcerous aspirations?" (textarea).
- **Terms and conditions:** deliberately and absurdly over-specific. I will write them. Use `⟦TEXT: terms-and-conditions⟧` and render it in a scrollable black-paper box. Do not write any.
- **"A message from Greg"** box: use the original text (Appendix A3) as the base.
- Basic validation only (fields not empty, email shaped like an email). Error messages are `⟦TEXT: ...⟧` placeholders, since the wording is part of the joke.
- On submit, **do not send anything anywhere.** Show the **Crystal Ball Confirmation popup** (see 8.4). The running joke is that the form went to "Greg's crystal ball inbox."

### 8.3 Library

- A library of books authored by "Gregorious" (the in-fiction author name). The books are interactive 3D models, and they are the section's gimmick.
- **The book grid is already built** with Copilot (interactive 3D book cards). Do not rebuild or restructure it. Read how it works and extend it through hooks only.
  - If a card's data is not yet in a shared data file, it is fine to suggest `src/content/books.js` (`{ id, title, blurb, details, modelPath }`), but ask me first, since the grid may already have its own data format. Any missing text fields are placeholders.
  - Model files I supply: `[[ASSET: book-<id> | 3D model | book model | match existing model loader format]]`
- **Clicking a card opens a Book Popup** (the product page): product information in black-paper HTML, plus a **bigger area with the same 3D book and the same interactivity** as on the card. Whatever the card does (rotate, hover, etc.), the large version does the same.
- **Borrow button** in the popup starts the Borrow Sequence (8.5).
- **How the large 3D area is rendered** (reusing the grid's rendering approach, a second Pixi view, or repositioning the existing canvas) is up to you to *propose*, but you must describe your approach and get my approval before writing code. Reuse the existing grid's book-interaction code rather than duplicating it.

### 8.4 Crystal Ball Confirmation popup (shared)

- One reusable popup component with a **crystal ball visual** and a configurable title, message, and button label. All wording is `⟦TEXT: ...⟧`.
- Used by both the apprenticeship form (message about the form reaching Greg's crystal ball inbox) and the library borrow completion (delivery confirmed). The two variants differ only by the text passed in.
- Crystal ball art: `[[ASSET: crystal-ball | image/sprite or 3D | ... | ...]]`. Use a placeholder until supplied.
- Closes via button, Escape key, and clicking outside.

### 8.5 Borrow Sequence

After clicking "Borrow" in the book popup:

1. The popup content swaps to a **crystal ball loading screen**.
2. It cycles through a list of status messages, one at a time, for a few seconds each. Messages come from an array in `src/content/borrowMessages.js` so I can edit them. Starting set from my brief (these are my own wording, use exactly as given):
   - "pondering location..."
   - "sending request to matron spirits..."
   - "checking carrier raven availability..."
   - "booking carrier raven..."
3. Total duration and per-message timing are named constants (e.g. `BORROW_STEP_MS`). Optionally add slight randomness. Ask me before adding it.
4. When finished, show the shared Crystal Ball Confirmation popup (8.4) with delivery-confirmed text.
5. Nothing is actually requested or sent. It is purely theatrical.

## 9. How Copilot should explain its work

I know web concepts but I like to tweak things myself, so after each change give a short **"What this does"** note containing:

1. **What** each new or changed file does (one or two lines each).
2. **How** the key mechanism works in plain language (e.g. "scroll is read in `scroll.js`, normalized to 0 to 1, then lerped each frame in the ticker").
3. **Where to tweak**: the named constants or functions I can change, and what happens when I raise or lower them.
4. **What's left**: any new placeholders added.

Keep explanations short and concrete. Comment code where the logic is non-obvious. Do not comment the obvious.

## 10. Working style

- Work in **small steps**. One feature per request. Do not build ahead.
- If something in the request is ambiguous or conflicts with existing code, **ask before building**.
- Match the existing code style, file structure, and naming already in the repo.
- Name tunable values as constants at the top of files. No magic numbers buried in functions.
- Keep the app running without console errors after every change.

## 11. Don'ts (quick list)

- Don't generate or fabricate images, models, fonts, sounds, or text.
- Don't apply the pixel filter or liquid distortion to DOM text.
- Don't make DOM and Pixi code import each other. Use the bridge.
- Don't rewrite the existing filter, tower, or 3D setup.
- Don't add dependencies without asking.
- Don't add mobile/responsive code.
- Don't use a modern clean-SaaS look (rounded cards, soft gradients, system-UI fonts).
- Don't leave a placeholder untracked.

---

## Appendix A: Original copy (use as written; this is my own text from the original site)

### A1. "Who is Greg?"

> Greggorian Manoloth Di Stir Faugun Gouloz is a brilliant wizard of the house of Oz, he has authored thousands of original spells in his lifetime. Now, Greg is retired from wizardly politics and simply tends to his incredible legacy through this site of the webs.
>
> Greg lives in his isolated tower with his lovely son Grub, whom Greg has impeccably conjured from nothing but clay. In his spare time, Greg practices his swordsmanship and enjoys cooking various stews in his magic cauldron, as well as baking cakes and muffins in his splendid fairywood oven, obtained when Greg adventured in the feywilds.
>
> For many decades Greg has had problems with the World-wide Wizard Council and their elitist rules!! Did you know a spell needs 10 steps of triage to be considered safe for spellbooks? Did you know a 50 year study program is necessary to acquire an Adept Mage license? It is a needlessly lengthy process, and to that Greg says **ENOUGH!!**
>
> SO, in this virtual spellbook, Abracadabra, Greg will share all of his knowledge, for free!!!! Greg will show the council that sorcery is for EVERYONE!!!!!!

### A2. Site Updates

- oct 05 2025 - New spellbook entry!! The Scrying Spell
- oct 01 2025 - Spellbook entry delayed to *No later than october 4th!!*
- oct 01 2025 - Greg's minion accidentally broke the site's code trying to improve on its aesthetic. The minion is immenselly sorry for the damage it has caused.
- sept 13 2025 - New Spellbook entry will come *october 1st!*
- jul 10 2025 - Website launched!

(Keep spelling exactly, including "immenselly".)

### A3. Apprenticeship: headline and intro

> Greg is taking APPRENTICE APPLICATIONS!!!!!
>
> Apply now to have the chance of becoming the one to carry on Greg's legacy.
>
> Greg accepts all, greg does not discriminate. As long as your have a sorcerous mind, Greg will consider you!!!!!

### A4. "A message from Greg"

> Please alow for 7-35 business days for a response.
>
> If accepted for further interviewing you will receive a blue letter brought by my crow familiar to your own home at exactly 5PM along with a welcome basket of baked goods.
>
> If denied you'll be delivered a red letter by my owl familiar at EXACTLY 3AM along with a mystery potion and a discount coupon as a thanks for applying.
>
> If you keep submitting this to receive more mystery potions and coupons, I will send my HAWK FAMILIAR to poke you on the eyeballs. This is a serious form for serious use only!!!! Yes, Andrew this is about you. You know who you are. stop doing that.
>
> Much love, Greg.

### A5. Site name and tagline

- Site title: "Abracadabra" (Greg the Sorcerer's magic spells)
- Nav items for the redesign (confirmed): **Home / Apprenticeship / Library**
