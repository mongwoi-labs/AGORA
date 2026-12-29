import { describe, expect, it } from 'vitest';
import { parseBackupText, verifyBackup } from '../../src/persistence/backup';
import { assertNoPrototypePollution, safeJsonParse } from '../../src/security/pollution';
import { defaultSettings } from '../../src/domain/defaults';

describe('backup security', () => {
  it('rejects prototype pollution keys', () => {
    expect(() => safeJsonParse('{"__proto__": {"admin": true}}')).toThrow(/unsafe key/);
    expect(() => assertNoPrototypePollution({ constructor: { prototype: {} } })).toThrow();
  });

  it('rejects backups with unsafe custom provider URLs', () => {
    const settings = defaultSettings();
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: 'AGORA',
      appVersion: '1.0.0',
      data: {
        settings,
        providers: [
          {
            id: 'evil',
            name: 'Evil',
            officialUrl: 'javascript:alert(1)',
            description: '',
            category: 'custom',
            accessMethods: ['official-web'],
            authRequirements: '',
            integrationStatus: 'user-defined',
            limitations: [],
            privacyUrl: '',
            docsUrl: '',
            lastVerified: 'user-defined',
            verificationNotes: '',
            favorite: false,
            customIcon: '',
            workspaceIds: [],
            builtIn: false,
            createdAt: settings.updatedAt,
            updatedAt: settings.updatedAt,
          },
        ],
        profiles: [],
        workspaces: [],
        agents: [],
        teams: [],
        prompts: [],
        promptVersions: [],
        folders: [],
        notes: [],
        bookmarks: [],
        tasks: [],
        comparisons: [],
        recents: [],
      },
    };
    expect(() => verifyBackup(payload)).toThrow();
  });

  it('rejects oversized or invalid backup text', () => {
    expect(() => parseBackupText('{')).toThrow();
  });
});
