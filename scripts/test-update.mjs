import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
let update = false;
const server = createServer((req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (!path.startsWith('/AGORA/') || path.includes('..')) throw Error();
    const file = path.slice(7) || 'index.html';
    let bytes = readFileSync('dist/' + file);
    if (file === 'sw.js' && update)
      bytes = bytes
        .toString()
        .replace('const VERSION =', "const VERSION = 'update-' +")
        .replace("'update-' + PREFIX", "PREFIX + 'update-'");
    const mime = {
      js: 'application/javascript',
      css: 'text/css',
      html: 'text/html',
      svg: 'image/svg+xml',
      json: 'application/json',
      webmanifest: 'application/manifest+json',
      png: 'image/png',
      woff2: 'font/woff2',
    }[file.split('.').pop()];
    res.writeHead(200, {
      'Content-Type': mime || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  const base = 'http://127.0.0.1:' + server.address().port + '/AGORA/';
  await page.goto(base + '#/home');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const session = await page.context().newCDPSession(page);
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
  console.log('Chrome installability errors', installabilityErrors);
  assert.deepEqual(installabilityErrors, []);
  await page.evaluate(async () => {
    await caches.open('other-product');
  });
  update = true;
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await page.getByText('An update is ready.', { exact: false }).waitFor();
  await Promise.all([page.waitForEvent('load'), page.getByText('Reload', { exact: true }).click()]);
  await page.waitForSelector('.dashboard');
  const keys = await page.evaluate(() => caches.keys());
  assert(keys.includes('other-product'));
  assert(keys.some((k) => k.includes('update-')));
  assert.equal(keys.filter((k) => k.startsWith('agora-shell:')).length, 1);
  console.log('Update notified, applied and cache isolated.');
} finally {
  await browser.close();
  server.close();
}
