import { useMemo, useState } from 'react';
import { navigate } from '../../app/router';
import { matchesQuery } from '../../app/search';
import { useAgora } from '../../app/store';
import { Dialog } from '../../design-system/Dialog';

export function SearchDialog() {
  const open = useAgora((s) => s.searchOpen);
  const setOpen = useAgora((s) => s.setSearchOpen);
  const providers = useAgora((s) => s.providers);
  const prompts = useAgora((s) => s.prompts);
  const notes = useAgora((s) => s.notes);
  const agents = useAgora((s) => s.agents);
  const workspaces = useAgora((s) => s.workspaces);
  const comparisons = useAgora((s) => s.comparisons);
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const items = [
      ...comparisons.map((c) => ({
        id: c.id,
        label: c.title,
        kind: 'Comparison',
        text: c.prompt,
        go: () => navigate({ id: 'compare', param: c.id }),
      })),
      ...providers.map((p) => ({
        id: p.id,
        label: p.name,
        kind: 'Provider',
        text: p.description,
        go: () => navigate({ id: 'providers', param: p.id }),
      })),
      ...prompts.map((p) => ({
        id: p.id,
        label: p.title,
        kind: 'Prompt',
        text: p.body + ' ' + p.tags.join(' '),
        go: () => navigate({ id: 'prompts', param: p.id }),
      })),
      ...notes.map((n) => ({
        id: n.id,
        label: n.title || 'Untitled note',
        kind: 'Note',
        text: n.body + ' ' + n.tags.join(' '),
        go: () => navigate({ id: 'notes', param: n.id }),
      })),
      ...agents.map((a) => ({
        id: a.id,
        label: a.name,
        kind: 'Agent',
        text: a.description,
        go: () => navigate({ id: 'agents', param: a.id }),
      })),
      ...workspaces.map((w) => ({
        id: w.id,
        label: w.name,
        kind: 'Workspace',
        text: w.description,
        go: () => navigate({ id: 'workspace', param: w.id }),
      })),
    ];
    return items
      .filter((item) => matchesQuery(`${item.label} ${item.kind} ${item.text}`, query))
      .slice(0, 30);
  }, [comparisons, agents, notes, prompts, providers, query, workspaces]);

  if (!open) return null;

  return (
    <Dialog title="Universal search" onClose={() => setOpen(false)} wide>
      <input
        className="search-input"
        aria-label="Search local records"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search local providers, prompts, notes, agents, workspaces"
      />
      <div className="command-list">
        {results.map((item) => (
          <button
            key={`${item.kind}-${item.id}`}
            className="command-item"
            type="button"
            onClick={() => {
              item.go();
              setOpen(false);
            }}
          >
            <span>{item.label}</span>
            <span className="muted">{item.kind}</span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
