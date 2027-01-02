import { useMemo, useState } from 'react';
import { Dialog } from '../../design-system/Dialog';
import { useAgora } from '../../app/store';
import type { ProviderRecord } from '../../domain/types';
import { Sphere2D } from './Sphere2D';

export function AgoraSphere() {
  const providers = useAgora((s) => s.providers);
  const requestLeave = useAgora((s) => s.requestLeave);
  const [selected, setSelected] = useState<ProviderRecord | null>(null);
  const favorites = useMemo(
    () =>
      providers
        .filter((p) => p.favorite)
        .concat(providers.filter((p) => !p.favorite))
        .slice(0, 16),
    [providers],
  );

  return (
    <section className="stack provider-directory" aria-labelledby="provider-map-title">
      <div>
        <h2 id="provider-map-title">Provider directory</h2>
        <p className="muted">Choose a service to see what it does. Your favorites appear first.</p>
      </div>
      <Sphere2D providers={favorites} onSelect={setSelected} />
      {selected ? (
        <Dialog title={selected.name} onClose={() => setSelected(null)}>
          <div className="provider-info">
            <p>{selected.description}</p>
            <p className="muted">{selected.authRequirements}</p>
            <ul>
              {selected.limitations.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                setSelected(null);
                requestLeave(selected.officialUrl, selected.name);
              }}
            >
              Open site
            </button>
          </div>
        </Dialog>
      ) : null}
      <a href="#/providers">View all providers →</a>
    </section>
  );
}
