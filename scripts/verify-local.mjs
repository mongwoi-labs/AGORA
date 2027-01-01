import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
const file = process.env.AGORA_TEST_GGUF;
if (!file || !existsSync(file)) throw Error('Supply a trusted small chat file in AGORA_TEST_GGUF.');
const server = await preview({
  base: '/AGORA/',
  preview: { host: '127.0.0.1', port: 4186, strictPort: true },
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const origin = 'http://127.0.0.1:4186';
  const unexpected = [];
  const workers = new Set();
  page.on('worker', (w) => workers.add(w.url()));
  context.on('request', (r) => {
    if (!r.url().startsWith('blob:') && new URL(r.url()).origin !== origin)
      unexpected.push(r.url());
  });
  page.on('pageerror', (e) => console.error(e.message));
  await page.goto(origin + '/AGORA/');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  async function setFile() {
    await page.getByRole('button', { name: 'Local AI', exact: true }).click();
    await page.locator('input[type=file]').setInputFiles(resolve(file));
    await page.getByText('Use file on all cards').click();
  }
  await setFile();
  for (const [i, q] of [
    'What is the capital of France? Answer in one word.',
    'What is 2 + 1? Give only the number.',
    '',
  ].entries())
    await page.getByLabel('Assignment').nth(i).fill(q);
  await page.getByText('Run local (2)').click();
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.station .actions button').length >= 2 &&
      [...document.querySelectorAll('.foot select')].filter((s) => s.value === 'In progress')
        .length === 2,
  );
  const finished = async () =>
    page.waitForFunction(
      () =>
        [...document.querySelectorAll('.foot select')].filter((s) => s.value === 'Done').length ===
        2,
      null,
      { timeout: 120000 },
    );
  await finished();
  const results = await page
    .getByRole('textbox', { name: 'Result', exact: true })
    .evaluateAll((items) => items.map((v) => v.value));
  assert.ok(results[0] && results[1] && !results[2]);
  assert.ok(workers.size >= 2);
  assert.equal(await page.locator('.usage-summary .usage-ring strong').innerText(), '2');
  assert.deepEqual(await page.locator('.usage-summary .usage-mini b').allTextContents(), [
    '50%',
    '50%',
  ]);
  console.log('Usage recorded both concurrent local runs at 50% per agent.');
  console.log(
    'Two workers returned answers',
    results.map((s) => s.slice(0, 100)),
  );
  await context.setOffline(true);
  await page.reload();
  await setFile();
  await page.getByRole('textbox', { name: 'Result', exact: true }).first().fill('');
  await page.getByText('Run local (1)').click();
  await finished();
  assert.equal(await page.locator('.usage-summary .usage-ring strong').innerText(), '3');
  assert.deepEqual(await page.locator('.usage-summary .usage-mini b').allTextContents(), [
    '66.7%',
    '33.3%',
  ]);
  console.log('Usage after offline rerun is 66.7% and 33.3%.');
  await page
    .getByLabel('Assignment')
    .nth(1)
    .fill('Return only the city name from the preceding result.');
  await page.locator('.start-team').click();
  await page.locator('.run-picker input').nth(2).uncheck();
  await page.locator('.run-modes button').last().click();
  await page.locator('.run-go').click();
  await page.waitForFunction(
    () => document.querySelector('.team-run progress')?.value === 2,
    null,
    { timeout: 140000 },
  );
  const state = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('agora:board:1:'))),
    ),
  );
  assert.equal(state.activity.length, 5);
  const run = state.teamRun;
  assert.equal(run.mode, 'Relay');
  assert.ok(run.steps[0].output && run.steps[1].output);
  assert.ok(run.steps[0].finished <= run.steps[1].finished);
  console.log(
    'Offline team relay completed in sequence, five usage events.',
    run.steps.map((s) => s.output.slice(0, 60)),
  );
  assert.deepEqual(unexpected, []);
  console.log('Offline inference passed. No requests outside the local origin.');
} finally {
  await browser.close();
  server.httpServer.close();
}
