import { useMemo, useState } from 'react';
import { navigate } from '../../app/router';
import { matchesQuery } from '../../app/search';
import { useAgora } from '../../app/store';
import { Confirm } from '../../design-system/Confirm';
import { WORKSPACE_TEMPLATES } from '../../domain/defaults';

export function WorkspacesPage() {
  const workspaces = useAgora((s) => s.workspaces);
  const createWorkspace = useAgora((s) => s.createWorkspace);
  const duplicateWorkspace = useAgora((s) => s.duplicateWorkspace);
  const archiveWorkspace = useAgora((s) => s.archiveWorkspace);
  const deleteWorkspace = useAgora((s) => s.deleteWorkspace);
  const saveWorkspace = useAgora((s) => s.saveWorkspace);
  const reorderWorkspaces = useAgora((s) => s.reorderWorkspaces);
  const toast = useAgora((s) => s.toast);
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const visible = useMemo(
    () => workspaces.filter((w) => matchesQuery(`${w.name} ${w.description}`, query)),
    [query, workspaces],
  );

  return (
    <div className="stack">
      <header>
        <h1>Workspaces</h1>
        <p className="muted">Create, duplicate, archive, and arrange local workspaces.</p>
      </header>
      <input
        className="search-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search workspaces"
        aria-label="Search workspaces"
      />
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          void createWorkspace(name).then((workspace) => {
            setName('');
            navigate({ id: 'workspace', param: workspace.id });
          });
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New workspace name"
        />
        <button className="btn btn-primary" type="submit">
          Create
        </button>
      </form>
      <div className="row">
        {WORKSPACE_TEMPLATES.map((template) => (
          <button
            key={template.id}
            className="btn"
            type="button"
            onClick={() =>
              void createWorkspace(template.name, template.id).then((workspace) =>
                navigate({ id: 'workspace', param: workspace.id }),
              )
            }
          >
            {template.icon} {template.name}
          </button>
        ))}
      </div>
      <div className="stack">
        {visible.map((workspace) => (
          <article
            className="card"
            key={workspace.id}
            draggable
            onDragStart={() => setDragId(workspace.id)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (!dragId || dragId === workspace.id) return;
              const ids = workspaces.map((w) => w.id);
              const from = ids.indexOf(dragId);
              const to = ids.indexOf(workspace.id);
              ids.splice(from, 1);
              ids.splice(to, 0, dragId);
              void reorderWorkspaces(ids);
              setDragId(null);
            }}
          >
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h2>
                {workspace.icon} {workspace.name} {workspace.archived ? '(archived)' : ''}
              </h2>
              <div className="row">
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    void useAgora.getState().touchRecent({
                      kind: 'workspace',
                      targetId: workspace.id,
                      label: workspace.name,
                    });
                    navigate({ id: 'workspace', param: workspace.id });
                  }}
                >
                  Open
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => void duplicateWorkspace(workspace.id)}
                >
                  Duplicate
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    const next = window.prompt('Rename workspace', workspace.name);
                    if (next) void saveWorkspace({ ...workspace, name: next });
                  }}
                >
                  Rename
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => void archiveWorkspace(workspace.id, !workspace.archived)}
                >
                  {workspace.archived ? 'Restore' : 'Archive'}
                </button>
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => setPendingDelete(workspace.id)}
                >
                  Delete
                </button>
              </div>
            </div>
            <p className="muted">{workspace.description || 'No description yet.'}</p>
          </article>
        ))}
      </div>
      {pendingDelete ? (
        <Confirm
          title="Delete workspace?"
          body="Delete this workspace, its tasks and bookmarks? Notes, prompts, agents and comparisons will remain in the library."
          confirmLabel="Delete"
          danger
          onClose={() => setPendingDelete(null)}
          onConfirm={() => {
            void deleteWorkspace(pendingDelete).then(() => toast('Workspace deleted.'));
            setPendingDelete(null);
          }}
        />
      ) : null}
    </div>
  );
}
