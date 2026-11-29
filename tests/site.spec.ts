import { expect, test } from '@playwright/test'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
const prefix = process.env.FLARE_BASE_PATH || '/'
const version: string = JSON.parse(readFileSync('public/downloads/release.json', 'utf8')).version
// The closing band asks GitHub for public repo numbers. Tests answer for GitHub so they stay offline.
test.beforeEach(async ({ page }) => {
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({ json: { stargazers_count: 1234, pushed_at: '2026-11-20T10:00:00Z' } }),
  )
})

test('site loads real local assets and fits narrow through desktop layouts', async ({ page }) => {
  const errors: string[] = []
  const missing: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) missing.push(response.url())
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'The browser nobody can take away.',
  )
  await page.evaluate(() => document.fonts.ready)
  await page
    .locator('main img')
    .evaluateAll((images) => images.forEach((img) => ((img as HTMLImageElement).loading = 'eager')))
  await page.locator('.site-footer').scrollIntoViewIfNeeded()
  for (const img of await page.locator('main img').all())
    await expect
      .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  expect(errors).toEqual([])
  expect(missing).toEqual([])
})
test('download dialog traps focus and links to the current verified app and source', async ({
  page,
  request,
}) => {
  await page.goto('./')
  await page.locator('#hero').getByRole('button', { name: 'Download for Mac' }).click()
  const dialog = page.getByRole('dialog', { name: 'Flare download' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText(`Version ${version}`)
  const manifest = await (await request.get(`${prefix}downloads/release.json`)).json()
  // The ZIP is a GitHub release asset (too large for the site); the manifest that names it is signed for the updater.
  expect(manifest.url).toBe(
    `https://github.com/flare-browser/flare/releases/download/v${manifest.version}/Flare-${manifest.version}-macOS-arm64.zip`,
  )
  expect(manifest.signature).toMatch(/^[A-Za-z0-9+/]{86}==$/)
  await expect(dialog.getByRole('link', { name: 'Download .zip' })).toHaveAttribute(
    'href',
    manifest.url,
  )
  const local = `release/Flare-${manifest.version}-macOS-arm64.zip`
  if (existsSync(local))
    expect(createHash('sha256').update(readFileSync(local)).digest('hex')).toBe(manifest.sha256)
  await page.keyboard.press('Shift+Tab')
  expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})
test('header navigation and mobile menu jump to sections of the one page', async ({
  page,
}, info) => {
  await page.goto('./')
  if (info.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Toggle navigation' }).click()
    await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  }
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  for (const name of ['Features', 'Everything', 'Questions'])
    await expect(nav.getByRole('link', { name, exact: true })).toBeVisible()
  await nav.getByRole('link', { name: 'Everything', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${prefix}#everything$`))
  await expect(page.locator('#everything')).toBeInViewport()
  for (const gone of ['Developers', 'Shortcuts', "What's new"])
    await expect(nav.getByRole('link', { name: gone })).toHaveCount(0)
  await page.getByRole('link', { name: 'Flare home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'The browser nobody can take away.',
  )
})
test('reduced motion shows every revealed element, and the home page carries no handwriting', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.locator('.ink-note')).toHaveCount(0)
  for (const el of await page.locator('[data-reveal]').all())
    await expect(el).toHaveCSS('opacity', '1')
  for (const word of await page.locator('#hero h1 span').all())
    await expect(word).toHaveCSS('opacity', '1')
})
test('without scroll-driven animation support, revealed content ends fully visible', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = CSS.supports.bind(CSS)
    CSS.supports = ((...args: [string, string?]) =>
      String(args).includes('animation-timeline')
        ? false
        : original(...(args as [string]))) as typeof CSS.supports
  })
  await page.goto('./')
  const reveals = page.locator('[data-reveal]:visible')
  for (let i = 0; i < (await reveals.count()); i++) {
    await reveals.nth(i).scrollIntoViewIfNeeded()
    await expect(reveals.nth(i)).toHaveCSS('opacity', '1')
  }
})
test('hidden start states only exist when an animation will reveal them', async ({ page }) => {
  await page.goto('./')
  const html = page.locator('html')
  const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'))
  if (!supported) await expect(html).toHaveClass(/js-reveal/)
  await page.locator('#yours').scrollIntoViewIfNeeded()
  await expect(page.locator('#yours .receipt-total')).toHaveCSS('opacity', '1', { timeout: 4000 })
})
test('no false or banned claims, Flare title, Arc never in headings', async ({ page }) => {
  await page.goto('./')
  const text = (await page.locator('body').innerText()).toLowerCase()
  for (const bad of [
    'chromium cef',
    'mv3',
    'chrome web store',
    'seamless',
    'power users',
    'everything you need',
    'sub-millisecond',
    '46%',
    // Lines from another browser's site; this one says things its own way.
    'what it does best',
    'known issues',
    'get flare',
    'one box for everything',
    'doesn’t do yet',
    'you can build it',
    'one for work, one for home',
  ])
    expect(text).not.toContain(bad)
  await expect(page).toHaveTitle(/^Flare/)
  for (const heading of await page.locator('h1, h2, h3').allInnerTexts())
    expect(heading).not.toMatch(/\bArc\b/)
})
test('noscript fallback carries headline and links', async ({ request }) => {
  const html = await (await request.get('./')).text()
  expect(html).toMatch(/<noscript>[\s\S]*The browser nobody can take away[\s\S]*github\.com/)
})

test('home sections appear in the argued order', async ({ page }) => {
  await page.goto('./')
  const ids = await page.locator('main > section[id]').evaluateAll((els) => els.map((e) => e.id))
  expect(ids).toEqual([
    'hero',
    'best',
    'atlas',
    'everything',
    'compare',
    'move',
    'yours',
    'limits',
    'faq',
    'get',
  ])
})
test('the page lists the gaps, numbered, with a way to report more', async ({ page }) => {
  await page.goto('./')
  const gaps = page.locator('#limits .gaps li')
  await expect(gaps).toHaveCount(6)
  await expect(page.locator('#limits .gap-n').first()).toHaveText('01')
  for (const name of ['Apple notarization', 'Sync', 'Passwords', 'Extensions', 'Your Mac'])
    await expect(page.locator('#limits .gaps')).toContainText(name)
  await expect(gaps.last().getByRole('link', { name: 'roadmap' })).toHaveAttribute(
    'href',
    /ROADMAP\.md$/,
  )
})
test('the one page lists every feature from the README', async ({ page }) => {
  await page.goto('./')
  expect(await page.locator('#everything .feature-group dt').count()).toBeGreaterThanOrEqual(20)
  await expect(page.locator('#everything .feature-group h3')).toHaveText([
    'Tabs and Spaces',
    'Finding your way',
    'Make it yours',
    'Powerups',
    'Your data',
  ])
})
test('home links to the full feature list', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('#best .more-link a')).toHaveAttribute('href', '#everything')
})
test('receipt lists six owned facts and owes nothing', async ({ page }) => {
  await page.goto('./')
  const receipt = page.locator('#yours .receipt')
  await expect(receipt.locator('dt')).toHaveCount(7)
  await expect(receipt.locator('dd').last()).toHaveText('nothing')
  await expect(receipt).toContainText('Search suggestions')
})
test('import sources are named in text, and only browsers Flare can read', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('#move .sources').getByText('Arc', { exact: true })).toHaveCount(0)
  for (const name of ['Safari', 'Chrome', 'Firefox', 'Brave'])
    await expect(page.locator('#move .sources').getByText(name, { exact: true })).toBeVisible()
})
test('receipt fits a 320px screen without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('./')
  const fits = await page
    .locator('#yours')
    .evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth,
    )
  expect(fits).toBe(true)
})
test('FAQ answers open from their questions', async ({ page }) => {
  await page.goto('./')
  const item = page.locator('#faq details').first()
  await expect(item.locator('p')).toBeHidden()
  await item.locator('summary').click()
  await expect(item.locator('p')).toBeVisible()
})
test('footer shows the verified build', async ({ page, request }) => {
  await page.goto('./')
  const manifest = await (await request.get(`${prefix}downloads/release.json`)).json()
  await expect(page.locator('.footer-build')).toContainText(manifest.version)
  await expect(page.locator('.footer-build')).toContainText(manifest.sha256.slice(0, 12))
})
test('below-fold frames start hidden and reveal on scroll (scroll-driven)', async ({ page }) => {
  await page.goto('./')
  const frame = page.locator('#card-split')
  expect(Number(await frame.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1)
  await frame.scrollIntoViewIfNeeded()
  await page.mouse.wheel(0, 300)
  await expect
    .poll(async () => Number(await frame.evaluate((el) => getComputedStyle(el).opacity)))
    .toBeGreaterThan(0.95)
})
test('fallback hides then reveals with an observer when scroll timelines are missing', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = CSS.supports.bind(CSS)
    CSS.supports = ((...args: [string, string?]) =>
      String(args).includes('animation-timeline')
        ? false
        : original(...(args as [string]))) as typeof CSS.supports
  })
  await page.goto('./')
  await expect(page.locator('html')).toHaveClass(/js-reveal/)
  const frame = page.locator('#card-split')
  await expect(frame).not.toHaveClass(/is-revealed/)
  await frame.scrollIntoViewIfNeeded()
  await expect(frame).toHaveClass(/is-revealed/)
})
test('hero figure is never hidden by the reveal animation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('./')
  await page.waitForTimeout(700)
  await expect(page.locator('.hero-figure')).toHaveCSS('opacity', '1')
  await expect(page.locator('.hero-figure')).not.toHaveAttribute('data-reveal')
})

test('receipt privacy rows link to the README data and privacy section', async ({ page }) => {
  await page.goto('./')
  for (const label of ['Analytics and telemetry', 'Search suggestions'])
    await expect(page.locator('.receipt-row', { hasText: label }).locator('a')).toHaveAttribute(
      'href',
      /README\.md#data-and-privacy$/,
    )
})
test('Flare icon is the favicon, touch icon and header mark', async ({ page, request }) => {
  await page.goto('./')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    'href',
    `${prefix}brand/flare-icon-64.png`,
  )
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    `${prefix}brand/flare-icon-180.png`,
  )
  const mark = page.locator('.site-header .flare-mark')
  await expect(mark).toHaveAttribute('src', `${prefix}brand/flare-icon-64.png`)
  await expect.poll(() => mark.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBe(64)
  expect((await request.get(`${prefix}brand/flare-icon-180.png`)).ok()).toBe(true)
})

test('every section after the hero follows one pattern: big title, one line, content', async ({
  page,
}) => {
  for (const path of ['./']) {
    await page.goto(path)
    await page.locator('#get').waitFor()
    for (const section of await page.locator('main > section[id]:not(#hero)').all()) {
      // The closing download band is centred on purpose; every other section uses the pattern.
      if ((await section.getAttribute('id')) === 'get') continue
      await expect(section.locator(':scope > .wrap > .section-head > h2')).toBeVisible()
      await expect(section.locator(':scope > .wrap > .section-head > .section-sub')).toBeVisible()
    }
  }
})
test('every product frame carries four corner ticks', async ({ page }) => {
  for (const path of ['./']) {
    await page.goto(path)
    await page.locator('main .frame').first().waitFor()
    const frames = page.locator('main .frame')
    expect(await frames.count()).toBeGreaterThanOrEqual(1)
    for (const frame of await frames.all()) await expect(frame.locator('.tick')).toHaveCount(4)
  }
})
test('halftone photographs have dimensions and a NASA public-domain credit', async ({ page }) => {
  await page.goto('./')
  const photos = page.locator('img.halftone')
  expect(await photos.count()).toBeGreaterThanOrEqual(2)
  for (const img of await photos.all()) {
    expect(Number(await img.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(await img.getAttribute('height'))).toBeGreaterThan(0)
  }
  const credits = page.locator('.photo-credit')
  expect(await credits.count()).toBe(await photos.count())
  for (const credit of await credits.all()) await expect(credit).toContainText('NASA')
})
test('feature rows each name a feature, say what it does and let you try it', async ({ page }) => {
  await page.goto('./')
  const rows = page.locator('#best .reel-row')
  await expect(rows).toHaveCount(4)
  for (const row of await rows.all()) {
    await expect(row.locator('h3')).not.toBeEmpty()
    await expect(row.locator('.reel-text p').first()).not.toBeEmpty()
    await expect(row.locator('.reel-hint')).not.toBeEmpty()
    await expect(row.locator('.reel-demo').locator('button, input, a').first()).toBeAttached()
  }
  await expect(rows.locator('.reel-n')).toHaveText([
    '01 · Spaces',
    '02 · Split view',
    '03 · Peek',
    '04 · Site Styles',
  ])
  await expect(page.locator('#best .section-sub')).toContainText(
    'working sketch with made-up sites',
  )
})
test('feature sketches follow the app and work from the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  // Spaces: the sidebar's letters, or the arrow keys, move between Spaces.
  const switcher = page.locator('#card-spaces .d-switcher')
  await switcher.getByRole('button', { name: 'Launch Space' }).click()
  await expect(switcher.getByRole('button', { name: 'Launch Space' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('region', { name: 'Launch Space' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(switcher.getByRole('button', { name: 'Studio Space' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  // Split view: at most four panes, and the divider moves with the arrow keys.
  const add = page.locator('#card-split').getByRole('button', { name: 'Add pane' })
  await add.click()
  await add.click()
  await expect(page.locator('#card-split .d-pane')).toHaveCount(4)
  await expect(add).toBeDisabled()
  const divider = page.locator('#card-split [role="separator"]')
  const before = Number(await divider.getAttribute('aria-valuenow'))
  await divider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', String(before + 4))
  // Peek: a link opens a card, Escape closes it, and its button opens the page as a new tab.
  await page.locator('#card-peek .d-page a').first().click()
  await expect(page.getByRole('dialog', { name: 'Peek: Pinboard' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Peek: Pinboard' })).toHaveCount(0)
  await page.locator('#card-peek .d-page a').first().click()
  await page.getByRole('button', { name: 'Open in new tab' }).click()
  await expect(page.locator('#card-peek .d-status')).toContainText('opened in a new tab')
  // Site Styles: the switch removes the clutter.
  const toggle = page.getByRole('switch', { name: /Reading style/ })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('#card-styles .d-styles')).toHaveClass(/is-styled/)
})
test('palette has no orange', async ({ page }) => {
  await page.goto('./')
  const css = await page.evaluate(() =>
    [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join(' '),
  )
  const oranges = ['#e0532a', '#f2a65a', '#e9a86a', '#b35432', '#e8c7a5']
  for (const orange of [...oranges, 'rgb(224, 83, 42)', 'rgb(233, 168, 106)'])
    expect(css.toLowerCase()).not.toContain(orange)
})
test('feature row text meets AA contrast on the band', async ({ page }) => {
  await page.goto('./')
  const ratio = await page
    .locator('#best .reel-text p')
    .first()
    .evaluate((el) => {
      const rgb = (c: string) =>
        c
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number)
      const lum = (c: number[]) => {
        const [r, g, b] = c.map((v) => {
          v /= 255
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const fg = lum(rgb(getComputedStyle(el).color))
      const bg = lum(rgb(getComputedStyle(el.closest('#best')!).backgroundColor))
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    })
  expect(ratio).toBeGreaterThanOrEqual(4.5)
})
test('an unknown address shows a not-found page, not the home page', async ({ page }) => {
  test.skip(!process.env.FLARE_TEST_PRODUCTION, 'GitHub Pages 404 only exists in the build')
  await page.goto('no-such-page/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing here.')
  await expect(page.getByRole('link', { name: /back to flare/i })).toHaveAttribute('href', prefix)
})

// ---------- Playground: the interactive window in the hero ----------
async function dragTo(
  page: import('@playwright/test').Page,
  from: import('@playwright/test').Locator,
  to: import('@playwright/test').Locator,
  fx: number,
  fy: number,
) {
  const a = (await from.boundingBox())!
  const b = (await to.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 10, { steps: 4 })
  await page.mouse.move(b.x + b.width * fx, b.y + b.height * fy, { steps: 12 })
  await page.mouse.up()
}
const pg = (page: import('@playwright/test').Page) => page.locator('.pg')
const panes = (page: import('@playwright/test').Page) => pg(page).locator('[data-pane]')
const tab = (page: import('@playwright/test').Page, id: string) =>
  pg(page).locator(`[data-tab="${id}"] .pg-tab-main`)
const pane = (page: import('@playwright/test').Page, title: string) =>
  pg(page).locator(`[aria-label="${title} pane"]`)

test('playground: a link loads in its own pane and never makes a split', async ({ page }) => {
  await page.goto('./')
  await pg(page).scrollIntoViewIfNeeded()
  await expect(panes(page)).toHaveCount(2)
  await pane(page, 'On Type').getByRole('link', { name: 'field notes' }).click()
  await expect(panes(page)).toHaveCount(2)
  await expect(pane(page, 'Field Notes')).toBeVisible()
  await expect(pane(page, 'Launch Log')).toBeVisible()
  // A page that's already open in the other pane loads here too; both panes stay.
  await pane(page, 'Field Notes').getByRole('link', { name: 'launch log' }).click()
  await expect(panes(page)).toHaveCount(2)
  await expect(pane(page, 'Launch Log')).toHaveCount(2)
  // Back returns this pane to where it was.
  await pg(page).getByRole('button', { name: 'Back' }).click()
  await expect(pane(page, 'Field Notes')).toBeVisible()
  await expect(panes(page)).toHaveCount(2)
})
test('playground: a tab outside the split shows alone; the split is one sidebar row', async ({
  page,
}) => {
  await page.goto('./')
  await tab(page, 'notes').click()
  await expect(panes(page)).toHaveCount(1)
  await expect(pane(page, 'Field Notes')).toBeVisible()
  await pg(page).getByRole('button', { name: 'Split: Launch Log | On Type' }).click()
  await expect(panes(page)).toHaveCount(2)
})
test('playground: dragging a tab onto a page splits it, up to four panes', async ({ page }) => {
  await page.goto('./')
  await pg(page).scrollIntoViewIfNeeded()
  await dragTo(page, tab(page, 'notes'), panes(page).nth(1), 0.5, 0.92)
  await expect(panes(page)).toHaveCount(3)
  await expect(pane(page, 'Field Notes')).toBeVisible()
  await dragTo(page, tab(page, 'board'), panes(page).nth(0), 0.5, 0.92)
  await expect(panes(page)).toHaveCount(4)
  // A fifth is refused, and the layout stays.
  await dragTo(page, tab(page, 'radio'), panes(page).nth(0), 0.06, 0.5)
  await expect(panes(page)).toHaveCount(4)
  await expect(pg(page).locator('[aria-live]')).toHaveText('Four panes is the limit.')
  await pg(page).getByRole('button', { name: 'Start fresh' }).click()
  await expect(panes(page)).toHaveCount(2)
})
test('playground: a drop away from the edges splits to the right, as in the app', async ({
  page,
}) => {
  await page.goto('./')
  await pg(page).scrollIntoViewIfNeeded()
  await dragTo(page, tab(page, 'radio'), panes(page).nth(0), 0.5, 0.5)
  await expect(panes(page)).toHaveCount(3)
  const radio = (await pane(page, 'Night Radio').boundingBox())!
  const launch = (await pane(page, 'Launch Log').boundingBox())!
  expect(radio.x).toBeGreaterThan(launch.x)
})
test('playground: every drag has a button or keyboard alternative', async ({ page }) => {
  await page.goto('./')
  await pg(page)
    .getByRole('button', { name: 'Open Field Notes beside the current page' })
    .dispatchEvent('click')
  await expect(panes(page)).toHaveCount(3)
  await pg(page).getByRole('button', { name: 'Take Field Notes out of the split' }).click()
  await expect(panes(page)).toHaveCount(2)
  await expect(tab(page, 'notes')).toBeVisible()
  const divider = pg(page).getByRole('separator', { name: 'Resize panes' })
  await expect(divider).toHaveAttribute('aria-valuenow', '55')
  await divider.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '65')
})
test('playground: dragging the divider resizes the panes', async ({ page }) => {
  await page.goto('./')
  await pg(page).scrollIntoViewIfNeeded()
  const divider = pg(page).getByRole('separator', { name: 'Resize panes' })
  const first = panes(page).nth(0)
  const before = (await first.boundingBox())!.width
  const d = (await divider.boundingBox())!
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2)
  await page.mouse.down()
  await page.mouse.move(d.x - 80, d.y + d.height / 2, { steps: 8 })
  await page.mouse.up()
  expect((await first.boundingBox())!.width).toBeLessThan(before - 40)
})
test('playground: Shift-click peeks, Peek opens a new tab, Boost removes the clutter', async ({
  page,
}) => {
  await page.goto('./')
  const launch = pane(page, 'Launch Log')
  await launch.getByRole('link', { name: 'photo board' }).click({ modifiers: ['Shift'] })
  const peek = pg(page).getByRole('dialog', { name: 'Peek: Pinboard' })
  await expect(peek).toBeVisible()
  await expect(peek).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(peek).toBeHidden()
  await expect(panes(page)).toHaveCount(2)
  await launch.getByRole('link', { name: 'photo board' }).click({ modifiers: ['Shift'] })
  await peek.getByRole('button', { name: 'Open in New Tab' }).click()
  await expect(panes(page)).toHaveCount(1)
  await expect(pg(page).locator('.pg-address')).toContainText('pinboard.example')
  const clutter = pane(page, 'Pinboard').locator('.pg-clutter')
  await expect(clutter).toBeVisible()
  await pg(page).getByRole('button', { name: 'Boost' }).click()
  await expect(clutter).toBeHidden()
  await expect(pg(page).getByRole('button', { name: 'Boost' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
test('playground: Spaces keep their own tabs and layout', async ({ page }) => {
  await page.goto('./')
  await pg(page).getByRole('button', { name: 'Studio space' }).click()
  await expect(panes(page)).toHaveCount(1)
  await expect(pg(page).locator('.pg-window')).toHaveClass(/pg-space-S/)
  await pg(page).getByRole('button', { name: 'Home space' }).click()
  await expect(panes(page)).toHaveCount(2)
})
test('playground fits phone widths and its tabs stay reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('./')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const box = (await pg(page).locator('.pg-window').boundingBox())!
  for (const row of await pg(page).locator('.pg-tab-main').all()) {
    const t = (await row.boundingBox())!
    expect(t.x).toBeGreaterThanOrEqual(box.x)
    expect(t.x + t.width).toBeLessThanOrEqual(box.x + box.width + 1)
  }
})

// ---------- The sandbox hints, the slider and the import demo ----------
test('playground is a sandbox: no hint list, no tour, nothing to finish', async ({ page }) => {
  await page.goto('./')
  await expect(pg(page).getByRole('list', { name: 'Things to find' })).toHaveCount(0)
  await expect(pg(page)).not.toContainText(/Try \d of \d|That's the tour/)
  await pane(page, 'On Type').getByRole('link', { name: 'field notes' }).click()
  await pg(page).getByRole('button', { name: 'Boost' }).click()
  await expect(pg(page).locator('.is-done, .is-now')).toHaveCount(0)
  await expect(pg(page).getByRole('button', { name: 'Start fresh' })).toBeVisible()
})
test('import demo turns each browser into a Space you can swipe to', async ({ page }) => {
  await page.goto('./')
  const space = page.locator('#move .import-space')
  await expect(space).toContainText('Just Home, for now.')
  await expect(page.locator('#move .import-behind')).toContainText('Passwords')
  await page.locator('#move').getByRole('button', { name: 'Safari' }).click()
  const safari = space.getByRole('region', { name: 'Safari Bookmarks' })
  await expect(safari).toContainText('Reading List')
  await expect(safari).toHaveAttribute('aria-hidden', 'false')
  await expect(page.locator('#move .import-total')).toHaveText('5 pages')
  // Arrow keys move between Spaces, back to Home and forward again.
  await page.locator('#move .import-viewport').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(space.getByRole('region', { name: 'Home' })).toHaveAttribute('aria-hidden', 'false')
  await expect(space.getByRole('region', { name: 'Home' })).toContainText('Safari Bookmarks')
  // A drag across the sidebar swipes to the next Space.
  const box = (await page.locator('#move .import-viewport').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(safari).toHaveAttribute('aria-hidden', 'false')
  // Picking it again takes it back out.
  await page.locator('#move').getByRole('button', { name: 'Safari' }).click()
  await expect(space).toContainText('Just Home, for now.')
})
test('a browser dragged onto the sidebar is imported', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Dragging a browser is a pointer gesture; phones tap')
  await page.goto('./')
  const chip = page.locator('#move').getByRole('button', { name: 'Chrome' })
  await chip.scrollIntoViewIfNeeded()
  const from = (await chip.boundingBox())!
  const to = (await page.locator('#move .import-space').boundingBox())!
  // Grab it by its logo: an image there must not start the browser's own image drag.
  await page.mouse.move(from.x + 20, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 })
  await expect(page.locator('#move .import-space')).toHaveClass(/over/)
  await page.mouse.up()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.locator('#move .import-space').getByRole('region', { name: 'Google Chrome Bookmarks' }),
  ).toContainText('Bookmarks Bar')
})
test('the page ends with a download band', async ({ page }) => {
  await page.goto('./')
  const get = page.locator('#get')
  await expect(get.getByRole('heading', { name: 'Ready when you are.' })).toBeVisible()
  await expect(get).toContainText('1,234 GitHub stars')
  await expect(get).toContainText('last commit 2026-11-20')
  await get.getByRole('button', { name: 'Download for Mac' }).click()
  await expect(page.getByRole('dialog', { name: 'Flare download' })).toBeVisible()
})
test('without an answer from GitHub, the band shows no repo numbers', async ({ page }) => {
  await page.unroute('https://api.github.com/**')
  await page.route('https://api.github.com/**', (route) => route.fulfill({ status: 404 }))
  await page.goto('./')
  await expect(page.locator('#get .get-stats li')).toHaveCount(4)
})

test('download window offers a one-line install and first-open steps', async ({
  page,
  request,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('./')
  await page.locator('#hero').getByRole('button', { name: 'Download for Mac' }).click()
  const dialog = page.getByRole('dialog', { name: 'Flare download' })
  const command = dialog.locator('.install-way').first().locator('.install-line code')
  await expect(command).toHaveText(/^curl -fsSL http\S+\/install\.sh \| sh$/)
  await expect(command).toContainText(`${prefix}install.sh`)
  await dialog.getByRole('button', { name: 'Copy' }).click()
  await expect(dialog.getByRole('button', { name: 'Copied' })).toBeVisible()
  await expect(dialog.locator('.first-open')).toContainText('Open Anyway')
  await expect(dialog.getByRole('link', { name: 'Open Privacy & Security' })).toHaveAttribute(
    'href',
    'x-apple.systempreferences:com.apple.preference.security',
  )
  await dialog.getByText('Install with Homebrew').click()
  await expect(dialog.locator('details .install-line code')).toContainText('brew install --cask')
  const widths = await dialog.evaluate((box) => [box.scrollWidth, box.clientWidth])
  expect(widths[0]).toBe(widths[1])
  const script = await (await request.get(`${prefix}install.sh`)).text()
  expect(script.startsWith('#!/bin/sh')).toBe(true)
  expect(script).toContain('downloads/release.json')
  expect(script).toContain('shasum -a 256')
})
test('the theme switch cycles and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('./')
  const toggle = page.locator('.theme-toggle')
  if (!(await toggle.isVisible()))
    await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await toggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await toggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(21, 17, 15)')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  if (!(await toggle.isVisible()))
    await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await toggle.click()
  await expect(page.locator('html')).not.toHaveAttribute('data-theme')
})
test('dark Mac setting turns the paper sections dark but keeps the bands', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(21, 17, 15)')
  await expect(page.locator('#get')).toHaveCSS('background-color', 'rgb(34, 26, 23)')
})
test('the build is one page, with a 404 and a one-address sitemap', async ({ request }) => {
  test.skip(!process.env.FLARE_TEST_PRODUCTION, 'The built files only exist in the build')
  const html = await (await request.get('./')).text()
  expect(html).toContain('<title>Flare · The browser nobody can take away.</title>')
  expect(html).toContain('media/social-home.png')
  expect(html).toContain('<link rel="canonical" href="https://flare-browser.github.io/"')
  for (const gone of ['developers/', 'shortcuts/', 'changes/', 'features/'])
    expect((await request.get(gone)).status()).toBe(404)
  const sitemap = await (await request.get('sitemap.xml')).text()
  expect(sitemap.match(/<loc>/g)).toHaveLength(1)
})
test('an odd answer from GitHub hides the numbers and keeps the page', async ({ page }) => {
  await page.unroute('https://api.github.com/**')
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({ json: { message: 'x' } }),
  )
  await page.goto('./')
  await expect(page.locator('#get .get-stats li')).toHaveCount(4)
  await expect(page.locator('main > section')).toHaveCount(10)
})
test('the comparison keeps the rows where Flare falls behind, and sources its numbers', async ({
  page,
}) => {
  await page.goto('./')
  const table = page.locator('#compare table')
  await expect(table.locator('thead th')).toHaveText(['Flare', 'Chrome', 'Safari', 'Brave'])
  await expect(table).toContainText('Still behind')
  await expect(table).toContainText('0.37 s')
  await expect(table).toContainText('Memory with ten sites open')
  await expect(page.locator('#compare .cmp-notes a').first()).toHaveAttribute(
    'href',
    /docs\/benchmarks\/README\.md$/,
  )
})
test('the atlas opens any real capture and wanders between them', async ({ page }) => {
  await page.goto('./')
  const atlas = page.locator('#atlas')
  await expect(atlas.getByRole('listitem')).toHaveCount(6)
  // Tiles are drawn in HTML so they stay sharp; only the viewer loads the captures.
  await expect(atlas.locator('.atlas-shot .sc')).toHaveCount(6)
  await expect(atlas.locator('.atlas-tile img')).toHaveCount(0)
  await atlas.getByRole('button', { name: /Find a tab by typing/ }).click()
  const viewer = page.locator('dialog.atlas-viewer')
  await expect(viewer).toBeVisible()
  await expect(viewer.locator('img')).toHaveAttribute('src', /captures\/command-full\.webp$/)
  await expect(viewer).toContainText('3 / 6')
  await page.keyboard.press('ArrowRight')
  await expect(viewer).toContainText('4 / 6')
  await expect(viewer.locator('img')).toHaveAttribute('src', /captures\/find-full\.webp$/)
  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
})
test('the download band offers the one-line install and Homebrew, ready to copy', async ({
  page,
}) => {
  await page.goto('./')
  const get = page.locator('#get .get-install')
  await expect(get.locator('code').first()).toHaveText(/^curl -fsSL .*install\.sh \| sh$/)
  await expect(get.locator('code').nth(1)).toHaveText(
    'brew tap flare-browser/flare && brew trust flare-browser/flare; brew install --cask flare-browser/flare/flare',
  )
  await expect(get.getByRole('button', { name: 'Copy' })).toHaveCount(2)
})

test('the opening lights a flare, opens onto the page, and never stays in the way', async ({
  page,
}) => {
  await page.goto('./?intro=1')
  const intro = page.getByTestId('intro')
  await expect(intro).toBeVisible()
  await expect(page.locator('html')).not.toHaveClass(/intro-pending/)
  await expect(intro).toHaveCount(0, { timeout: 6000 })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('html')).not.toHaveClass(/intro-on/)
})
test('any key skips the opening, and it plays once per visit', async ({ page }) => {
  await page.goto('./?intro=1')
  await expect(page.getByTestId('intro')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.getByTestId('intro')).toHaveCount(0, { timeout: 1500 })
  expect(await page.evaluate(() => sessionStorage.getItem('flare-intro-seen'))).toBe('1')
})
test('no opening with reduced motion, for automated browsers, or on the not-found page', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.getByTestId('intro')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/intro-pending/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./no-such-page/?intro=1')
  await expect(page.getByTestId('intro')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/intro-pending/)
})
