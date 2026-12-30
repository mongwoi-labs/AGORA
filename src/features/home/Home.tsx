import type { ReactNode } from 'react';
import {
  ArrowUpRight,
  FilePlus2,
  Columns2,
  SquareTerminal,
  Layers,
  NotebookPen,
  ArrowRight,
  Star,
} from 'lucide-react';
import { navigate } from '../../app/router';
import { useAgora } from '../../app/store';
import { AgoraSphere } from '../sphere/AgoraSphere';
import { DEFAULT_DASHBOARD } from '../../domain/defaults';
export function Home() {
  const {
    settings,
    profiles,
    providers,
    workspaces,
    prompts,
    notes,
    recents,
    requestLeave,
    touchRecent,
  } = useAgora();
  const active =
    workspaces.find((w) => w.id === settings?.activeWorkspaceId && !w.archived) ??
    workspaces.find((w) => !w.archived);
  const profile = profiles.find((p) => p.id === settings?.activeProfileId);
  const list = providers
    .filter(
      (p) =>
        p.favorite ||
        active?.providerIds.includes(p.id) ||
        p.workspaceIds.includes(active?.id ?? '') ||
        profile?.shortcutProviderIds.includes(p.id),
    )
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const blocks: Record<string, ReactNode> = {
    continue: (
      <section key="continue" className="desk panel">
        <div className="row">
          <span className="badge">
            {active?.name ?? 'No workspace'} &nbsp; / &nbsp; {profile?.name ?? 'No profile'}
          </span>
        </div>
        <h2>What will you explore?</h2>
        <div className="row">
          <button
            className="btn btn-primary"
            onClick={() => navigate({ id: 'notes', param: 'new' })}
          >
            <FilePlus2 />
            New note
          </button>
          <button className="btn" onClick={() => navigate({ id: 'prompts', param: 'new' })}>
            <SquareTerminal />
            New prompt
          </button>
          <button className="btn" onClick={() => navigate({ id: 'compare' })}>
            <Columns2 />
            Compare answers
          </button>
        </div>
        {recents.length > 0 && (
          <div className="row recent">
            Recent{' '}
            {recents.slice(0, 4).map((r) => (
              <button
                key={r.id}
                className="badge"
                onClick={() =>
                  navigate({
                    id: (
                      {
                        note: 'notes',
                        provider: 'providers',
                        prompt: 'prompts',
                        agent: 'agents',
                        workspace: 'workspace',
                        comparison: 'compare',
                      } as const
                    )[r.kind],
                    param: r.targetId,
                  })
                }
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </section>
    ),
    providers: (
      <section className="stack launch" key="providers">
        <div className="row">
          <h2>Quick launch</h2>
          <a href="#/providers">All providers →</a>
        </div>
        <div className="launch-grid">
          {(list.length ? list : providers.slice(0, 4)).map((p) => (
            <button
              key={p.id}
              className="card"
              onClick={() => {
                void touchRecent({ kind: 'provider', targetId: p.id, label: p.name });
                requestLeave(p.officialUrl, p.name);
              }}
            >
              <span>{p.customIcon || p.name[0]}</span>
              {p.name}
              {p.favorite ? <Star size={16} /> : <ArrowUpRight size={16} />}
            </button>
          ))}
        </div>
      </section>
    ),
    workspaces: (
      <section className="panel stack" key="workspaces">
        <Layers />
        <h2>Workspaces</h2>
        {workspaces
          .filter((w) => !w.archived)
          .slice(0, 4)
          .map((w) => (
            <a key={w.id} href={'#/workspace/' + encodeURIComponent(w.id)}>
              {w.icon} {w.name}
            </a>
          ))}
        <a href="#/workspaces">
          Manage <ArrowRight />
        </a>
      </section>
    ),
    prompts: (
      <section className="panel stack" key="prompts">
        <SquareTerminal />
        <h2>Prompts · {prompts.length}</h2>
        {[...prompts]
          .sort(
            (a, b) =>
              Number(b.favorite) - Number(a.favorite) || b.updatedAt.localeCompare(a.updatedAt),
          )
          .slice(0, 3)
          .map((p) => (
            <a key={p.id} href={'#/prompts/' + encodeURIComponent(p.id)}>
              {p.title}
            </a>
          ))}
        <a href="#/prompts">
          Prompt studio <ArrowRight />
        </a>
      </section>
    ),
    notes: (
      <section className="panel stack" key="notes">
        <NotebookPen />
        <h2>Notes · {notes.length}</h2>
        {notes.length === 0 && (
          <p className="muted">Capture a question, a source or an idea for later.</p>
        )}
        {[...notes]
          .sort(
            (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
          )
          .slice(0, 3)
          .map((n) => (
            <a key={n.id} href={'#/notes/' + encodeURIComponent(n.id)}>
              {n.title || 'Untitled'}
            </a>
          ))}
        <a href="#/notes">
          Open notes <ArrowRight />
        </a>
      </section>
    ),
    sphere: <AgoraSphere key="sphere" />,
  };
  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      {Array.from(new Set([...(settings?.dashboardOrder ?? []), ...DEFAULT_DASHBOARD]))
        .filter((id) => DEFAULT_DASHBOARD.includes(id))
        .map((id) => blocks[id])}
    </div>
  );
}
