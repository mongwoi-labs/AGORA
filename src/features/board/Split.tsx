import type { ReactNode } from 'react';
import type { Slot, Plan } from './model';

export function Split({
  plan,
  update,
  card,
}: {
  plan: Plan;
  update: (change: Partial<Plan>) => void;
  card: (s: Slot) => ReactNode;
}) {
  const { slots, split = 50 } = plan;
  const [a, b] = plan.pair ?? [0, 1];
  const first = slots[a] ? a : 0;
  const second = b !== first && slots[b] ? b : first === 0 ? 1 : 0;
  function selector(index: number, side: 0 | 1) {
    const other = side === 0 ? second : first;
    return (
      <select
        aria-label={side === 0 ? 'First agent' : 'Second agent'}
        value={index}
        onChange={(e) => {
          const next = Number(e.target.value);
          const remaining = next === other ? index : other;
          update({ pair: side === 0 ? [next, remaining] : [remaining, next] });
        }}
      >
        {slots.map((s, i) => (
          <option key={s.id} value={i}>
            {i + 1} · {s.role || 'Untitled'}
          </option>
        ))}
      </select>
    );
  }
  if (slots.length < 2)
    return (
      <>
        <p>Add a second agent to work side by side.</p>
        {card(slots[0])}
      </>
    );
  return (
    <>
      <div className="pair-controls">
        {selector(first, 0)}
        <button onClick={() => update({ pair: [second, first] })} aria-label="Swap agents">
          ⇄
        </button>
        {selector(second, 1)}
      </div>
      <div
        className="split-view"
        style={{ gridTemplateColumns: `minmax(0,${split}fr) 24px minmax(0,${100 - split}fr)` }}
      >
        {card(slots[first])}
        <div
          className="resize"
          role="separator"
          tabIndex={0}
          aria-label="Resize agent panels"
          aria-orientation="vertical"
          aria-valuemin={32}
          aria-valuemax={68}
          aria-valuenow={split}
          onDoubleClick={() => update({ split: 50 })}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const rect = e.currentTarget.parentElement!.getBoundingClientRect();
            update({
              split: Math.min(
                68,
                Math.max(32, Math.round((100 * (e.clientX - rect.left)) / rect.width)),
              ),
            });
          }}
          onKeyDown={(e) => {
            const values: Record<string, number> = {
              ArrowLeft: Math.max(32, split - 2),
              ArrowRight: Math.min(68, split + 2),
              Home: 32,
              End: 68,
              Enter: 50,
            };
            if (Object.hasOwn(values, e.key)) {
              e.preventDefault();
              update({ split: values[e.key] });
            }
          }}
        />
        {card(slots[second])}
      </div>
    </>
  );
}
