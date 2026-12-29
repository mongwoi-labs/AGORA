import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('landing and enter workspace', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /Beyond Intelligence/i })).toBeVisible();
  await page.getByRole('button', { name: 'Enter without registration' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('command palette opens and navigates', async ({ page }) => {
  await page.goto('./#/home');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog', { name: 'Command center' })).toBeVisible();
  await page.getByPlaceholder('Search commands, providers, prompts…').fill('providers');
  await page.getByRole('option', { name: /Open providers/i }).click();
  await expect(page.getByRole('heading', { name: 'Provider registry' })).toBeVisible();
});

test('create a note and persist after reload', async ({ page }) => {
  await page.goto('./#/notes');
  await page.getByRole('button', { name: 'New note' }).click();
  await page.getByLabel('Title').fill('Field notes');
  await page.getByLabel('Markdown').fill('A local note.');
  await page.reload();
  await expect(page.getByRole('button', { name: /Field notes/ })).toBeVisible();
});

test('rejects unsafe custom provider URLs', async ({ page }) => {
  await page.goto('./#/providers');
  await page.getByLabel('Name').fill('Bad');
  await page.getByLabel('Official https URL').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Save provider' }).click();
  await expect(page.getByText(/Only https URLs are allowed|URL is not valid/)).toBeVisible();
});

test('landing has no serious axe violations', async ({ page }) => {
  await page.goto('./');
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});

test('responsive dashboard is usable at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/home');
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();
});
