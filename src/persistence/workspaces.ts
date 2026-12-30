import { db } from './db';
import type { Workspace } from '../domain/types';
import { createId } from '../domain/ids';

// A duplicate shares library references. Independent tasks and responses must not mutate the original.
export async function changeWorkspace(id: string, copy?: Workspace) {
  await db.transaction(
    'rw',
    [
      db.workspaces,
      db.prompts,
      db.agents,
      db.notes,
      db.providers,
      db.tasks,
      db.bookmarks,
      db.comparisons,
      db.settings,
      db.recents,
    ],
    async () => {
      if (!(await db.workspaces.get(id))) throw Error('Workspace no longer exists');
      function links(ids: string[]) {
        return copy ? [...ids, copy.id] : ids.filter((x) => x !== id);
      }
      const assigned = (row: { workspaceIds: string[] }) => row.workspaceIds.includes(id);
      const relink = (row: { workspaceIds: string[] }) => {
        row.workspaceIds = links(row.workspaceIds);
      };
      await db.prompts.filter(assigned).modify(relink);
      await db.agents.filter(assigned).modify(relink);
      await db.notes.filter(assigned).modify(relink);
      await db.providers.filter(assigned).modify(relink);
      if (copy) {
        const tasks = (await db.tasks.where('workspaceId').equals(id).toArray()).map((t) => ({
          ...t,
          id: createId('tsk'),
          workspaceId: copy.id,
        }));
        const bookmarks = (await db.bookmarks.where('workspaceId').equals(id).toArray()).map(
          (t) => ({ ...t, id: createId('bmk'), workspaceId: copy.id }),
        );
        const comparisons = (await db.comparisons.where('workspaceId').equals(id).toArray()).map(
          (c) => ({ ...c, id: createId('cmp'), workspaceId: copy.id }),
        );
        await db.tasks.bulkAdd(tasks);
        await db.bookmarks.bulkAdd(bookmarks);
        await db.comparisons.bulkAdd(comparisons);
        await db.workspaces.add({
          ...copy,
          taskIds: tasks.map((t) => t.id),
          bookmarkIds: bookmarks.map((t) => t.id),
          comparisonIds: comparisons.map((t) => t.id),
        });
      } else {
        await db.workspaces.delete(id);
        await db.tasks.where('workspaceId').equals(id).delete();
        await db.bookmarks.where('workspaceId').equals(id).delete();
        await db.comparisons.where('workspaceId').equals(id).modify({ workspaceId: null });
        await db.recents.filter((record) => record.targetId === id).delete();
        const next = (await db.workspaces.filter((w) => !w.archived).first())?.id ?? null;
        await db.settings.toCollection().modify((s) => {
          if (s.activeWorkspaceId === id) s.activeWorkspaceId = next;
          if (s.defaultWorkspaceId === id) s.defaultWorkspaceId = next;
        });
      }
    },
  );
}
