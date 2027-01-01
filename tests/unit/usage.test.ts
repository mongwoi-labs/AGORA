import { expect, test } from 'vitest';
import { agent, initial, read, schema } from '../../src/features/board/model';
import { summarize, percent, logRun, appendRun, limit } from '../../src/features/board/usage';
import { unpack } from '../../src/features/board/workflows';

const now = new Date(2026, 11, 31, 12).getTime();
const one = { ...agent('Writer', 'claude'), account: 'Work' };
const two = { ...agent('Producer', 'claude'), account: 'Personal' };
const local = agent('Editor', 'gguf');
const runs = [
  logRun(one, 'Claude', now),
  logRun(one, 'Claude', now),
  logRun(two, 'Claude', now),
  logRun(local, 'Local GGUF', now),
];
test('shares are grouped by independent agents, services or account nicknames', () => {
  const agents = summarize(runs, [one, two, local], 7, 'Agent', now);
  expect(agents.local).toBe(1);
  expect(agents.manual).toBe(3);
  expect(agents.groups.map((g) => percent(g.share))).toEqual(['50%', '25%', '25%']);
  expect(summarize(runs, [], 7, 'Service', now).groups.map((g) => g.count)).toEqual([3, 1]);
  expect(summarize(runs, [], 7, 'Account', now).groups.map((g) => g.label)).toEqual([
    'Work',
    'Personal',
    'On device',
  ]);
  expect(summarize(runs, [two, local], 7, 'Agent', now).total).toBe(4);
  expect(summarize([], [one], 7, 'Agent', now).groups[0].share).toBe(0);
});
test('local calendar boundaries include the entire first day and exclude future records', () => {
  const events = [
    logRun(one, 'Claude', new Date(2026, 11, 25).getTime()),
    logRun(one, 'Claude', new Date(2026, 11, 24, 23, 59).getTime()),
    logRun(two, 'Claude', now + 50000),
    ...runs,
  ];
  const week = summarize(events, [], 7, 'Agent', now);
  expect(week.daily.map((d) => d.count)).toEqual([1, 0, 0, 0, 0, 0, 4]);
  expect(summarize(events, [], 1, 'Service', now).total).toBe(4);
  expect(summarize(events, [], 30, 'Agent', now).total).toBe(6);
  expect(summarize(events, [], 0, 'Agent', now).total).toBe(6);
});
test('history and account labels survive local reload and are excluded from portable exports and imports', () => {
  const plan = { ...initial(), slots: [one, two, local], activity: runs };
  localStorage.setItem('usage-test', JSON.stringify(plan));
  const data = read('usage-test');
  localStorage.removeItem('usage-test');
  expect(data.plan.activity).toEqual(runs);
  expect(data.plan.slots[0].account).toBe('Work');
  expect(schema.parse(data.plan)).not.toHaveProperty('activity');
  expect(schema.parse(data.plan).slots[0]).not.toHaveProperty('account');
  const restored = unpack(JSON.stringify({ format: 'agora-board-1', name: 'Test', plan })).plan;
  expect(restored).not.toHaveProperty('activity');
  expect(restored.slots[0]).not.toHaveProperty('account');
  expect(restored.slots[0].id).not.toBe(one.id);
  expect(runs[0]).not.toHaveProperty('task');
  expect(runs[0]).not.toHaveProperty('answer');
});
test('the rolling limit keeps the newest record', () => {
  const list = appendRun(Array(limit).fill(runs[0]), runs[1]);
  expect(list.length).toBe(limit);
  expect(list.at(-1)).toBe(runs[1]);
});
