export const BRAND = 'Flare'
export const TAGLINE = 'The browser nobody can take away.'
export const ENGINE = 'Swift + Chromium (CEF)'
export const SOURCE = 'https://github.com/flare-browser/flare'
export const BASE = import.meta.env.BASE_URL
export const asset = (path: string) => `${BASE}${path.replace(/^\//, '')}`
export const release = __RELEASE__
/** The release ZIP: on GitHub releases (too large for the site), or a path on the site. */
export const DOWNLOAD_URL = /^https:\/\//.test(release.url) ? release.url : asset(release.url)

export const importSources = [
  { name: 'Safari', logo: 'brand/sources/safari.svg' },
  { name: 'Chrome', logo: 'brand/sources/chrome.svg' },
  { name: 'Firefox', logo: 'brand/sources/firefox.svg' },
  { name: 'Brave', logo: 'brand/sources/brave.svg' },
] as const

export const faq = [
  {
    q: 'Is this ready to replace my browser?',
    a: `Not for everyone yet. ${BRAND} is a preview. Pages render as they do in Chrome, but sync, passkeys, automatic password filling and notarized builds are still in progress. The roadmap on GitHub lists what’s left.`,
  },
  {
    q: 'Why does macOS warn me when I open it?',
    a: 'The preview isn’t notarized by Apple yet, which costs a yearly fee. The easiest way around it is the one-line Terminal install in the download window: it checks the app and opens it with no warning, and later updates come from inside the app. If you downloaded the .zip instead, click Done, then go to System Settings, Privacy & Security, and choose Open Anyway. On macOS 13 and 14, Control-click the app and choose Open.',
  },
  {
    q: 'Which Macs and macOS versions work?',
    a: 'Any Mac with Apple silicon running macOS 13 or later. Translating a whole page needs macOS 15, and translating a selection needs macOS 14.4.',
  },
  {
    q: 'Does anything leave my Mac?',
    a: `${BRAND} has no account, no server of its own and no analytics. Like any browser, it uses the network for the pages you visit and their icons, for search suggestions from the engine you pick, for link previews, and for any AI provider you connect. Check for Updates asks the website for the latest version only when you choose it. You can turn search suggestions off in Settings.`,
  },
  {
    q: 'Do the AI features send my pages anywhere?',
    a: 'Only if you turn a Powerup on, and only to the provider you pick: a local model on your Mac, such as Ollama, or Groq, OpenAI, OpenRouter, Gemini or another OpenAI-compatible service with your own key. Keys stay in the macOS Keychain. Powerups that read pages are off until you turn them on.',
  },
] as const

export const CAPTURED = '2026-11-28'
/** An overlay box on a capture, in percent of the image: left, top, width, height. */
export type Mark = { x: number; y: number; w: number; h: number; label: string }
export type Figure = {
  src: string
  width: number
  height: number
  alt: string
  caption: string
  marks?: Mark[]
}
const fig = (
  name: string,
  width: number,
  height: number,
  alt: string,
  caption: string,
  marks: Mark[] = [],
): Figure => ({
  src: `native-flare/${name}`,
  width,
  height,
  alt,
  caption,
  marks,
})
// Flare window captures at 2x (2560×1600) from scripts/capture-flare.mjs. Marks are percentages of the window.
export const figures = {
  split4: fig(
    'split4',
    2560,
    1600,
    'Four websites in one Flare window: SpaceX, Teenage Engineering, the Wikipedia article on Typography, and Are.na.',
    'Split view, four panes',
    [
      { x: 19, y: 4.8, w: 40, h: 46.8, label: 'PANE 1' },
      { x: 59.4, y: 4.8, w: 40.1, h: 46.8, label: 'PANE 2' },
      { x: 19, y: 52.4, w: 40, h: 46.8, label: 'PANE 3' },
      { x: 59.4, y: 52.4, w: 40.1, h: 46.8, label: 'PANE 4' },
    ],
  ),
  peek: fig(
    'peek',
    2560,
    1600,
    "NASA's homepage opened in a Peek card over the page it was linked from.",
    'Peek, from a Shift-click',
    [{ x: 11, y: 1.5, w: 78, h: 96.9, label: 'PEEK · SHIFT-CLICK' }],
  ),
  wikiAfter: fig(
    'wiki-after',
    2560,
    1600,
    'The Wikipedia article on the Saturn V with a Site Style: serif text on paper, one narrow column, no side menus.',
    'Wikipedia with a Site Style',
    [{ x: 31, y: 5, w: 56, h: 94, label: 'SITE STYLE · READING' }],
  ),
  wikiBefore: fig(
    'wiki-before',
    2560,
    1600,
    'The same Wikipedia article without the Site Style.',
    'Before the Site Style',
  ),
  developer: fig(
    'developer',
    2560,
    1600,
    "This website open in Flare at phone width, with Flare's Developer Mode bar above it.",
    'This site at phone width',
    [{ x: 18.9, y: 7.9, w: 30.5, h: 92, label: 'VIEWPORT · PHONE' }],
  ),
} satisfies Record<string, Figure>

export type Photo = { src: string; width: number; height: number; credit: string; source: string }
export const photos = {
  arc: {
    src: 'photos/arc.webp',
    width: 2400,
    height: 1344,
    credit: 'Photo: NASA/Frank Michaux, public domain. Halftone by Flare.',
    source:
      "https://commons.wikimedia.org/wiki/File:NASA's_CLPS_Firefly_Blue_Ghost_Mission_1_Launch_(KSC-20250115-PH-FMX01_0004).jpg",
  },
  liftoff: {
    src: 'photos/liftoff.webp',
    width: 2400,
    height: 1024,
    credit: "Photo: NASA/Kevin O'Connell and Bob Lau, public domain. Halftone by Flare.",
    source:
      'https://commons.wikimedia.org/wiki/File:SpaceX_Crew-3_Liftoff_-_Remote_Camera_-7_(KSC-20211110-PH-KNO07_0022).jpg',
  },
  plume: {
    src: 'photos/plume.webp',
    width: 2400,
    height: 1024,
    credit: 'Photo: NASA/Joel Kowsky, public domain. Halftone by Flare.',
    source:
      'https://commons.wikimedia.org/wiki/File:Nancy_Grace_Roman_Space_Telescope_Launch_(NHQ202608300001).jpg',
  },
} satisfies Record<string, Photo>

export const FILM = {
  video: 'media/Flare-film.mp4',
  captions: 'media/Flare-film.vtt',
  poster: 'media/Flare-poster.webp',
}
