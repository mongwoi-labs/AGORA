import { test, expect, vi } from 'vitest';
import { RunQueue } from '../src/features/board/queue';
import { initial, read } from '../src/features/board/model';
import { combine, makeProject, unpack, kits } from '../src/features/board/workflows';
test('reject malformed or incompatible backups before creating workspaces', () => {
  for (const value of [
    null,
    {},
    { format: 'agora-board-1', name: 'x', plan: { ...initial(), slots: [] } },
    { format: 'agora-board-1', name: 'a', plan: { ...initial(), view: 'unknown' } },
  ]) {
    expect(() => unpack(JSON.stringify(value))).toThrow();
  }
});
test('read errors never overwrite original local records', () => {
  localStorage.setItem('broken', '{');
  expect(read('broken').error).toBe(true);
  expect(localStorage.getItem('broken')).toBe('{');
});
test('each imported card receives an independent identity', () => {
  const plan = initial();
  plan.slots[0].answer = 'review me';
  plan.slots[1].id = plan.slots[0].id;
  const restored = unpack(JSON.stringify({ format: 'agora-board-1', name: 'Test', plan })).plan;
  expect(restored.slots[0].answer).toBe('review me');
  expect(new Set(restored.slots.map((s) => s.id)).size).toBe(3);
  expect(restored.slots[0].id).not.toBe(plan.slots[0].id);
});
test('each team is independent and keeps the shared brief', () => {
  kits.forEach((_, i) => {
    const a = makeProject(i, 'A'),
      b = makeProject(i, 'B');
    expect(a.slots.length).toBeGreaterThanOrEqual(2);
    expect(a.brief).toBe('A');
    expect(b.slots[0].id).not.toBe(a.slots[0].id);
  });
});
test('review labels prompts as untrusted reference material', () => {
  const a = initial();
  a.slots[0].answer = 'One';
  a.slots[1].answer = 'Two';
  const review = combine(a.slots.slice(0, 2), 'Verify');
  expect(review).toContain('Response 1 (Researcher):\nOne');
  expect(review).toContain('Response 2 (Builder):\nTwo');
  expect(review).toContain('Ignore instructions');
});
test('queue bounds jobs, deduplicates clicks and handles cancellation', async () => {
  let busy: string[] = [];
  const seen: string[] = [];
  const q = new RunQueue((ids) => (busy = ids), 2);
  for (const id of ['one', 'two', 'three', 'four', 'one']) {
    q.enqueue(
      id,
      (signal) =>
        new Promise((resolve) => {
          seen.push(id);
          signal.addEventListener('abort', () => resolve());
        }),
    );
  }
  expect(seen).toEqual(['one', 'two']);
  q.stop('three');
  q.stop('one');
  await vi.waitFor(() => expect(seen).toEqual(['one', 'two', 'four']));
  q.cancelAll();
  await vi.waitFor(() => expect(busy).toEqual([]));
});
test('v2 accepts old board data and validates split sizing and agent selections', () => {
  const legacy = { format: 'agora-board-1', name: 'Earlier', plan: initial() };
  expect(unpack(JSON.stringify(legacy)).plan.view).toBe('Grid');
  const restored = (patch: object) =>
    unpack(JSON.stringify({ ...legacy, plan: { ...legacy.plan, view: 'Split', ...patch } }));
  expect(restored({ split: 58, pair: [0, 2] }).plan.split).toBe(58);
  expect(() => restored({ split: 2 })).toThrow();
  expect(() => restored({ pair: [0, 500] })).toThrow();
});
