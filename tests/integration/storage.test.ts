import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/persistence/db';
import { ensureSeeded } from '../../src/persistence/seed';
import { collectBackup, restoreBackup, verifyBackup } from '../../src/persistence/backup';
import { encryptBackup, decryptBackup } from '../../src/security/crypto';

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

  it('encrypts and decrypts a backup with WebCrypto', async () => {
    const cipher = await encryptBackup('{"ok":true}', 'correct horse battery');
    const plain = await decryptBackup(cipher, 'correct horse battery');
    expect(plain).toBe('{"ok":true}');
    await expect(decryptBackup(cipher, 'wrong-password-value')).rejects.toThrow();
  });
});
