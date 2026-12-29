import type { ReactNode } from 'react';
import { navigate } from '../../app/router';
import { useAgora } from '../../app/store';
import { AgoraSphere } from '../sphere/AgoraSphere';

export function Home() {
  const settings = useAgora((s) => s.settings);
  const providers = useAgora((s) => s.providers);
  const workspaces = useAgora((s) => s.workspaces);
  const prompts = useAgora((s) => s.prompts);
  const notes = useAgora((s) => s.notes);
  const recents = useAgora((s) => s.recents);
  const requestLeave = useAgora((s) => s.requestLeave);
  const active = workspaces.find((w) => w.id === settings?.activeWorkspaceId);

  const blocks: Record<string, ReactNode> = {
    continue: (
      <section className="panel" key="continue">
        <h2>Continue</h2>
        <p className="muted">Active workspace: {active?.name ?? 'None selected'}</p>
        <div className="row">
          {recents.slice(0, 6).map((item) => (
            <span className="badge" key={item.id}>
              {item.label}
            </span>
          ))}
        </div>
      </section>
    ),
    providers: (
      <section className="panel" key="providers">
        <h2>{providers.some((p) => p.favorite) ? 'Favorite providers' : 'Providers'}</h2>
        <div className="grid-cards">
          {(providers.some((p) => p.favorite) ? providers.filter((p) => p.favorite) : providers)
            .slice(0, 6)
            .map((provider) => (
              <article className="card" key={provider.id}>
                <h3>{provider.name}</h3>
                <p className="muted">{provider.integrationStatus}</p>
                <button
                  className="btn"
                  type="button"
                  onClick={() => requestLeave(provider.officialUrl, provider.name)}
                >
                  Open official site
                </button>
              </article>
            ))}
        </div>
      </section>
    ),
    workspaces: (
      <section className="panel" key="workspaces">
        <h2>Workspaces</h2>
        <div className="row">
          {workspaces
            .filter((w) => !w.archived)
            .map((workspace) => (
              <button
                key={workspace.id}
                className="btn"
                type="button"
                onClick={() => navigate({ id: 'workspace', param: workspace.id })}
              >
                {workspace.icon} {workspace.name}
              </button>
            ))}
        </div>
      </section>
    ),
    prompts: (
      <section className="panel" key="prompts">
        <h2>Prompts</h2>
        <p>{prompts.length} local prompts, including starter templates.</p>
        <button className="btn" type="button" onClick={() => navigate({ id: 'prompts' })}>
          Open prompt studio
        </button>
      </section>
    ),
    notes: (
      <section className="panel" key="notes">
        <h2>Notes</h2>
        <p>{notes.length} notes on this device.</p>
        <button className="btn" type="button" onClick={() => navigate({ id: 'notes' })}>
          Open notes
        </button>
      </section>
    ),
    sphere: <AgoraSphere key="sphere" />,
  };

  return (
    <div className="stack">
      <header>
        <h1>Dashboard</h1>
        <p className="muted">Local-first work, organized for judgment rather than noise.</p>
      </header>
      {(settings?.dashboardOrder ?? Object.keys(blocks)).map((id) => blocks[id] ?? null)}
    </div>
  );
}
