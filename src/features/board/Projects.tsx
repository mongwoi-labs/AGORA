import { useState } from 'react';
import { Check, Download, FileText, ArrowRight } from 'lucide-react';
import { useAgora } from '../../app/store';
import { downloadText } from '../../app/search';
import { agent, schema, type Plan, type Slot } from './model';
import { combine, criteria, kits, makeProject, report, unpack } from './workflows';
export function Projects({ close }: { close: () => void }) {
  const [index, pick] = useState(0);
  const [name, setName] = useState('');
  const [brief, setBrief] = useState('');
  const [error, warn] = useState('');
  const [saving, save] = useState(false);
  const [restore, stage] = useState<ReturnType<typeof unpack>>();
  const { createWorkspace, patchSettings, deleteWorkspace } = useAgora();
  async function create() {
    save(true);
    try {
      const data = restore?.plan ?? makeProject(index, brief);
      const workspace = await createWorkspace(name.trim() || restore?.name || kits[index].title);
      try {
        localStorage.setItem('agora:board:1:' + workspace.id, JSON.stringify(data));
      } catch {
        await deleteWorkspace(workspace.id);
        throw Error();
      }
      await patchSettings({ activeWorkspaceId: workspace.id });
      close();
    } catch {
      warn('Could not save this project. Check local storage space and try again.');
      save(false);
    }
  }
  return (
    <form
      className="kit"
      onSubmit={(e) => {
        e.preventDefault();
        void create();
      }}
    >
      <p>Your current board stays in its workspace. Choose a team for a new one.</p>
      <label>
        Project name
        <input
          maxLength={100}
          value={name}
          placeholder={restore?.name || kits[index].title}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {restore ? (
        <div className="preview">
          <strong>{restore.name}</strong>
          {restore.plan.slots.length} agents · Review imported text before sharing it.
          <button type="button" onClick={() => stage(undefined)}>
            Cancel import
          </button>
        </div>
      ) : (
        <>
          <div className="choices">
            {kits.map((kit, i) => (
              <button
                type="button"
                key={kit.title}
                aria-pressed={i === index}
                onClick={() => pick(i)}
              >
                <strong>
                  {kit.title}
                  {i === index && <Check />}
                </strong>
                <span>{kit.description}</span>
              </button>
            ))}
          </div>
          <label>
            Shared brief
            <textarea
              rows={2}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Describe the outcome you want…"
            />
          </label>
          <details>
            <summary>Restore a board from a JSON backup</summary>
            <input
              type="file"
              aria-label="Import board"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                warn('');
                try {
                  if (f.size > 6 * 1024 * 1024) throw Error();
                  stage(unpack(await f.text()));
                } catch {
                  warn('Choose a valid AGORA board backup under 6 MB.');
                }
              }}
            />
          </details>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={saving} type="submit">
        {restore ? 'Restore as new project' : 'Create project'}
        <ArrowRight />
      </button>
    </form>
  );
}
export function ExportBoard({
  plan,
  name,
  label,
}: {
  plan: Plan;
  name: string;
  label: (s: Slot) => string;
}) {
  return (
    <div className="kit">
      <p>
        Includes card assignments and results. Team runs, usage and labels stay on this device. Use
        Export report inside a team run to save its results. Keep these unencrypted files private.
      </p>
      <button
        className="primary"
        onClick={() => downloadText('AGORA-workspace.md', report(plan, label), 'text/markdown')}
      >
        <FileText />
        Download Markdown
      </button>
      <button
        onClick={() =>
          downloadText(
            'AGORA-board.json',
            JSON.stringify(
              { format: 'agora-board-1', name: name.slice(0, 120), plan: schema.parse(plan) },
              null,
              2,
            ),
          )
        }
      >
        <Download />
        Save restorable JSON
      </button>
      <small>
        Restore from New project. Service shortcuts are referenced by ID. This file excludes account
        labels, usage history, model files and service credentials.
      </small>
    </div>
  );
}
export function Review({ slots, add }: { slots: Slot[]; add: (s: Slot) => void }) {
  const answers = slots.filter((s) => s.answer.trim());
  const [ids, set] = useState(answers.map((s) => s.id));
  const [index, pick] = useState(0);
  const included = answers.filter((s) => ids.includes(s.id));
  const task = combine(included, criteria[index][1]);
  return (
    <div className="kit">
      <p>
        Select responses for a follow-up assignment. Nothing is sent until you choose an AI and run
        it yourself.
      </p>
      {answers.map((s) => (
        <label key={s.id} className="excerpt">
          <input
            type="checkbox"
            checked={ids.includes(s.id)}
            onChange={(e) =>
              set(e.target.checked ? [...ids, s.id] : ids.filter((id) => id !== s.id))
            }
          />
          <span>
            <strong>{s.role || 'Untitled'}</strong>
            <span>{s.answer}</span>
          </span>
        </label>
      ))}
      <div className="row">
        {criteria.map(([title], i) => (
          <button key={title} aria-pressed={i === index} onClick={() => pick(i)}>
            {title}
          </button>
        ))}
      </div>
      <p>{criteria[index][1]}</p>
      <details>
        <summary>Preview assignment · {task.length.toLocaleString()} characters</summary>
        <pre>{task}</pre>
      </details>
      <button
        className="primary"
        disabled={!included.length || slots.length === 12}
        onClick={() =>
          add(
            agent(
              'Synthesis editor',
              included.every((s) => s.provider === 'gguf')
                ? 'gguf'
                : included.every((s) => s.provider === 'local')
                  ? 'local'
                  : 'claude',
              task,
            ),
          )
        }
      >
        Create review card
        <ArrowRight />
      </button>
      {slots.length === 12 && <p>Remove a card to make room for a reviewer.</p>}
    </div>
  );
}
