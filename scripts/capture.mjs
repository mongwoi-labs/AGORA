import { chromium } from '@playwright/test';
import fs from 'node:fs';
const out = 'artifacts/screenshots';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const url = 'http://127.0.0.1:4174/AGORA/';
for (const width of [1440, 390, 360, 430, 768, 1024, 1920, 2560]) {
  await page.setViewportSize({ width, height: width < 500 ? 844 : 980 });
  for (const screen of [
    '',
    'home',
    'providers',
    'agents',
    'compare',
    'prompts',
    'notes',
    'workspaces',
    'settings',
    'profiles',
  ]) {
    await page.goto(url + (screen ? '#/' + screen : ''));
    await page.waitForSelector(screen ? 'main.main h1' : '.sky canvas');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(screen === 'home' ? 500 : 350);
    await page.evaluate(() => scrollTo(0, 0));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 1) errors.push([width, screen, overflow]);
    if ([1440, 390].includes(width) || screen === 'home')
      await page.screenshot({ path: out + '/' + width + '-' + (screen || 'entry') + '.png' });
    if (width === 1440 && screen === 'home') {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(900);
      console.log('WebGL canvases', await page.locator('.sphere-frame canvas').count());
      await page.screenshot({ path: out + '/1440-orbit.png' });
    }
  }
  console.log(width, errors);
}
await browser.close();
if (errors.length) process.exitCode = 1;
