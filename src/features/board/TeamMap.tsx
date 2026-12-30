import { useEffect, useRef } from 'react';
import { useAgora } from '../../app/store';
export function TeamMap({ open }: { open: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const settings = useAgora((s) => s.settings);
  const move = !!settings?.animations && !settings?.reducedMotionOverride && !!settings?.enable3d;
  const light = !!settings?.pointerLighting;
  useEffect(() => {
    let cancelled = false,
      unbind: (() => void) | undefined;
    import('./orbit')
      .then(({ orbit }) => {
        if (!cancelled && ref.current) unbind = orbit(ref.current, move, light);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      unbind?.();
    };
  }, [move, light]);
  return (
    <button className="team-map" onClick={open} aria-label="Team map" title="Explore team">
      <canvas ref={ref} aria-hidden="true" />
      <span>Team map ↗</span>
    </button>
  );
}
