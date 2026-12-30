import { useAgora } from '../../app/store';
import { createId, nowIso } from '../../domain/ids';
import type { ProfileKind } from '../../domain/types';

const KINDS: ProfileKind[] = [
  'personal',
  'professional',
  'education',
  'research',
  'development',
  'creative',
  'business',
];

export function ProfilesPage() {
  const profiles = useAgora((s) => s.profiles);
  const providers = useAgora((s) => s.providers);
  const saveProfile = useAgora((s) => s.saveProfile);
  const patchProfile = useAgora((s) => s.patchProfile);
  const patchSettings = useAgora((s) => s.patchSettings);
  const settings = useAgora((s) => s.settings);

  return (
    <div className="stack">
      <header>
        <h1>Account profiles</h1>
        <p className="muted">
          Profiles organize shortcuts, labels, notes, and projects. They do not isolate browser
          sessions or switch provider accounts.
        </p>
      </header>
      <button
        className="btn btn-primary"
        type="button"
        onClick={() => {
          const stamp = nowIso();
          void saveProfile({
            id: createId('prf'),
            name: 'New profile',
            kind: 'personal',
            notes: '',
            labels: [],
            shortcutProviderIds: [],
            projectNames: [],
            createdAt: stamp,
            updatedAt: stamp,
          });
        }}
      >
        New profile
      </button>
      {profiles.map((profile) => (
        <article className="panel stack" key={profile.id}>
          <label className="field">
            Name
            <input
              maxLength={120}
              value={profile.name}
              onChange={(e) => void patchProfile(profile.id, { name: e.target.value })}
            />
          </label>
          <label className="field">
            Kind
            <select
              value={profile.kind}
              onChange={(e) =>
                void patchProfile(profile.id, { kind: e.target.value as ProfileKind })
              }
            >
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Notes
            <textarea
              maxLength={4000}
              value={profile.notes}
              onChange={(e) => void patchProfile(profile.id, { notes: e.target.value })}
            />
          </label>
          <label className="field">
            Labels
            <input
              key={profile.id + '-labels'}
              defaultValue={profile.labels.join(', ')}
              onChange={(e) =>
                void patchProfile(profile.id, {
                  labels: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label className="field">
            Projects
            <input
              key={profile.id + '-projectNames'}
              defaultValue={profile.projectNames.join(', ')}
              onChange={(e) =>
                void patchProfile(profile.id, {
                  projectNames: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <div className="row">
            {providers.map((provider) => {
              const on = profile.shortcutProviderIds.includes(provider.id);
              return (
                <button
                  key={provider.id}
                  className="btn"
                  type="button"
                  onClick={() =>
                    void patchProfile(profile.id, {
                      shortcutProviderIds: on
                        ? profile.shortcutProviderIds.filter((id) => id !== provider.id)
                        : [...profile.shortcutProviderIds, provider.id],
                    })
                  }
                >
                  {on ? '✓ ' : ''}
                  {provider.name}
                </button>
              );
            })}
          </div>
          <button
            className="btn"
            type="button"
            onClick={() => void patchSettings({ activeProfileId: profile.id })}
          >
            {settings?.activeProfileId === profile.id ? 'Active profile' : 'Make active'}
          </button>
        </article>
      ))}
    </div>
  );
}
