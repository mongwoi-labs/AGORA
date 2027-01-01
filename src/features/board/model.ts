import { z } from 'zod';
import { teamRunSchema } from './teamRun';
import { eventSchema, limit } from './usage';
import { createId } from '../../domain/ids';
const slot = z.object({
  id: z.string(),
  role: z.string(),
  provider: z.string(),
  task: z.string(),
  answer: z.string(),
  stage: z.enum(['Ready', 'In progress', 'Done']),
});
export const schema = z.object({
  view: z.enum(['Grid', 'Focus', 'Pipeline', 'Split']),
  split: z.number().int().min(32).max(68).optional(),
  pair: z.tuple([z.number().int().min(0).max(11), z.number().int().min(0).max(11)]).optional(),
  brief: z.string(),
  slots: z.array(slot).min(1).max(12),
});
// Only local storage accepts usage and account nicknames. Shared boards use schema above.
const privateSlot = slot.extend({ account: z.string().max(32).optional() });
const stored = schema.extend({
  teamRun: teamRunSchema.optional(),
  slots: z.array(privateSlot).min(1).max(12),
  activity: z.array(eventSchema).max(limit).optional(),
});
export type Slot = z.infer<typeof privateSlot>;
export type Plan = z.infer<typeof stored>;
export function agent(role: string, provider: string, task = ''): Slot {
  return { id: createId('slot'), role, provider, task, answer: '', stage: 'Ready' };
}
export function initial(): Plan {
  return {
    view: 'Grid',
    brief: '',
    slots: [
      agent('Researcher', 'muse-web', 'Find reliable sources and flag any uncertainties.'),
      agent('Builder', 'manus-web', 'Turn the brief into a practical first draft.'),
      agent('Reviewer', 'claude', 'Check assumptions and suggest specific improvements.'),
    ],
  };
}
export function prompt(brief: string, s: Slot) {
  return [s.role.trim() && 'Role: ' + s.role.trim(), brief.trim(), s.task.trim()]
    .filter(Boolean)
    .join('\n\n');
}
export function read(key: string) {
  try {
    const data = localStorage.getItem(key);
    return { plan: data ? stored.parse(JSON.parse(data)) : initial(), error: false, raw: data };
  } catch {
    return { plan: initial(), error: true, raw: null };
  }
}
type Session = {
  prompt: (text: string, options: { signal: AbortSignal }) => Promise<string>;
  destroy: () => void;
};
export const model = (
  globalThis as typeof globalThis & {
    LanguageModel?: {
      availability: () => Promise<string>;
      create: (opts: { signal: AbortSignal }) => Promise<Session>;
    };
  }
).LanguageModel;
