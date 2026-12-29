import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = (process.env.AGORA_PREVIEW ?? 'http://127.0.0.1:4173').replace(/\/$/, '');
const out = path.resolve(import.meta.dirname, '../artifacts/screenshots');
await mkdir(out, { recursive: true });

const browser = await chromium.launch();

async function capture(name, viewport, hash, prepare) {
  const page = await browser.newPage({ viewport });
  const url = hash ? `${base}/${hash}` : `${base}/`;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByText('AGORA').first().waitFor({ timeout: 15_000 });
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
await capture('desktop-sphere', { width: 1440, height: 900 }, '#/home', async (page) => {
  await page.getByRole('heading', { name: 'The Agora Sphere' }).scrollIntoViewIfNeeded();
});
await capture('mobile-landing', { width: 390, height: 844 }, '');
await capture('mobile-home', { width: 390, height: 844 }, '#/home');
await capture('mobile-providers', { width: 390, height: 844 }, '#/providers');
await capture('mobile-360-home', { width: 360, height: 800 }, '#/home');
await capture('mobile-430-home', { width: 430, height: 932 }, '#/home');
await capture('tablet-home', { width: 768, height: 1024 }, '#/home');
await capture('laptop-home', { width: 1024, height: 768 }, '#/home');
await capture('wide-home', { width: 1920, height: 1080 }, '#/home');
await capture('ultrawide-home', { width: 2560, height: 1440 }, '#/home');

const notes = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await notes.goto(`${base}/#/notes`, { waitUntil: 'networkidle' });
await notes.getByText('AGORA').first().waitFor({ timeout: 15_000 });
await notes.screenshot({ path: path.join(out, 'desktop-notes-empty-or-list.png'), fullPage: true });
await notes.close();

const missing = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await missing.goto(`${base}/#/workspace/does-not-exist`, { waitUntil: 'networkidle' });
await missing.getByRole('heading', { name: 'Workspace not found' }).waitFor({ timeout: 15_000 });
await missing.screenshot({ path: path.join(out, 'desktop-error-workspace.png'), fullPage: true });
await missing.close();

await browser.close();
console.log(`Screenshots written to ${out}`);
