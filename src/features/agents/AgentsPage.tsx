import { useState } from 'react';
import { useAgora } from '../../app/store';
import { createId, nowIso } from '../../domain/ids';
import type { AgentProfile } from '../../domain/types';

const empty = (): AgentProfile => {
  const stamp = nowIso();
  return {
    id: createId('agt'),
    name: '',
    description: '',
    role: '',
    providerId: 'chatgpt',
    link: '',
    instructions: '',
    systemPromptNotes: '',
    project: '',
    workflows: [],
    icon: '◇',
    favorite: false,
    resources: [],
    teamIds: [],
    workspaceIds: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
};

export function AgentsPage() {
  const agents = useAgora((s) => s.agents);
  const teams = useAgora((s) => s.teams);
  const providers = useAgora((s) => s.providers);
  const saveAgent = useAgora((s) => s.saveAgent);
  const deleteAgent = useAgora((s) => s.deleteAgent);
  const saveTeam = useAgora((s) => s.saveTeam);
  const toast = useAgora((s) => s.toast);
  const requestLeave = useAgora((s) => s.requestLeave);
  const [draft, setDraft] = useState<AgentProfile>(empty());

  return (
    <div className="stack">
      <header>
        <h1>Agent studio</h1>
        <p className="muted">
          Profiles for GPTs, Claude projects, Grok, and custom agents. AGORA stores references. It
          does not control external agents.
        </p>
      </header>
      <div className="grid-cards">
        {agents.map((agent) => (
          <article className="card stack" key={agent.id}>
            <h2>
              {agent.icon} {agent.name}
            </h2>
            <p>{agent.role}</p>
            <p className="muted">{agent.description}</p>
            <div className="row">
              <button className="btn" type="button" onClick={() => setDraft(agent)}>
                Edit
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => void saveAgent({ ...agent, favorite: !agent.favorite })}
              >
                {agent.favorite ? 'Unfavorite' : 'Favorite'}
              </button>
              {agent.link ? (
                <button className="btn" type="button" onClick={() => requestLeave(agent.link, agent.name)}>
                  Open link
                </button>
              ) : null}
              <button className="btn btn-danger" type="button" onClick={() => void deleteAgent(agent.id)}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault();
          void saveAgent(draft)
            .then(() => {
              toast('Agent saved.');
              setDraft(empty());
            })
            .catch((error: unknown) => toast(error instanceof Error ? error.message : 'Could not save agent.'));
        }}
      >
        <h2>{agents.some((a) => a.id === draft.id) ? 'Edit agent' : 'New agent'}</h2>
        <label className="field">
          Name
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
        </label>
        <label className="field">
          Role
          <input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} />
        </label>
        <label className="field">
          Description
          <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        </label>
        <label className="field">
          Provider
          <select value={draft.providerId} onChange={(e) => setDraft({ ...draft, providerId: e.target.value })}>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Official or shared https link
          <input value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} />
        </label>
        <label className="field">
          Instructions
          <textarea value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} />
        </label>
        <label className="field">
          System-prompt notes
          <textarea
            value={draft.systemPromptNotes}
            onChange={(e) => setDraft({ ...draft, systemPromptNotes: e.target.value })}
          />
        </label>
        <label className="field">
          Project
          <input value={draft.project} onChange={(e) => setDraft({ ...draft, project: e.target.value })} />
        </label>
        <label className="field">
          Workflows, comma separated
          <input
            value={draft.workflows.join(', ')}
            onChange={(e) =>
              setDraft({
                ...draft,
                workflows: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
        </label>
        <button className="btn btn-primary" type="submit">
          Save agent
        </button>
      </form>
      <section className="panel stack">
        <h2>Virtual teams</h2>
        <p className="muted">Teams are local groupings for discovery. They do not run agents.</p>
        {teams.map((team) => (
          <article key={team.id} className="card">
            <h3>{team.name}</h3>
            <p>{team.purpose}</p>
            <div className="row">
              {agents.map((agent) => {
                const on = team.agentIds.includes(agent.id);
                return (
                  <button
                    key={agent.id}
                    className="btn"
                    type="button"
                    onClick={() =>
                      void saveTeam({
                        ...team,
                        agentIds: on
                          ? team.agentIds.filter((id) => id !== agent.id)
                          : [...team.agentIds, agent.id],
                      })
                    }
                  >
                    {on ? '✓ ' : ''}
                    {agent.name}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
