// Draws the 1200×630 link-preview image for each page into public/media/social-*.png.
// Run it against a running copy of the site: `npm run dev -- --port 5199`, then
// `node scripts/social.mjs http://localhost:5199/`.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const site = process.argv[2] || 'http://localhost:5199/'
const font = (name) =>
  `data:font/woff2;base64,${readFileSync(new URL(`../src/assets/fonts/${name}.woff2`, import.meta.url)).toString('base64')}`
const icon = `data:image/png;base64,${readFileSync(new URL('../public/brand/flare-icon-180.png', import.meta.url)).toString('base64')}`

const browser = await chromium.launch()
const shot = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
await shot.goto(site)
await shot.waitForSelector('.pg-window')
await shot.waitForTimeout(800)
const playground = (await shot.locator('.pg-window').screenshot()).toString('base64')

const cards = [
  {
    slug: 'home',
    kicker: 'Open source · macOS',
    title: 'The browser nobody can take away.',
    art: 'playground',
  },
  {
    slug: 'developers',
    kicker: 'For developers',
    title: 'Your page, at any width.',
    art: 'keys',
    keys: ['⌥', '⌘', 'I'],
  },
  {
    slug: 'shortcuts',
    kicker: 'Keyboard shortcuts',
    title: 'Keep your hands on the keys.',
    art: 'keys',
    keys: ['⌃', '⌘', 'D'],
  },
  {
    slug: 'changes',
    kicker: 'What’s new',
    title: 'Every release, newest first.',
    art: 'keys',
    keys: ['0', '.', '1'],
  },
]
const card = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const c of cards) {
  const art =
    c.art === 'playground'
      ? `<img class="pg" src="data:image/png;base64,${playground}">`
      : `<div class="keys">${c.keys.map((k) => `<kbd>${k}</kbd>`).join('')}</div>`
  await card.setContent(`<!doctype html><style>
    @font-face{font-family:Display;src:url(${font('instrument-serif-400')})}
    @font-face{font-family:Mono;src:url(${font('jetbrains-mono-400')})}
    *{margin:0;box-sizing:border-box}
    body{width:1200px;height:630px;overflow:hidden;color:#f4f1ea;font-family:Display;
      background:radial-gradient(80% 90% at 100% 100%,#5b4f5f,transparent 60%),#26212a}
    .top{position:absolute;left:64px;top:56px;right:64px;display:flex;align-items:center;gap:14px;
      font:15px Mono;letter-spacing:.08em;text-transform:uppercase;color:rgb(244 241 234/.74)}
    .top img{width:40px;height:40px;border-radius:24%}
    .top b{font:400 30px Display;letter-spacing:-.01em;text-transform:none;color:#f4f1ea;margin-right:auto}
    h1{position:absolute;left:64px;bottom:64px;width:${c.art === 'playground' ? 470 : 640}px;
      font-weight:400;font-size:${c.art === 'playground' ? 64 : 78}px;line-height:1;letter-spacing:-.02em}
    .pg{position:absolute;left:580px;top:150px;width:760px;border-radius:12px;
      box-shadow:0 0 0 1px rgb(244 241 234/.15),0 40px 80px rgb(0 0 0/.5)}
    .keys{position:absolute;right:72px;top:190px;display:flex;gap:18px}
    kbd{display:grid;place-items:center;width:120px;height:120px;border-radius:22px;
      font:54px Mono;color:#f4f1ea;background:rgb(244 241 234/.08);
      box-shadow:inset 0 0 0 1.5px rgb(244 241 234/.35),0 10px 0 rgb(0 0 0/.25)}
    kbd:last-child{background:#7d5064;box-shadow:inset 0 0 0 1.5px #d8b4c4,0 10px 0 #18151b}
  </style><div class="top"><img src="${icon}"><b>Flare</b><span>${c.kicker}</span></div>
  <h1>${c.title}</h1>${art}`)
  await card.evaluate(() => document.fonts.ready)
  await card.screenshot({ path: `public/media/social-${c.slug}.png` })
  console.log(`social-${c.slug}.png`)
}
await browser.close()
