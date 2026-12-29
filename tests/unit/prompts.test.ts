import { describe, expect, it } from 'vitest';
import { applyVariables, countText, extractVariables, starterPrompts } from '../../src/domain/starterPrompts';

describe('prompt studio helpers', () => {
  it('ships starter templates for the required categories', () => {
    const categories = new Set(starterPrompts().map((p) => p.category));
    expect(categories.size).toBeGreaterThanOrEqual(10);
  });

  it('extracts and applies variables', () => {
    expect(extractVariables('Hello {{name}} and {{topic}}')).toEqual(['name', 'topic']);
    expect(applyVariables('Hello {{name}}', { name: 'Ada' })).toBe('Hello Ada');
  });

  it('counts words and characters', () => {
    expect(countText('one two')).toEqual({ chars: 7, words: 2 });
  });
});
