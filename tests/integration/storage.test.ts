import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/persistence/db';
import { ensureSeeded } from '../../src/persistence/seed';
import { collectBackup, restoreBackup, verifyBackup } from '../../src/persistence/backup';
import { encryptBackup, decryptBackup } from '../../src/security/crypto';
import { useAgora } from '../../src/app/store';
import { createId, nowIso } from '../../src/domain/ids';

describe('local persistence', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('seeds settings, providers, and starter prompts', async () => {
    await ensureSeeded();
    expect(await db.settings.get('settings')).toBeTruthy();
    expect((await db.providers.count()) >= 15).toBe(true);
    expect((await db.prompts.count()) >= 10).toBe(true);
  });

  it('round-trips a verified backup', async () => {
    await ensureSeeded();
    const backup = await collectBackup();
    const verified = verifyBackup(backup);
    await db.notes.clear();
    await restoreBackup(verified);
    expect(await db.settings.get('settings')).toBeTruthy();
    expect((await db.providers.count()) >= 15).toBe(true);
  });

  it('keeps concurrent note title and body edits', async () => {
    await useAgora.getState().hydrate();
    const stamp = nowIso();
    const id = createId('nte');
    await useAgora.getState().saveNote({
      id,
      title: 'Untitled note',
      body: '',
      folderId: null,
      tags: [],
      pinned: false,
      workspaceIds: [],
      agentIds: [],
      promptIds: [],
      createdAt: stamp,
      updatedAt: stamp,
    });
    await Promise.all([
      useAgora.getState().patchNote(id, { title: 'Field notes' }),
      useAgora.getState().patchNote(id, { body: 'A local note.' }),
    ]);
    const stored = await db.notes.get(id);
    expect(stored?.title).toBe('Field notes');
    expect(stored?.body).toBe('A local note.');
  });

  it('encrypts and decrypts a backup with WebCrypto', async () => {
    const cipher = await encryptBackup('{"ok":true}', 'correct horse battery');
    const plain = await decryptBackup(cipher, 'correct horse battery');
    expect(plain).toBe('{"ok":true}');
    await expect(decryptBackup(cipher, 'wrong-password-value')).rejects.toThrow();
  });
});

describe('release safeguards', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded();
  });
  it('rejects provider impersonation even if a backup marks it as built in', async () => {
    const copy = await collectBackup();
    copy.data.providers[0].officialUrl = 'https://example.org/';
    await expect(restoreBackup(copy)).rejects.toThrow();
    expect((await db.providers.get(copy.data.providers[0].id))?.officialUrl).not.toBe(
      'https://example.org/',
    );
  });
  it('checks optional custom reference URLs', async () => {
    const b = await collectBackup();
    Object.assign(b.data.providers[0], {
      builtIn: false,
      id: 'custom',
      integrationStatus: 'user-defined',
      docsUrl: 'javascript:bad()',
    });
    expect(() => verifyBackup(b)).toThrow();
  });
  it('exports a consistent snapshot and parses it again', async () => {
    const { parseBackupText, exportPlainBackup } = await import('../../src/persistence/backup');
    expect(parseBackupText(await exportPlainBackup())).toHaveProperty('app', 'AGORA');
  });
});
it('duplicates tasks independently and keeps library references on deletion', async () => {
  const { changeWorkspace } = await import('../../src/persistence/workspaces');
  await db.delete();
  await db.open();
  await ensureSeeded();
  const workspace = (await db.workspaces.toArray())[0];
  const p = (await db.prompts.toArray())[0];
  await db.prompts.update(p.id, { workspaceIds: [workspace.id] });
  await db.tasks.add({
    id: 'task',
    workspaceId: workspace.id,
    title: 'Test',
    done: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  await changeWorkspace(workspace.id, { ...workspace, id: 'copy' });
  expect(await db.tasks.count()).toBe(2);
  await changeWorkspace(workspace.id);
  expect((await db.prompts.get(p.id))?.workspaceIds).toEqual(['copy']);
  expect(await db.tasks.count()).toBe(1);
});
