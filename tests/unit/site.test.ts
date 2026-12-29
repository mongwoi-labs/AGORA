import { describe, expect, it } from 'vitest';
import { SITE, appBase, pagesEnabled } from '../../site.config';

describe('site config', () => {
  it('uses the case-sensitive GitHub Pages subpath', () => {
    expect(SITE.pagesBase).toBe('/AGORA/');
    expect(SITE.siteUrl).toBe('https://mongwoi-labs.github.io/AGORA/');
    expect(SITE.repoName).toBe('AGORA');
  });

  it('keeps local development on the root base', () => {
    expect(pagesEnabled({})).toBe(false);
    expect(appBase({})).toBe('/');
    expect(appBase({ AGORA_PAGES: '1' })).toBe('/AGORA/');
  });
});
