import { useMemo, useState } from 'react';
import { downloadText } from '../../app/search';
import { useAgora } from '../../app/store';
import { MarkdownView } from '../../design-system/MarkdownView';
import { createId, nowIso } from '../../domain/ids';
import { applyVariables, countText, extractVariables } from '../../domain/starterPrompts';
import type { PromptRecord } from '../../domain/types';

export function PromptsPage() {
  const prompts = useAgora((s) => s.prompts);
  const versions = useAgora((s) => s.promptVersions);
  const savePrompt = useAgora((s) => s.savePrompt);
  const patchPrompt = useAgora((s) => s.patchPrompt);
  const deletePrompt = useAgora((s) => s.deletePrompt);
  const toast = useAgora((s) => s.toast);
  const [selectedId, setSelectedId] = useState<string | null>(prompts[0]?.id ?? null);
  const selected = prompts.find((p) => p.id === selectedId) ?? null;
  const [values, setValues] = useState<Record<string, string>>({});
  const vars = useMemo(() => (selected ? extractVariables(selected.body) : []), [selected]);
  const counts = selected ? countText(selected.body) : { chars: 0, words: 0 };

  function createPrompt() {
    const stamp = nowIso();
    const prompt: PromptRecord = {
      id: createId('prm'),
      title: 'Untitled prompt',
      body: '',
      category: 'Productivity',
      tags: [],
      favorite: false,
      providerNotes: '',
      version: 1,
      workspaceIds: [],
      createdAt: stamp,
      updatedAt: stamp,
    };
    void savePrompt(prompt, false).then(() => setSelectedId(prompt.id));
  }

  return (
    <div className="stack">
      <header>
        <h1>Prompt studio</h1>
        <p className="muted">
          Local prompts with variables, Markdown preview, and version history.
        </p>
      </header>
      <div className="split">
        <aside className="panel stack">
          <button className="btn btn-primary" type="button" onClick={createPrompt}>
            New prompt
          </button>
          {prompts.map((prompt) => (
            <button
              key={prompt.id}
              className="nav-btn"
              type="button"
              aria-current={prompt.id === selectedId ? 'page' : undefined}
              onClick={() => setSelectedId(prompt.id)}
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
                value={selected.title}
                onChange={(e) => void patchPrompt(selected.id, { title: e.target.value })}
              />
            </label>
            <label className="field">
              Category
              <input
                value={selected.category}
                onChange={(e) => void patchPrompt(selected.id, { category: e.target.value })}
              />
            </label>
            <label className="field">
              Tags, comma separated
              <input
                value={selected.tags.join(', ')}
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
                  void navigator.clipboard.writeText(applyVariables(selected.body, values));
                  toast('Prompt copied.');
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
                    title: `${selected.title} copy`,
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
                onClick={() => void deletePrompt(selected.id)}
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
