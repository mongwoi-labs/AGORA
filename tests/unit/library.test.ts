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

import topics from '../../src/domain/libraryTopics.json';
import { composePrompt, findPrompts, topicFor } from '../../src/domain/library';

test('every topic has a unique icon, colors and an immediately usable opening', () => {
  expect(new Set(Object.values(topics).map((t) => t.path)).size).toBe(17);
  expect(new Set(items.map((i) => i.opening)).size).toBe(51);
  for (const item of items) {
    const topic = topicFor(item);
    expect(topic.light).toMatch(/^#[0-9a-f]{6}$/);
    expect(topic.dark).toMatch(/^#[0-9a-f]{6}$/);
    expect(topic.path.startsWith('M')).toBe(true);
    const { template, ready } = composePrompt(item);
    expect(template).toBe(item.body);
    expect(ready.replace('[verify]', '')).not.toMatch(/[{}[\]]/);
    expect(ready.startsWith(item.opening)).toBe(true);
    expect(ready.split('\n\n').slice(1)).toEqual(item.body.split('\n\n').slice(1));
    expect(item.body.split('\n\n').slice(1).join('')).not.toContain('{{');
    const values = Object.fromEntries(
      extractVariables(item.body).map((k) => [k, '$1 © লেখা 中文']),
    );
    expect(composePrompt(item, values).ready).toBe(
      item.body.replace(/\{\{[a-z_]+\}\}/g, () => '$1 © লেখা 中文'),
    );
  }
});
test('partial prompts keep literal input, explain missing context and preserve reusable fields', () => {
  const [doc] = findPrompts('YouTube documentary', 'YouTube & video');
  const { ready, template } = composePrompt(doc, { subject: 'Paper money $1', minutes: '12' });
  expect(ready).toContain('Write a 12-minute YouTube documentary about Paper money $1');
  expect(ready).toContain('Ask me for the missing details');
  expect(ready).not.toContain('{{');
  expect(template).toContain('{{source_notes}}');
  expect(findPrompts('', '', new Set([doc.id]))).toEqual([doc]);
});
