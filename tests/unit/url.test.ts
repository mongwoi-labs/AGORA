import { describe, expect, it } from 'vitest';
import { inspectUrl, isSafeHttpsUrl } from '../../src/security/url';

describe('URL safety', () => {
  it('accepts https destinations', () => {
    expect(isSafeHttpsUrl('https://chatgpt.com')).toBe(true);
    expect(inspectUrl('https://claude.ai/projects').href).toBe('https://claude.ai/projects');
  });

  it('rejects javascript, data, and http URLs', () => {
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpsUrl('data:text/html,hi')).toBe(false);
    expect(isSafeHttpsUrl('http://example.com')).toBe(false);
    expect(isSafeHttpsUrl('https://user:pass@example.com')).toBe(false);
  });

  it('rejects control characters and empty values', () => {
    expect(isSafeHttpsUrl('')).toBe(false);
    expect(isSafeHttpsUrl('https://example.com/\u0000')).toBe(false);
  });
});
