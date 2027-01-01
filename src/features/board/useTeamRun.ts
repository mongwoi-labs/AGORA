import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { Plan } from './model';
import type { RunQueue } from './queue';
import {
  asSlot,
  editDraft,
  finishStep,
  isOpen,
  teamPrompt,
  type Step,
  type TeamRun,
} from './teamRun';
import { executeLocal, modelError } from './executeLocal';
import { logRun, localAgent } from './usage';

type Input = {
  run?: TeamRun;
  set: Dispatch<SetStateAction<Plan>>;
  pool: RunQueue;
  file?: File;
  native: boolean;
  busy: string[];
  failed: string;
  toast: (text: string) => void;
};
export function useTeamRun({ run, set, pool, file, native, busy, failed, toast }: Input) {
  // Permission to execute is intentionally transient. A restored project never starts a job.
  const [armed, arm] = useState('');
  const [errors, warn] = useState<Record<string, string>>({});
  const [streams, show] = useState<Record<string, string>>({});
  const available = (s: Step) =>
    s.provider === 'gguf' ? !!file : s.provider === 'local' && native;
  const key = (i: number) => run?.id + '_' + i;
  const working = (i: number) => busy.includes(key(i));
  const stop = () => {
    arm('');
    run?.steps.forEach((_, i) => pool.stop(key(i)));
  };
  useEffect(() => {
    if (!run || armed !== run.id || failed) return;
    run.steps.forEach((s, i) => {
      if (!isOpen(run, i) || !(s.provider === 'gguf' ? file : s.provider === 'local' && native))
        return;
      const job = run.id + '_' + i;
      if (errors[job] || busy.includes(job)) return;
      pool.enqueue(job, async (signal) => {
        try {
          const result = await executeLocal(s.provider, file, teamPrompt(run, i), signal, (value) =>
            show((old) => ({ ...old, [job]: value })),
          );
          signal.throwIfAborted();
          const event = logRun(asSlot(s), s.service);
          set((old) => finishStep(old, run.id, i, result.answer, event));
          if (result.limited) toast('Local output reached its 256-token limit.');
        } catch (e) {
          if (!signal.aborted) warn((old) => ({ ...old, [job]: modelError(e) }));
        } finally {
          show((old) => ({ ...old, [job]: '' }));
        }
      });
    });
  }, [run, armed, failed, file, native, busy, pool, errors, set, toast]);
  return {
    available,
    working,
    start: (next: TeamRun) => {
      set((old) => ({ ...old, teamRun: next }));
      warn({});
      show({});
      arm(next.id);
    },
    stop,
    resume: () => {
      if (run) {
        warn({});
        arm(run.id);
      }
    },
    running: !!run && run.steps.some((_, i) => working(i)),
    error: (i: number) => errors[key(i)],
    stream: (i: number) => streams[key(i)],
    useManual: (i: number) => {
      if (!run || working(i) || failed) return;
      set((old) => {
        const r = old.teamRun;
        if (!r || r.id !== run.id || !isOpen(r, i) || !localAgent(asSlot(r.steps[i]))) return old;
        const steps = r.steps.map((s, j) =>
          i === j
            ? { ...s, provider: 'manual-input', service: 'Manual input', account: undefined }
            : s,
        );
        return { ...old, teamRun: { ...r, steps } };
      });
    },
    draft: (i: number, value: string) => {
      if (run) set((old) => editDraft(old, run.id, i, value));
    },
    finish: (i: number) => {
      if (!run || !isOpen(run, i) || failed) return;
      const step = run.steps[i];
      if (localAgent(asSlot(step)) || !step.draft.trim()) return;
      const event = logRun(asSlot(step), step.service);
      set((old) => finishStep(old, run.id, i, step.draft, event));
    },
    discard: () => {
      stop();
      set((old) => ({ ...old, teamRun: undefined }));
      warn({});
      show({});
    },
  };
}
