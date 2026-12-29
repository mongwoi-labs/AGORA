import { expect, test } from '@playwright/test';

test('app shell loads under the configured base path', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('body')).toContainText('AGORA');
});
