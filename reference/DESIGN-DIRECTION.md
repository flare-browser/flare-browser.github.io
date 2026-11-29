# Flare website design direction

The site argues one idea: **The browser nobody can take away.** Every section is evidence for it. If a section doesn't support the claim, cut it.

## Look

- Palette (flare): ember `#c43d1b` (accent), glow `#ffb08a` (accent on dark), dark-mode accent `#ff8f63`, band `#221a17`, deep band `#161110`, paper `#f4f1ea`, ink `#1b1614`. It matches the Flare app's default ember theme (`Sources/UI/ThemeInheritance.swift`, `.sunset`). Tokens live in `src/styles/tokens.css`. No gradient washes apart from the intro's light. Dark bands (header, hero, features, download, footer) are flat warm black; the rest is paper. In dark mode the paper sections turn to `#15110f` and the bands stay as they are; the tokens are swapped in `tokens.css`, so use `--paper`, `--ink`, `--card` and `--rule` rather than fixed colours on paper sections.
- Instrument Serif (display), Inter (text), JetBrains Mono (rows, captions, receipt, labels), self-hosted in `src/assets/fonts`.
- **One page.** The site is a single scroll; there are no other pages (the What's new, Shortcuts, Developers and Features pages were removed, and live in git history if they come back). In order: the hero with the playground, "Four things you'll use every day" (four live feature rows), the atlas of real captures, "Everything else" (every feature from the README, grouped, `src/sections/Everything.tsx`), "Next to the others" (a table against Chrome, Safari and Brave, `src/sections/Compare.tsx`: it keeps the rows where Flare falls behind, and every number links to its readings in `docs/benchmarks/`), the import sketch, "Yours to keep" (the receipt), "Not there yet" (numbered gaps), the FAQ, and the download band. The header links jump to sections. A new headline feature replaces one of the four rows (`src/sections/Best.tsx`); everything else goes in "Everything else".
- **One pattern.** Every section opens with a rule, then its large display title on the left and one line on the right (`.section-head` in `src/components/Section.tsx`); they stack under 900px. The receipt section puts its title beside the receipt on wide screens. The closing download band (`src/sections/GetIt.tsx`) is centred.
- **Feature rows.** The four features sit on the deep band right under the hero, one full-width row each: a mono number and name, a serif headline in Flare's words ("Four sites, one window.", "Look before you open."), a sentence and a "try it" hint, with the sketch on the wide side. The sketch alternates sides row by row (`.reel` in `src/styles/onepage.css`).
- **Feature sketches** (`src/demos/Demos.tsx`, `src/styles/demos.css`): Spaces (one tinted sidebar that slides between the playground's Home, Launch and Studio Spaces with the H, L, S switcher, the arrow keys or a swipe), split view (drag or arrow-key the divider, add up to four panes), Peek (a link opens a card; Esc closes it; its button opens a new tab) and Site Styles (a switch strips the cookie banner, ad and sidebar and sets the text in serif on paper). They use the playground's invented sites and the section line says they are sketches built in HTML.
- **The atlas** (`src/sections/AtlasScenes.tsx`, `src/styles/atlas.css`): each tile draws one part of Flare 1.0 in HTML (sidebar, theme editor, command bar, find bar, Library, private window), copied from the real capture with invented sites, sized in em off container units so it stays sharp at any width. Opening a tile shows the real capture from `public/captures/`, and the section line says so. If the app's UI changes, redraw the tile.
- **Own words.** Don't reuse another browser site's headings or lines. The test "no false or banned claims" lists phrases that must not come back.
- **Interactive sketches.** Besides the hero playground: the import picker (`Move.tsx`, items as `Sources/Core/BrowserImport.swift` reads them), the Boost before/after slider (`components/Compare.tsx`, two real captures). Each uses made-up pages, says it is a sketch, follows the app's rules and default shortcuts, and has a keyboard path.
- **GitHub numbers.** The download band fetches stars and last-commit date from the GitHub API in the visitor's browser and shows nothing if that fails. Tests stub the request.
- Frames: the hero playground sits in a `.frame` with four ember corner ticks, a "Fig. n" mono caption and optional mark boxes (labelled rectangles placed in percent of the image, `marks` in `src/site.ts`). Glow ticks and labels on dark bands. No device mockups. The HTML versions of the browser (the hero playground and the atlas tiles) are labelled as sketches with made-up sites, not screenshots.
- Screenshots (`public/captures/` and `public/native-flare/`) are native captures of real public websites (SpaceX, Teenage Engineering, Are.na, NASA APOD, Wikipedia) in a clean session.
- Halftone photography: NASA public-domain launch photos rendered as square-dot halftones in ember → glow → paper on warm black (`#161110 → #c43d1b → #ffb08a → #f4f1ea`) by `video/halftone.py`. Used for the hero arc, the playground's mock launch site and the footer plume. Each one carries its credit line (`photos` in `src/site.ts`). SpaceX's own Flickr photos are CC BY-NC, so don't use them.
- **The playground** (`src/playground/`) is the hero figure: an interactive sketch of the Flare window. Drag a tab onto a page edge to split (up to four panes, like the app), drag dividers, Shift-click or long-press a link to Peek, toggle a Boost, switch Spaces (H, L, S). It loads invented websites only (`pages.ts`, `sites.tsx`), never real brands, and its caption says it is a sketch built in HTML. Every drag has a button or keyboard alternative. Its behaviour must match the native rules in `Sources/`: a tab keeps its own page and history, a link loads in the pane it was clicked in (`BrowserTab.swift`), a split is one sidebar row and a tab outside it shows alone (`SidebarSplitRow.swift`), a drop away from a page's edges splits right (`SplitDropZone`), four panes at most, Shift-click Peeks and Peek's button opens a new tab (`PeekOverlay.swift`). If the app changes, change the sketch.
- **Nothing decorative that says nothing.** The seal, the hero jump list, the playground's hint list and three atlas tiles were cut in the audit. Add an element only if it shows a feature or proves a claim.
- The receipt is the signature element. Each row links to its proof. Remove a row if it can't be proven; don't soften it.
- Footer: "Your Spaces are files on your Mac." with the build version and checksum in its row.

## Icon

The Flare icon (glass F) comes from `reference/brand/flare-icon-source.png`, cropped from the owner's artwork to remove a generator watermark. Exports are `public/brand/flare-icon-{32,64,180}.png` and `flare-icon-512.webp`. It is shown as a rounded tile (24% radius) in the header, footer and download dialog.

## Motion

- The opening (`src/sections/Intro.tsx`, `src/styles/intro.css`): a figure on a dark horizon strikes a flare, sparks stream off it, and its light grows from the flame into the page (a mask opening from the flame's point). About 3 s. Once per visit (sessionStorage), never with Reduced Motion or for automated browsers, forced with `?intro=1`. Any click, key, scroll or touch skips to the opening. An inline script in `index.html` covers the page in the intro's colour before first paint so the page doesn't flash first; the cover lifts itself after 4 s whatever happens. The headline waits and settles in as the page opens.
- Headline words settle in on load (600 ms or less).
- `[data-reveal]` fades and rises 12px through CSS `animation-timeline: view()`. Without support, `useReveal` adds `.is-revealed` via IntersectionObserver.
- Content is visible by default. Hidden start states exist only where an animation will end them.
- The playground animates only in response to the viewer. Reduced motion turns its animations off.
- Apart from the opening: no smooth-scroll hijacking, parallax, autoplaying video or custom cursor.

## Copy

- Use short, specific sentences that name real features.
- Don't use superlatives or the words seamless, powerful, effortless or "power users".
- Every number needs a source.
- Don't name Arc: Flare doesn't import from it.
- The engine is "Swift + Chromium (CEF)".
- State limits next to the feature they limit: development build, ad-hoc signed, not notarized, macOS versions.

## Before publishing

Run the production build and tests (see `README.md`). Inspect full-page screenshots at 390px and 1440px.
