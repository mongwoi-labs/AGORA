export const SCHEMA_VERSION = 1;
export const APP_VERSION = '1.0.0';
export const LAST_VERIFIED = '2026-12-29';

export type ThemeMode = 'dark' | 'light' | 'system';
export type Density = 'comfortable' | 'compact';
export type AccentId = 'violet' | 'mint' | 'gold';
export type ProfileKind =
  | 'personal'
  | 'professional'
  | 'education'
  | 'research'
  | 'development'
  | 'creative'
  | 'business';

export type ProviderCategory =
  | 'assistant'
  | 'research'
  | 'studio'
  | 'hub'
  | 'custom';

export type IntegrationStatus =
  | 'official-link'
  | 'user-defined'
  | 'unsupported-embedded'
  | 'unsupported-api';

export type AccessMethod = 'official-web' | 'official-account-switcher' | 'browser-profile';

export interface ProviderRecord {
  id: string;
  name: string;
  officialUrl: string;
  description: string;
  category: ProviderCategory;
  accessMethods: AccessMethod[];
  authRequirements: string;
  integrationStatus: IntegrationStatus;
  limitations: string[];
  privacyUrl: string;
  docsUrl: string;
  lastVerified: string;
  verificationNotes: string;
  favorite: boolean;
  customIcon: string;
  workspaceIds: string[];
  builtIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AccountProfile {
  id: string;
  name: string;
  kind: ProfileKind;
  notes: string;
  labels: string[];
  shortcutProviderIds: string[];
  projectNames: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  description: string;
  icon: string;
  templateId: string | null;
  archived: boolean;
  providerIds: string[];
  agentIds: string[];
  noteIds: string[];
  promptIds: string[];
  bookmarkIds: string[];
  comparisonIds: string[];
  taskIds: string[];
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  description: string;
  role: string;
  providerId: string;
  link: string;
  instructions: string;
  systemPromptNotes: string;
  project: string;
  workflows: string[];
  icon: string;
  favorite: boolean;
  resources: { label: string; url: string }[];
  teamIds: string[];
  workspaceIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VirtualTeam {
  id: string;
  name: string;
  purpose: string;
  agentIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PromptRecord {
  id: string;
  title: string;
  body: string;
  category: string;
  tags: string[];
  favorite: boolean;
  providerNotes: string;
  version: number;
  workspaceIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersion {
  id: string;
  promptId: string;
  version: number;
  title: string;
  body: string;
  createdAt: string;
}

export interface NoteFolder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoteRecord {
  id: string;
  title: string;
  body: string;
  folderId: string | null;
  tags: string[];
  pinned: boolean;
  workspaceIds: string[];
  agentIds: string[];
  promptIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface NoteDraft {
  id: string;
  noteId: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  workspaceId: string | null;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  workspaceId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ComparisonPanel {
  id: string;
  label: string;
  providerId: string;
  importedResponse: string;
  importedAt: string | null;
  sourceNote: string;
}

export interface ComparisonAnnotation {
  id: string;
  panelId: string | null;
  body: string;
  createdAt: string;
}

export interface ComparisonRecord {
  id: string;
  title: string;
  prompt: string;
  panels: ComparisonPanel[];
  annotations: ComparisonAnnotation[];
  strengths: Record<string, string>;
  weaknesses: Record<string, string>;
  citationNotes: string;
  factCheck: { id: string; label: string; done: boolean }[];
  criteria: { id: string; label: string; scores: Record<string, number> }[];
  workspaceId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecentItem {
  id: string;
  kind: 'provider' | 'workspace' | 'prompt' | 'note' | 'agent' | 'comparison';
  targetId: string;
  label: string;
  at: string;
}

export interface ShortcutMap {
  commandPalette: string;
  search: string;
  newNote: string;
  newPrompt: string;
}

export interface SettingsRecord {
  id: 'settings';
  theme: ThemeMode;
  accent: AccentId;
  density: Density;
  sidebarCollapsed: boolean;
  dashboardOrder: string[];
  animations: boolean;
  reducedMotionOverride: boolean | null;
  enable3d: boolean;
  pointerLighting: boolean;
  defaultWorkspaceId: string | null;
  activeWorkspaceId: string | null;
  activeProfileId: string | null;
  onboardingComplete: boolean;
  introSeen: boolean;
  shortcuts: ShortcutMap;
  updatedAt: string;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'AGORA';
  appVersion: string;
  data: {
    settings: SettingsRecord;
    providers: ProviderRecord[];
    profiles: AccountProfile[];
    workspaces: Workspace[];
    agents: AgentProfile[];
    teams: VirtualTeam[];
    prompts: PromptRecord[];
    promptVersions: PromptVersion[];
    folders: NoteFolder[];
    notes: NoteRecord[];
    bookmarks: Bookmark[];
    tasks: TaskItem[];
    comparisons: ComparisonRecord[];
    recents: RecentItem[];
  };
}

export interface EncryptedBackup {
  format: 'agora-encrypted-v1';
  kdf: 'PBKDF2';
  hash: 'SHA-256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

export type RouteId =
  | 'landing'
  | 'home'
  | 'providers'
  | 'workspaces'
  | 'workspace'
  | 'agents'
  | 'prompts'
  | 'notes'
  | 'compare'
  | 'profiles'
  | 'settings'
  | 'privacy'
  | 'about';

export interface RouteState {
  id: RouteId;
  param?: string;
}
