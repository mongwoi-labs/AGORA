import { TeamRunDialog } from './TeamRunDialog';
import { useTeamRun } from './useTeamRun';
import { countDone } from './teamRun';
import { executeLocal, modelError } from './executeLocal';
import { LibraryDialog } from '../prompts/LibraryDialog';
import { useEffect, useState, useMemo, useRef } from 'react';
import {
  BookOpen,
  MessageSquareText,
  LibraryBig,
  LayoutGrid,
  Columns2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  MonitorDown,
  ClipboardPaste,
  Search,
  PanelLeft,
  Columns3,
  Plus,
  ArrowUpRight,
  Copy,
  Settings2,
  Ellipsis,
  Download,
  Layers,
  Check,
  ArrowRight,
  Play,
  Square,
  NotebookPen,
  Cpu,
  FolderPlus,
  GitMerge,
} from 'lucide-react';
import { useAgora } from '../../app/store';
import { Projects, Review, ExportBoard } from './Projects';
import { Dialog } from '../../design-system/Dialog';
import { inspectUrl } from '../../security/url';
import { nowIso, createId } from '../../domain/ids';
import { agent, model, prompt, read, type Slot, type Plan } from './model';
import { RunQueue } from './queue';
import { LocalSetup } from './LocalSetup';
import { Split } from './Split';
import { Install } from './Install';
import { panelBridge } from './panels';
import { TeamMap } from './TeamMap';
import './board.css';
import './studio.css';
import './grid.css';
import { UsageSummary, UsageDialog, RunActions, AccountDialog } from './UsagePanel';
import { appendRun, logRun, type Run } from './usage';
import { TeamPanels } from './TeamPanels';
import { launchPanel, panelServices } from './panels';
const groups: [string, string[]][] = [
  [
    'Assistants',
    [
      'chatgpt',
      'claude',
      'gemini',
      'grok',
      'copilot',
      'meta-ai',
      'deepseek',
      'mistral',
      'qwen',
      'kimi',
      'z-ai',
      'doubao',
    ],
  ],
  [
    'Agents & research',
    [
      'muse-web',
      'manus-web',
      'openai-dots',
      'openai-gpts',
      'claude-projects',
      'perplexity',
      'notebooklm',
      'genspark',
      'you',
    ],
  ],
  ['Code & design', ['codex', 'claude-code', 'github-copilot', 'replit', 'v0', 'bolt', 'lovable']],
  ['Studios & hubs', ['google-ai-studio', 'huggingface', 'poe']],
];
const desktop = location.protocol === 'agora:';
type Props = { install?: () => void };

const modes = [
  ['Grid', LayoutGrid],
  ['Focus', PanelLeft],
  ['Pipeline', Columns3],
  ['Split', Columns2],
] as const;
const stages = ['Ready', 'In progress', 'Done'] as const;
function AgentNumber({ index }: { index: number }) {
  return (
    <span className="agent-number" aria-hidden>
      {String(index + 1).padStart(2, '0')}
    </span>
  );
}
export function Board({ install }: Props) {
  const settings = useAgora((s) => s.settings);
  const spaces = useAgora((s) => s.workspaces).filter((w) => !w.archived);
  const current = spaces.find((w) => w.id === settings?.activeWorkspaceId) ?? spaces[0];
  return (
    <Desk
      install={install}
      key={current?.id ?? 'personal'}
      space={current?.id ?? ''}
      spaces={spaces}
    />
  );
}
function Desk({
  space,
  spaces,
  install,
}: Props & { space: string; spaces: { id: string; name: string }[] }) {
  const { providers, agents, toast, saveNote, patchSettings } = useAgora();
  const key = 'agora:board:1:' + (space || 'personal');
  const [loaded] = useState(() => read(key));
  const [plan, set] = useState(loaded.plan);
  const last = useRef(loaded.raw);
  const [failed, fail] = useState(
    loaded.error ? 'Board could not be read. This session is unsaved.' : '',
  );
  const [active, select] = useState(plan.slots[0].id);
  const [density, setDensity] = useState(() => {
    try {
      return localStorage.getItem('agora:grid:columns') || 'auto';
    } catch {
      return 'auto';
    }
  });
  const [menu, show] = useState('');
  const [available, enable] = useState(false);
  const [busy, mark] = useState<string[]>([]);
  const [file, attach] = useState<File>();
  const [streams, stream] = useState<Record<string, string>>({});
  const [errors, signalError] = useState<Record<string, string>>({});
  const pool = useMemo(
    () => new RunQueue(mark, file && file.size > 256 * 1024 * 1024 ? 1 : 2),
    [file],
  );
  const ready = (s: Slot) => (s.provider === 'gguf' ? !!file : s.provider === 'local' && available);

  const { brief, view, slots, activity = [] } = plan;
  const results = slots.filter((s) => s.answer.trim()).length;
  const done = slots.filter((s) => s.stage === 'Done').length;
  const selected = slots.find((s) => s.id === active) ?? slots[0];
  const dragged = useRef('');
  function move(id: string, index: number) {
    const from = slots.findIndex((s) => s.id === id);
    if (from < 0 || from === index || index < 0 || index >= slots.length) return;
    const next = [...slots];
    next.splice(index, 0, ...next.splice(from, 1));
    update({ slots: next, pair: undefined });
    toast('Agent moved to position ' + (index + 1) + '.');
  }
  function focusAgent(id: string) {
    select(id);
    update({ view: 'Focus' });
    show('');
    requestAnimationFrame(() => document.getElementById('role-' + id)?.focus());
  }
  const options = [
    ...panelServices,
    ...providers.filter((p) => !panelServices.some((item) => item.id === p.id)),
    ...agents
      .filter((a) => a.link)
      .map((a) => ({ id: 'profile-' + a.id, name: 'Profile · ' + a.name, officialUrl: a.link })),
  ];
  const team = plan.teamRun;
  const teamControl = useTeamRun({
    run: team,
    set,
    pool,
    file,
    native: available,
    busy,
    failed,
    toast,
  });
  const participants = slots.map((slot) => {
    const match = options.find((o) => o.id === slot.provider);
    return {
      slot,
      service:
        slot.provider === 'local'
          ? 'Browser AI'
          : slot.provider === 'gguf'
            ? 'Local GGUF'
            : (match?.name ?? 'Other service'),
      url: inspectUrl(match?.officialUrl ?? '').href ?? undefined,
    };
  });
  useEffect(() => {
    void model
      ?.availability()
      .then((v) => enable(v === 'available'))
      .catch(() => {});
    return () => pool.cancelAll();
  }, [pool]);
  useEffect(() => {
    const warn = () => fail('Another tab changed this board. Export your work before reloading.');
    function changed(event: StorageEvent) {
      if (event.key === key && event.newValue !== last.current) warn();
    }
    window.addEventListener('storage', changed);
    function leave(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    if (failed || busy.length) window.addEventListener('beforeunload', leave);
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('beforeunload', leave);
    };
  }, [key, failed, busy.length]);
  useEffect(() => {
    if (loaded.error) return;
    try {
      const snapshot = JSON.stringify(plan);
      if (localStorage.getItem(key) !== last.current) {
        queueMicrotask(() =>
          fail('Another tab changed this board. Export your work before reloading.'),
        );
        return;
      }
      if (snapshot !== last.current) localStorage.setItem(key, snapshot);
      last.current = snapshot;
      queueMicrotask(() => fail(''));
    } catch {
      queueMicrotask(() =>
        fail('Storage is unavailable or full. Download your board to keep your changes.'),
      );
    }
  }, [plan, key, loaded]);
  function update(p: Partial<Plan>) {
    set((old) => ({ ...old, ...p }));
  }
  function edit(id: string, p: Partial<Slot>) {
    set((old) => ({ ...old, slots: old.slots.map((s) => (s.id === id ? { ...s, ...p } : s)) }));
  }
  function add(s: Slot) {
    if (slots.length >= 12)
      return toast('This workspace has 12 agents. Switch workspaces to add more.');
    update({
      slots: [...slots, s],
      view: view === 'Pipeline' || view === 'Split' || menu === 'review' ? 'Focus' : view,
    });
    select(s.id);
    show('');
    requestAnimationFrame(() => document.getElementById('role-' + s.id)?.focus());
  }
  function record(s: Slot) {
    const service =
      s.provider === 'local'
        ? 'Browser AI'
        : s.provider === 'gguf'
          ? 'Local GGUF'
          : (options.find((o) => o.id === s.provider)?.name ?? 'Other service');
    const event = logRun(s, service);
    // Use the most recent plan so simultaneous completions never overwrite each other.
    set((old) => ({ ...old, activity: appendRun(old.activity, event) }));
    if (event.kind === 'manual') toast('Run logged for ' + event.role + '. Undo in Agent usage.');
  }
  function changeHistory(f: (old: Run[]) => Run[]) {
    set((old) => ({ ...old, activity: f(old.activity ?? []) }));
  }
  function run(s: Slot) {
    if (!ready(s) || !(brief.trim() || s.task.trim())) return;
    signalError((old) => ({ ...old, [s.id]: '' }));
    pool.enqueue(s.id, async (signal) => {
      edit(s.id, { stage: 'In progress' });
      const preview = (v: string) => stream((old) => ({ ...old, [s.id]: v }));
      try {
        const result = await executeLocal(s.provider, file, prompt(brief, s), signal, preview);
        signal.throwIfAborted();
        if (result.limited) toast('Reached the 256-token output limit.');
        edit(s.id, { answer: result.answer, stage: 'Done' });
        record(s);
      } catch (error) {
        edit(s.id, { stage: s.stage });
        if (!signal.aborted) signalError((old) => ({ ...old, [s.id]: modelError(error) }));
      } finally {
        preview('');
      }
    });
  }
  const local = slots.filter(
    (s) => ready(s) && (s.task.trim() || brief.trim()) && !s.answer && !busy.includes(s.id),
  );
  function card(s: Slot) {
    const i = slots.indexOf(s),
      target = options.find((o) => o.id === s.provider),
      url = inspectUrl(target?.officialUrl ?? '').href;
    const working = busy.includes(s.id);

    async function copy() {
      try {
        await navigator.clipboard.writeText(prompt(brief, s));
        toast(
          desktop
            ? 'Prompt copied. Paste it in the provider panel or browser.'
            : 'Prompt copied. Paste it in your AI tab.',
        );
      } catch {
        select(s.id);
        show('copy');
      }
    }
    return (
      <article
        key={s.id}
        className={'station tint' + (i % 4)}
        onDragOver={(e) => {
          if (dragged.current) e.preventDefault();
        }}
        onDrop={(e) => {
          if (!dragged.current) return;
          e.preventDefault();
          move(dragged.current, i);
          dragged.current = '';
        }}
      >
        <div className="line">
          {view === 'Grid' && (
            <span
              className="handle"
              aria-hidden="true"
              draggable
              title="Drag to reorder"
              onDragStart={(e) => {
                dragged.current = s.id;
                e.dataTransfer.setData('text/plain', s.id);
              }}
              onDragEnd={() => {
                dragged.current = '';
              }}
            >
              <GripVertical />
            </span>
          )}
          <span className="station-index" aria-hidden>
            {String(i + 1).padStart(2, '0')}
          </span>
          <div className="identity">
            <input
              id={'role-' + s.id}
              aria-label="Agent role"
              value={s.role}
              placeholder="Name your agent"
              maxLength={70}
              disabled={working}
              onChange={(e) => edit(s.id, { role: e.target.value })}
            />
            <select
              aria-label="AI service"
              disabled={working}
              value={s.provider}
              onChange={(e) => {
                edit(s.id, { provider: e.target.value, account: undefined });
                signalError((old) => ({ ...old, [s.id]: '' }));
                if (e.target.value === 'gguf' && !file && !busy.length) show('engine');
              }}
            >
              {!target && s.provider !== 'local' && s.provider !== 'gguf' && (
                <option value={s.provider}>Choose service</option>
              )}
              {groups.map(([label, ids]) => (
                <optgroup key={label} label={label}>
                  {options
                    .filter((o) => ids.includes(o.id))
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </optgroup>
              ))}
              {options
                .filter((o) => !groups.some(([, ids]) => ids.includes(o.id)))
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              <option value="gguf">Local GGUF file{file ? ' · ' + file.name : ''}</option>
              <option value="local" disabled={!available}>
                Browser AI{available ? '' : ' · unavailable'}
              </option>
            </select>
          </div>
          <button
            aria-label={'Options for ' + s.role}
            disabled={working}
            onClick={() => {
              select(s.id);
              show('agent');
            }}
          >
            <Ellipsis />
          </button>
        </div>
        <RunActions
          agent={s}
          count={activity.filter((event) => event.slot === s.id).length}
          account={() => {
            select(s.id);
            show('account');
          }}
          log={() => record(s)}
        />
        <label>
          Assignment
          <textarea
            rows={view === 'Focus' ? 5 : 2}
            disabled={working}
            value={s.task}
            placeholder="What should this agent do?"
            onChange={(e) => edit(s.id, { task: e.target.value })}
          />
        </label>
        <div className="line actions">
          {s.provider === 'local' || s.provider === 'gguf' ? (
            working ? (
              <button onClick={() => pool.stop(s.id)}>
                <Square />
                Stop
              </button>
            ) : !ready(s) ? (
              <button className="launch" disabled={busy.length > 0} onClick={() => show('engine')}>
                Set up local AI
              </button>
            ) : (
              <button
                className="launch"
                disabled={!(brief.trim() || s.task.trim())}
                onClick={() => {
                  if (!s.answer || confirm('Replace this result?')) void run(s);
                }}
              >
                <Play />
                Run locally
              </button>
            )
          ) : (
            <>
              <button
                disabled={!brief.trim() && !s.task.trim()}
                onClick={() => void copy()}
                aria-label="Copy prompt"
                title="Copy prompt"
              >
                <Copy />
                Copy
              </button>
              {url ? (
                <a
                  className="launch"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={url}
                  onClick={(event) => {
                    if (brief.trim() || s.task.trim()) void copy();
                    if (desktop && launchPanel(s, url, toast)) event.preventDefault();
                    if (s.stage === 'Ready') edit(s.id, { stage: 'In progress' });
                  }}
                >
                  {brief.trim() || s.task.trim() ? 'Copy & open' : 'Open'} <ArrowUpRight />
                </a>
              ) : (
                <span>Choose service</span>
              )}
            </>
          )}
        </div>
        <div className="result-box">
          {!s.answer && !working && (
            <button
              className="paste"
              title="Paste from clipboard"
              onClick={async () => {
                const input = document.getElementById(
                  'reply-' + s.id,
                ) as HTMLTextAreaElement | null;
                try {
                  const answer = await navigator.clipboard.readText();
                  if (answer.trim() && input?.value === '') edit(s.id, { answer, stage: 'Done' });
                  else input?.focus();
                } catch {
                  input?.focus();
                  toast('Paste your answer into Result using the keyboard or touch menu.');
                }
              }}
            >
              <ClipboardPaste /> Paste
            </button>
          )}
          <label>
            Result
            <textarea
              id={'reply-' + s.id}
              rows={view === 'Split' ? 8 : view === 'Focus' ? 10 : 2}
              disabled={working}
              value={working ? streams[s.id] || 'Queued…' : s.answer}
              placeholder={working ? 'Working locally…' : 'Paste a response or write notes…'}
              onChange={(e) =>
                edit(s.id, {
                  answer: e.target.value,
                  stage: e.target.value.trim() ? 'Done' : s.stage === 'Done' ? 'Ready' : s.stage,
                })
              }
            />
          </label>
        </div>
        {errors[s.id] && <small role="alert">{errors[s.id]}</small>}
        <div className="line foot">
          <select
            aria-label="Task status"
            disabled={working}
            value={s.stage}
            onChange={(e) => edit(s.id, { stage: e.target.value as Slot['stage'] })}
          >
            {stages.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {s.answer.trim() && (
            <>
              <button
                title="Save to Notes"
                aria-label="Save to Notes"
                onClick={async () => {
                  const now = nowIso();
                  try {
                    await saveNote({
                      id: createId('note'),
                      title: s.role + ' · ' + (brief || s.task).slice(0, 50),
                      body: s.answer,
                      folderId: null,
                      tags: ['agent'],
                      pinned: false,
                      workspaceIds: space ? [space] : [],
                      agentIds: [],
                      promptIds: [],
                      createdAt: now,
                      updatedAt: now,
                    });
                    toast('Saved to Notes.');
                  } catch {
                    toast('Could not save note. Export your board.');
                  }
                }}
              >
                <NotebookPen />
              </button>
              <button
                onClick={() => {
                  select(s.id);
                  show('handoff');
                }}
              >
                Hand off <ArrowRight />
              </button>
            </>
          )}
        </div>
      </article>
    );
  }
  return (
    <div className="desk">
      <header>
        {!desktop && (
          <a className="word" href="#/">
            <img
              src={import.meta.env.BASE_URL + 'brand/symbol.svg'}
              width="34"
              height="34"
              alt=""
            />
            AGORA <span className="version">2.7</span>
          </a>
        )}
        <select
          aria-label="Workspace"
          disabled={busy.length > 0}
          value={space}
          onChange={(e) => {
            if (e.target.value === 'new') location.hash = '#/workspaces';
            else void patchSettings({ activeWorkspaceId: e.target.value });
          }}
        >
          {!space && <option value="">Personal</option>}
          {spaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
          <option value="new">Manage workspaces…</option>
        </select>
        <button
          className="search-button"
          title="Quick commands"
          aria-keyshortcuts="Control+k Meta+k"
          onClick={() => useAgora.getState().setCommandOpen(true)}
        >
          <Search />
          <span>Search</span>
          <kbd>Ctrl K</kbd>
        </button>
        <a className="library-home-link" href="#/home" aria-label="Library" title="Library home">
          <LibraryBig />
          <span>Library</span>
        </a>
        {!desktop && (
          <button
            className="install-button"
            title="Install AGORA"
            aria-label="Install AGORA"
            onClick={() => show('install')}
          >
            <MonitorDown />
            <span>Install</span>
          </button>
        )}
        <button
          className="engine"
          aria-label="Local AI"
          title="Local AI"
          disabled={busy.length > 0}
          onClick={() => show('engine')}
        >
          <Cpu />
          <span>Local AI</span>
        </button>
        <button
          disabled={busy.length > 0}
          aria-label="Tools"
          title="Tools"
          onClick={() => show('tools')}
        >
          <Settings2 />
          <span>Tools</span>
        </button>
      </header>
      <main tabIndex={-1} id="main">
        <div className="workspace-intro">
          <div className="work-heading">
            <small className="overline">
              <i />
              {slots.length} {slots.length === 1 ? 'agent' : 'agents'} ·{' '}
              {team ? team.mode + ' run' : done + (done === 1 ? ' task done' : ' tasks done')}
            </small>
            <h1>Team dashboard</h1>
          </div>
          <TeamMap slots={slots} open={() => show('map')} />
          <div className="project-controls">
            <button
              className="create-project"
              disabled={busy.length > 0}
              onClick={() => show('project')}
            >
              <FolderPlus />
              New project
            </button>
            <button
              className="primary"
              disabled={slots.length >= 12}
              onClick={() => add(agent('', 'muse-web'))}
            >
              <Plus />
              Add agent
            </button>
          </div>
        </div>
        {failed && (
          <p role="alert" className="recovery">
            {failed} <button onClick={() => show('export')}>Export a copy</button>
          </p>
        )}
        <div className="brief-usage">
          <div className="briefbox">
            <div className="line">
              <strong>
                <Layers />
                Shared brief
              </strong>
              <button
                className="open-library"
                disabled={busy.length > 0}
                onClick={() => show('library')}
              >
                <BookOpen aria-hidden /> Prompt library
              </button>
              <button
                className="open-library api-chat"
                onClick={() => {
                  if (panelBridge?.chat) panelBridge.chat();
                  else
                    window.open(
                      import.meta.env.BASE_URL + 'api-chat/',
                      '_blank',
                      'noopener,noreferrer',
                    );
                }}
              >
                <MessageSquareText aria-hidden /> API chat
              </button>
              <small role="status">
                {failed ? (
                  'Unsaved · export now'
                ) : (
                  <>
                    <Check />
                    Saved locally
                  </>
                )}
              </small>
            </div>
            <textarea
              rows={2}
              aria-label="Shared brief"
              disabled={busy.length > 0}
              value={brief}
              onChange={(e) => update({ brief: e.target.value })}
              placeholder="Describe the goal, audience and format for every agent…"
            />
          </div>
          <UsageSummary team={slots} runs={activity} open={() => show('usage')} />
        </div>
        <div className="line views">
          <div>
            {modes.map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={view === name}
                onClick={() => update({ view: name })}
              >
                <Icon />
                {name}
              </button>
            ))}
          </div>
          <button
            className="start-team"
            disabled={!team && busy.length > 0}
            onClick={() => show('run')}
          >
            <Play />
            {!team
              ? 'Run team'
              : countDone(team) === team.steps.length
                ? 'Team report'
                : (teamControl.running ? 'Running ' : 'Resume run ') +
                  countDone(team) +
                  '/' +
                  team.steps.length}
          </button>
          {desktop && (
            <button className="open-team" onClick={() => show('sessions')}>
              <Layers />
              Open team
            </button>
          )}
          {local.length > 0 && (
            <button className="primary" onClick={() => local.forEach((s) => void run(s))}>
              Run local ({local.length})
            </button>
          )}
          {results > 0 && (
            <button className="combine" onClick={() => show('review')}>
              <GitMerge />
              Review ({results})
            </button>
          )}
          {view === 'Grid' && (
            <select
              aria-label="Grid card size"
              className="grid-size"
              value={density}
              onChange={(e) => {
                setDensity(e.target.value);
                try {
                  localStorage.setItem('agora:grid:columns', e.target.value);
                } catch {
                  toast('Grid size will reset when you reload.');
                }
              }}
            >
              <option value="auto">Auto grid</option>
              <option value="roomy">Wide cards</option>
              <option value="dense">Compact</option>
            </select>
          )}
          <button aria-label="Export board" title="Export board" onClick={() => show('export')}>
            <Download />
          </button>
        </div>
        <div className="guidance">
          <p className="hint">
            {team
              ? countDone(team) === team.steps.length
                ? 'Team run complete. Open Team report to read and export the results.'
                : team.mode + ' · Resume your run to save results. Each saved step counts once.'
              : slots.every((s) => s.provider === 'gguf' || s.provider === 'local')
                ? 'Run on this device. Verify model answers before using them.'
                : desktop
                  ? 'Each supported agent opens its own temporary panel. Paste and send the task there, then log the completed run here.'
                  : 'Each service opens in a new tab. Use separate browser profiles for different accounts.'}
          </p>
          <small>
            <progress
              max={team?.steps.length ?? slots.length}
              value={team ? countDone(team) : done}
              aria-label="Team progress"
            />
            {team ? countDone(team) : done}/{team?.steps.length ?? slots.length} done
          </small>
        </div>
        {view === 'Split' ? (
          <Split plan={plan} update={update} card={card} />
        ) : view === 'Grid' ? (
          <>
            <nav className="jump" aria-label="Jump to agent">
              {slots.map((s, i) => (
                <button
                  key={s.id}
                  className={'tint' + (i % 4)}
                  onClick={() => {
                    const input = document.getElementById('role-' + s.id);
                    input?.closest('article')?.scrollIntoView({ block: 'start' });
                    input?.focus({ preventScroll: true });
                  }}
                >
                  <AgentNumber index={i} />
                  {s.role || 'Untitled'}
                </button>
              ))}
            </nav>
            <div className="tiles agent-grid" data-width={density}>
              {slots.map(card)}
            </div>
          </>
        ) : view === 'Focus' ? (
          <div className="focusgrid">
            <nav>
              {slots.map((s, i) => (
                <button
                  className={'tint' + (i % 4)}
                  key={s.id}
                  aria-pressed={s.id === selected.id}
                  onClick={() => select(s.id)}
                >
                  <AgentNumber index={i} />
                  {s.role || 'Untitled'}
                </button>
              ))}
            </nav>
            {card(selected)}
          </div>
        ) : (
          <div className="tiles lanes">
            {stages.map((stage, n) => (
              <section
                key={stage}
                onDragOver={(e) => {
                  if (dragged.current) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (!dragged.current || busy.includes(dragged.current)) return;
                  e.preventDefault();
                  edit(dragged.current, { stage });
                  dragged.current = '';
                  toast('Moved to ' + stage + '.');
                }}
              >
                <h2>
                  {stage} · {slots.filter((s) => s.stage === stage).length}
                </h2>
                {slots
                  .filter((s) => s.stage === stage)
                  .map((s) => (
                    <div
                      className="ticket"
                      key={s.id}
                      draggable={!busy.includes(s.id)}
                      onDragStart={(e) => {
                        dragged.current = s.id;
                        e.dataTransfer.setData('text/plain', s.id);
                      }}
                      onDragEnd={() => {
                        dragged.current = '';
                      }}
                    >
                      <button
                        onClick={() => {
                          select(s.id);
                          update({ view: 'Focus' });
                        }}
                      >
                        {s.role || 'Untitled'}
                        <ArrowUpRight />
                      </button>
                      <p>{s.task || brief || 'No assignment'}</p>
                      <button
                        disabled={busy.includes(s.id)}
                        onClick={() => edit(s.id, { stage: stages[(n + 1) % 3] })}
                      >
                        {['Start', 'Complete', 'Reopen'][n]} <ArrowRight />
                      </button>
                    </div>
                  ))}
              </section>
            ))}
          </div>
        )}
      </main>
      {menu === 'sessions' && (
        <TeamPanels
          close={() => show('')}
          options={slots.map((slot) => {
            const choice = options.find((o) => o.id === slot.provider);
            return {
              slot,
              name: choice?.name ?? '',
              url: inspectUrl(choice?.officialUrl ?? '').href ?? '',
            };
          })}
        />
      )}
      {menu === 'run' && (
        <TeamRunDialog
          run={team}
          control={teamControl}
          choices={participants}
          brief={brief}
          close={() => show('')}
          destination={(id) =>
            inspectUrl(options.find((o) => o.id === id)?.officialUrl ?? '').href ?? undefined
          }
          setup={() => {
            teamControl.stop();
            show('run-setup');
          }}
          failed={failed}
          toast={toast}
        />
      )}
      {menu === 'usage' && (
        <UsageDialog
          team={slots}
          runs={activity}
          close={() => show('')}
          remove={(id) => changeHistory((old) => old.filter((e) => e.id !== id))}
          clear={() => changeHistory(() => [])}
        />
      )}
      {menu === 'account' && (
        <AccountDialog
          agent={selected}
          close={() => show('')}
          save={(account) => {
            edit(selected.id, { account });
            show('');
          }}
        />
      )}
      {menu === 'library' && (
        <LibraryDialog
          onClose={() => show('')}
          targets={slots.map((s, i) => ({
            id: s.id,
            name: i + 1 + ' · ' + (s.role || 'Untitled'),
          }))}
          onUse={(item, id) => {
            const slot = slots.find((s) => s.id === id);
            const original = slot ? slot.task : brief;
            const next = original + (original ? '\n\n' : '') + item.body;
            if (next.length > 50000)
              return toast(
                'The combined text exceeds 50,000 characters. Shorten it before adding.',
              );
            if (slot) {
              edit(id, { task: next, stage: 'Ready' });
              focusAgent(id);
            } else {
              update({ brief: next });
              show('');
            }
            toast('Prompt added to ' + (slot?.role || (slot ? 'agent' : 'shared brief')) + '.');
          }}
        />
      )}
      {menu === 'map' && (
        <Dialog title="Team map" onClose={() => show('')}>
          <div className="kit">
            <p>Select an agent to focus on its assignment.</p>
            {slots.map((s, i) => (
              <button
                key={s.id}
                className={'member tint' + (i % 4)}
                onClick={() => focusAgent(s.id)}
              >
                <AgentNumber index={i} />
                <span>
                  {s.role || 'Untitled'}
                  <small>
                    {options.find((p) => p.id === s.provider)?.name ??
                      (s.provider === 'gguf'
                        ? 'Local model'
                        : s.provider === 'local'
                          ? 'Browser AI'
                          : 'Choose service')}
                  </small>
                </span>
                <small>{busy.includes(s.id) ? 'Working' : s.stage}</small>
                <ArrowRight />
              </button>
            ))}
            <button
              onClick={() => {
                void patchSettings({ animations: !useAgora.getState().settings?.animations });
              }}
            >
              {useAgora.getState().settings?.animations ? 'Pause animations' : 'Enable animations'}
            </button>
          </div>
        </Dialog>
      )}
      {menu === 'install' && (
        <Dialog title="Install AGORA" onClose={() => show('')}>
          <Install
            install={
              install
                ? () => {
                    show('');
                    install();
                  }
                : undefined
            }
          />
        </Dialog>
      )}
      {menu === 'run-setup' && (
        <Dialog title="Local AI" onClose={() => show('run')}>
          <LocalSetup
            file={file}
            attach={attach}
            native={available}
            close={() => show('run')}
            enable={() => show('run')}
            forRun
          />
        </Dialog>
      )}
      {menu === 'engine' && (
        <Dialog title="Local AI" onClose={() => show('')}>
          <LocalSetup
            file={file}
            attach={attach}
            native={available}
            close={() => show('')}
            enable={(provider) => {
              update({ slots: slots.map((s) => ({ ...s, provider, account: undefined })) });
              show('');
            }}
          />
        </Dialog>
      )}
      {menu === 'project' && (
        <Dialog title="New project" onClose={() => show('')}>
          <Projects close={() => show('')} />
        </Dialog>
      )}
      {menu === 'review' && (
        <Dialog title="Review results" onClose={() => show('')}>
          <Review slots={slots} add={add} />
        </Dialog>
      )}
      {menu === 'export' && (
        <Dialog title="Export board" onClose={() => show('')}>
          <ExportBoard
            plan={plan}
            name={spaces.find((w) => w.id === space)?.name ?? 'Personal'}
            label={(s) =>
              s.provider === 'local'
                ? 'Browser AI'
                : s.provider === 'gguf'
                  ? 'Local GGUF'
                  : (options.find((o) => o.id === s.provider)?.name ?? 'Unknown service')
            }
          />
        </Dialog>
      )}
      {['tools', 'handoff', 'agent', 'copy'].includes(menu) && (
        <Dialog
          title={
            menu === 'tools'
              ? 'Workspace tools'
              : menu === 'handoff'
                ? 'Pass result to…'
                : menu === 'copy'
                  ? 'Copy manually'
                  : 'Agent options'
          }
          onClose={() => show('')}
        >
          {menu === 'tools' ? (
            <>
              <div className="toolset">
                {[
                  ['workspaces', 'Workspaces'],
                  ['agents', 'Agent profiles'],
                  ['notes', 'Notes'],
                  ['prompts', 'Prompts'],
                  ['providers', 'AI services'],
                  ['settings', 'Settings'],
                  ['home', 'Library home'],
                  ['profiles', 'Account profiles'],
                  ['privacy', 'Privacy'],
                ].map(([path, label]) => (
                  <a key={path} href={'#/' + path}>
                    {label}
                    <ArrowRight />
                  </a>
                ))}
              </div>
              <p>
                Boards are stored unencrypted on this device. Export separately before clearing site
                data. Local AI supports a compatible on-device browser model or a GGUF chat file you
                choose.
              </p>
            </>
          ) : menu === 'copy' ? (
            <textarea
              readOnly
              rows={10}
              onFocus={(e) => e.target.select()}
              value={prompt(brief, selected)}
            />
          ) : menu === 'handoff' ? (
            <>
              {slots
                .filter((s) => s !== selected)
                .map((s) => (
                  <button
                    key={s.id}
                    disabled={busy.includes(s.id)}
                    onClick={() => {
                      edit(s.id, {
                        task: s.task + '\n\nFrom ' + selected.role + ':\n' + selected.answer,
                        stage: 'Ready',
                      });
                      select(s.id);
                      update({ view: 'Focus' });
                      show('');
                    }}
                  >
                    {s.role || 'Untitled'}
                  </button>
                ))}
              <button
                onClick={() =>
                  add(agent('Reviewer', 'claude', 'Review this response:\n' + selected.answer))
                }
              >
                New reviewer
              </button>
            </>
          ) : (
            <>
              <button
                disabled={slots.length >= 12}
                onClick={() => add(agent(selected.role + ' 2', selected.provider, selected.task))}
              >
                Duplicate agent
              </button>
              <button
                disabled={slots.indexOf(selected) === 0}
                onClick={() => {
                  move(selected.id, slots.indexOf(selected) - 1);
                  show('');
                }}
              >
                <ArrowUp /> Move earlier
              </button>
              <button
                disabled={slots.indexOf(selected) === slots.length - 1}
                onClick={() => {
                  move(selected.id, slots.indexOf(selected) + 1);
                  show('');
                }}
              >
                <ArrowDown /> Move later
              </button>
              <button
                disabled={slots.length === 1}
                onClick={() => {
                  if (confirm('Remove this assignment and result?')) {
                    update({ pair: undefined, slots: slots.filter((s) => s !== selected) });
                    show('');
                  }
                }}
              >
                Remove agent
              </button>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
