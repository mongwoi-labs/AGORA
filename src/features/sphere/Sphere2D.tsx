import type { ProviderRecord } from '../../domain/types';

export function Sphere2D({
  providers,
  onSelect,
}: {
  providers: ProviderRecord[];
  onSelect: (provider: ProviderRecord) => void;
}) {
  return (
    <div className="sphere-2d" role="list" aria-label="Provider constellation">
      {providers.map((provider) => (
        <button
          key={provider.id}
          className="card"
          type="button"
          role="listitem"
          onClick={() => onSelect(provider)}
        >
          <strong>{provider.customIcon || provider.name.slice(0, 1)}</strong>
          <div>{provider.name}</div>
          <div className="muted">{provider.category}</div>
        </button>
      ))}
    </div>
  );
}
