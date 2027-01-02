import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const svg = await readFile(path.join(root, 'public/brand/logo-secondary.svg'), 'utf8');

async function shot(page, size, file, maskable = false) {
  const pad = maskable ? Math.round(size * 0.11) : 0;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#0b0e0d;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg}</div>
  </body></html>`);
  await page.locator('svg').evaluate(
    (node, s) => {
      node.setAttribute('width', String(s));
      node.setAttribute('height', String(s));
    },
    size - pad * 2,
  );
  await page.screenshot({ path: file, omitBackground: false });
}

const browser = await chromium.launch();
const page = await browser.newPage();
await mkdir(path.join(root, 'public/icons'), { recursive: true });
await mkdir(path.join(root, 'public/brand'), { recursive: true });

await shot(page, 192, path.join(root, 'public/icons/icon-192.png'));
await shot(page, 512, path.join(root, 'public/icons/icon-512.png'));
await shot(page, 512, path.join(root, 'public/icons/icon-512-maskable.png'), true);
await shot(page, 180, path.join(root, 'public/icons/apple-touch-icon.png'));

for (const [name, width, height] of [
  ['social-preview', 1200, 630],
  ['github-banner', 1280, 320],
]) {
  const card = await readFile(path.join(root, 'scripts', name + '.svg'), 'utf8');
  await page.setViewportSize({ width, height });
  await page.setContent('<!doctype html><body style="margin:0">' + card);
  await page.screenshot({ path: path.join(root, 'public/brand', name + '.png') });
}

await browser.close();
await writeFile(path.join(root, 'public/icons/.generated'), 'ok\n');
console.log('Generated icons and brand rasters.');
