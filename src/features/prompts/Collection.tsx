import { useState } from 'react';
import { z } from 'zod';
import { safeJsonParse } from '../../security/pollution';
import { promptSchema } from '../../domain/schemas';
import { createId, nowIso } from '../../domain/ids';
import { downloadText } from '../../app/search';
import { useAgora } from '../../app/store';
import { db } from '../../persistence/db';
const shared = promptSchema.pick({ title: true, body: true, category: true, tags: true });
const bundle = z.object({
  format: z.literal('agora-prompts-v1'),
  templates: z.array(shared).min(1).max(100),
});
export function Collection() {
  const [ids, setIds] = useState<string[]>([]);
  const { prompts, toast, hydrate } = useAgora();
  async function read(file: File) {
    try {
      if (file.size > 4000000) throw Error();
      const data = bundle.parse(safeJsonParse(await file.text()));
      if (!confirm('Add ' + data.templates.length + ' templates as new prompts?')) return;
      const stamp = nowIso();
      await db.transaction('rw', db.prompts, () =>
        db.prompts.bulkAdd(
          data.templates.map((t) => ({
            ...t,
            id: createId('prm'),
            createdAt: stamp,
            updatedAt: stamp,
            version: 1,
            favorite: false,
            workspaceIds: [],
            providerNotes: '',
          })),
        ),
      );
      await hydrate();
      toast('Collection imported.');
    } catch {
      toast('Import failed. Use a valid AGORA prompt collection under 4 MB.');
    }
  }
  return (
    <details>
      <summary>Share a collection</summary>
      <p>
        Review titles, bodies, categories and tags for private text. Only these fields are exported.
      </p>
      {prompts.map((p) => (
        <label className="row" key={p.id}>
          <input
            type="checkbox"
            checked={ids.includes(p.id)}
            onChange={(e) =>
              setIds(e.target.checked ? [...ids, p.id] : ids.filter((id) => id !== p.id))
            }
          />
          {p.title}
        </label>
      ))}
      <button
        className="btn"
        disabled={!ids.length}
        onClick={() => {
          const data = bundle.safeParse({
            format: 'agora-prompts-v1',
            templates: prompts.filter((p) => ids.includes(p.id)),
          });
          if (!data.success) return toast('Choose 1–100 prompts with valid titles and tags.');
          const text = JSON.stringify(data.data, null, 2);
          if (new Blob([text]).size > 4000000)
            return toast('Select fewer prompts to stay under 4 MB.');
          downloadText('agora-prompts.json', text);
        }}
      >
        Export selection
      </button>
      <label className="field">
        Import collection
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void read(file);
            e.target.value = '';
          }}
        />
      </label>
    </details>
  );
}
