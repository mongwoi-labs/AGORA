import type { ProviderRecord } from '../../domain/types';

export function Sphere2D({
  providers,
  onSelect,
}: {
  providers: ProviderRecord[];
  onSelect: (provider: ProviderRecord) => void;
}) {
  return (
    <div className="sphere-2d" role="group" aria-label="Provider constellation">
      {providers.map((provider) => (
        <button
          key={provider.id}
          className="card"
          type="button"

          onClick={() => onSelect(provider)}
        >
          <strong aria-hidden>{provider.customIcon || provider.name.slice(0, 1)}</strong>
          <span>
            {provider.name}
            <small>{provider.category}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
