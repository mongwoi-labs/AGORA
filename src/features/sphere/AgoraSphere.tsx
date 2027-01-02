import { useMemo, useState } from 'react';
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
    <section className="stack" aria-labelledby="provider-map-title">
      <div>
        <h2 id="provider-map-title">Provider directory</h2>
        <p className="muted">Choose a service to see what it does. Your favorites appear first.</p>
      </div>
      <Sphere2D providers={favorites} onSelect={setSelected} />
      {selected ? (
        <article className="card" aria-live="polite">
          <h3>{selected.name}</h3>
          <p>{selected.description}</p>
          <p className="muted">{selected.limitations[0]}</p>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => requestLeave(selected.officialUrl, selected.name)}
          >
            Open site
          </button>
        </article>
      ) : null}
      <a href="#/providers">View all providers →</a>
    </section>
  );
}
