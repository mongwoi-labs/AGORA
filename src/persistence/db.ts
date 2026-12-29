import Dexie, { type Table } from 'dexie';
import type {
  AccountProfile,
  AgentProfile,
  Bookmark,
  ComparisonRecord,
  NoteDraft,
  NoteFolder,
  NoteRecord,
  PromptRecord,
  PromptVersion,
  ProviderRecord,
  RecentItem,
  SettingsRecord,
  TaskItem,
  VirtualTeam,
  Workspace,
} from '../domain/types';

export class AgoraDatabase extends Dexie {
  settings!: Table<SettingsRecord, string>;
  providers!: Table<ProviderRecord, string>;
  profiles!: Table<AccountProfile, string>;
  workspaces!: Table<Workspace, string>;
  agents!: Table<AgentProfile, string>;
  teams!: Table<VirtualTeam, string>;
  prompts!: Table<PromptRecord, string>;
  promptVersions!: Table<PromptVersion, string>;
  folders!: Table<NoteFolder, string>;
  notes!: Table<NoteRecord, string>;
  drafts!: Table<NoteDraft, string>;
  bookmarks!: Table<Bookmark, string>;
  tasks!: Table<TaskItem, string>;
  comparisons!: Table<ComparisonRecord, string>;
  recents!: Table<RecentItem, string>;

  constructor(name = 'agora') {
    super(name);
    this.version(1).stores({
      settings: 'id',
      providers: 'id, name, category, favorite, builtIn',
      profiles: 'id, kind, name',
      workspaces: 'id, name, archived, order, updatedAt',
      agents: 'id, name, favorite, providerId',
      teams: 'id, name',
      prompts: 'id, title, category, favorite, updatedAt',
      promptVersions: 'id, promptId, version',
      folders: 'id, parentId, name',
      notes: 'id, title, folderId, pinned, updatedAt',
      drafts: 'id, noteId, updatedAt',
      bookmarks: 'id, workspaceId',
      tasks: 'id, workspaceId, done',
      comparisons: 'id, updatedAt, workspaceId',
      recents: 'id, at, kind',
    });
  }
}

export const db = new AgoraDatabase();
