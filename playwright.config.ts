import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['github']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Optional: reuse a locally installed Chrome instead of downloading one.
        ...(process.env.PW_CHROME_PATH
          ? { launchOptions: { executablePath: process.env.PW_CHROME_PATH } }
          : {}),
      },
    },
  ],
  webServer: {
    // Production build in CI (closer to real behaviour), dev server locally.
    command: process.env.CI ? `npm run build && npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/search`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
