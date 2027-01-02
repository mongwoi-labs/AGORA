import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const token = 'temporary-fixture-token';
const endpoint = 'https://api.example.test/v1/chat/completions';
async function configure(page: Page, kind = 'custom') {
  await page.locator('#provider').selectOption(kind);
  if (kind === 'custom') await page.locator('#endpoint').fill(endpoint);
  await page.locator('#model').fill('test-model');
  await page.locator('#token').fill(token);
  await page.locator('#start').click();
}
test('dashboard launches API chat without sending board contents, even under service worker control', async ({
  context,
  page,
}, info) => {
  await page.goto('./');
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).active));
  await page.reload();
  await page.getByLabel('Shared brief').fill('local project only');
  const opened = context.waitForEvent('page');
  await page.getByRole('button', { name: 'API chat' }).click();
  const chat = await opened;
  await expect(chat.getByRole('heading', { name: 'Connection' })).toBeVisible();
  await expect(chat.locator('body')).not.toContainText('local project only');
  await chat.screenshot({ path: info.outputPath('api-chat.png'), fullPage: true });
  const audit = await new AxeBuilder({ page: chat }).analyze();
  expect(
    audit.violations
      .filter((x) => ['serious', 'critical'].includes(x.impact || ''))
      .map((x) => [x.id, x.nodes.map((y) => y.target)]),
  ).toEqual([]);
  for (const width of [320, 375, 430, 820, 1080]) {
    await chat.setViewportSize({ width, height: 780 });
    expect(
      await chat.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
  }
  await context.setOffline(true);
  await chat.reload();
  await expect(chat.locator('#start')).toBeVisible();
});
test('chat completions, context, copy, disconnection and safe rendering', async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const bodies: string[] = [];
  await page.route(endpoint, async (route) => {
    const req = route.request();
    expect(req.method()).toBe('POST');
    expect(req.headers().authorization).toBe('Bearer ' + token);
    expect(req.headers().cookie).toBeUndefined();
    expect(req.headers().referer).toBeUndefined();
    bodies.push(req.postData() || '');
    await route.fulfill({
      json: { choices: [{ message: { content: 'Safe text <b>literal</b> ' + token } }] },
    });
  });
  await page.goto('./api-chat/');
  await configure(page);
  await expect(page.locator('#host')).toHaveText(endpoint);
  await expect(page.locator('#token')).toHaveValue('');
  await page.getByText('Plan a project').click();
  await expect(page.locator('#draft')).toHaveValue(/milestones/);
  expect(bodies).toHaveLength(0);
  await page.locator('#draft').fill('Draft');
  await page.locator('#send').click();
  const reply = page.locator('article.assistant p').first();
  await expect(reply).toHaveText('Safe text <b>literal</b> [redacted]');
  expect(await reply.locator('b').count()).toBe(0);
  await page.getByRole('button', { name: 'Copy reply' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Safe text <b>literal</b> [redacted]',
  );
  await page.locator('#draft').fill('Follow up');
  await page.locator('#send').click();
  await expect(page.locator('article.assistant')).toHaveCount(2);
  await page.screenshot({ path: info.outputPath('conversation.png') });
  expect(JSON.parse(bodies[1])).toEqual({
    model: 'test-model',
    messages: [
      { role: 'user', content: 'Draft' },
      { role: 'assistant', content: 'Safe text <b>literal</b> [redacted]' },
      { role: 'user', content: 'Follow up' },
    ],
  });
  await page.locator('#reset').click();
  await expect(page.locator('article')).toHaveCount(0);
  await page.locator('#disconnect').click();
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage, document.body.innerText, location.href]),
    ),
  ).not.toContain(token);
  await expect(page.locator('#token')).toHaveValue('');
});
test('Messages authentication, cancellation, validation and provider errors', async ({ page }) => {
  await page.goto('./api-chat/');
  for (const value of [
    'http://bad.example/send',
    'https://u@bad.example/send',
    'https://bad.example/send?key=x',
    'https://bad.example/send#key',
  ]) {
    await page.locator('#endpoint').fill(value);
    await page.locator('#start').click();
    await expect(page.getByRole('alert')).toContainText('HTTPS');
  }
  await page.locator('#token').fill(token);
  await page.locator('#provider').selectOption('google');
  await expect(page.locator('#token')).toHaveValue('');
  await expect(page.locator('#endpoint')).toHaveValue(/generativelanguage.googleapis.com/);
  let calls = 0;
  await page.route('https://api.anthropic.com/v1/messages', async (route) => {
    expect(route.request().headers()['x-api-key']).toBe(token);
    expect(route.request().headers().authorization).toBeUndefined();
    expect(route.request().postDataJSON().max_tokens).toBe(2048);
    calls++;
    if (calls === 1) await route.fulfill({ status: 401, body: token });
    else if (calls === 2)
      await route.fulfill({ json: { content: [{ type: 'text', text: 'A reply' }] } });
    else {
      await new Promise((r) => setTimeout(r, 1800));
      await route.abort();
    }
  });
  await configure(page, 'anthropic');
  await page.locator('#draft').fill('Hello');
  await page.locator('#send').click();
  await expect(page.locator('#status')).toContainText('Token rejected');
  await expect(page.locator('#draft')).toHaveValue('Hello');
  await page.locator('#send').click();
  await expect(page.locator('article.assistant p')).toHaveText('A reply');
  await page.locator('#draft').fill('Another');
  await page.locator('#send').click();
  await page.locator('#stop').click();
  await expect(page.locator('#draft')).toHaveValue('Another');
  await expect(page.locator('#status')).toContainText('Stopped');
});
