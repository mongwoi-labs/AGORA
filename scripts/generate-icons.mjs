import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const svg = await readFile(path.join(root, 'public/brand/logo-secondary.svg'), 'utf8');

async function shot(page, size, file, maskable = false) {
  const pad = maskable ? Math.round(size * 0.1) : 0;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#080A12;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg}</div>
  </body></html>`);
  await page.locator('svg').evaluate((node, s) => {
    node.setAttribute('width', String(s));
    node.setAttribute('height', String(s));
  }, size - pad * 2);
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

await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:#080A12;color:#F5F2EA;font-family:Palatino,serif;display:flex;align-items:center;gap:48px;padding:72px;box-sizing:border-box">
  <div style="width:220px;height:220px">${svg}</div>
  <div>
    <div style="letter-spacing:.28em;font-size:28px;color:#D6B77A">MONGWOI LABS</div>
    <div style="font-size:84px;letter-spacing:.18em;margin:12px 0">AGORA</div>
    <div style="font-size:32px;color:#50E5C2">Beyond Intelligence. Toward Wisdom.</div>
    <div style="font-size:22px;margin-top:18px;color:#F5F2EA;opacity:.8">An open universe of intelligence, built for human potential.</div>
  </div>
</body></html>`);
await page.screenshot({ path: path.join(root, 'public/brand/social-preview.png') });

await page.setViewportSize({ width: 1280, height: 320 });
await page.setContent(`<!doctype html><html><body style="margin:0;width:1280px;height:320px;background:#080A12;color:#F5F2EA;font-family:Palatino,serif;display:flex;align-items:center;gap:36px;padding:48px;box-sizing:border-box">
  <div style="width:180px;height:180px">${svg}</div>
  <div>
    <div style="font-size:64px;letter-spacing:.2em">AGORA</div>
    <div style="font-size:24px;color:#987AFF">Beyond Intelligence. Toward Wisdom.</div>
  </div>
</body></html>`);
await page.screenshot({ path: path.join(root, 'public/brand/github-banner.png') });

await browser.close();
await writeFile(path.join(root, 'public/icons/.generated'), 'ok\n');
console.log('Generated icons and brand rasters.');
