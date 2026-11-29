# Flare website

The site for [Flare](https://github.com/flare-browser/flare), published at https://flare-browser.github.io/ by this
repository's GitHub Pages workflow. Every product claim comes from the Flare source (`App/`, `Sources/` in the
flare-browser repository). Scripts that drive or package the app expect that repository checked out beside this one,
at `../flare-browser`.

```sh
npm ci
npm run dev
```

## Production verification

GitHub Pages publishes the site at the domain root. Local assets and navigation still go through `asset()`, so a
sub-path (`FLARE_BASE_PATH=/something/`) keeps working.

```sh
npm run build
FLARE_TEST_PRODUCTION=1 npm test
npm run lint
npm run format:check
```

The test server serves the generated files the way Pages does. The site is one page; `scripts/build-routes.mjs` writes `.nojekyll`, the sitemap, `robots.txt` and the error document. The browser itself is built by `Tools/build-app.sh` in the flare-browser repository.

## Native media and downloads

Read `video/README.md` before refreshing screenshots. The site shows the feature captures in `public/captures/`. The film and the full-window stills are off the site; `video/` keeps the tools to record them again, and `export-native-assets.py` writes new stills into `public/native-flare/` beside the existing `manifest.json`.

To package a Flare release (after `Tools/package-app.py` in `../flare-browser` has made `build/Flare.app` there):

```sh
npm run package:flare            # or: node scripts/package-flare.mjs /path/to/Flare.app
```

It writes `release/Flare-<version>-macOS-arm64.zip` (upload it to the GitHub release `v<version>`), the signed `public/downloads/release.json` (the update feed every installed Flare reads, at
https://flare-browser.github.io/downloads/release.json) and the Homebrew cask in `../flare-browser/Packaging`. Flare is ad-hoc signed and not notarized; `public/install.sh` installs it without the Gatekeeper prompt.

## Layout

- `src/App.tsx`: the one page, assembled from `src/sections/*`.
- `src/demos`: the live sketches in the feature cards.
- `src/components`: header and footer shell, download dialog, frame ticks, Section and brand.
- `src/site.ts`: brand, deployment paths, repository URL, photo credits, FAQ and import sources.
- `src/styles/*.css`: tokens, base, sections, motion, cards and sketches.
- `video`: capture, score and film composition sources.
- `tests`: desktop/mobile interaction and production-path checks.

Design rules are in `reference/DESIGN-DIRECTION.md`.
