import { defaultSettings, defaultTeams } from '../domain/defaults';
import { createId, nowIso } from '../domain/ids';
import { starterPrompts } from '../domain/starterPrompts';
import type { AccountProfile, Workspace } from '../domain/types';
import { builtInProviders } from '../providers/catalog';
import { db } from './db';

export async function ensureSeeded(): Promise<void> {
  const settings = await db.settings.get('settings');
  if (settings) {
    await db.transaction('rw', db.providers, async () => {
      const ids = new Set(await db.providers.toCollection().primaryKeys());
      const added = builtInProviders().filter((p) => !ids.has(p.id));
      if (added.length) await db.providers.bulkAdd(added);
    });
    return;
  }

  const stamp = nowIso();
  const profile: AccountProfile = {
    id: createId('prf'),
    name: 'Personal',
    kind: 'personal',
    notes: 'Organization profile only. This does not isolate browser sessions.',
    labels: ['default'],
    shortcutProviderIds: ['chatgpt', 'claude', 'grok', 'gemini'],
    projectNames: [],
    createdAt: stamp,
    updatedAt: stamp,
  };

  const workspace: Workspace = {
    id: createId('wsp'),
    name: 'Home',
    description: 'Default workspace for everyday work.',
    icon: '◉',
    templateId: null,
    archived: false,
    providerIds: ['chatgpt', 'claude', 'grok', 'gemini'],
    agentIds: [],
    noteIds: [],
    promptIds: [],
    bookmarkIds: [],
    comparisonIds: [],
    taskIds: [],
    order: 0,
    createdAt: stamp,
    updatedAt: stamp,
  };

  const nextSettings = defaultSettings();
  nextSettings.defaultWorkspaceId = workspace.id;
  nextSettings.activeWorkspaceId = workspace.id;
  nextSettings.activeProfileId = profile.id;

  await db.transaction(
    'rw',
    [db.settings, db.providers, db.profiles, db.workspaces, db.teams, db.prompts],
    async () => {
      await db.settings.put(nextSettings);
      await db.providers.bulkPut(builtInProviders());
      await db.profiles.put(profile);
      await db.workspaces.put(workspace);
      await db.teams.bulkPut(defaultTeams());
      await db.prompts.bulkPut(starterPrompts());
    },
  );
}
