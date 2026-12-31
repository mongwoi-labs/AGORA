import { expect, test } from 'vitest';
import items from '../../src/domain/library.json';
import { extractVariables, applyVariables } from '../../src/domain/starterPrompts';

test('the offline catalog has unique, complete templates usable by Android and web', () => {
  expect(items).toHaveLength(51);
  expect(new Set(items.map((i) => i.domain)).size).toBe(17);
  for (const key of ['body', 'id', 'title'] as const)
    expect(new Set(items.map((i) => i[key])).size).toBe(items.length);
  for (const item of items) {
    const vars = extractVariables(item.body);
    expect(vars.length).toBeGreaterThanOrEqual(2);
    expect(vars.every((key) => /^[a-z_]+$/.test(key))).toBe(true);
    expect(item.body.split('\n\n')).toHaveLength(3);
    expect(item.goal.length).toBeGreaterThan(30);
    expect(
      applyVariables(item.body, Object.fromEntries(vars.map((k) => [k, 'sample']))),
    ).not.toMatch(/[{}]/);
  }
});
