import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ClipboardCopy,
  Download,
  ExternalLink,
  GitFork,
  Network,
  Pause,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Dialog } from '../../design-system/Dialog';
import { downloadText } from '../../app/search';
import {
  asSlot,
  countDone,
  isOpen,
  startRun,
  teamPrompt,
  teamReport,
  type Choice,
  type TeamRun,
} from './teamRun';
import { localAgent } from './usage';
import { launchPanel } from './panels';
import type { useTeamRun } from './useTeamRun';
import './teamRun.css';
type Props = {
  run?: TeamRun;
  control: ReturnType<typeof useTeamRun>;
  choices: Choice[];
  brief: string;
  destination: (provider: string) => string | undefined;
  close: () => void;
  setup: () => void;
  failed: string;
  toast: (text: string) => void;
};
export function TeamRunDialog(props: Props) {
  const { run, close, failed } = props;
  return (
    <Dialog title={run ? 'Team run' : 'Run team'} onClose={close}>
      <div className="team-run">
        {failed && <p role="alert">{failed} Export your work before continuing.</p>}
        {run ? <Progress key={run.id} {...props} run={run} /> : <Setup {...props} />}
      </div>
    </Dialog>
  );
}
function Setup({ choices, brief, control, failed }: Props) {
  const [mode, select] = useState<TeamRun['mode']>('Parallel');
  const [ids, pick] = useState(() => new Set(choices.map((c) => c.slot.id)));
  const [goal, type] = useState(brief);
  const selected = choices.filter((c) => ids.has(c.slot.id));
  const missing = !goal.trim() && selected.some(({ slot }) => !slot.task.trim());
  const n = selected.length;
  return (
    <>
      <div className="run-modes">
        <button aria-pressed={mode === 'Parallel'} onClick={() => select('Parallel')}>
          <GitFork />
          <strong>Parallel</strong>
          <small>Independent tasks. Work in any order.</small>
        </button>
        <button aria-pressed={mode === 'Relay'} onClick={() => select('Relay')}>
          <Network />
          <strong>Relay</strong>
          <small>Pass each result to the next agent.</small>
        </button>
      </div>
      <label>
        Goal for this run
        <textarea
          rows={3}
          value={goal}
          maxLength={50000}
          onChange={(e) => type(e.target.value)}
          placeholder="What should your team deliver?"
        />
      </label>
      <div className="run-row">
        <strong>Agents in board order</strong>
        <button
          onClick={() => pick(new Set(n === choices.length ? [] : choices.map((c) => c.slot.id)))}
        >
          {n === choices.length ? 'Clear selection' : 'Select all'}
        </button>
      </div>
      <div className="run-picker">
        {choices.map(({ slot, service }, i) => (
          <label className={'run-option tint' + (i % 4)} key={slot.id}>
            <input
              type="checkbox"
              checked={ids.has(slot.id)}
              onChange={(e) => {
                const next = new Set(ids);
                if (e.target.checked) next.add(slot.id);
                else next.delete(slot.id);
                pick(next);
              }}
            />
            <span>
              <strong>{slot.role || 'Untitled'}</strong>
              <small>
                {service}
                {slot.account ? ' · ' + slot.account : ''}
              </small>
              <span>{slot.task || 'Use the shared goal'}</span>
            </span>
            <small>{localAgent(slot) ? 'Local' : 'Manual'}</small>
          </label>
        ))}
      </div>
      <p>
        Local agents run on this device. You review and send external prompts. Existing card results
        stay intact.
      </p>
      {missing && <p role="alert">Add a goal for agents without an assignment.</p>}
      <button
        className="primary run-go"
        disabled={!n || missing || !!failed}
        onClick={() => control.start(startRun(mode, goal, selected))}
      >
        <Play />
        Start {mode.toLowerCase()} · {n} {n === 1 ? 'agent' : 'agents'}
      </button>
    </>
  );
}
function focusStep(node: HTMLDivElement | null) {
  if (node) {
    const box = node.closest('.dialog');
    if (box) box.scrollTop = 0;
    node.focus({ preventScroll: true });
  }
}
function Progress({ run, control, destination, setup, failed, toast }: Props & { run: TeamRun }) {
  const pending = run.steps.findIndex((_, i) => isOpen(run, i));
  const done = countDone(run);
  const [chosen, select] = useState<number | null>(null);
  const [manual, fallback] = useState(false);
  const index = chosen ?? (pending === -1 ? run.steps.length - 1 : pending);
  const step = run.steps[index];
  const slot = asSlot(step);
  const isLocal = localAgent(slot);
  const url = destination(step.provider);
  const previous = index > 0 && run.mode === 'Relay' ? run.steps[index - 1] : undefined;
  const prompt = teamPrompt(run, index);
  const complete = done === run.steps.length;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast('Prompt copied. Review it before sending.');
    } catch {
      fallback(true);
    }
  };
  return (
    <>
      <div className="run-row" data-autofocus="" tabIndex={-1} key={index} ref={focusStep}>
        <strong>{run.mode}</strong>
        <span role="status">
          {done} of {run.steps.length} complete
        </span>
      </div>
      <progress max={run.steps.length} value={done} aria-label="Team run progress" />
      <div className="run-steps" aria-label="Run steps">
        {run.steps.map((s, i) => {
          const open = isOpen(run, i);
          return (
            <button
              key={s.id}
              className={'tint' + (i % 4)}
              aria-pressed={i === index}
              disabled={!open && !s.output}
              onClick={() => {
                select(i);
                fallback(false);
              }}
            >
              <span>{s.output ? <Check /> : i + 1}</span>
              <strong>{s.role}</strong>
              <small>
                {s.output
                  ? 'Complete'
                  : !open
                    ? 'Waiting'
                    : control.working(i)
                      ? 'Running'
                      : !localAgent(asSlot(s))
                        ? 'Your turn'
                        : control.error(i)
                          ? 'Retry'
                          : 'Ready'}
              </small>
            </button>
          );
        })}
      </div>
      <section className={'run-work tint' + (index % 4)} key={step.id}>
        <small>
          {step.service} {step.account ? ' · ' + step.account : ''}
        </small>
        <h3>{step.role}</h3>
        {step.output ? (
          <>
            <div className="run-row">
              <strong>Saved result</strong>
              {pending !== -1 && (
                <button onClick={() => select(null)}>
                  Next task <ArrowRight />
                </button>
              )}
            </div>
            <pre tabIndex={0}>{step.output}</pre>
          </>
        ) : (
          <>
            {previous && (
              <div className="run-handoff">
                <strong>From {previous.role}</strong>
                <p>{previous.output}</p>
              </div>
            )}
            {step.task && <p className="run-duty">{step.task}</p>}
            <details open={!previous && !isLocal}>
              <summary>Review {previous ? 'full ' : ''}prompt</summary>
              <pre tabIndex={0}>{prompt}</pre>
            </details>
            {isLocal ? (
              <>
                {control.working(index) ? (
                  <pre aria-live="off">{control.stream(index) || 'Queued on device…'}</pre>
                ) : (
                  <>
                    {control.error(index) && <p role="alert">{control.error(index)}</p>}
                    {control.available(step) ? (
                      <button className="primary" disabled={!!failed} onClick={control.resume}>
                        <Play />
                        Resume local work
                      </button>
                    ) : (
                      <>
                        <p>
                          Set up {step.service} on this device, then return to this run. Your
                          completed steps stay saved.
                        </p>
                        <button disabled={control.running} onClick={setup}>
                          Local AI setup
                        </button>
                      </>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                <div className="run-row run-send">
                  <button onClick={() => void copy()}>
                    <ClipboardCopy />
                    Copy prompt
                  </button>
                  {url && (
                    <a
                      href={url}
                      rel="noopener noreferrer"
                      target="_blank"
                      onClick={(e) => {
                        if (launchPanel(slot, url, toast)) e.preventDefault();
                      }}
                    >
                      Open {step.service} <ExternalLink />
                    </a>
                  )}
                </div>
                {manual && (
                  <label>
                    Copy this text manually
                    <textarea
                      aria-label="Manual prompt"
                      readOnly
                      autoFocus
                      onFocus={(e) => e.target.select()}
                      value={prompt}
                    />
                  </label>
                )}
                <label>
                  Agent result
                  <textarea
                    value={step.draft}
                    rows={3}
                    placeholder="Paste the completed reply here…"
                    maxLength={50000}
                    onChange={(e) => control.draft(index, e.target.value)}
                  />
                </label>
                <p>Saving logs one external run. You can leave and resume a draft.</p>
                <button
                  className="primary run-go"
                  disabled={!step.draft.trim() || !!failed}
                  onClick={() => {
                    control.finish(index);
                    select(null);
                    fallback(false);
                  }}
                >
                  <Check />
                  Save result {done + 1 === run.steps.length ? '& finish' : '& continue'}
                </button>
              </>
            )}
          </>
        )}
      </section>
      {isLocal &&
        !step.output &&
        !control.working(index) &&
        (!control.available(step) || control.error(index)) && (
          <button
            disabled={!!failed}
            onClick={() => {
              if (
                confirm(
                  'Switch this step to manual input? The saved result will count as a manual run. This change applies only to this run.',
                )
              )
                control.useManual(index);
            }}
          >
            Enter a result manually
          </button>
        )}
      {control.running && (
        <button onClick={control.stop}>
          <Pause />
          Pause local work
        </button>
      )}
      <div className="run-row run-bottom">
        <button onClick={() => downloadText('AGORA-team-run.md', teamReport(run), 'text/markdown')}>
          <Download />
          Export report
        </button>
        <button
          disabled={control.running}
          onClick={() => {
            if (
              confirm(
                'Remove this saved run and its drafts? Export a report first to keep completed results. Board cards and usage will stay.',
              )
            )
              control.discard();
          }}
        >
          {complete ? <RefreshCw /> : <Trash2 />}
          {complete ? 'New run' : 'Discard run'}
        </button>
      </div>
      <p>
        The report contains the goal, assignments and saved results. Drafts and account labels stay
        private.
      </p>
    </>
  );
}
