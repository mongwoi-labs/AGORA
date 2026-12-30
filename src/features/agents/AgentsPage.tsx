import { Assignments } from '../../design-system/Assignments';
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
  const param = useAgora((s) => s.route.param);
  const agents = useAgora((s) => s.agents);
  const teams = useAgora((s) => s.teams);
  const providers = useAgora((s) => s.providers);
  const saveAgent = useAgora((s) => s.saveAgent);
  const deleteAgent = useAgora((s) => s.deleteAgent);
  const saveTeam = useAgora((s) => s.saveTeam);
  const toast = useAgora((s) => s.toast);
  const requestLeave = useAgora((s) => s.requestLeave);
  const [draft, setDraft] = useState<AgentProfile>(agents.find((a) => a.id === param) ?? empty());

  return (
    <div className="stack">
      <header>
        <h1>Agent studio</h1>
        <p className="muted">
          Profiles for OpenAI Dots, GPTs, Claude projects, Grok, and custom agents. AGORA stores
          references. It does not control external agents.
        </p>
      </header>
      <div className="grid-cards">
        {agents.map((agent) => (
          <article className="card stack" key={agent.id}>
            <h2>
              {agent.icon} {agent.name}
            </h2>
            {agent.resources.map((r, i) => (
              <button className="btn" key={i} onClick={() => requestLeave(r.url, r.label)}>
                {r.label} ↗
              </button>
            ))}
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
                <button
                  className="btn"
                  type="button"
                  onClick={() => requestLeave(agent.link, agent.name)}
                >
                  Open link
                </button>
              ) : null}
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => confirm('Delete agent?') && void deleteAgent(agent.id)}
              >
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
            .catch((error: unknown) =>
              toast(error instanceof Error ? error.message : 'Could not save agent.'),
            );
        }}
      >
        <button
          className="btn"
          type="button"
          onClick={() =>
            setDraft({
              ...empty(),
              name: 'My Dot',
              role: 'OpenAI Dot',
              providerId: 'openai-dots',
              link: 'https://chatgpt.com/dots/start',
            })
          }
        >
          Start a Dots profile
        </button>
        <p className="muted">
          This shortcut opens the Dots start page in ChatGPT. Your instructions stay on this device.
        </p>
        <Assignments value={draft} change={(p) => setDraft({ ...draft, ...p })} />
        <label className="field">
          Icon
          <input
            maxLength={8}
            value={draft.icon}
            onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
          />
        </label>
        {draft.resources.map((r, i) => (
          <div key={i} className="row">
            {(['label', 'url'] as const).map((key) => (
              <input
                required
                key={key}
                aria-label={'Resource ' + key}
                placeholder={key}
                value={r[key]}
                maxLength={key === 'label' ? 120 : 2048}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    resources: draft.resources.map((item, j) =>
                      i === j ? { ...item, [key]: e.target.value } : item,
                    ),
                  })
                }
              />
            ))}
            <button
              className="btn"
              type="button"
              onClick={() =>
                setDraft({ ...draft, resources: draft.resources.filter((_, j) => i !== j) })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className="btn"
          type="button"
          disabled={draft.resources.length >= 30}
          onClick={() =>
            setDraft({ ...draft, resources: [...draft.resources, { label: '', url: '' }] })
          }
        >
          Add resource
        </button>
        <h2>{agents.some((a) => a.id === draft.id) ? 'Edit agent' : 'New agent'}</h2>
        <label className="field">
          Name
          <input
            maxLength={120}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            required
          />
        </label>
        <label className="field">
          Role
          <input
            maxLength={120}
            value={draft.role}
            onChange={(e) => setDraft({ ...draft, role: e.target.value })}
          />
        </label>
        <label className="field">
          Description
          <textarea
            maxLength={2000}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
        </label>
        <label className="field">
          Provider
          <select
            value={draft.providerId}
            onChange={(e) => setDraft({ ...draft, providerId: e.target.value })}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Official or shared https link
          <input
            maxLength={2048}
            value={draft.link}
            onChange={(e) => setDraft({ ...draft, link: e.target.value })}
          />
        </label>
        <label className="field">
          Instructions
          <textarea
            maxLength={20000}
            value={draft.instructions}
            onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
          />
        </label>
        <label className="field">
          System-prompt notes
          <textarea
            maxLength={20000}
            value={draft.systemPromptNotes}
            onChange={(e) => setDraft({ ...draft, systemPromptNotes: e.target.value })}
          />
        </label>
        <label className="field">
          Project
          <input
            maxLength={200}
            value={draft.project}
            onChange={(e) => setDraft({ ...draft, project: e.target.value })}
          />
        </label>
        <label className="field">
          Workflows, comma separated
          <input
            key={draft.id + '-workflows'}
            defaultValue={draft.workflows.join(', ')}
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
        <button
          className="btn"
          onClick={() => {
            const name = prompt('Team name')?.trim();
            if (name)
              void saveTeam({
                id: createId('team'),
                name: name.slice(0, 120),
                purpose: '',
                agentIds: [],
                createdAt: nowIso(),
                updatedAt: nowIso(),
              });
          }}
        >
          Create team
        </button>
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
