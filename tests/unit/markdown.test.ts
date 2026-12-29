import { describe, expect, it } from 'vitest';
import { renderSafeMarkdown } from '../../src/security/markdown';

describe('markdown sanitization', () => {
  it('renders basic markdown', () => {
    const html = renderSafeMarkdown('# Title\n\nHello **world**');
    expect(html).toContain('Title');
    expect(html).toContain('<strong>world</strong>');
  });

  it('strips script tags and event handlers', () => {
    const html = renderSafeMarkdown('<script>alert(1)</script><img src=x onerror=alert(1)>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
  });
});
