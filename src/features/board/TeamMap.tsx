import { useAgora } from '../../app/store';
import type { Slot } from './model';
import './teamMap.css';

type MapProps = { open: () => void; slots: Slot[] };

// One incoming brief and one endpoint per actual agent. Keep the whole map
// keyboard-accessible as a single action with the detailed list in its dialog.
export function TeamMap({ open, slots }: MapProps) {
  const settings = useAgora((s) => s.settings);
  const move = settings?.animations && !settings.reducedMotionOverride && settings.enable3d;
  const columns = Math.ceil(slots.length / 4);
  const rows = Math.ceil(slots.length / columns);
  return (
    <button
      className="team-map"
      onClick={open}
      aria-label="Team map"
      title="Choose an agent"
      data-motion={move ? 'play' : 'off'}
      data-highlight={!!settings?.pointerLighting}
    >
      <svg
        className="team-flow"
        viewBox="0 0 272 112"
        aria-hidden="true"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path className="wire" d="M29 56H93" />
        <path className="transfer incoming" pathLength="100" d="M29 56H93" />
        <rect className="endpoint" x="3" y="41" width="29" height="30" rx="8" />
        <path stroke="currentColor" strokeWidth="1.6" d="M11 51h13M11 56h13M11 61h8" />
        {slots.map((slot, i) => {
          const x = 239 + ((i % columns) - (columns - 1) / 2) * 24;
          const y = 56 + (Math.floor(i / columns) - (rows - 1) / 2) * (rows === 4 ? 25 : 34);
          const across = Math.min(columns, slots.length - i) - 1;
          const route = `M137 56H155C179 56 171 ${y} 195 ${y}H${x}`;
          return (
            <g key={slot.id}>
              {i % columns === 0 && (
                <>
                  <path className="wire" d={route + 'h' + across * 24} />
                  <path
                    className="transfer outgoing"
                    pathLength="100"
                    d={route + 'h' + across * 24}
                  />
                </>
              )}
              <g className="agent-node" data-stage={slot.stage} transform={`translate(${x} ${y})`}>
                <rect className="endpoint" x="-10" y="-10" width="20" height="20" rx="6" />
                {slot.stage === 'Done' ? (
                  <path d="m-4 0 3 3 5-6" stroke="currentColor" strokeWidth="1.8" />
                ) : (
                  <path
                    d="M-4 5v-1c0-4 8-4 8 0v1M2.3-3a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                )}
              </g>
            </g>
          );
        })}
        <rect className="map-core" x="82" y="25" width="62" height="62" rx="17" />
        <path className="corners" d="M78 38q0-17 17-17m36 70q17 0 17-17" />
        <image
          className="map-logo"
          x="90"
          y="33"
          width="46"
          height="46"
          href={import.meta.env.BASE_URL + 'brand/symbol.svg'}
        />
      </svg>
      <span>Team map ↗</span>
    </button>
  );
}
