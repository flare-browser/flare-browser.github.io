import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch()
await mkdir('artifacts/screenshots', { recursive: true })
for (const [name, width, height] of [
  ['desktop', 1440, 1000],
  ['mobile', 390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:4173/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `artifacts/screenshots/${name}-hero.png` })
  await page.locator('.native-gallery').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `artifacts/screenshots/${name}-native.png` })
  await page.locator('#features').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `artifacts/screenshots/${name}-features.png` })
  await page.goto('http://127.0.0.1:4173/developers/')
  await page.screenshot({ path: `artifacts/screenshots/${name}-developers.png` })
  await page.close()
}
await browser.close()
