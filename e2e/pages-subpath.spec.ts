import { expect, test } from '@playwright/test';

test('app shell loads under the configured base path', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Team dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Tools' }).click();
  await page.getByRole('link', { name: 'Library home' }).click();
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
});

test('hash routes work under the configured base path', async ({ page }) => {
  await page.goto('./#/providers');
  await expect(page.getByRole('heading', { name: 'Provider registry' })).toBeVisible();
});

test('manifest and service worker stay under the configured base path', async ({ page }) => {
  await page.goto('./');
  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBeTruthy();
  const manifestUrl = new URL(manifestHref!, page.url());
  expect(manifestUrl.pathname.startsWith(new URL('./', page.url()).pathname)).toBe(true);
  const manifest = await page.request.get(manifestUrl.toString());
  expect(manifest.ok()).toBe(true);
  const body = await manifest.json();
  expect(body.name).toBe('AGORA');
  expect(body.start_url).toBe('./');
  await page.goto('./#/home');
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.ready;
    return Boolean(registration.active);
  });
});

test('workspace remains usable offline after the first visit', async ({ page, context }) => {
  await page.goto('./#/home');
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).active));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
  await page.goto('./#/notes');
  await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
});
