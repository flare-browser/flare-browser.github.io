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
test('header navigation, mobile menu and developer route work under the deployment prefix', async ({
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
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Developers', exact: true })
    .click()
  await expect(page).toHaveURL(new RegExp(`${prefix}developers/`))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your page, at any width.')
  await page.getByRole('link', { name: 'Flare home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'The browser nobody can take away.',
  )
})
test('developer fixture changes width and console reads its live DOM', async ({ page }) => {
  await page.goto('developers/')
  await page.getByRole('button', { name: 'Phone viewport 390 pixels', exact: true }).click()
  await expect(page.locator('iframe')).toHaveCSS('width', '390px')
  await page.getByLabel('Read the sample page').selectOption('window.innerWidth')
  await page.getByRole('button', { name: 'Run expression' }).click()
  await expect(page.locator('output')).toHaveText('390')
  await page.getByLabel('Custom viewport width').fill('100')
  await page.getByRole('button', { name: 'Apply', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Enter a whole number between 320 and 1440.')
  await page.getByLabel('Custom viewport width').fill('640')
  await page.getByRole('button', { name: 'Apply', exact: true }).click()
  await expect(page.locator('iframe')).toHaveCSS('width', '640px')
  await page.frameLocator('iframe').getByRole('button', { name: 'Save this thought' }).click()
  await expect(page.getByRole('tab')).toHaveCount(0)
  await page.getByRole('button', { name: 'Rendered source', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Rendered source', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.sample-source pre')).toContainText('Saved to your notebook')
})
test('recording is playable and complete under the project base path', async ({ page }) => {
  await page.goto('features/')
  await expect(page.locator('#film video source')).toHaveAttribute(
    'src',
    `${prefix}media/Flare-film.mp4`,
  )
  await expect(page.locator('#film video')).toHaveAttribute(
    'poster',
    `${prefix}media/Flare-poster.webp`,
  )
  const metadata = await page.locator('#film video').evaluate(async (element) => {
    const v = element as HTMLVideoElement
    v.load()
    if (v.readyState < 1)
      await new Promise<void>((resolve, reject) => {
        v.onloadedmetadata = () => resolve()
        v.onerror = () => reject(Error(v.error?.message))
      })
    return { duration: v.duration, width: v.videoWidth, height: v.videoHeight }
  })
  expect(metadata.duration).toBeGreaterThan(35)
  expect(metadata.duration).toBeLessThan(37)
  expect(metadata.width).toBe(1920)
  expect(metadata.height).toBe(1350)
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
  await page.goto('features/')
  await page.locator('#list').waitFor()
  const features = (await page.locator('body').innerText()).toLowerCase()
  await page.goto('./')
  const text = (await page.locator('body').innerText()).toLowerCase() + features
  for (const bad of [
    'chromium cef',
    'mv3',
    'chrome web store',
    'seamless',
    'power users',
    'everything you need',
    'sub-millisecond',
    '46%',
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
  expect(ids).toEqual(['hero', 'yours', 'owed', 'get'])
})
test('the features page indexes every feature, then shows the captures, import and questions', async ({
  page,
}) => {
  await page.goto('features/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Everything in the box.')
  const ids = await page.locator('main > section[id]').evaluateAll((els) => els.map((e) => e.id))
  expect(ids).toEqual(['list', 'styles', 'film', 'atlas', 'move', 'faq', 'get'])
  expect(await page.locator('#list .index-entry').count()).toBeGreaterThanOrEqual(20)
  await expect(page.locator('#list .index-n').first()).toHaveText('01')
  await expect(page.locator('.site-header a[aria-current="page"]')).toHaveText('Features')
})
test('the IOU lists what the preview still owes and where to check it', async ({ page }) => {
  await page.goto('./')
  const iou = page.locator('#owed .iou')
  expect(await iou.locator('.receipt-row').count()).toBeGreaterThanOrEqual(6)
  for (const label of ['Apple notarization', 'Sync between your Macs', 'Passkeys'])
    await expect(iou).toContainText(label)
  await expect(iou.locator('.receipt-total dt')).toHaveText('Due')
  await expect(iou.locator('.receipt-total a')).toHaveAttribute('href', /ROADMAP\.md$/)
  for (const link of await iou.locator('dd a').all())
    await expect(link).toHaveAttribute('href', /github\.com\/flare-browser\/flare/)
})
test('receipt lists six owned facts and owes nothing', async ({ page }) => {
  await page.goto('./')
  const receipt = page.locator('#yours .receipt')
  await expect(receipt.locator('dt')).toHaveCount(7)
  await expect(receipt.locator('dd').last()).toHaveText('nothing')
  await expect(receipt).toContainText('Search suggestions')
})
test('import sources are named in text, and only browsers Flare can read', async ({ page }) => {
  await page.goto('features/')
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
  await page.goto('features/')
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
test('every figure has dimensions and only the hero loads eagerly', async ({ page }) => {
  await page.goto('features/')
  await page.locator('#styles figure').waitFor()
  const imgs = await page.locator('main figure:not(.hero-figure) img').evaluateAll((els) =>
    els.map((e) => ({
      w: Number(e.getAttribute('width')),
      h: Number(e.getAttribute('height')),
      lazy: e.getAttribute('loading'),
    })),
  )
  expect(imgs.length).toBeGreaterThanOrEqual(2)
  for (const img of imgs) expect(img.w * img.h).toBeGreaterThan(0)
  for (const img of imgs) expect(img.lazy).toBe('lazy')
})

test('developer page labels the sample, keeps one note and claims only real tools', async ({
  page,
}) => {
  await page.goto('developers/')
  await expect(page.getByText('Website sample', { exact: true })).toBeVisible()
  await expect(page.locator('.ink-note')).toHaveCount(1)
  const text = (await page.locator('main').innerText()).toLowerCase()
  // Flare runs on Chromium: its inspector is Chromium DevTools, never Safari's, and it isn't built with WebKit.
  for (const bad of ['safari web inspector', 'webkit', 'build.sh', 'port badge'])
    expect(text).not.toContain(bad)
  await expect(page.locator('main')).toContainText('Chromium DevTools')
})
test('below-fold frames start hidden and reveal on scroll (scroll-driven)', async ({ page }) => {
  await page.goto('features/')
  const frame = page.locator('#film .film-frame')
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
  await page.goto('features/')
  await expect(page.locator('html')).toHaveClass(/js-reveal/)
  const frame = page.locator('#film .film-frame')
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

test('developer page fits phone widths without sideways scroll', async ({ page }) => {
  await page.goto('developers/')
  await page.locator('.workbench').waitFor()
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 })
    const rights = await page.evaluate(() =>
      ['#build .c-body', '#workbench .c-full', '.viewport-presets', '.workbench'].map((sel) =>
        Math.round(document.querySelector(sel)!.getBoundingClientRect().right),
      ),
    )
    for (const right of rights) expect(right).toBeLessThanOrEqual(width)
  }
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

test('every section after the hero follows one pattern: header row then 12-column grid', async ({
  page,
}) => {
  await page.goto('./')
  for (const section of await page.locator('main > section[id]:not(#hero)').all()) {
    await expect(section.locator(':scope > .wrap > .row, :scope > .row').first()).toBeVisible()
    // The closing download band is centred on purpose; every other section uses the grid.
    if ((await section.getAttribute('id')) !== 'get')
      await expect(section.locator('.grid').first()).toBeAttached()
  }
  const columns = await page
    .locator('#yours .grid')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  expect(columns).toBe(12)
})
test('every product frame carries four corner ticks', async ({ page }) => {
  for (const path of ['./', 'features/']) {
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
test('the Try it chapters drive the playground and say how to do it by hand', async ({ page }) => {
  await page.goto('./')
  const chapters = page.locator('#try .chapter')
  await expect(chapters).toHaveCount(4)
  await chapters.filter({ hasText: 'Split' }).click()
  await expect(chapters.filter({ hasText: 'Split' })).toHaveAttribute('aria-pressed', 'true')
  await expect(panes(page)).toHaveCount(4)
  await expect(page.locator('.hero-figure figcaption')).toContainText('drag a tab')
  await chapters.filter({ hasText: 'Peek' }).click()
  await expect(pg(page).getByRole('dialog', { name: 'Peek: Field Notes' })).toBeVisible()
  await page.keyboard.press('Escape')
  await chapters.filter({ hasText: 'Spaces' }).click()
  await expect(pg(page).getByRole('button', { name: 'Launch space' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await chapters.filter({ hasText: 'Boost' }).click()
  await expect(pg(page).getByRole('button', { name: 'Boost' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.hero-figure figcaption')).toContainText('Site Styles')
})
test('palette has no orange, including the developer sample', async ({ page }) => {
  await page.goto('./')
  const css = await page.evaluate(() =>
    [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join(' '),
  )
  const oranges = ['#e0532a', '#f2a65a', '#e9a86a', '#b35432', '#e8c7a5']
  for (const orange of [...oranges, 'rgb(224, 83, 42)', 'rgb(233, 168, 106)'])
    expect(css.toLowerCase()).not.toContain(orange)
  await page.goto('developers/')
  const sample = (await page.locator('iframe').getAttribute('srcdoc'))?.toLowerCase() ?? ''
  for (const orange of oranges) expect(sample).not.toContain(orange)
})
test('chapter text meets AA contrast on the hero band', async ({ page }) => {
  await page.goto('./')
  const ratio = await page
    .locator('#try .chapter[aria-pressed="false"] .chapter-line')
    .first()
    .evaluate((el) => {
      const rgb = (c: string) =>
        c
          .match(/[\d.]+/g)!
          .slice(0, 4)
          .map(Number)
      const lum = (c: number[]) => {
        const [r, g, b] = c.slice(0, 3).map((v) => {
          v /= 255
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const band = rgb(getComputedStyle(el.closest('.hero')!).backgroundColor)
      const [r, g, b, a = 1] = rgb(getComputedStyle(el).color)
      // Blend the translucent text colour over the band before measuring.
      const fg = lum([r, g, b].map((v, i) => v * a + band[i] * (1 - a)))
      const bg = lum(band)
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
test('the Boost slider compares before and after', async ({ page }) => {
  await page.goto('features/')
  const slider = page.getByRole('slider', { name: /compare Wikipedia/ })
  await slider.fill('20')
  await expect(page.locator('#styles .compare')).toHaveAttribute('style', /--x: 20%/)
})
test('import demo turns each browser into a Space you can swipe to', async ({ page }) => {
  await page.goto('features/')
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
  await page.goto('features/')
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
  const command = dialog.locator('.install-line code')
  await expect(command).toHaveText(/^curl -fsSL http\S+\/install\.sh \| sh$/)
  await expect(command).toContainText(`${prefix}install.sh`)
  await dialog.getByRole('button', { name: 'Copy' }).click()
  await expect(dialog.getByRole('button', { name: 'Copied' })).toBeVisible()
  await expect(dialog.locator('.first-open')).toContainText('Open Anyway')
  await expect(dialog.getByRole('link', { name: 'Open Privacy & Security' })).toHaveAttribute(
    'href',
    'x-apple.systempreferences:com.apple.preference.security',
  )
  const script = await (await request.get(`${prefix}install.sh`)).text()
  expect(script.startsWith('#!/bin/sh')).toBe(true)
  expect(script).toContain('downloads/release.json')
  expect(script).toContain('shasum -a 256')
})
test('the shortcuts page finds a shortcut you press, and filters by search', async ({ page }) => {
  await page.goto('shortcuts/')
  await expect(page.getByRole('heading', { name: 'Keep your hands on the keys.' })).toBeVisible()
  await page.keyboard.press('Shift+Meta+KeyJ')
  await expect(page.locator('.shortcut-readout')).toContainText('Downloads')
  await expect(page.locator('.shortcut.is-hit')).toContainText('Downloads')
  await page.keyboard.press('Control+Digit4')
  await expect(page.locator('.shortcut-readout')).toContainText('Switch to Space 1 to 9')
  await page.getByRole('searchbox', { name: 'Search shortcuts' }).fill('downloads')
  await expect(page.locator('.shortcut-group')).toHaveCount(1)
  await page.getByRole('searchbox', { name: 'Search shortcuts' }).fill('zzz')
  await expect(page.locator('.shortcut-empty')).toBeVisible()
})
test('the what’s new page lists releases and what is still to come', async ({ page }) => {
  await page.goto('changes/')
  await expect(page.locator('.release').first()).toContainText(version)
  await expect(page.locator('.next-up dt')).toHaveCount(7)
  await page.getByRole('button', { name: `Download ${version}` }).click()
  await expect(page.getByRole('dialog', { name: 'Flare download' })).toBeVisible()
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
test('each built page has its own title, address and link-preview image', async ({ request }) => {
  test.skip(!process.env.FLARE_TEST_PRODUCTION, 'Per-page HTML only exists in the build')
  for (const [slug, title] of [
    ['', 'Flare · The browser nobody can take away.'],
    ['features/', 'Everything in Flare'],
    ['developers/', 'Flare for developers'],
    ['shortcuts/', 'Flare keyboard shortcuts'],
    ['changes/', 'What’s new in Flare'],
  ]) {
    const html = await (await request.get(slug || './')).text()
    expect(html).toContain(`<title>${title}</title>`)
    expect(html).toContain(`media/social-${slug.replace('/', '') || 'home'}.png`)
    expect(html).toContain(`<link rel="canonical" href="https://flare-browser.github.io/${slug}"`)
    expect(html.includes('photos/arc.webp" as="image"')).toBe(slug === '')
  }
  for (const name of ['home', 'features', 'developers', 'shortcuts', 'changes'])
    expect((await request.get(`media/social-${name}.png`)).ok()).toBe(true)
  const sitemap = await (await request.get('sitemap.xml')).text()
  for (const slug of ['features/', 'developers/', 'shortcuts/', 'changes/'])
    expect(sitemap).toContain(slug)
})
test('an odd answer from GitHub hides the numbers and keeps the page', async ({ page }) => {
  await page.unroute('https://api.github.com/**')
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({ json: { message: 'x' } }),
  )
  await page.goto('./')
  await expect(page.locator('#get .get-stats li')).toHaveCount(4)
  await expect(page.locator('main > section')).toHaveCount(4)
})
test('the atlas opens any real capture and wanders between them', async ({ page }) => {
  await page.goto('features/')
  const atlas = page.locator('#atlas')
  await expect(atlas.getByRole('listitem')).toHaveCount(6)
  await atlas.getByRole('button', { name: /One box for everything/ }).click()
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
    'brew install --cask flare-browser/flare/flare',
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
test('no opening with reduced motion, for automated browsers, or on other pages', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.getByTestId('intro')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/intro-pending/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./shortcuts/?intro=1')
  await expect(page.getByTestId('intro')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/intro-pending/)
})
