import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { postNetwork } from '../../src/features/handbook/links';
import { packs } from '../../src/features/handbook/packs';

test.each([
  ['https://x.com/reader_1/status/123456789?s=20', 'X'],
  [' https://twitter.com/i/web/status/123456789 ', 'X'],
  ['https://mobile.twitter.com/name/status/123456789/photo/1', 'X'],
  ['https://www.facebook.com/author/posts/pfbid0Abcd12?tracking=x', 'Facebook'],
  ['https://m.facebook.com/share/p/1Example99/?mibextid=abc', 'Facebook'],
  ['https://facebook.com/share/15Abcdefg/', 'Facebook'],
  ['https://facebook.com/groups/12345/posts/123456/', 'Facebook'],
  ['https://facebook.com/permalink.php?story_fbid=132453&id=123', 'Facebook'],
  [
    'https://www.linkedin.com/posts/someone_ai-activity-7385123456789-abCD/?utm_source=share',
    'LinkedIn',
  ],
  ['https://linkedin.com/feed/update/urn:li:activity:123456789/', 'LinkedIn'],
  ['https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A123456789', 'LinkedIn'],
])('recognizes a post URL without querying the platform — %s', (value, network) => {
  expect(postNetwork(value)).toBe(network);
});

test.each([
  '',
  'not a URL',
  'http://x.com/a/status/123',
  'https://x.com',
  'https://twitter.com/reader',
  'https://x.com.example.com/name/status/12345',
  'https://x.com@evil.test/profile/status/12345',
  'https://evil.test@www.linkedin.com/feed/update/urn:li:share:123456',
  'https://x.com/reader/status/no',
  'javascript:alert(1)',
  'https://www.facebook.com/sharer/sharer.php?u=test',
  'https://www.facebook.com/framely.daily',
  'https://www.linkedin.com/company/mongwoi-labs/',
  'https://linkedin.com/sharing/share-offsite/?url=foo',
  'https://x.com/i/status/%zz',
  'https://example.com/#https://x.com/user/status/1234',
  'https://facebook.com/story.php?id=55',
  'https://x.com:8888/reader/status/12345',
  'https://x.com/user/status/12345 ' + 'x'.repeat(2050),
])('rejects unrelated, malformed, profile or composer URLs — %.60s', (value) => {
  expect(postNetwork(value)).toBeNull();
});

test('the catalog points only at intact first-party publications', () => {
  expect(packs.length).toBeGreaterThan(0);
  expect(new Set(packs.map((pack) => pack.file)).size).toBe(packs.length);
  for (const pack of packs) {
    expect(pack.file).toMatch(/^[A-Za-z0-9-]+\.pdf$/);
    const bytes = readFileSync('public/prompt-library/' + pack.file);
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    expect(bytes.length).toBe(pack.bytes);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(pack.sha256);
  }
});

test('keeps the same distinct AI destinations on the web, desktop and Android', () => {
  const urls: { id: string; name: string; officialUrl: string }[] = JSON.parse(
    readFileSync('desktop/app/services.json', 'utf8'),
  );
  const team = readFileSync('android/src/me/mongwoilabs/agora/Team.java', 'utf8');
  expect(urls).toHaveLength(31);
  expect(new Set(urls.map((s) => s.id)).size).toBe(urls.length);
  expect(new Set(urls.map((s) => s.officialUrl)).size).toBe(urls.length);
  for (const { id, name, officialUrl } of urls) {
    expect(new URL(officialUrl).protocol).toEqual('https:');
    expect(team).toContain(
      JSON.stringify([id, name, officialUrl]).replace('[', '{').replace(']', '}'),
    );
  }
});
