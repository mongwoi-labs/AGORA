import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
async function a11y(page: Page) {
  const result = await new AxeBuilder({ page }).include('.team-run').analyze();
  expect(
    result.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      .map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
}
test('manual relay, reload, report, account privacy and separate card results', async ({
  page,
}) => {
  const other: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') other.push(url.origin);
  });
  await page.goto('./');
  await page.getByRole('button', { name: 'Account label for Researcher' }).click();
  await page.getByLabel(/Nickname for Researcher/).fill('Private label');
  await page.getByText('Save label').click();
  await page.getByLabel('Shared brief').fill('Documentary plan');
  const card = page.getByRole('textbox', { name: 'Result', exact: true }).first();
  await card.fill('Existing result');
  const run = page.locator('.team-run');
  await page.locator('.start-team').focus();
  await page.keyboard.press('Enter');
  await run.getByText('Clear selection').click();
  await expect(run.locator('.run-go')).toBeDisabled();
  await run.getByText('Select all').click();
  await run.getByText('Relay', { exact: true }).click();
  await a11y(page);
  await run.locator('.run-go').click();
  await expect(run.locator('.run-steps button').nth(1)).toBeDisabled();
  await expect(run.locator('.run-go')).toBeDisabled();
  await run.getByLabel('Agent result').fill('First source');
  await run.locator('.run-go').click();
  await run.getByLabel('Agent result').fill('Unsent draft');
  await page.reload();
  await expect(page.locator('.usage-summary .usage-ring strong')).toHaveText('1');
  await page.getByLabel('Shared brief').fill('Board changed');
  await page.locator('.start-team').click();
  await expect(run.getByLabel('Agent result')).toHaveValue('Unsent draft');
  await run.locator('summary').click();
  await expect(run.locator('details pre')).toContainText('First source');
  await expect(run.locator('details pre')).toContainText('Documentary plan');
  await expect(run.locator('details pre')).not.toContainText('Board changed');
  await a11y(page);
  const download = async () => {
    const file = page.waitForEvent('download');
    await run.getByText('Export report').click();
    return readFileSync(await (await file).path(), 'utf8');
  };
  expect(await download()).not.toMatch(/Private label|Unsent draft|Existing result/);
  await run.getByLabel('Agent result').fill('Script draft');
  await run.locator('.run-go').click();
  await expect(run.locator('details pre')).toContainText('Script draft');
  await expect(run.locator('details pre')).not.toContainText('First source');
  await run.getByLabel('Agent result').fill('Final cut');
  await run.locator('.run-go').click();
  await expect(run.locator('progress')).toHaveJSProperty('value', 3);
  expect(await download()).toContain('Final cut');
  await page.keyboard.press('Escape');
  await expect(card).toHaveValue('Existing result');
  await expect(page.locator('.usage-summary .usage-ring strong')).toHaveText('3');
  await page.getByLabel('Export board').click();
  const file = page.waitForEvent('download');
  await page.getByText('Save restorable JSON').click();
  expect(readFileSync(await (await file).path(), 'utf8')).not.toMatch(
    /teamRun|Private label|Final cut|First source/,
  );
  expect(other).toEqual([]);
});
test('parallel local failure and retry are isolated and reload needs consent', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', {
      value: {
        availability: async () => 'available',
        create: async () => ({
          prompt: async (text: string) => {
            const n = Number(localStorage.getItem('fixtureCalls') || '0') + 1;
            localStorage.setItem('fixtureCalls', String(n));
            if (n === 1) throw Error('Fixture failure');
            return 'OK ' + text;
          },
          destroy() {},
        }),
      },
    });
  });
  await page.goto('./');
  for (const i of [0, 1]) await page.getByLabel('AI service').nth(i).selectOption('local');
  await page.locator('.start-team').click();
  await page.locator('.run-picker input').nth(2).uncheck();
  await page.locator('.run-go').click();
  await expect(page.locator('.team-run [role=alert]')).toContainText('Could not run');
  await expect(page.locator('.team-run progress')).toHaveJSProperty('value', 1);
  await page.reload();
  await page.locator('.start-team').click();
  await expect(page.getByText('Resume local work')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('fixtureCalls'))).toBe('2');
  await page.getByText('Resume local work').click();
  await expect(page.locator('.team-run progress')).toHaveJSProperty('value', 2);
  expect(await page.evaluate(() => localStorage.getItem('fixtureCalls'))).toBe('3');
  await page.keyboard.press('Escape');
  await expect(page.locator('.usage-summary .usage-mini b')).toHaveText(['50%', '50%']);
});
test('pausing an in-flight local job never logs an event or unlocks the next step', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'LanguageModel', {
      value: {
        availability: async () => 'available',
        create: async () => ({
          prompt: async (_: string, { signal }: { signal: AbortSignal }) =>
            new Promise((_, reject) =>
              signal.addEventListener('abort', () => reject(signal.reason)),
            ),
          destroy() {},
        }),
      },
    });
  });
  await page.goto('./');
  await page.getByLabel('AI service').first().selectOption('local');
  await page.locator('.start-team').click();
  await page.locator('.run-modes button').last().click();
  await page.locator('.run-go').click();
  await page.getByText('Pause local work').click();
  await expect(page.getByText('Resume local work')).toBeVisible();
  await expect(page.locator('.run-steps button').nth(1)).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('.usage-ring strong')).toHaveText('0');
});
test('missing model has a manual recovery path, confirm discard and preserve usage', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByLabel('AI service').first().selectOption('gguf');
  await page.getByLabel('Close dialog').click();
  await page.locator('.start-team').click();
  await page.locator('.run-go').click();
  page.once('dialog', (d) => d.accept());
  await page.getByText('Enter a result manually').click();
  await page.getByLabel('Agent result').fill('My saved result');
  await page.locator('.run-go').click();
  page.once('dialog', (d) => d.dismiss());
  await page.getByText('Discard run').click();
  await expect(page.locator('.team-run progress')).toHaveJSProperty('value', 1);
  page.once('dialog', (d) => d.accept());
  await page.getByText('Discard run').click();
  await expect(page.locator('.run-picker')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.usage-ring strong')).toHaveText('1');
});
