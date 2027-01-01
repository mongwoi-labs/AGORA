import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';

test('team dashboard shows only deliberately logged external activity and protects private labels', async ({
  page,
}) => {
  await page.goto('./');
  const card = page.locator('.station').first();
  await expect(page.getByRole('heading', { name: 'Team dashboard' })).toBeVisible();
  await expect(page.getByText(/head.to.head|compare answers/i)).toHaveCount(0);
  await card.getByRole('button', { name: 'Account label for Researcher' }).click();
  await page.getByLabel(/Nickname for Researcher/).fill('Office 1');
  await page.getByText('Save label').click();
  await page.getByLabel('AI service').nth(1).selectOption('muse-web');
  await card.getByRole('textbox', { name: 'Result', exact: true }).fill('Notes are not a run');
  await expect(page.locator('.usage-ring strong')).toHaveText('0');
  for (const role of ['Researcher', 'Builder', 'Researcher', 'Researcher']) {
    await page.getByRole('button', { name: 'Log run for ' + role, exact: true }).click();
  }
  await expect(page.locator('.usage-summary .usage-mini b')).toHaveText(['75%', '25%']);
  await page.reload();
  await page.locator('.usage-summary').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('4 completed runs');
  await expect(dialog).toContainText('0 automatic · 4 logged manually');
  await page.getByLabel('Group usage by').selectOption('Service');
  await expect(dialog.locator('.usage-list strong')).toHaveText(['4 · 100%']);
  await page.getByLabel('Group usage by').selectOption('Account');
  await expect(dialog.locator('.usage-list')).toContainText('Office 1');
  await page.getByLabel('Usage period').selectOption('30');
  await expect(dialog.locator('.usage-history li')).toHaveCount(30);
  await page.getByLabel('Undo run for Researcher').first().click();
  await expect(dialog).toContainText('3 completed runs');
  await page.getByLabel('Close dialog').click();
  await page.getByLabel('Export board').click();
  const file = page.waitForEvent('download');
  await page.getByText('Save restorable JSON').click();
  const json = readFileSync(await (await file).path(), 'utf8');
  expect(json).not.toContain('Office 1');
  expect(json).not.toContain('"activity"');
  await page.getByLabel('Close dialog').click();
  await page.locator('.usage-summary').click();
  page.once('dialog', (d) => d.accept());
  await page.getByText('Clear project usage').click();
  await expect(dialog).toContainText('No runs in this period');
  await page.getByLabel('Close dialog').click();
  await expect(card.getByRole('textbox', { name: 'Result', exact: true })).toHaveValue(
    'Notes are not a run',
  );
});
test('keyboard-accessible usage details fit narrow viewports and pass serious axe checks', async ({
  page,
}) => {
  await page.goto('./');
  await page.locator('.log-run').first().click();
  await page.locator('.usage-summary').focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 840 });
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  const axe = await new AxeBuilder({ page }).include('.usage-details').analyze();
  expect(
    axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact ?? '')).map((v) => v.id),
  ).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('.usage-summary')).toBeFocused();
});
