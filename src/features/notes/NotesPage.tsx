import { useEffect, useState } from 'react';
import { downloadText, matchesQuery } from '../../app/search';
import { useAgora } from '../../app/store';
import { MarkdownView } from '../../design-system/MarkdownView';
import { createId, nowIso } from '../../domain/ids';
import { db } from '../../persistence/db';
import type { NoteRecord } from '../../domain/types';

export function NotesPage() {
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
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);
  const selected = notes.find((n) => n.id === selectedId) ?? null;
  const [recovery, setRecovery] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    if (!selected) return;
    void db.drafts.get(selected.id).then((draft) => {
      if (draft && (draft.body !== selected.body || draft.title !== selected.title)) {
        setRecovery({ title: draft.title, body: draft.body });
      } else {
        setRecovery(null);
      }
    });
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const handle = window.setTimeout(() => {
      void saveDraft(selected.id, selected.title, selected.body);
    }, 400);
    return () => window.clearTimeout(handle);
  }, [selected, saveDraft]);

  function createNote() {
    const stamp = nowIso();
    const note: NoteRecord = {
      id: createId('nte'),
      title: 'Untitled note',
      body: '',
      folderId: null,
      tags: [],
      pinned: false,
      workspaceIds: [],
      agentIds: [],
      promptIds: [],
      createdAt: stamp,
      updatedAt: stamp,
    };
    void saveNote(note).then(() => setSelectedId(note.id));
  }

  const visible = notes
    .filter((n) => matchesQuery(`${n.title} ${n.body} ${n.tags.join(' ')}`, query))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="stack">
      <header>
        <h1>Notes</h1>
        <p className="muted">Local Markdown notes with sanitized preview and draft recovery.</p>
      </header>
      <div className="split">
        <aside className="panel stack">
          <button className="btn btn-primary" type="button" onClick={createNote}>
            New note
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
            New folder
          </button>
          <input
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes"
          />
          {folders.map((folder) => (
            <p key={folder.id} className="muted">
              {folder.name}
            </p>
          ))}
          {visible.map((note) => (
            <button
              key={note.id}
              className="nav-btn"
              type="button"
              aria-current={note.id === selectedId ? 'page' : undefined}
              onClick={() => setSelectedId(note.id)}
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
                value={selected.title}
                onChange={(e) => void patchNote(selected.id, { title: e.target.value })}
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
            <label className="field">
              Tags
              <input
                value={selected.tags.join(', ')}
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
                value={selected.body}
                onChange={(e) => void patchNote(selected.id, { body: e.target.value })}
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
