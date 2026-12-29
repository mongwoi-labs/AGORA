import { useState } from 'react';
import { useAgora } from '../../app/store';
import { createId, nowIso } from '../../domain/ids';

export function WorkspaceDetail({ id }: { id: string }) {
  const workspace = useAgora((s) => s.workspaces.find((w) => w.id === id));
  const providers = useAgora((s) => s.providers);
  const notes = useAgora((s) => s.notes);
  const prompts = useAgora((s) => s.prompts);
  const agents = useAgora((s) => s.agents);
  const tasks = useAgora((s) => s.tasks);
  const bookmarks = useAgora((s) => s.bookmarks);
  const patchWorkspace = useAgora((s) => s.patchWorkspace);
  const saveTask = useAgora((s) => s.saveTask);
  const saveBookmark = useAgora((s) => s.saveBookmark);
  const patchSettings = useAgora((s) => s.patchSettings);
  const toast = useAgora((s) => s.toast);
  const [taskTitle, setTaskTitle] = useState('');
  const [bookmark, setBookmark] = useState({ title: '', url: 'https://' });

  if (!workspace) {
    return (
      <div className="panel">
        <h1>Workspace not found</h1>
        <p>The workspace may have been deleted.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <header className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1>
            {workspace.icon} {workspace.name}
          </h1>
          <p className="muted">{workspace.description}</p>
        </div>
        <button
          className="btn"
          type="button"
          onClick={() => void patchSettings({ activeWorkspaceId: workspace.id })}
        >
          Make active
        </button>
      </header>
      <label className="field">
        Icon
        <input
          value={workspace.icon}
          maxLength={2}
          onChange={(e) => void patchWorkspace(workspace.id, { icon: e.target.value })}
        />
      </label>
      <section className="panel">
        <h2>Providers</h2>
        <div className="row">
          {providers.map((provider) => {
            const on = workspace.providerIds.includes(provider.id);
            return (
              <button
                key={provider.id}
                className="btn"
                type="button"
                onClick={() =>
                  void patchWorkspace(workspace.id, {
                    providerIds: on
                      ? workspace.providerIds.filter((pid) => pid !== provider.id)
                      : [...workspace.providerIds, provider.id],
                  })
                }
              >
                {on ? '✓ ' : ''}
                {provider.name}
              </button>
            );
          })}
        </div>
      </section>
      <section className="panel">
        <h2>Assigned library</h2>
        <p>
          Notes:{' '}
          {
            notes.filter(
              (n) => workspace.noteIds.includes(n.id) || n.workspaceIds.includes(workspace.id),
            ).length
          }
        </p>
        <p>Prompts: {prompts.filter((p) => p.workspaceIds.includes(workspace.id)).length}</p>
        <p>Agents: {agents.filter((a) => a.workspaceIds.includes(workspace.id)).length}</p>
      </section>
      <section className="panel stack">
        <h2>Tasks</h2>
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            const stamp = nowIso();
            void saveTask({
              id: createId('tsk'),
              title: taskTitle,
              done: false,
              workspaceId: workspace.id,
              createdAt: stamp,
              updatedAt: stamp,
            }).then(() => setTaskTitle(''));
          }}
        >
          <input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="New task"
            required
          />
          <button className="btn" type="submit">
            Add task
          </button>
        </form>
        {tasks
          .filter((t) => t.workspaceId === workspace.id)
          .map((task) => (
            <label key={task.id} className="row">
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => void saveTask({ ...task, done: !task.done })}
              />
              {task.title}
            </label>
          ))}
      </section>
      <section className="panel stack">
        <h2>Bookmarks</h2>
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            void saveBookmark({
              id: createId('bmk'),
              title: bookmark.title,
              url: bookmark.url,
              workspaceId: workspace.id,
              createdAt: nowIso(),
            })
              .then(() => setBookmark({ title: '', url: 'https://' }))
              .catch((error: unknown) =>
                toast(error instanceof Error ? error.message : 'Invalid bookmark'),
              );
          }}
        >
          <input
            value={bookmark.title}
            onChange={(e) => setBookmark({ ...bookmark, title: e.target.value })}
            placeholder="Title"
            required
          />
          <input
            value={bookmark.url}
            onChange={(e) => setBookmark({ ...bookmark, url: e.target.value })}
            placeholder="https://"
            required
          />
          <button className="btn" type="submit">
            Add bookmark
          </button>
        </form>
        {bookmarks
          .filter((b) => b.workspaceId === workspace.id)
          .map((item) => (
            <p key={item.id}>
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                {item.title}
              </a>
            </p>
          ))}
      </section>
    </div>
  );
}
