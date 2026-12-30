import { builtInProviders } from '../providers/catalog';
import {
  APP_VERSION,
  SCHEMA_VERSION,
  type BackupPayload,
  type EncryptedBackup,
} from '../domain/types';
import { backupSchema, encryptedBackupSchema, assertSupportedSchema } from '../domain/schemas';
import { decryptBackup, encryptBackup } from '../security/crypto';
import { safeJsonParse } from '../security/pollution';
import { inspectUrl } from '../security/url';
import { db } from './db';
import { toStorageError } from './errors';

const MAX_BACKUP_BYTES = 8_000_000;

export async function collectBackup(): Promise<BackupPayload> {
  const settings = await db.settings.get('settings');
  if (!settings) throw new Error('Settings are missing.');
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'AGORA',
    appVersion: APP_VERSION,
    data: {
      settings,
      providers: await db.providers.toArray(),
      profiles: await db.profiles.toArray(),
      workspaces: await db.workspaces.toArray(),
      agents: await db.agents.toArray(),
      teams: await db.teams.toArray(),
      prompts: await db.prompts.toArray(),
      promptVersions: await db.promptVersions.toArray(),
      folders: await db.folders.toArray(),
      notes: await db.notes.toArray(),
      bookmarks: await db.bookmarks.toArray(),
      tasks: await db.tasks.toArray(),
      comparisons: await db.comparisons.toArray(),
      recents: await db.recents.toArray(),
    },
  };
}

export function verifyBackup(raw: unknown): BackupPayload {
  const parsed = backupSchema.parse(raw);
  assertSupportedSchema(parsed.schemaVersion);
  for (const provider of parsed.data.providers) {
    const catalog = builtInProviders().find((p) => p.id === provider.id);
    if (provider.builtIn) {
      if (!catalog || catalog.officialUrl !== provider.officialUrl)
        throw Error('Unrecognized built-in provider');
      Object.assign(provider, catalog, {
        favorite: provider.favorite,
        customIcon: provider.customIcon,
        workspaceIds: provider.workspaceIds,
      });
    } else {
      if (catalog || provider.integrationStatus !== 'user-defined')
        throw Error('Invalid custom provider identity');
      for (const url of [provider.docsUrl, provider.privacyUrl])
        if (url && !inspectUrl(url).ok) throw Error('Invalid reference URL');
      const check = inspectUrl(provider.officialUrl);
      if (!check.ok) {
        throw new Error(`Backup contains an unsafe provider URL for ${provider.name}.`);
      }
    }
  }
  for (const bookmark of parsed.data.bookmarks) {
    if (!inspectUrl(bookmark.url).ok) {
      throw new Error(`Backup contains an unsafe bookmark URL: ${bookmark.title}.`);
    }
  }
  for (const agent of parsed.data.agents) {
    if (agent.resources.some((r) => !inspectUrl(r.url).ok)) throw Error('Invalid resource URL');
    if (agent.link && !inspectUrl(agent.link).ok) {
      throw new Error(`Backup contains an unsafe agent link for ${agent.name}.`);
    }
  }
  return parsed;
}

export function parseBackupText(text: string): BackupPayload | EncryptedBackup {
  if (text.length > MAX_BACKUP_BYTES) {
    throw new Error('Backup file is too large.');
  }
  const raw = safeJsonParse(text);
  const encrypted = encryptedBackupSchema.safeParse(raw);
  if (encrypted.success) return encrypted.data;
  return verifyBackup(raw);
}

export async function restoreBackup(payload: BackupPayload): Promise<void> {
  const verified = verifyBackup(payload);
  try {
    await db.transaction(
      'rw',
      [
        db.settings,
        db.providers,
        db.profiles,
        db.workspaces,
        db.agents,
        db.teams,
        db.prompts,
        db.promptVersions,
        db.folders,
        db.notes,
        db.drafts,
        db.bookmarks,
        db.tasks,
        db.comparisons,
        db.recents,
      ],
      async () => {
        await Promise.all([
          db.settings.clear(),
          db.providers.clear(),
          db.profiles.clear(),
          db.workspaces.clear(),
          db.agents.clear(),
          db.teams.clear(),
          db.prompts.clear(),
          db.promptVersions.clear(),
          db.folders.clear(),
          db.notes.clear(),
          db.drafts.clear(),
          db.bookmarks.clear(),
          db.tasks.clear(),
          db.comparisons.clear(),
          db.recents.clear(),
        ]);
        await db.settings.put(verified.data.settings);
        await db.providers.bulkPut(verified.data.providers);
        await db.profiles.bulkPut(verified.data.profiles);
        await db.workspaces.bulkPut(verified.data.workspaces);
        await db.agents.bulkPut(verified.data.agents);
        await db.teams.bulkPut(verified.data.teams);
        await db.prompts.bulkPut(verified.data.prompts);
        await db.promptVersions.bulkPut(verified.data.promptVersions);
        await db.folders.bulkPut(verified.data.folders);
        await db.notes.bulkPut(verified.data.notes);
        await db.bookmarks.bulkPut(verified.data.bookmarks);
        await db.tasks.bulkPut(verified.data.tasks);
        await db.comparisons.bulkPut(verified.data.comparisons);
        await db.recents.bulkPut(verified.data.recents);
      },
    );
  } catch (error) {
    throw toStorageError(error, 'Restore failed.');
  }
}

export async function exportPlainBackup(): Promise<string> {
  const text = JSON.stringify(
    verifyBackup(await db.transaction('r', db.tables, () => collectBackup())),
    null,
    2,
  );
  parseBackupText(text);
  return text;
}

export async function exportEncryptedBackup(password: string): Promise<string> {
  const plain = await exportPlainBackup();
  const text = JSON.stringify(await encryptBackup(plain, password));
  parseBackupText(text);
  return text;
}

export async function importBackupText(text: string, password?: string): Promise<BackupPayload> {
  const parsed = parseBackupText(text);
  if ('format' in parsed) {
    if (!password) throw new Error('This backup is encrypted. Enter the passphrase.');
    const plain = await decryptBackup(parsed, password);
    const payload = verifyBackup(safeJsonParse(plain));
    await restoreBackup(payload);
    return payload;
  }
  await restoreBackup(parsed);
  return parsed;
}
