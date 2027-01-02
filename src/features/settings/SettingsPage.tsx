import { useState } from 'react';
import { downloadText, readFileText } from '../../app/search';
import { useAgora } from '../../app/store';
import { DEFAULT_DASHBOARD } from '../../domain/defaults';
import {
  exportEncryptedBackup,
  exportPlainBackup,
  importBackupText,
} from '../../persistence/backup';
import type { AccentId, Density, ThemeMode } from '../../domain/types';

const blocks: Record<string, string> = {
  continue: 'Prompts and handbook',
  providers: 'Quick launch',
  workspaces: 'Workspaces',
  prompts: 'Saved prompts',
  notes: 'Notes',
  sphere: 'Provider directory',
};

export function SettingsPage() {
  const settings = useAgora((s) => s.settings);
  const workspaces = useAgora((s) => s.workspaces);
  const patchSettings = useAgora((s) => s.patchSettings);
  const resetLocalData = useAgora((s) => s.resetLocalData);
  const hydrate = useAgora((s) => s.hydrate);
  const toast = useAgora((s) => s.toast);
  const [password, setPassword] = useState('');
  const [importPassword, setImportPassword] = useState('');

  if (!settings) return null;

  return (
    <div className="stack preferences">
      <header>
        <h1>Settings</h1>
        <p className="muted">
          Personalization stays on this device. Local storage is not encryption.
        </p>
      </header>
      <section className="panel stack appearance">
        <h2>Appearance</h2>
        <div className="preference-fields">
          <label className="field">
            Theme
            <select
              value={settings.theme}
              onChange={(e) => void patchSettings({ theme: e.target.value as ThemeMode })}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </select>
          </label>
          <label className="field">
            Accent
            <select
              value={settings.accent}
              onChange={(e) => void patchSettings({ accent: e.target.value as AccentId })}
            >
              <option value="violet">Jade</option>
              <option value="mint">Mint</option>
              <option value="gold">Sand</option>
            </select>
          </label>
          <label className="field">
            Density
            <select
              value={settings.density}
              onChange={(e) => void patchSettings({ density: e.target.value as Density })}
            >
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </label>
        </div>
        <div className="preference-options">
          <label className="row">
            <input
              type="checkbox"
              checked={settings.sidebarCollapsed}
              onChange={(e) => void patchSettings({ sidebarCollapsed: e.target.checked })}
            />
            Collapse sidebar
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={settings.animations}
              onChange={(e) => void patchSettings({ animations: e.target.checked })}
            />
            Animations
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={settings.enable3d}
              onChange={(e) => void patchSettings({ enable3d: e.target.checked })}
            />
            Animate the team map
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={settings.pointerLighting}
              onChange={(e) => void patchSettings({ pointerLighting: e.target.checked })}
            />
            Highlight agents on hover
          </label>
        </div>
        <label className="field">
          Default workspace
          <select
            value={settings.defaultWorkspaceId ?? ''}
            onChange={(e) =>
              void patchSettings({
                defaultWorkspaceId: e.target.value || null,
                activeWorkspaceId: e.target.value || null,
              })
            }
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <label className="row">
          <input
            type="checkbox"
            checked={!!settings.reducedMotionOverride}
            onChange={(e) =>
              void patchSettings({ reducedMotionOverride: e.target.checked || null })
            }
          />
          Reduce motion
        </label>
      </section>
      <section className="panel stack layout-order">
        <h2>Library home order</h2>
        {Array.from(new Set([...settings.dashboardOrder, ...DEFAULT_DASHBOARD]))
          .filter((id) => DEFAULT_DASHBOARD.includes(id))
          .map((id, i, order) => (
            <div className="row" key={id}>
              <button
                className="btn"
                aria-label={'Move ' + blocks[id] + ' up'}
                disabled={i === 0}
                onClick={() => {
                  const next = [...order];
                  next.splice(i, 1);
                  next.splice(i - 1, 0, id);
                  void patchSettings({ dashboardOrder: next });
                }}
              >
                ↑
              </button>
              {blocks[id]}
            </div>
          ))}
      </section>
      <section className="panel stack shortcut-settings">
        <h2>Keyboard shortcuts</h2>
        <p>
          Use mod for Ctrl or ⌘. Mod+K always opens commands. Browser shortcuts can take priority.
        </p>
        {(['commandPalette', 'search', 'newNote', 'newPrompt'] as const).map((key, i) => (
          <label className="field" key={key}>
            {['Command palette', 'Search', 'New note', 'New prompt'][i]}
            <input
              maxLength={40}
              value={settings.shortcuts[key]}
              onChange={(e) =>
                void patchSettings({
                  shortcuts: { ...settings.shortcuts, [key]: e.target.value.toLowerCase() },
                })
              }
            />
          </label>
        ))}
        <button
          className="btn"
          type="button"
          onClick={() =>
            void patchSettings({
              theme: 'dark',
              accent: 'violet',
              density: 'comfortable',
              sidebarCollapsed: false,
              animations: true,
              reducedMotionOverride: null,
              enable3d: true,
              pointerLighting: true,
              dashboardOrder: [...DEFAULT_DASHBOARD],
            })
          }
        >
          Reset appearance defaults
        </button>
      </section>
      <section className="panel stack">
        <h2>Backup and restore</h2>
        <p>
          Back up your library and settings here. Agent boards are separate. Use the download button
          on each board to save a restorable copy.
        </p>
        <div className="row">
          <button
            className="btn"
            type="button"
            onClick={() =>
              void exportPlainBackup()
                .then((text) => downloadText('agora-backup.json', text))
                .catch(() => toast('Export failed. Check record lengths and backup size.'))
            }
          >
            Export JSON
          </button>
        </div>
        <label className="field">
          Passphrase for encrypted export
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button
          className="btn"
          type="button"
          onClick={() =>
            void exportEncryptedBackup(password)
              .then((text) => downloadText('agora-backup.encrypted.json', text))
              .catch((error: unknown) =>
                toast(error instanceof Error ? error.message : 'Export failed'),
              )
          }
        >
          Export encrypted
        </button>
        <label className="field">
          Passphrase for encrypted import
          <input
            type="password"
            value={importPassword}
            onChange={(e) => setImportPassword(e.target.value)}
          />
        </label>
        <label className="field">
          Import backup
          <input
            type="file"
            accept="application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              event.target.value = '';
              if (
                !confirm(
                  'Replace all local data with this backup? Export a copy first if you want to keep your current work.',
                )
              )
                return;
              void readFileText(file)
                .then((text) => importBackupText(text, importPassword || undefined))
                .then(() => hydrate())
                .then(() => toast('Backup restored.'))
                .catch((error: unknown) =>
                  toast(error instanceof Error ? error.message : 'Import failed'),
                );
            }}
          />
        </label>
        <button
          className="btn btn-danger"
          type="button"
          onClick={() => {
            if (window.confirm('Delete all local AGORA data on this device?')) {
              void resetLocalData().then(() => toast('Local data reset.'));
            }
          }}
        >
          Delete local data
        </button>
      </section>
      <section className="panel">
        <h2>Install</h2>
        <p>
          Use your browser’s install or Add to Home Screen action when it appears. AGORA works
          offline for the app shell after the first visit. Third-party AI conversations are never
          cached.
        </p>
      </section>
    </div>
  );
}
