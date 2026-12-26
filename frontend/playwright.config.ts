import { defineConfig } from '@playwright/test'
import { loadEnv } from 'vite'

const { WEB_PORT = '3000' } = loadEnv('', '..', '')

export default defineConfig({
  testDir: './e2e',
  outputDir: './node_modules/.tmp/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    // A browser that is already on the computer, so nothing has to be downloaded.
    channel: process.platform === 'win32' ? 'msedge' : 'chrome',
    locale: 'en-GB',
    // Without movement every page looks the same each time, and no computer has to draw 3D. garage.spec.ts tests the 3D.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
})
