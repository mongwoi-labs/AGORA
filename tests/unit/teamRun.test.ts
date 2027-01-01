import { expect, test } from 'vitest';
import { initial, schema, type Plan } from '../../src/features/board/model';
import {
  asSlot,
  countDone,
  editDraft,
  finishStep,
  isOpen,
  startRun,
  teamPrompt,
  teamReport,
  teamRunSchema,
  type TeamRun,
} from '../../src/features/board/teamRun';
import { logRun } from '../../src/features/board/usage';

function make(mode: TeamRun['mode'] = 'Relay'): Plan {
  const board = initial();
  board.slots[0].account = 'Personal account';
  board.slots[0].answer = 'Older answer';
  return {
    ...board,
    teamRun: startRun(
      mode,
      'One film',
      board.slots.map((slot) => ({ slot, service: 'Service' })),
    ),
  };
}
function commit(p: Plan, i: number, value: string) {
  const r = p.teamRun!;
  return finishStep(p, r.id, i, value, logRun(asSlot(r.steps[i]), 'Service'));
}
test('relay passes only the preceding output as data and preserves the snapshot', () => {
  let p = make();
  p.slots[0].role = 'New role';
  expect(teamPrompt(p.teamRun!, 0)).toContain('Researcher');
  expect(teamPrompt(p.teamRun!, 1)).toBe('');
  expect(commit(p, 1, 'Too early')).toBe(p);
  const first = 'Source A\n" <b> quoted';
  p = commit(p, 0, first);
  expect(teamPrompt(p.teamRun!, 1)).toContain(JSON.stringify(first));
  expect(teamPrompt(p.teamRun!, 1)).not.toContain('Personal account');
  p = commit(p, 1, 'Script B');
  expect(teamPrompt(p.teamRun!, 2)).toContain('Script B');
  expect(teamPrompt(p.teamRun!, 2)).not.toContain('Source A');
  expect(p.slots[0].answer).toBe('Older answer');
  expect(countDone(p.teamRun!)).toBe(2);
});
test('parallel jobs are independent, including out of order completions', () => {
  const p = commit(make('Parallel'), 2, 'Finish C');
  expect(isOpen(p.teamRun!, 1)).toBe(true);
  expect(teamPrompt(p.teamRun!, 1)).not.toContain('Finish C');
  expect(commit(p, 0, 'Finish A').activity).toHaveLength(2);
});
test('no events from stale, mismatched, blank or duplicate callbacks', () => {
  const p = make(),
    r = p.teamRun!;
  const event = logRun(p.slots[1], 'Service');
  expect(finishStep(p, r.id, 0, 'wrong', event)).toBe(p);
  expect(finishStep(p, 'stale', 1, 'wrong', event)).toBe(p);
  expect(commit(p, 0, '   ')).toBe(p);
  const saved = commit(p, 0, 'First');
  expect(commit(saved, 0, 'Duplicate')).toBe(saved);
  expect(saved.activity).toHaveLength(1);
  expect(editDraft(saved, r.id, 0, 'stale')).toBe(saved);
});
test('private state can be resumed while portable boards and reports filter sensitive fields', () => {
  const p = commit(make(), 0, 'Saved result');
  const next = editDraft(p, p.teamRun!.id, 1, 'Confidential draft');
  const restored = teamRunSchema.parse(JSON.parse(JSON.stringify(next.teamRun)));
  expect(restored.steps[1].draft).toBe('Confidential draft');
  expect(teamReport(restored)).toContain('Saved result');
  expect(teamReport(restored)).not.toMatch(/Confidential draft|Personal account|Older answer/);
  expect(JSON.stringify(schema.parse(next))).not.toMatch(
    /Personal account|activity|teamRun|Saved result|Confidential draft/,
  );
  expect(editDraft(next, restored.id, 1, 'y'.repeat(50001)).teamRun!.steps[1].draft).toHaveLength(
    50000,
  );
});
test('reject invalid selection and inconsistent relay state', () => {
  const p = make(),
    r = p.teamRun!,
    slot = { ...p.slots[0], task: '' };
  expect(() => startRun('Parallel', 'Test', [])).toThrow();
  expect(() => startRun('Relay', ' ', [{ slot, service: 'Test' }])).toThrow();
  expect(() => startRun('Relay', 'Test', Array(13).fill({ slot, service: 'Test' }))).toThrow();
  r.steps[1].output = 'Invalid';
  expect(teamRunSchema.safeParse(r).success).toBe(false);
});
