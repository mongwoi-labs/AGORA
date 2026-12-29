import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = process.env.AGORA_PREVIEW ?? 'http://127.0.0.1:4173';
const out = path.resolve(import.meta.dirname, '../artifacts/screenshots');
await mkdir(out, { recursive: true });

const browser = await chromium.launch();

async function capture(name, viewport, hash, prepare) {
  const page = await browser.newPage({ viewport });
  await page.goto(`${base}/${hash}`);
  await page.waitForTimeout(600);
  if (prepare) await prepare(page);
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
  await page.close();
}

await capture('desktop-landing', { width: 1440, height: 900 }, '');
await capture('desktop-home', { width: 1440, height: 900 }, '#/home');
await capture('desktop-providers', { width: 1440, height: 900 }, '#/providers');
await capture('desktop-notes', { width: 1440, height: 900 }, '#/notes');
await capture('desktop-compare', { width: 1440, height: 900 }, '#/compare');
await capture('desktop-settings', { width: 1440, height: 900 }, '#/settings');
await capture('desktop-sphere-fallback', { width: 1440, height: 900 }, '#/home', async (page) => {
  await page.getByRole('heading', { name: 'The Agora Sphere' }).scrollIntoViewIfNeeded();
});
await capture('mobile-landing', { width: 390, height: 844 }, '');
await capture('mobile-home', { width: 390, height: 844 }, '#/home');
await capture('mobile-providers', { width: 390, height: 844 }, '#/providers');
await capture('tablet-home', { width: 768, height: 1024 }, '#/home');
await capture('wide-home', { width: 1920, height: 1080 }, '#/home');
await capture('ultrawide-home', { width: 2560, height: 1440 }, '#/home');

const empty = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await empty.goto(`${base}/#/notes`);
await empty.screenshot({ path: path.join(out, 'desktop-notes-empty-or-list.png'), fullPage: true });
await empty.close();

await browser.close();
console.log(`Screenshots written to ${out}`);
