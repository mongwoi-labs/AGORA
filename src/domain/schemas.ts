import { z } from 'zod';
import { SCHEMA_VERSION } from './types';

const iso = z.string().min(10).max(40);
const id = z.string().min(1).max(120);

export const providerSchema = z.object({
  id,
  name: z.string().min(1).max(120),
  officialUrl: z.string().min(1).max(2048),
  description: z.string().max(2000),
  category: z.enum(['assistant', 'research', 'studio', 'hub', 'custom']),
  accessMethods: z.array(z.enum(['official-web', 'official-account-switcher', 'browser-profile'])),
  authRequirements: z.string().max(500),
  integrationStatus: z.enum([
    'official-link',
    'user-defined',
    'unsupported-embedded',
    'unsupported-api',
  ]),
  limitations: z.array(z.string().max(400)).max(20),
  privacyUrl: z.string().max(2048),
  docsUrl: z.string().max(2048),
  lastVerified: z.string().max(20),
  verificationNotes: z.string().max(1000),
  favorite: z.boolean(),
  customIcon: z.string().max(8),
  workspaceIds: z.array(id),
  builtIn: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
});

export const profileSchema = z.object({
  id,
  name: z.string().min(1).max(120),
  kind: z.enum([
    'personal',
    'professional',
    'education',
    'research',
    'development',
    'creative',
    'business',
  ]),
  notes: z.string().max(4000),
  labels: z.array(z.string().max(40)).max(20),
  shortcutProviderIds: z.array(id),
  projectNames: z.array(z.string().max(120)).max(50),
  createdAt: iso,
  updatedAt: iso,
});

export const workspaceSchema = z.object({
  layout: z.enum(['list', 'grid']).optional(),
  id,
  name: z.string().min(1).max(120),
  description: z.string().max(2000),
  icon: z.string().max(8),
  templateId: z.string().max(40).nullable(),
  archived: z.boolean(),
  providerIds: z.array(id),
  agentIds: z.array(id),
  noteIds: z.array(id),
  promptIds: z.array(id),
  bookmarkIds: z.array(id),
  comparisonIds: z.array(id),
  taskIds: z.array(id),
  order: z.number(),
  createdAt: iso,
  updatedAt: iso,
});

export const agentSchema = z.object({
  id,
  name: z.string().min(1).max(120),
  description: z.string().max(2000),
  role: z.string().max(120),
  providerId: z.string().max(120),
  link: z.string().max(2048),
  instructions: z.string().max(20_000),
  systemPromptNotes: z.string().max(20_000),
  project: z.string().max(200),
  workflows: z.array(z.string().max(200)).max(40),
  icon: z.string().max(8),
  favorite: z.boolean(),
  resources: z.array(z.object({ label: z.string().max(120), url: z.string().max(2048) })).max(30),
  teamIds: z.array(id),
  workspaceIds: z.array(id),
  createdAt: iso,
  updatedAt: iso,
});

export const teamSchema = z.object({
  id,
  name: z.string().min(1).max(120),
  purpose: z.string().max(500),
  agentIds: z.array(id),
  createdAt: iso,
  updatedAt: iso,
});

export const promptSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  body: z.string().max(50_000),
  category: z.string().max(80),
  tags: z.array(z.string().max(40)).max(30),
  favorite: z.boolean(),
  providerNotes: z.string().max(4000),
  version: z.number().int().positive(),
  workspaceIds: z.array(id),
  createdAt: iso,
  updatedAt: iso,
});

export const promptVersionSchema = z.object({
  id,
  promptId: id,
  version: z.number().int().positive(),
  title: z.string().max(200),
  body: z.string().max(50_000),
  createdAt: iso,
});

export const folderSchema = z.object({
  id,
  name: z.string().min(1).max(120),
  parentId: id.nullable(),
  createdAt: iso,
  updatedAt: iso,
});

export const noteSchema = z.object({
  id,
  title: z.string().max(200),
  body: z.string().max(100_000),
  folderId: id.nullable(),
  tags: z.array(z.string().max(40)).max(30),
  pinned: z.boolean(),
  workspaceIds: z.array(id),
  agentIds: z.array(id),
  promptIds: z.array(id),
  createdAt: iso,
  updatedAt: iso,
});

export const bookmarkSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  url: z.string().max(2048),
  workspaceId: id.nullable(),
  createdAt: iso,
});

export const taskSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  done: z.boolean(),
  workspaceId: id.nullable(),
  createdAt: iso,
  updatedAt: iso,
});

export const comparisonSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  prompt: z.string().max(50_000),
  panels: z
    .array(
      z.object({
        id,
        label: z.string().max(120),
        providerId: z.string().max(120),
        importedResponse: z.string().max(100_000),
        importedAt: iso.nullable(),
        sourceNote: z.string().max(500),
      }),
    )
    .max(8),
  annotations: z
    .array(
      z.object({
        id,
        panelId: id.nullable(),
        body: z.string().max(4000),
        createdAt: iso,
      }),
    )
    .max(100),
  strengths: z.record(z.string(), z.string().max(4000)),
  weaknesses: z.record(z.string(), z.string().max(4000)),
  citationNotes: z.string().max(8000),
  factCheck: z.array(z.object({ id, label: z.string().max(200), done: z.boolean() })).max(40),
  criteria: z
    .array(
      z.object({
        id,
        label: z.string().max(80),
        scores: z.record(z.string(), z.number().min(0).max(10)),
      }),
    )
    .max(20),
  workspaceId: id.nullable(),
  createdAt: iso,
  updatedAt: iso,
});

export const recentSchema = z.object({
  id,
  kind: z.enum(['provider', 'workspace', 'prompt', 'note', 'agent', 'comparison']),
  targetId: id,
  label: z.string().max(200),
  at: iso,
});

export const settingsSchema = z.object({
  id: z.literal('settings'),
  theme: z.enum(['dark', 'light', 'system']),
  accent: z.enum(['violet', 'mint', 'gold']),
  density: z.enum(['comfortable', 'compact']),
  sidebarCollapsed: z.boolean(),
  dashboardOrder: z.array(z.string().max(40)).max(20),
  animations: z.boolean(),
  reducedMotionOverride: z.boolean().nullable(),
  enable3d: z.boolean(),
  pointerLighting: z.boolean(),
  defaultWorkspaceId: id.nullable(),
  activeWorkspaceId: id.nullable(),
  activeProfileId: id.nullable(),
  onboardingComplete: z.boolean(),
  introSeen: z.boolean(),
  shortcuts: z.object({
    commandPalette: z.string().max(40),
    search: z.string().max(40),
    newNote: z.string().max(40),
    newPrompt: z.string().max(40),
  }),
  updatedAt: iso,
});

export const backupSchema = z.object({
  schemaVersion: z.number().int().positive(),
  exportedAt: iso,
  app: z.literal('AGORA'),
  appVersion: z.string().max(20),
  data: z.object({
    settings: settingsSchema,
    providers: z.array(providerSchema).max(500),
    profiles: z.array(profileSchema).max(50),
    workspaces: z.array(workspaceSchema).max(500),
    agents: z.array(agentSchema).max(1000),
    teams: z.array(teamSchema).max(100),
    prompts: z.array(promptSchema).max(5000),
    promptVersions: z.array(promptVersionSchema).max(20_000),
    folders: z.array(folderSchema).max(500),
    notes: z.array(noteSchema).max(10_000),
    bookmarks: z.array(bookmarkSchema).max(5000),
    tasks: z.array(taskSchema).max(5000),
    comparisons: z.array(comparisonSchema).max(1000),
    recents: z.array(recentSchema).max(200),
  }),
});

export const encryptedBackupSchema = z.object({
  format: z.literal('agora-encrypted-v1'),
  kdf: z.literal('PBKDF2'),
  hash: z.literal('SHA-256'),
  iterations: z.number().int().min(100_000).max(1_000_000),
  salt: z.string().min(8).max(200),
  iv: z.string().min(8).max(200),
  ciphertext: z.string().min(8).max(20_000_000),
});

export function assertSupportedSchema(version: number): void {
  if (version > SCHEMA_VERSION) {
    throw new Error(
      `This backup uses schema ${version}, which is newer than this AGORA build (${SCHEMA_VERSION}).`,
    );
  }
  if (version < 1) {
    throw new Error('Backup schema is invalid.');
  }
}
