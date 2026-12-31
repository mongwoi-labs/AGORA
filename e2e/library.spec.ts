import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('find and personalize a prompt offline, preserve the brief and send to an agent', async ({
  page,
  context,
}) => {
  await page.goto('./');
  const brief = page.getByLabel('Shared brief');
  await brief.fill('Keep this context');
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).active));
  await page.reload();
  await context.setOffline(true);
  const open = page.getByRole('button', { name: 'Prompt library' });
  await open.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('51 prompts')).toBeVisible();
  await dialog.getByLabel('Filter by topic').selectOption({ label: 'YouTube & video' });
  await expect(dialog.getByText('3 prompts')).toBeVisible();
  await dialog.getByLabel('Search prompts or topics').fill('documentary');
  await dialog.getByLabel('Favorite Write a documentary script').click();
  await dialog.getByText('Write a documentary script', { exact: true }).click();
  await dialog.getByLabel('Minutes').fill('12');
  await dialog.getByLabel('Subject').fill('The origin of paper money $1');
  await expect(dialog.locator('details')).toContainText(
    '12-minute YouTube documentary about The origin of paper money $1',
  );
  await dialog.getByText('Add to board').click();
  await expect(brief).toHaveValue(/^Keep this context\n\nWrite a 12-minute/);
  await page.reload();
  await open.click();
  await dialog.getByText('Favorites', { exact: true }).click();
  await expect(dialog.getByText('1 prompt')).toBeVisible();
  await dialog.getByText('Write a documentary script', { exact: true }).click();
  await dialog.getByLabel('Add prompt to').selectOption({ index: 2 });
  await dialog.getByText('Add to board').click();
  await expect(page.getByRole('textbox', { name: 'Assignment', exact: true })).toHaveValue(
    /first draft\.\n\nWrite a/,
  );
  await expect(brief).toHaveValue(/^Keep this context/);
});
test('catalog is accessible, fits phone and desktop widths and saves into Prompt studio', async ({
  page,
}) => {
  await page.goto('./#/prompts');
  await page.getByRole('button', { name: 'Prompt library' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('51 prompts')).toBeVisible();
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 820 });
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  const results = await new AxeBuilder({ page }).include('.catalog').analyze();
  expect(
    results.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      .map((v) => v.id),
  ).toEqual([]);
  await dialog.getByText('Diagnose a slow computer', { exact: true }).click();
  await dialog.getByLabel('Symptoms').fill('very slow startup');
  await dialog.getByText('Save to studio').click();
  await expect(page.getByRole('button', { name: 'Diagnose a slow computer' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Diagnose a slow computer' })).toBeVisible();
});
