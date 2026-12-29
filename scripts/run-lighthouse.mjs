import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const url = process.env.AGORA_PREVIEW ?? 'http://127.0.0.1:4173/';
const chrome = await launch({ chromeFlags: ['--headless', '--no-sandbox', '--disable-gpu'] });
const result = await lighthouse(url, {
  port: chrome.port,
  output: 'json',
  onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
});
await chrome.kill();

const lhr = result.lhr;
const summary = {
  url,
  fetchedAt: lhr.fetchTime,
  scores: {
    performance: Math.round((lhr.categories.performance.score ?? 0) * 100),
    accessibility: Math.round((lhr.categories.accessibility.score ?? 0) * 100),
    bestPractices: Math.round((lhr.categories['best-practices'].score ?? 0) * 100),
    seo: Math.round((lhr.categories.seo.score ?? 0) * 100),
  },
  metrics: {
    lcp: lhr.audits['largest-contentful-paint']?.displayValue,
    lcpMs: lhr.audits['largest-contentful-paint']?.numericValue,
    cls: lhr.audits['cumulative-layout-shift']?.numericValue,
    inp: lhr.audits['interaction-to-next-paint']?.displayValue ?? lhr.audits['experimental-interaction-to-next-paint']?.displayValue,
    inpMs: lhr.audits['interaction-to-next-paint']?.numericValue ?? lhr.audits['experimental-interaction-to-next-paint']?.numericValue,
    tbt: lhr.audits['total-blocking-time']?.displayValue,
  },
};

const dir = path.resolve(import.meta.dirname, '../docs/reports');
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, 'lighthouse.json'), JSON.stringify(summary, null, 2));
await writeFile(path.join(dir, 'lighthouse-full.json'), JSON.stringify(lhr, null, 2));
console.log(JSON.stringify(summary, null, 2));
