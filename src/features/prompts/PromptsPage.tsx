import { BookOpen, FileDown, Plus } from 'lucide-react';
import { LibraryDialog } from './LibraryDialog';
import { Collection } from './Collection';
import { Assignments } from '../../design-system/Assignments';
import { useRef, useEffect, useMemo, useState } from 'react';
import { downloadText } from '../../app/search';
import { useAgora } from '../../app/store';
import { MarkdownView } from '../../design-system/MarkdownView';
import { createId, nowIso } from '../../domain/ids';
import { applyVariables, countText, extractVariables } from '../../domain/starterPrompts';
import type { PromptRecord } from '../../domain/types';

export function PromptsPage() {
  const param = useAgora((s) => s.route.param);
  const [library, openLibrary] = useState(param === 'library');
  function closeLibrary() {
    openLibrary(false);
    if (param === 'library') history.replaceState(null, '', '#/prompts');
  }
  const [filter, setFilter] = useState('');
  const prompts = useAgora((s) => s.prompts);
  const versions = useAgora((s) => s.promptVersions);
  const savePrompt = useAgora((s) => s.savePrompt);
  const patchPrompt = useAgora((s) => s.patchPrompt);
  const deletePrompt = useAgora((s) => s.deletePrompt);
  const toast = useAgora((s) => s.toast);
  const [selectedId, setSelectedId] = useState<string | null>(
    prompts.find((x) => x.id === param)?.id ?? prompts[0]?.id ?? null,
  );
  const selected = prompts.find((p) => p.id === selectedId) ?? null;
  const [values, setValues] = useState<Record<string, string>>({});
  const vars = useMemo(() => (selected ? extractVariables(selected.body) : []), [selected]);
  const counts = selected ? countText(selected.body) : { chars: 0, words: 0 };

  const initialized = useRef(false);
  const creating = useRef(false);
  useEffect(() => {
    if (param === 'new' && !initialized.current) {
      initialized.current = true;
      createPrompt();
      history.replaceState(null, '', '#/prompts');
    }
  });
  async function createPrompt(body = '', title = 'Untitled prompt', category = 'Productivity') {
    if (creating.current) return false;
    creating.current = true;
    const stamp = nowIso();
    const prompt: PromptRecord = {
      id: createId('prm'),
      title,
      body,
      category,
      tags: [],
      favorite: false,
      providerNotes: '',
      version: 1,
      workspaceIds: useAgora.getState().settings?.activeWorkspaceId
        ? [useAgora.getState().settings!.activeWorkspaceId!]
        : [],
      createdAt: stamp,
      updatedAt: stamp,
    };
    try {
      await savePrompt(prompt, false);
      setFilter('');
      setValues({});
      setSelectedId(prompt.id);
      return true;
    } catch {
      toast('Could not save the prompt. Check local storage and try again.');
      return false;
    } finally {
      creating.current = false;
    }
  }

  return (
    <div className="stack">
      <header>
        <h1>Prompt studio</h1>
        <p className="muted">
          Write a reusable prompt, fill in the details and preview the result. Your versions stay on
          this device.
        </p>
      </header>
      <div className="split">
        {library && (
          <LibraryDialog
            onClose={closeLibrary}
            onUse={async (p) => {
              if (await createPrompt(p.body, p.title, p.domain)) closeLibrary();
            }}
          />
        )}
        <aside className="panel stack prompt-sidebar">
          <button className="btn" onClick={() => openLibrary(true)}>
            <BookOpen size={17} /> Prompt library
          </button>
          {
            <a
              className="btn"
              href={
                location.protocol === 'agora:'
                  ? 'https://mongwoi-labs.github.io/AGORA/prompt-library/'
                  : import.meta.env.BASE_URL + 'prompt-library/'
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileDown size={17} /> Get the free PDF
            </a>
          }
          <button className="btn btn-primary" type="button" onClick={() => createPrompt()}>
            <Plus size={17} /> New prompt
          </button>
          <input
            type="search"
            placeholder="Search tags or text"
            aria-label="Search prompts"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <details className="file-options">
            <summary>Import or share</summary> <Collection />
            <label className="field">
              Import Markdown
              <input
                type="file"
                accept=".md,.txt"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = '';
                  if (file.size > 50000) return toast('Choose a file under 50 KB.');
                  createPrompt(await file.text(), file.name.slice(0, 200));
                }}
              />
            </label>
          </details>
          {prompts
            .filter((p) =>
              [p.title, p.body, p.category, ...p.tags]
                .join(' ')
                .toLowerCase()
                .includes(filter.toLowerCase()),
            )
            .map((prompt) => (
              <button
                key={prompt.id}
                className="nav-btn"
                type="button"
                aria-current={prompt.id === selectedId ? 'page' : undefined}
                onClick={() => {
                  setSelectedId(prompt.id);
                  setValues({});
                  void useAgora
                    .getState()
                    .touchRecent({ kind: 'prompt', targetId: prompt.id, label: prompt.title });
                }}
              >
                {prompt.favorite ? '★ ' : ''}
                {prompt.title}
              </button>
            ))}
        </aside>
        {selected ? (
          <section className="panel stack">
            <label className="field">
              Title
              <input
                maxLength={200}
                value={selected.title}
                onChange={(e) => void patchPrompt(selected.id, { title: e.target.value })}
              />
            </label>
            <label className="field">
              Category
              <input
                maxLength={80}
                value={selected.category}
                onChange={(e) => void patchPrompt(selected.id, { category: e.target.value })}
              />
            </label>
            <Assignments value={selected} change={(p) => void patchPrompt(selected.id, p)} />
            <label className="field">
              Tags, comma separated
              <input
                key={selected.id + '-tags'}
                defaultValue={selected.tags.join(', ')}
                onChange={(e) =>
                  void patchPrompt(selected.id, {
                    tags: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <label className="field">
              Body
              <textarea
                className="editor"
                maxLength={50000}
                value={selected.body}
                onChange={(e) => void patchPrompt(selected.id, { body: e.target.value })}
              />
            </label>
            <p className="muted">
              {counts.words} words · {counts.chars} characters · version {selected.version}
            </p>
            {vars.map((name) => (
              <label className="field" key={name}>
                {`{{${name}}}`}
                <input
                  value={values[name] ?? ''}
                  onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                />
              </label>
            ))}
            <div>
              <h3>Preview</h3>
              <MarkdownView source={applyVariables(selected.body, values)} />
            </div>
            <label className="field">
              Provider notes
              <textarea
                maxLength={4000}
                value={selected.providerNotes}
                onChange={(e) => void patchPrompt(selected.id, { providerNotes: e.target.value })}
              />
            </label>
            <div className="row">
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => void savePrompt(selected, true)}
              >
                Save version
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => void patchPrompt(selected.id, { favorite: !selected.favorite })}
              >
                {selected.favorite ? 'Unfavorite' : 'Favorite'}
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(applyVariables(selected.body, values))
                    .then(() => toast('Prompt copied.'))
                    .catch(() => toast('Clipboard access denied. Select the preview to copy.'));
                }}
              >
                Copy
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => {
                  const stamp = nowIso();
                  const copy = {
                    ...selected,
                    id: createId('prm'),
                    title: selected.title.slice(0, 195) + ' copy',
                    createdAt: stamp,
                  };
                  void savePrompt(copy, false).then(() => setSelectedId(copy.id));
                }}
              >
                Duplicate
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => downloadText(`${selected.title}.md`, selected.body, 'text/markdown')}
              >
                Export
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => {
                  if (confirm('Delete this prompt?')) void deletePrompt(selected.id);
                }}
              >
                Delete
              </button>
            </div>
            <div>
              <h3>Version history</h3>
              {versions
                .filter((v) => v.promptId === selected.id)
                .slice()
                .reverse()
                .map((version) => (
                  <button
                    key={version.id}
                    className="btn"
                    type="button"
                    onClick={() =>
                      void patchPrompt(selected.id, { title: version.title, body: version.body })
                    }
                  >
                    Restore v{version.version}
                  </button>
                ))}
            </div>
          </section>
        ) : (
          <section className="panel">
            <p>Select or create a prompt.</p>
          </section>
        )}
      </div>
    </div>
  );
}
