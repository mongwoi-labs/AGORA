import { FilePlus2, FolderPlus } from 'lucide-react';
import { Assignments } from '../../design-system/Assignments';
import { useRef, useEffect, useState } from 'react';
import { downloadText, matchesQuery } from '../../app/search';
import { useAgora } from '../../app/store';
import { MarkdownView } from '../../design-system/MarkdownView';
import { createId, nowIso } from '../../domain/ids';
import { db } from '../../persistence/db';
import type { NoteRecord } from '../../domain/types';

export function NotesPage() {
  const param = useAgora((s) => s.route.param);
  const notes = useAgora((s) => s.notes);
  const folders = useAgora((s) => s.folders);
  const saveNote = useAgora((s) => s.saveNote);
  const patchNote = useAgora((s) => s.patchNote);
  const deleteNote = useAgora((s) => s.deleteNote);
  const saveFolder = useAgora((s) => s.saveFolder);
  const saveDraft = useAgora((s) => s.saveDraft);
  const clearDraft = useAgora((s) => s.clearDraft);
  const toast = useAgora((s) => s.toast);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    notes.find((x) => x.id === param)?.id ?? notes[0]?.id ?? null,
  );
  const selected = notes.find((n) => n.id === selectedId) ?? null;
  const [recovery, setRecovery] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    if (!selectedId) return;
    let live = true;
    void db.drafts.get(selectedId).then((d) => {
      if (!live) return;
      const n = useAgora.getState().notes.find((n) => n.id === selectedId);
      setRecovery(
        d && n && d.updatedAt > n.updatedAt && (d.body !== n.body || d.title !== n.title)
          ? { title: d.title, body: d.body }
          : null,
      );
    });
    return () => {
      live = false;
    };
  }, [selectedId]);
  function edit(field: 'title' | 'body', text: string) {
    if (!selected) return;
    const next = { ...selected, [field]: text };
    void saveDraft(next.id, next.title, next.body).catch(() => toast('Draft storage unavailable.'));
    void patchNote(next.id, { [field]: text }).catch(() =>
      toast('Save failed. Keep this tab open and copy the note.'),
    );
  }
  const initialized = useRef(false);
  useEffect(() => {
    if (param === 'new' && !initialized.current) {
      initialized.current = true;
      createNote();
      history.replaceState(null, '', '#/notes');
    }
  });
  function createNote(body = '', title = 'Untitled note') {
    const stamp = nowIso();
    const note: NoteRecord = {
      id: createId('nte'),
      title,
      body,
      folderId: null,
      tags: [],
      pinned: false,
      workspaceIds: useAgora.getState().settings?.activeWorkspaceId
        ? [useAgora.getState().settings!.activeWorkspaceId!]
        : [],
      agentIds: [],
      promptIds: [],
      createdAt: stamp,
      updatedAt: stamp,
    };
    void saveNote(note).then(() => setSelectedId(note.id));
  }

  const [folder, setFolder] = useState('');
  const visible = notes
    .filter((n) => !folder || folder === n.folderId)
    .filter((n) => matchesQuery(`${n.title} ${n.body} ${n.tags.join(' ')}`, query))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="stack">
      <header>
        <h1>Notes</h1>
        <p className="muted">
          Write in Markdown, preview your notes and recover unfinished drafts on this device.
        </p>
      </header>
      <div className="split">
        <aside className="panel stack">
          <button className="btn btn-primary" type="button" onClick={() => createNote()}>
            <FilePlus2 size={17} /> New note
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => {
              const name = window.prompt('Folder name');
              if (!name) return;
              const stamp = nowIso();
              void saveFolder({
                id: createId('fld'),
                name,
                parentId: null,
                createdAt: stamp,
                updatedAt: stamp,
              });
            }}
          >
            <FolderPlus size={17} /> New folder
          </button>
          <input
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes"
            aria-label="Search notes"
          />
          <select
            aria-label="Filter by folder"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
          >
            <option value="">All folders</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          {visible.map((note) => (
            <button
              key={note.id}
              className="nav-btn"
              type="button"
              aria-current={note.id === selectedId ? 'page' : undefined}
              onClick={() => {
                setSelectedId(note.id);
                void useAgora
                  .getState()
                  .touchRecent({ kind: 'note', targetId: note.id, label: note.title });
              }}
            >
              {note.pinned ? '📌 ' : ''}
              {note.title || 'Untitled'}
            </button>
          ))}
        </aside>
        {selected ? (
          <section className="panel stack">
            {recovery ? (
              <div className="card">
                <p>An interrupted edit was recovered.</p>
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    void patchNote(selected.id, { title: recovery.title, body: recovery.body });
                    setRecovery(null);
                  }}
                >
                  Restore draft
                </button>
              </div>
            ) : null}
            <label className="field">
              Title
              <input
                maxLength={200}
                value={selected.title}
                onChange={(e) => edit('title', e.target.value)}
              />
            </label>
            <label className="field">
              Folder
              <select
                value={selected.folderId ?? ''}
                onChange={(e) => void patchNote(selected.id, { folderId: e.target.value || null })}
              >
                <option value="">None</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </label>
            <Assignments links value={selected} change={(p) => void patchNote(selected.id, p)} />
            <label className="field">
              Tags
              <input
                key={selected.id + '-tags'}
                defaultValue={selected.tags.join(', ')}
                onChange={(e) =>
                  void patchNote(selected.id, {
                    tags: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <label className="field">
              Markdown
              <textarea
                className="editor"
                maxLength={100000}
                value={selected.body}
                onChange={(e) => edit('body', e.target.value)}
              />
            </label>
            <MarkdownView source={selected.body} />
            <div className="row">
              <button
                className="btn"
                type="button"
                onClick={() => void patchNote(selected.id, { pinned: !selected.pinned })}
              >
                {selected.pinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                className="btn"
                type="button"
                onClick={() =>
                  downloadText(`${selected.title || 'note'}.md`, selected.body, 'text/markdown')
                }
              >
                Export
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => {
                  if (!confirm('Delete this note?')) return;
                  void deleteNote(selected.id).then(() => {
                    void clearDraft(selected.id);
                    toast('Note deleted.');
                    setSelectedId(null);
                  });
                }}
              >
                Delete
              </button>
            </div>
          </section>
        ) : (
          <section className="panel">
            <p>No note selected.</p>
          </section>
        )}
      </div>
    </div>
  );
}
