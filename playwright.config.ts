import { defineConfig, devices } from '@playwright/test';
import { SITE, pagesEnabled } from './site.config.ts';

const pages = pagesEnabled();
const port = pages ? 4174 : 4175;
const baseURL = pages ? `http://127.0.0.1:${port}${SITE.pagesBase}` : `http://127.0.0.1:${port}/`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROME_PATH },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: pages
      ? `AGORA_PAGES=1 npm run build && AGORA_PAGES=1 npx vite preview --host 127.0.0.1 --port ${port} --strictPort`
      : `npm run build && npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
