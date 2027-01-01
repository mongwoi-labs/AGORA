import { z } from 'zod';
import { createId } from '../../domain/ids';
import type { Slot } from './model';

export const limit = 1000;
export const eventSchema = z.object({
  id: z.string().max(128),
  at: z.number().int().nonnegative().max(8640000000000000),
  slot: z.string(),
  role: z.string().max(160),
  service: z.string().max(120),
  account: z.string().max(32),
  kind: z.enum(['local', 'manual']),
});
export type Run = z.infer<typeof eventSchema>;
export type Group = 'Agent' | 'Service' | 'Account';
export const localAgent = (s: Slot) => s.provider === 'gguf' || s.provider === 'local';
export function logRun(slot: Slot, service: string, at = Date.now()): Run {
  const local = localAgent(slot);
  return {
    id: createId('run'),
    at,
    slot: slot.id,
    role: slot.role.trim().slice(0, 160) || 'Untitled',
    service: service.slice(0, 120),
    account: local ? '' : slot.account?.trim() || '',
    kind: local ? 'local' : 'manual',
  };
}
export function appendRun(runs: Run[] = [], event: Run) {
  return [...runs, event].slice(-limit);
}
export const palette = [
  '#ad94ff',
  '#50e5c2',
  '#efbd78',
  '#90c8ff',
  '#ff96a3',
  '#c2ef84',
  '#d98bef',
  '#6ed8ed',
  '#fb965e',
  '#d9b8ff',
  '#ed86bc',
  '#bdd0f7',
];
function midnight(now: number, daysBack: number) {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysBack);
  return date.getTime();
}
export function summarize(runs: Run[], team: Slot[], days: number, group: Group, now: number) {
  const from = days ? midnight(now, days - 1) : 0;
  const events = runs.filter((e) => e.at >= from && e.at <= now);
  const rows = new Map<
    string,
    { key: string; label: string; detail: string; color: string; count: number }
  >();
  // Keep active team members visible even before the first run. Retain former agents' work.
  if (group === 'Agent')
    team.forEach((s, i) =>
      rows.set(s.id, {
        key: s.id,
        label: s.role.trim() || 'Untitled',
        detail: '',
        color: palette[i % palette.length],
        count: 0,
      }),
    );
  for (const e of events) {
    const account = e.kind === 'local' ? 'On device' : e.account || 'Unlabeled';
    const key =
      group === 'Agent'
        ? e.slot
        : group === 'Account'
          ? JSON.stringify([e.service, account])
          : e.service;
    const row = rows.get(key) ?? {
      key,
      label: group === 'Agent' ? e.role : group === 'Account' ? account : e.service,
      detail: group === 'Agent' ? 'Former agent' : group === 'Account' ? e.service : '',
      color: palette[rows.size % palette.length],
      count: 0,
    };
    row.count++;
    rows.set(key, row);
  }
  const groups = Array.from(rows.values())
    .sort((a, b) => b.count - a.count)
    .map((row) => ({ ...row, share: events.length ? row.count / events.length : 0 }));
  const daily =
    days > 1
      ? Array.from({ length: days }, (_, i) => {
          const start = midnight(now, days - 1 - i),
            end = midnight(now, days - 2 - i);
          return { start, count: events.filter((e) => e.at >= start && e.at < end).length };
        })
      : [];
  const local = events.filter((e) => e.kind === 'local').length;
  return { groups, events, total: events.length, local, manual: events.length - local, daily };
}
export const percent = (share: number) =>
  new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 }).format(share);
export type Stats = ReturnType<typeof summarize>;
