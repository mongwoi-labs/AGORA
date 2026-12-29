import { lazy, Suspense, useMemo, useState } from 'react';
import { useAgora } from '../../app/store';
import type { ProviderRecord } from '../../domain/types';
import { canUseWebGL, isWeakDevice } from './detect';
import { Sphere2D } from './Sphere2D';

const SphereCanvas = lazy(() =>
  import('./SphereCanvas').then((mod) => ({ default: mod.SphereCanvas })),
);

export function AgoraSphere() {
  const providers = useAgora((s) => s.providers);
  const settings = useAgora((s) => s.settings);
  const requestLeave = useAgora((s) => s.requestLeave);
  const [selected, setSelected] = useState<ProviderRecord | null>(null);
  const favorites = useMemo(
    () => providers.filter((p) => p.favorite).concat(providers.filter((p) => !p.favorite)).slice(0, 16),
    [providers],
  );

  const use3d =
    Boolean(settings?.enable3d) && canUseWebGL() && !isWeakDevice() && settings?.animations !== false;

  return (
    <section className="stack" aria-labelledby="sphere-title">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2 id="sphere-title">The Agora Sphere</h2>
          <p className="muted">
            A spatial map of your providers. Select a node to read its record, then open the official
            destination yourself.
          </p>
        </div>
      </div>
      {use3d ? (
        <Suspense fallback={<div className="sphere-frame panel">Loading spatial view…</div>}>
          <SphereCanvas
            providers={favorites}
            pointerLighting={Boolean(settings?.pointerLighting)}
            animate={Boolean(settings?.animations)}
            onSelect={setSelected}
          />
        </Suspense>
      ) : (
        <div className="sphere-frame">
          <Sphere2D providers={favorites} onSelect={setSelected} />
        </div>
      )}
      <div className="panel">
        <h3>Keyboard and screen-reader alternative</h3>
        <Sphere2D providers={favorites} onSelect={setSelected} />
      </div>
      {selected ? (
        <article className="card">
          <h3>{selected.name}</h3>
          <p>{selected.description}</p>
          <p className="muted">{selected.limitations[0]}</p>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => requestLeave(selected.officialUrl, selected.name)}
          >
            Open official site
          </button>
        </article>
      ) : null}
    </section>
  );
}
