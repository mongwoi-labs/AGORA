import { describe, expect, it } from 'vitest';
import { parseHash, toHash } from '../../src/app/router';
import { matchesQuery } from '../../src/app/search';

describe('hash router', () => {
  it('parses landing and workspace routes', () => {
    expect(parseHash('')).toEqual({ id: 'landing' });
    expect(parseHash('#/')).toEqual({ id: 'landing' });
    expect(parseHash('#/notes')).toEqual({ id: 'notes' });
    expect(parseHash('#/workspace/wsp_1')).toEqual({ id: 'workspace', param: 'wsp_1' });
    expect(parseHash('#/unknown')).toEqual({ id: 'landing' });
  });

  it('serializes routes', () => {
    expect(toHash({ id: 'landing' })).toBe('#/');
    expect(toHash({ id: 'workspace', param: 'abc' })).toBe('#/workspace/abc');
  });
});

describe('search', () => {
  it('matches case-insensitively', () => {
    expect(matchesQuery('Claude Projects', 'claude')).toBe(true);
    expect(matchesQuery('Claude', 'gemini')).toBe(false);
  });
});
