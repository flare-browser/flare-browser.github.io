import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
const release = readFileSync('public/downloads/release.json', 'utf8')
export default defineConfig({
  base: process.env.FLARE_BASE_PATH || '/',
  plugins: [react()],
  define: { __RELEASE__: release },
})
