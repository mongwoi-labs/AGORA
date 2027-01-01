import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('landing and enter workspace', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Team dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Tools' }).click();
  await page.getByRole('link', { name: 'Library home' }).click();
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
});

test('command palette opens and navigates', async ({ page }) => {
  await page.goto('./#/home');
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
  await page.getByRole('button', { name: 'Command' }).click();
  await expect(page.getByRole('dialog', { name: 'Command center' })).toBeVisible();
  const commandSearch = page.getByPlaceholder('Search commands, providers, prompts…');
  await commandSearch.fill('Open providers');
  await expect(commandSearch).toHaveValue('Open providers');
  await expect(page.getByRole('dialog', { name: 'Command center' })).toBeVisible();
  await commandSearch.press('Enter');
  await expect(page.getByRole('heading', { name: 'Provider registry' })).toBeVisible();
});

test('create a note and persist after reload', async ({ page }) => {
  await page.goto('./#/notes');
  await page.getByRole('button', { name: 'New note' }).click();
  await page.getByLabel('Title').fill('Field notes');
  await page.getByLabel('Markdown').fill('A local note.');
  await expect(page.getByRole('button', { name: /Field notes/ })).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('agora');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const notes = await new Promise<Array<{ title: string; body: string }>>(
          (resolve, reject) => {
            const tx = db.transaction('notes', 'readonly');
            const request = tx.objectStore('notes').getAll();
            request.onsuccess = () =>
              resolve(request.result as Array<{ title: string; body: string }>);
            request.onerror = () => reject(request.error);
          },
        );
        db.close();
        return notes.find((note) => note.title === 'Field notes')?.body ?? '';
      }),
    )
    .toBe('A local note.');
  await page.reload();
  await page.getByRole('button', { name: /Field notes/ }).click();
  await expect(page.getByLabel('Markdown')).toHaveValue('A local note.');
});

test('rejects unsafe custom provider URLs', async ({ page }) => {
  await page.goto('./#/providers');
  await page.getByLabel('Name').fill('Bad');
  await page.getByLabel('Official https URL').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Save provider' }).click();
  await expect(page.getByText(/Only https URLs are allowed|URL is not valid/)).toBeVisible();
});

test('command palette opens with the keyboard shortcut', async ({ page }) => {
  await page.goto('./#/home');
  await expect(page.getByRole('heading', { name: 'Library home' })).toBeVisible();
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog', { name: 'Command center' })).toBeVisible();
});

test('landing has no serious axe violations', async ({ page }) => {
  await page.goto('./');
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});

test('responsive dashboard is usable at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/home');
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();
});
