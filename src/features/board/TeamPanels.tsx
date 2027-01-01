import { useState } from 'react';
import { Dialog } from '../../design-system/Dialog';
import type { Slot } from './model';
import { panelBridge, supported } from './panels';

export function TeamPanels({
  options,
  close,
}: {
  options: { slot: Slot; name: string; url: string }[];
  close: () => void;
}) {
  const available = options.filter((p) => supported.has(p.url));
  const [selected, toggle] = useState(() => available.slice(0, 12).map((p) => p.slot.id));
  const [working, setWorking] = useState(false);
  const [error, warn] = useState('');
  return (
    <Dialog title="Open team" onClose={close}>
      <div className="kit">
        <p>
          Select up to 12 service tabs. Switch tabs in the toolbar or group them in a grid. Each
          card uses a separate temporary session. Reopening a card with the same label returns to
          its panel.
        </p>
        {available.length === 0 && (
          <p>
            Choose a built-in online service on your agent cards to open panels here. Other services
            use your browser.
          </p>
        )}
        {available.map(({ slot, name }) => (
          <label className="excerpt" key={slot.id}>
            <input
              type="checkbox"
              checked={selected.includes(slot.id)}
              disabled={working || (!selected.includes(slot.id) && selected.length === 12)}
              onChange={(e) =>
                toggle(
                  e.target.checked
                    ? [...selected, slot.id]
                    : selected.filter((id) => id !== slot.id),
                )
              }
            />
            <span>
              <strong>{slot.role || 'Untitled'}</strong>
              <span>
                {name}
                {slot.account ? ' · ' + slot.account : ''}
              </span>
            </span>
          </label>
        ))}
        <small>Sign in and send each task yourself. Opening panels does not log runs.</small>
        {error && <p role="alert">{error}</p>}
        <button
          className="primary"
          disabled={working || !selected.length}
          onClick={async () => {
            setWorking(true);
            try {
              for (const { slot, url } of available.filter((p) => selected.includes(p.slot.id))) {
                const result = await panelBridge?.open(url, slot.id, slot.account ?? '');
                if (result === 'full') {
                  warn(
                    'All 12 service tabs are in use. Close unused panels in the toolbar, then reopen the team.',
                  );
                  return;
                }
                if (result !== 'existing' && result !== 'opened') throw new Error();
              }
              close();
            } catch {
              warn('The session could not open. Try adding it from the desktop toolbar.');
            } finally {
              setWorking(false);
            }
          }}
        >
          Open panels ({selected.length})
        </button>
      </div>
    </Dialog>
  );
}
