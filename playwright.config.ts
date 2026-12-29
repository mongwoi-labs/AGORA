import { defineConfig, devices } from '@playwright/test';

const pages = process.env.AGORA_PAGES === '1';
const baseURL = pages ? 'http://127.0.0.1:4173/agora/' : 'http://127.0.0.1:4173/';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: pages
      ? 'AGORA_PAGES=1 npm run build && AGORA_PAGES=1 npx vite preview --host 127.0.0.1 --port 4173 --base /agora/'
      : 'npm run build && npx vite preview --host 127.0.0.1 --port 4173',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
