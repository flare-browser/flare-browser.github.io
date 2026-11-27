import { defineConfig, devices } from '@playwright/test'
const prefix = process.env.FLARE_BASE_PATH || '/'
const production = process.env.FLARE_TEST_PRODUCTION === '1'
const port = production ? 4173 : 5173
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  timeout: 30000,
  expect: { timeout: 7000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${port}${prefix}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command: production
      ? 'node scripts/serve-production.mjs'
      : 'npm run dev -- --host 127.0.0.1 --port 5173',
    url: `http://127.0.0.1:${port}${prefix}`,
    reuseExistingServer: !process.env.CI,
  },
})
