import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const url = process.env.AGORA_PREVIEW ?? 'http://127.0.0.1:4173/';
const chrome = await launch({
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const result = await lighthouse(url, {
  port: chrome.port,
  output: 'json',
  onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
});
await chrome.kill();

if (!result) {
  throw new Error('Lighthouse returned no result.');
}

const lhr = result.lhr;
if (lhr.runtimeError) {
  console.error(lhr.runtimeError);
}

const summary = {
  url,
  fetchedAt: lhr.fetchTime,
  runtimeError: lhr.runtimeError ?? null,
  scores: {
    performance: Math.round((lhr.categories.performance?.score ?? 0) * 100),
    accessibility: Math.round((lhr.categories.accessibility?.score ?? 0) * 100),
    bestPractices: Math.round((lhr.categories['best-practices']?.score ?? 0) * 100),
    seo: Math.round((lhr.categories.seo?.score ?? 0) * 100),
  },
  metrics: {
    lcp: lhr.audits['largest-contentful-paint']?.displayValue ?? null,
    lcpMs: lhr.audits['largest-contentful-paint']?.numericValue ?? null,
    cls: lhr.audits['cumulative-layout-shift']?.numericValue ?? null,
    inp:
      lhr.audits['interaction-to-next-paint']?.displayValue ??
      lhr.audits['experimental-interaction-to-next-paint']?.displayValue ??
      null,
    inpMs:
      lhr.audits['interaction-to-next-paint']?.numericValue ??
      lhr.audits['experimental-interaction-to-next-paint']?.numericValue ??
      null,
    tbt: lhr.audits['total-blocking-time']?.displayValue ?? null,
  },
};

const dir = path.resolve(import.meta.dirname, '../docs/reports');
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, 'lighthouse.json'), JSON.stringify(summary, null, 2));
await writeFile(path.join(dir, 'lighthouse-full.json'), JSON.stringify(lhr, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (lhr.runtimeError) process.exitCode = 1;
