import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
const root = process.cwd();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const c = await browser.newContext({
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: { width: 1440, height: 960 },
  });
  await c.setOffline(true);
  const page = await c.newPage();
  page.setDefaultTimeout(8500);
  let errors = [],
    remote = [];
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 240));
  });
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 240));
  });
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url());
  });
  await page.goto(pathToFileURL(root + '/artifacts/AGORA-Prompt-Library.html').href);
  await page.getByText('51 prompts', { exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const mode of ['dark', 'light']) {
    for (const width of [1440, 390, 360, 430, 768, 1024, 1920, 2560]) {
      await page.setViewportSize({ width, height: width < 700 ? 854 : 960 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.locator('article').count(), 51);
      if ([1440, 390].includes(width))
        await page.screenshot({
          path: 'artifacts/portable/Portable-' + (mode === 'dark' ? '' : 'Light-') + width + '.png',
          animations: 'disabled',
        });
    }
    await button(mode === 'dark' ? 'Use light theme' : 'Use dark theme').click();
  }
  console.log('51 cards, dark and light styles, eight viewport widths passed.');
  await page.setViewportSize({ width: 390, height: 844 });
  await button('Copy prompt · Write a documentary script').click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  assert(text.includes('YouTube documentary') && !text.includes('{{'));
  await button('Favorite Write a documentary script').click();
  await page.reload();
  await button('Favorites').click();
  assert.equal(await page.locator('article').count(), 1);
  await page.getByText('Write a documentary script', { exact: true }).click();
  for (const [k, v] of Object.entries({
    Minutes: '12',
    Subject: 'The story of paper money',
    Audience: 'New viewers',
    'Source notes': 'My timeline',
  }))
    await page.getByLabel(k, { exact: true }).fill(v);
  const preview = await page.locator('.catalog-preview p').textContent();
  assert(preview.includes('12-minute YouTube documentary about The story of paper money'));
  const dl = page.waitForEvent('download');
  await page.getByText('Save .txt', { exact: true }).click();
  let f = await dl;
  assert.equal(readFileSync(await f.path(), 'utf8'), preview);
  console.log('One-click copy, favorites after reload and exact customized TXT export passed.');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  );
  await button('Copy · Write a documentary script').click();
  assert.equal(await page.getByLabel('Prompt to copy').inputValue(), preview);
  assert.equal(remote.length, 0);
  assert.equal(errors.length, 0);
  console.log('Manual copy, zero HTTP requests, no runtime errors, offline file passed.');
} finally {
  await browser.close();
}
