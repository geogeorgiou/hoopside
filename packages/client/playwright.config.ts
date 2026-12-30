import { defineConfig, devices } from '@playwright/test'

const CLIENT = 'http://localhost:4173'

export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: CLIENT,
    trace: 'on-first-retry',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  /**
   * Not `pnpm start`: a key in .env must not turn tests into model calls. The
   * saved league keeps them off ESPN, and on scores that never change.
   */
  webServer: {
    command: 'pnpm build && node .output/server/index.mjs',
    url: CLIENT,
    env: {
      PORT: '4173',
      GOOGLE_API_KEY: '',
      GEMINI_API_KEY: '',
      LEAGUE_SOURCE: 'saved',
      COPILOTKIT_TELEMETRY_DISABLED: 'true',
    },
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
