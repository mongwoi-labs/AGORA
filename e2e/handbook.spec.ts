import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { SITE } from '../site.config';
import { packs } from '../src/features/handbook/packs';

const canonical = SITE.siteUrl + 'prompt-library/';

test('library examples stay separate from a personal draft, copy exactly and hand off to a board', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await page.getByRole('button', { name: 'Prompt library' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('51 prompts')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(
    await dialog.locator('.catalog-book').evaluate((link) => {
      const outer = link.getBoundingClientRect();
      return Array.from(link.querySelectorAll('b,small,strong')).every((item) => {
        if (!item.getClientRects().length) return true;
        const box = item.getBoundingClientRect();
        return (
          box.top >= outer.top &&
          box.bottom <= outer.bottom &&
          box.right <= outer.right &&
          box.left >= outer.left
        );
      });
    }),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('library.png') });
  await dialog.getByLabel('Search prompts or topics').fill('neighborhood bus');
  await dialog.getByRole('button', { name: 'Example · Write a documentary script' }).click();
  await expect(dialog.locator('details p')).toContainText('3-minute YouTube documentary');
  const original = await dialog.locator('details p').innerText();
  await page.screenshot({ path: info.outputPath('example.png') });
  await dialog.getByRole('button', { name: 'Copy example · Write a documentary script' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(original);
  await dialog.getByRole('button', { name: /Copy follow-up/ }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(await dialog.locator('.catalog-next p').innerText());
  await dialog.getByRole('button', { name: 'Your prompt' }).click();
  await dialog.getByLabel('Subject', { exact: true }).fill('My own story');
  await dialog.getByRole('button', { name: 'Example', exact: true }).click();
  await dialog.getByLabel('Minutes').fill('4');
  await expect(dialog.locator('details p')).toContainText('4-minute YouTube documentary');
  await dialog.getByRole('button', { name: 'Your prompt' }).click();
  await expect(dialog.getByLabel('Subject', { exact: true })).toHaveValue('My own story');
  await dialog.getByRole('button', { name: 'Example', exact: true }).click();
  await dialog.getByRole('button', { name: 'Reset example' }).click();
  await dialog.getByRole('button', { name: 'Add to board' }).click();
  await expect(page.getByLabel('Shared brief')).toHaveValue(original);
});

test('dashboard opens the dedicated page, serves samples on demand and unlocks the original PDF', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const requests: string[] = [];
  context.on('request', (r) => requests.push(r.url()));
  await page.goto('./');
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).active));
  await page.reload();
  await page.getByRole('button', { name: 'Prompt library' }).click();
  const popup = page.waitForEvent('popup');
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /Get the free PDF/ })
    .click();
  const book = await popup;
  await expect(book).toHaveURL(new URL('./prompt-library/', page.url()).href);
  await expect(book.getByRole('heading', { name: 'Get the free PDF' })).toBeVisible();
  await book.evaluate(() => document.fonts.ready);
  await book.screenshot({ path: info.outputPath('handbook.png'), fullPage: true });
  await expect(book.locator('#downloads a')).toHaveCount(0);
  expect(requests.some((r) => r.endsWith('.pdf') || r.includes('/preview-'))).toBeFalsy();
  for (const [id, param] of [
    ['post-x', 'url'],
    ['post-fb', 'u'],
    ['post-in', 'url'],
  ]) {
    const link = book.locator('#' + id);
    expect(new URL((await link.getAttribute('href'))!).searchParams.get(param)).toBe(canonical);
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  await book.getByRole('button', { name: /Preview/ }).click();
  const image = book.locator('#sample');
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', 'preview-16.jpg');
  await book.getByRole('button', { name: /Agent · p/ }).click();
  await expect(image).toHaveAttribute('src', 'preview-17.jpg');
  await expect(image).toBeVisible();
  await book.keyboard.press('Escape');
  await book
    .getByLabel('Paste your post link')
    .fill('https://www.linkedin.com/company/mongwoi-labs/');
  await book.getByRole('button', { name: 'Unlock PDF' }).click();
  await expect(book.getByRole('alert')).toContainText('HTTPS link');
  await expect(book.locator('#downloads a')).toHaveCount(0);
  const link = 'https://x.com/learner/status/17654321012345?s=21';
  await book.evaluate((value) => navigator.clipboard.writeText(value), link);
  await book.getByRole('button', { name: 'Paste', exact: true }).click();
  await expect(book.getByLabel('Paste your post link')).toHaveValue(link);
  await book.getByRole('button', { name: 'Unlock PDF' }).click();
  await expect(book.getByText('Thanks for sharing on X.')).toBeVisible();
  expect(await book.evaluate(() => JSON.stringify(localStorage))).not.toContain('17654321012345');
  expect(requests.every((r) => !r.includes('17654321012345'))).toBeTruthy();
  const pending = book.waitForEvent('download');
  await book.locator('#downloads a').first().click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe(packs[0].file);
  const bytes = readFileSync(await file.path());
  expect(bytes.length).toBe(packs[0].bytes);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(packs[0].sha256);
  await book.reload();
  await expect(book.locator('#downloads a')).toHaveCount(packs.length);
  await context.setOffline(true);
  await book.reload();
  await expect(book.locator('#offline')).toBeVisible();
  await expect(book.locator('#downloads a').first()).toHaveAttribute('aria-disabled', 'true');
  await context.setOffline(false);
  await expect(book.locator('#downloads a').first()).toHaveAttribute('href', packs[0].file);
});

test('private sharing, mobile layout, keyboard access and return to catalog', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./prompt-library/');
  await page.evaluate(() => document.fonts.ready);
  const viewport = page.viewportSize()!;
  for (const width of [320, 360, 390, 430, 768, 820, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize(viewport);
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations
      .filter((v) => ['critical', 'serious'].includes(v.impact ?? ''))
      .map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  const copy = page.getByRole('button', { name: 'Copy link', exact: true });
  await copy.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#downloads a').first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(canonical);
  await page.screenshot({ path: info.outputPath('private.png'), fullPage: true });
  await page.getByRole('link', { name: 'Browse prompts' }).click();
  await expect(page.getByRole('dialog').getByText('51 prompts')).toBeVisible();
});

test('blocked clipboard and storage allow manual copy without losing access', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw Error('Storage disabled');
      },
    });
  });
  await page.goto('./prompt-library/');
  await page.getByRole('button', { name: 'Paste', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Paste manually');
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  await expect(page.locator('#page-url')).toHaveValue(canonical);
  await page.getByRole('button', { name: 'I’ve copied the link' }).click();
  await expect(page.locator('#downloads a').first()).toBeVisible();
  await expect(page.locator('#confirmation')).toContainText('until you leave');
});

test('chapter search, bookmarks, task sharing and direct page links', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./prompt-library/');
  await expect(page.locator('#task-grid')).toBeHidden();
  await page.getByText('Explore the chapters').click();
  await expect(page.locator('#showing')).toHaveText('100 of 100 tasks');
  await page.locator('#filter').fill('evidence verification');
  await expect(page.locator('#task-01')).toBeVisible();
  await page.locator('#task-01 .pin').click();
  await page.locator('#filter').clear();
  await page.locator('#saved').click();
  await expect(page.locator('.entry-card')).toHaveCount(1);
  await page.locator('#task-01 summary').click();
  await page.locator('#task-01 .entry-actions button').click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(canonical + '#task-01');
  await expect(page.locator('#task-01 .entry-open')).toHaveAttribute(
    'href',
    packs[0].file + '#page=6',
  );
  await page.goto('./prompt-library/#task-100');
  await expect(page.locator('#task-100 details')).toHaveAttribute('open', '');
  await expect(page.locator('#task-100 .entry-open')).toHaveAttribute(
    'href',
    packs[0].file + '#page=204',
  );
  await page.reload();
  await expect(page.locator('#saved')).toContainText('1');
});
