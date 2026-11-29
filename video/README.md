# Flare film and stills

The stills and the film are captures of a real Flare build loading real public websites (SpaceX, Teenage Engineering, Wikipedia, Are.na, NASA). `scripts/capture-flare.mjs` drives Flare through its test control pipe (the same actions a person takes in the sidebar) in a throwaway profile with the mock keychain, so no personal data is involved. Stills are window captures (`screencapture -l`); the film is recorded by `video/record-window.swift`, which captures the Flare window only, even if other windows cover it.

## Reproduce

From this repository, after `Tools/build-app.sh` in a checkout of the [flare](https://github.com/flare-browser/flare) repository beside it (`../flare-browser`):

```sh
python3 -m venv /tmp/flare-video-tools
/tmp/flare-video-tools/bin/pip install numpy imageio-ffmpeg fonttools brotli
npm ci
npx playwright install chromium
npm run build
node scripts/serve-production.mjs &   # the developer still loads this site
npm run capture                                                # stills + 30 s of footage in reference/flare-current
/tmp/flare-video-tools/bin/python video/export-native-assets.py
/tmp/flare-video-tools/bin/python video/soundtrack.py
node video/compose.mjs
```

The terminal needs Screen Recording permission. A Flare window opens for about a minute and a half; leave it alone while it runs. The film is five scenes cut from the recording (Spaces, four-pane split, Peek, a Site Style, phone width), 30 s at 1920×1200 and 24 fps. `compose.mjs` adds a two-second intro, a four-second outro and captions in the website's maroon style (`video/cards.html`), plus the original score: a 36-second film at 1920×1350 in `public/media/Flare-film.mp4`. `export-native-assets.py` writes each still at full 2x size and as a 1280 px copy (`name-1280.webp`/`.avif`) for `srcset`, and records the Flare version in `public/native-flare/manifest.json`. `FLARE_FFMPEG` selects an existing FFmpeg executable; `FLARE_CHROMIUM_BUILD_DIR` another build.

Check every still and a contact sheet of the film before accepting them: pages that are still loading, cookie banners or a bot check mean a rerun, not an edit.

## Halftone photos

`video/halftone.py SRC OUT --width --height --cell --bg --focus --gamma --floor` renders a photo as square dots in crimson, pink and paper on a maroon ground. Use public-domain sources only (NASA) and add the credit to `photos` in `src/site.ts`. The published images are `public/photos/arc.webp`, `liftoff.webp` and `plume.webp`.

Raw captures stay in ignored `reference/flare-current`. Exported stills go to `public/native-flare`; none are on the site right now. A new film, poster and captions would go in `public/media`; link-preview images come from `scripts/social.mjs`. Editable video scripts remain versioned; temporary video fragments and exports are ignored.

## Editorial rules

Show only what the current Flare build does, with its real feature names. The repository's MIT License covers project-owned source. Releases are ad-hoc signed and not notarized.
