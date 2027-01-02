import { test, expect } from '@playwright/test';
test('keep assignments across all views and reload, hand off and duplicate', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Shared brief').fill('Write a guide');
  await expect(page.locator('.station')).toHaveCount(3);
  await expect(page.locator('.launch').first()).toHaveAttribute('href', 'https://muse.ai/');
  await page.getByRole('textbox', { name: 'Result', exact: true }).first().fill('Draft A');
  await page.getByText('Hand off').click();
  await page.getByRole('dialog').getByText('Builder').click();
  await expect(page.getByLabel('Assignment')).toHaveValue(/Draft A/);
  await page.getByLabel('Task status').selectOption('Done');
  await page.getByText('Pipeline', { exact: true }).click();
  await expect(page.locator('.lanes section').last()).toContainText('Builder');
  await page.reload();
  await expect(page.locator('.lanes section').last()).toContainText('Builder');
  await page.getByRole('button', { name: 'Grid', exact: true }).click();
  await page.getByLabel('Options for Researcher').click();
  await page.getByText('Duplicate agent').click();
  await expect(page.locator('.station')).toHaveCount(4);
  await expect(page.getByLabel('Shared brief')).toHaveValue('Write a guide');
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});
test('browser model adapter uses distinct sessions and delivers each result to its own card', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let count = 0;
    Object.defineProperty(window, 'LanguageModel', {
      value: {
        availability: async () => 'available',
        create: async () => {
          const id = ++count;
          return { prompt: async (text: string) => 'fixture ' + id + ' ' + text, destroy() {} };
        },
      },
    });
  });
  await page.goto('./');
  for (const i of [0, 1]) await page.getByLabel('AI service').nth(i).selectOption('local');
  await page.getByText('Run local (2)').click();
  await expect(page.getByRole('textbox', { name: 'Result', exact: true }).first()).toHaveValue(
    /fixture 1 Role: Researcher/,
  );
  await expect(page.getByRole('textbox', { name: 'Result', exact: true }).nth(1)).toHaveValue(
    /fixture 2 Role: Builder/,
  );
});
test('create a project and review only the chosen outputs', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Shared brief').fill('Original');
  await page.getByRole('button', { name: 'New project' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Project name').fill('New film');
  await dialog.getByRole('button', { name: /Create a video/ }).click();
  await dialog.getByLabel('Shared brief').fill('History of cloth');
  await dialog.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByLabel('Agent role').first()).toHaveValue('Story producer');
  for (const [i, v] of ['Keep this', 'Ignore this'].entries())
    await page.getByRole('textbox', { name: 'Result', exact: true }).nth(i).fill(v);
  await page.getByText('Review (2)').click();
  await dialog.getByRole('checkbox').nth(1).uncheck();
  await dialog.getByText('Challenge', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Create review card' }).click();
  await expect(page.getByLabel('Assignment')).toHaveValue(/Keep this/);
  await expect(page.getByLabel('Assignment')).not.toHaveValue(/Ignore this/);
  await page.getByLabel('Workspace', { exact: true }).selectOption({ label: 'Home' });
  await expect(page.getByLabel('Shared brief')).toHaveValue('Original');
});
test('export, validate and restore a JSON board to a new workspace', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Shared brief').fill('Preserve this');
  await page.getByLabel('Export board').click();
  const download = page.waitForEvent('download');
  await page.getByText('Save restorable JSON').click();
  const path = await (await download).path();
  await page.keyboard.press('Escape');
  await page.getByLabel('Shared brief').fill('Second version');
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByText('Restore a board from a JSON backup').click();
  await page.getByLabel('Import board').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  });
  await expect(page.getByRole('alert')).toContainText('valid');
  await page.getByLabel('Import board').setInputFiles(path);
  await page.getByLabel('Project name').fill('Imported');
  await page.getByText('Restore as new project').click();
  await expect(page.getByLabel('Shared brief')).toHaveValue('Preserve this');
  await page.getByLabel('Workspace', { exact: true }).selectOption({ label: 'Home' });
  await expect(page.getByLabel('Shared brief')).toHaveValue('Second version');
});
test('reject non-model input and do not fetch runtime on first paint', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.goto('./');
  await page.getByRole('button', { name: 'Local AI', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'bad.gguf',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(4096),
  });
  await expect(page.getByRole('alert')).toContainText('GGUF');
  expect(urls.filter((s) => s.endsWith('.wasm'))).toHaveLength(0);
});
test('a stale tab cannot silently replace an updated board', async ({ page, context }) => {
  await page.goto('./');
  await page.getByLabel('Shared brief').fill('Base');
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.getByLabel('Shared brief')).toHaveValue('Base');
  await page.getByLabel('Shared brief').fill('Original tab change');
  await expect(other.getByRole('alert')).toContainText('Another tab');
  await other.getByLabel('Shared brief').fill('Stale tab change');
  await page.reload();
  await expect(page.getByLabel('Shared brief')).toHaveValue('Original tab change');
  await other.close();
});
test('split view compares selected assignments, swaps them and remembers the divider', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Split', exact: true }).click();
  await expect(page.locator('.station')).toHaveCount(2);
  await page.getByLabel('Second agent').selectOption('2');
  await page.getByRole('button', { name: 'Swap agents' }).click();
  await expect(page.getByLabel('Agent role').first()).toHaveValue('Reviewer');
  await page.setViewportSize({ width: 1280, height: 820 });
  const divider = page.getByRole('separator', { name: 'Resize agent panels' });
  await divider.press('ArrowLeft');
  await page.reload();
  await expect(divider).toHaveAttribute('aria-valuenow', '48');
  await expect(page.getByLabel('Agent role').first()).toHaveValue('Reviewer');
  await page.getByRole('button', { name: 'Team map' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Builder/ })
    .click();
  await expect(page.getByLabel('Agent role')).toHaveValue('Builder');
});
test('move a role using the keyboard and find platform instructions', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Options for Builder').click();
  await page.getByText('Move earlier').press('Enter');
  await expect(page.getByLabel('Agent role').first()).toHaveValue('Builder');
  await page.reload();
  await expect(page.getByLabel('Agent role').first()).toHaveValue('Builder');
  await page.getByRole('button', { name: 'Install AGORA' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('link', { name: /Download AGORA 2.6/ })).toHaveAttribute(
    'href',
    'https://github.com/mongwoi-labs/AGORA/releases/tag/v2.6.0',
  );
  await expect(
    dialog.getByRole('link', { name: 'Mongwoi Labs installation guide' }),
  ).toHaveAttribute('href', 'https://mongwoilabs.me/products/agora/#install');
});

test('grid offers all AI sites, remembers card size and allows twelve assignments', async ({
  page,
}, info) => {
  await page.goto('./');
  const size = page.getByLabel('Grid card size');
  await expect(size).toHaveValue('auto');
  const service = page.getByLabel('AI service').first();
  await expect(service.locator('optgroup option')).toHaveCount(31);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('grid.png'), fullPage: true });
  await service.selectOption('codex');
  await expect(page.locator('.launch').first()).toHaveAttribute(
    'href',
    'https://chatgpt.com/codex',
  );
  await size.selectOption('dense');
  const add = page.getByRole('button', { name: 'Add agent', exact: true });
  for (let i = 3; i < 12; i++) await add.click();
  await expect(add).toBeDisabled();
  await page.reload();
  await expect(page.locator('.station')).toHaveCount(12);
  await expect(page.locator('.team-map .agent-node')).toHaveCount(12);
  await expect(size).toHaveValue('dense');
  await expect(service).toHaveValue('codex');
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});

test('team map reflects assignments and stays still with reduced motion', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const map = page.getByRole('button', { name: 'Team map' });
  await expect(map.locator('.agent-node')).toHaveCount(3);
  await expect(map.locator('.map-logo')).toHaveCSS('animation-name', 'none');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 740, 768, 971, 1024, 1440]) {
    await page.setViewportSize({ width, height: 940 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const title = await page.locator('h1').first().boundingBox();
    const mapBox = await map.boundingBox();
    expect(title!.x + title!.width).toBeLessThanOrEqual(mapBox!.x + 1);
    if ([390, 768, 1440].includes(width))
      await page.screenshot({
        path: info.outputPath('workspace-' + width + '.png'),
        fullPage: true,
      });
  }
  await page.getByLabel('Task status').first().selectOption('Done');
  await expect(map.locator('.agent-node[data-stage="Done"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add agent', exact: true }).click();
  await expect(map.locator('.agent-node')).toHaveCount(4);
  await map.click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('light theme and map animation preferences survive a return to the board', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const map = page.getByRole('button', { name: 'Team map' });
  await expect(map.locator('.map-logo')).toHaveCSS('animation-name', 'receive-brief');
  await page.goto('./#/settings');
  await page.getByRole('combobox', { name: /Theme/i }).selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const animate = page.getByRole('checkbox', { name: 'Animate the team map' });
  // Settings are reflected after the IndexedDB write completes.
  await expect(animate).toBeChecked();
  await animate.click();
  await expect(animate).not.toBeChecked();
  await page.reload();
  await expect(animate).not.toBeChecked();
  await page.goto('./#/');
  await expect(map.locator('.map-logo')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.station').first()).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f3f6f4');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('daylight.png'), fullPage: true });
});

test('workspace tools remain usable on narrow and wide layouts', async ({ page }, info) => {
  for (const [route, heading] of [
    ['home', 'Library home'],
    ['providers', 'Provider registry'],
    ['notes', 'Notes'],
    ['agents', 'Agent studio'],
    ['prompts', 'Prompt studio'],
    ['profiles', 'Account profiles'],
    ['workspaces', 'Workspaces'],
    ['settings', 'Settings'],
  ] as const) {
    await page.goto('./#/' + route);
    await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    if (['home', 'providers', 'prompts', 'settings'].includes(route))
      await page.screenshot({ path: info.outputPath(route + '.png') });
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      const actual = await page.evaluate(() => document.documentElement.scrollWidth);
      expect.soft(actual, route + ' at ' + width).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize(
      info.project.name === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    );
  }
});

test('go from library recommendations to the handbook, providers and team setup', async ({
  page,
}, info) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await expect(page.getByRole('link', { name: /Get the free PDF/ })).toHaveAttribute(
    'href',
    /prompt-library\/$/,
  );
  await page.getByRole('link', { name: 'Browse prompts' }).click();
  await expect(page.getByRole('dialog', { name: /Prompt library/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('./#/providers');
  await page.getByLabel('Search providers').fill('ChatGPT');
  const card = page.locator('.service-directory .grid-cards .card').first();
  await card.locator('summary').click();
  await expect(card.getByLabel('Assign to workspace')).toBeVisible();
  await page.goto('./');
  await page.getByRole('button', { name: 'Run team', exact: true }).click();
  await page.getByRole('button', { name: /Relay/ }).click();
  await expect(page.getByRole('button', { name: /Relay/ })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: info.outputPath('run-setup.png') });
});
