export const BRAND = 'Flare'
export const TAGLINE = 'The browser nobody can take away.'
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
    a: `Not for everyone yet. Pages render as they do in Chrome, but sync, passkeys, automatic password filling and notarized builds are still in progress. The roadmap on GitHub lists what’s left.`,
  },
  {
    q: 'Why does macOS warn me when I open it?',
    a: '${BRAND} isn’t notarized by Apple yet, which costs a yearly fee. The easiest way around it is the one-line Terminal install in the download window: it checks the app and opens it with no warning, and later updates come from inside the app. If you downloaded the .zip instead, click Done, then go to System Settings, Privacy & Security, and choose Open Anyway. On macOS 13 and 14, Control-click the app and choose Open.',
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
