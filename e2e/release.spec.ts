import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('launch quick note, search body and reopen the matching record', async ({ page }) => {
  await page.goto('./#/home');
  await page.getByRole('button', { name: 'New note' }).click();
  await page.getByLabel('Title', { exact: true }).fill('First field journal');
  await page.getByLabel('Markdown').fill('Unique lighthouse signal');
  await page.getByRole('button', { name: 'New note' }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled note');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByPlaceholder('Search local', { exact: false }).fill('lighthouse');
  await page.getByRole('dialog').getByText('First field journal').click();
  await expect(page.getByLabel('Markdown')).toHaveValue('Unique lighthouse signal');
});
test('import Markdown, expand a variable, then find it in the active workspace', async ({
  page,
}) => {
  await page.goto('./#/prompts');
  await page.getByLabel('Import Markdown').setInputFiles({
    name: 'Field.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('Describe {{topic}}'),
  });
  await page.getByRole('textbox', { name: '{{topic}}', exact: true }).fill('Saturn');
  await expect(page.locator('.markdown')).toContainText('Describe Saturn');
  await page.goto('./#/workspaces');
  await page.getByRole('button', { name: 'Open', exact: true }).first().click();
  await page.getByText('Prompt · Field.md').click();
  await expect(page.getByRole('textbox', { name: 'Body', exact: true })).toHaveValue(
    'Describe {{topic}}',
  );
});
test('manual comparison survives reload and exports user responses', async ({ page }) => {
  await page.goto('./#/compare');
  await page.getByLabel('Imported response').first().fill('Observed manually');
  await page.getByLabel('Citation review').fill('Inspect primary source');
  await expect(page.getByRole('button', { name: 'Untitled comparison' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Imported response').first()).toHaveValue('Observed manually');
  const pending = page.waitForEvent('download');
  await page.getByText('Export JSON').click();
  const stream = await (await pending).createReadStream();
  let content = '';
  for await (const chunk of stream) content += chunk.toString();
  expect(JSON.parse(content).panels[0].importedResponse).toBe('Observed manually');
});
test('Dots shortcut is local and requires explicit departure', async ({ page }) => {
  await page.goto('./#/agents');
  await page.getByText('Start a Dots profile').click();
  await page.getByRole('button', { name: 'Save agent' }).click();
  await page.getByRole('button', { name: 'Open link' }).click();
  await expect(page.getByRole('dialog')).toContainText('https://chatgpt.com/dots/start');
  await page.getByText('Stay in AGORA').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('reduced motion has a keyboard provider list', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/home');
  const provider = page
    .getByRole('group', { name: 'Provider constellation' })
    .getByRole('button', { name: /^ChatGPT assistant$/i });
  await provider.focus();
  await provider.press('Enter');
  await expect(page.getByRole('button', { name: 'Open site' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
});
test('dashboard accessibility', async ({ page }) => {
  await page.goto('./#/home');
  await page.waitForSelector('.dashboard');
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      .map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
