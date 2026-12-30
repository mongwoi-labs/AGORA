import { useAgora } from '../app/store';
export function Assignments({
  value,
  change,
  links = false,
}: {
  value: { workspaceIds: string[]; agentIds?: string[]; promptIds?: string[] };
  change: (
    patch: Partial<{ workspaceIds: string[]; agentIds: string[]; promptIds: string[] }>,
  ) => void;
  links?: boolean;
}) {
  const spaces = useAgora((s) => s.workspaces),
    agents = useAgora((s) => s.agents),
    prompts = useAgora((s) => s.prompts);
  function group(
    key: 'workspaceIds' | 'agentIds' | 'promptIds',
    label: string,
    items: { id: string; name: string }[],
  ) {
    const ids = value[key] ?? [];
    return (
      <details>
        <summary>
          {label} · {ids.length}
        </summary>
        {items.length ? (
          items.map((i) => (
            <label key={i.id} className="row">
              <input
                type="checkbox"
                checked={ids.includes(i.id)}
                onChange={(e) =>
                  change({
                    [key]: e.target.checked ? [...ids, i.id] : ids.filter((x) => x !== i.id),
                  })
                }
              />
              {i.name}
            </label>
          ))
        ) : (
          <p>No items yet.</p>
        )}
      </details>
    );
  }
  return (
    <div className="row">
      {group(
        'workspaceIds',
        'Workspaces',
        spaces.filter((w) => !w.archived),
      )}
      {links && group('agentIds', 'Agents', agents)}
      {links &&
        group(
          'promptIds',
          'Prompt references',
          prompts.map((p) => ({ id: p.id, name: p.title })),
        )}
    </div>
  );
}
