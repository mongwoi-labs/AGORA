import { schema as exportableBoard } from '../features/board/model';
import { create } from 'zustand';
import { WORKSPACE_TEMPLATES } from '../domain/defaults';
import { createId, nowIso } from '../domain/ids';
import type {
  AccountProfile,
  AgentProfile,
  Bookmark,
  ComparisonRecord,
  NoteFolder,
  NoteRecord,
  PromptRecord,
  PromptVersion,
  ProviderRecord,
  RecentItem,
  RouteState,
  SettingsRecord,
  TaskItem,
  VirtualTeam,
  Workspace,
} from '../domain/types';
import { parseHash } from './router';
import { toStorageError } from '../persistence/errors';
import { inspectUrl } from '../security/url';

async function getDb() {
  const mod = await import('../persistence/db');
  return mod.db;
}

async function ensureSeeded() {
  const mod = await import('../persistence/seed');
  await mod.ensureSeeded();
}

export interface Toast {
  id: string;
  message: string;
  undo?: () => Promise<void> | void;
}

interface AgoraState {
  ready: boolean;
  error: string | null;
  route: RouteState;
  settings: SettingsRecord | null;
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
  commandOpen: boolean;
  searchOpen: boolean;
  leavePrompt: { url: string; name: string } | null;
  toasts: Toast[];
  hydrate: () => Promise<void>;
  setRoute: (route: RouteState) => void;
  patchSettings: (patch: Partial<SettingsRecord>) => Promise<void>;
  toast: (message: string, undo?: Toast['undo']) => void;
  dismissToast: (id: string) => void;
  setCommandOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  requestLeave: (url: string, name: string) => void;
  clearLeave: () => void;
  touchRecent: (item: Omit<RecentItem, 'id' | 'at'>) => Promise<void>;
  saveProvider: (provider: ProviderRecord) => Promise<void>;
  patchProvider: (id: string, patch: Partial<ProviderRecord>) => Promise<void>;
  addCustomProvider: (input: {
    name: string;
    officialUrl: string;
    description: string;
    privacyUrl: string;
    docsUrl: string;
  }) => Promise<void>;
  deleteCustomProvider: (id: string) => Promise<void>;
  saveProfile: (profile: AccountProfile) => Promise<void>;
  patchProfile: (id: string, patch: Partial<AccountProfile>) => Promise<void>;
  saveWorkspace: (workspace: Workspace) => Promise<void>;
  patchWorkspace: (id: string, patch: Partial<Workspace>) => Promise<void>;
  createWorkspace: (name: string, templateId?: string) => Promise<Workspace>;
  duplicateWorkspace: (id: string) => Promise<void>;
  archiveWorkspace: (id: string, archived: boolean) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  reorderWorkspaces: (ids: string[]) => Promise<void>;
  saveAgent: (agent: AgentProfile) => Promise<void>;
  deleteAgent: (id: string) => Promise<void>;
  saveTeam: (team: VirtualTeam) => Promise<void>;
  savePrompt: (prompt: PromptRecord, recordVersion?: boolean) => Promise<void>;
  patchPrompt: (id: string, patch: Partial<PromptRecord>) => Promise<void>;
  deletePrompt: (id: string) => Promise<void>;
  saveFolder: (folder: NoteFolder) => Promise<void>;
  saveNote: (note: NoteRecord) => Promise<void>;
  patchNote: (id: string, patch: Partial<NoteRecord>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  saveDraft: (noteId: string, title: string, body: string) => Promise<void>;
  clearDraft: (noteId: string) => Promise<void>;
  saveBookmark: (bookmark: Bookmark) => Promise<void>;
  deleteBookmark: (id: string) => Promise<void>;
  saveTask: (task: TaskItem) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  saveComparison: (comparison: ComparisonRecord) => Promise<void>;
  deleteComparison: (id: string) => Promise<void>;
  resetLocalData: () => Promise<void>;
}

async function loadAll() {
  const [
    settings,
    providers,
    profiles,
    workspaces,
    agents,
    teams,
    prompts,
    promptVersions,
    folders,
    notes,
    bookmarks,
    tasks,
    comparisons,
    recents,
  ] = await Promise.all([
    (await getDb()).settings.get('settings'),
    (await getDb()).providers.toArray(),
    (await getDb()).profiles.toArray(),
    (await getDb()).workspaces.orderBy('order').toArray(),
    (await getDb()).agents.toArray(),
    (await getDb()).teams.toArray(),
    (await getDb()).prompts.toArray(),
    (await getDb()).promptVersions.toArray(),
    (await getDb()).folders.toArray(),
    (await getDb()).notes.toArray(),
    (await getDb()).bookmarks.toArray(),
    (await getDb()).tasks.toArray(),
    (await getDb()).comparisons.toArray(),
    (await getDb()).recents.orderBy('at').reverse().toArray(),
  ]);
  return {
    settings: settings ?? null,
    providers,
    profiles,
    workspaces,
    agents,
    teams,
    prompts,
    promptVersions,
    folders,
    notes,
    bookmarks,
    tasks,
    comparisons,
    recents,
  };
}

function createWriteQueue() {
  let chain = Promise.resolve();
  return (task: () => Promise<void>) => {
    const run = chain.then(task, task);
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
}

const noteWrites = createWriteQueue();
const promptWrites = createWriteQueue();
const profileWrites = createWriteQueue();
const providerWrites = createWriteQueue();
const workspaceWrites = createWriteQueue();

export const useAgora = create<AgoraState>((set, get) => ({
  ready: false,
  error: null,
  route: typeof window === 'undefined' ? { id: 'landing' } : parseHash(),
  settings: null,
  providers: [],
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
  commandOpen: false,
  searchOpen: false,
  leavePrompt: null,
  toasts: [],

  hydrate: async () => {
    try {
      await ensureSeeded();
      const data = await loadAll();
      set({ ...data, ready: true, error: null });
    } catch (error) {
      set({
        ready: true,
        error: toStorageError(error, 'Could not open local storage.').message,
      });
    }
  },

  setRoute: (route) => set({ route }),

  patchSettings: async (patch) => {
    const current = get().settings;
    if (!current) return;
    const next = { ...current, ...patch, updatedAt: nowIso() };
    await (await getDb()).settings.put(next);
    if ('animations' in patch || 'reducedMotionOverride' in patch) {
      try {
        localStorage.setItem(
          'agora.motion',
          next.animations && !next.reducedMotionOverride ? 'on' : 'off',
        );
      } catch {
        /* optional entry preference */
      }
    }
    set({ settings: next });
  },

  toast: (message, undo) => {
    const id = createId('tst');
    set({ toasts: [...get().toasts, { id, message, undo }] });
    window.setTimeout(() => get().dismissToast(id), 6000);
  },

  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setSearchOpen: (open) => set({ searchOpen: open }),
  requestLeave: (url, name) => set({ leavePrompt: { url, name } }),
  clearLeave: () => set({ leavePrompt: null }),

  touchRecent: async (item) => {
    const recent: RecentItem = { ...item, id: createId('rec'), at: nowIso() };
    await (await getDb()).recents.put(recent);
    const recents = [recent, ...get().recents].slice(0, 40);
    const extra = recents.slice(40);
    if (get().recents.length >= 40) {
      const stale = get().recents.slice(39);
      await (await getDb()).recents.bulkDelete(stale.map((r) => r.id));
    }
    void extra;
    set({ recents: recents.slice(0, 40) });
  },

  saveProvider: async (provider) => {
    const next = { ...provider, updatedAt: nowIso() };
    set({
      providers: get().providers.some((p) => p.id === next.id)
        ? get().providers.map((p) => (p.id === next.id ? next : p))
        : [...get().providers, next],
    });
    await providerWrites(async () => {
      const latest = get().providers.find((p) => p.id === next.id) ?? next;
      await (await getDb()).providers.put(latest);
    });
  },

  patchProvider: async (id, patch) => {
    const current = get().providers.find((p) => p.id === id);
    if (!current) return;
    await get().saveProvider({ ...current, ...patch, id });
  },

  addCustomProvider: async (input) => {
    if (!input.name.trim()) throw Error('Enter a provider name.');
    const url = inspectUrl(input.officialUrl);
    if (!url.ok) throw new Error(url.reason);
    if (input.privacyUrl && !inspectUrl(input.privacyUrl).ok) {
      throw new Error('Privacy URL must be https.');
    }
    if (input.docsUrl && !inspectUrl(input.docsUrl).ok) {
      throw new Error('Docs URL must be https.');
    }
    const stamp = nowIso();
    const provider: ProviderRecord = {
      id: createId('prv'),
      name: input.name.trim(),
      officialUrl: url.href!,
      description: input.description.trim(),
      category: 'custom',
      accessMethods: ['official-web', 'browser-profile'],
      authRequirements: 'Depends on the provider. AGORA never collects credentials.',
      integrationStatus: 'user-defined',
      limitations: [
        'User-defined providers are opened as official links only.',
        'AGORA cannot verify every custom destination beyond https URL checks.',
      ],
      privacyUrl: input.privacyUrl.trim(),
      docsUrl: input.docsUrl.trim(),
      lastVerified: 'user-defined',
      verificationNotes: 'Added by the user. Confirm the destination before opening.',
      favorite: false,
      customIcon: '',
      workspaceIds: [],
      builtIn: false,
      createdAt: stamp,
      updatedAt: stamp,
    };
    await (await getDb()).providers.put(provider);
    set({ providers: [...get().providers, provider] });
  },

  deleteCustomProvider: async (id) => {
    const provider = get().providers.find((p) => p.id === id);
    if (!provider || provider.builtIn) throw new Error('Built-in providers cannot be deleted.');
    await (await getDb()).providers.delete(id);
    set({ providers: get().providers.filter((p) => p.id !== id) });
  },

  saveProfile: async (profile) => {
    const next = { ...profile, updatedAt: nowIso() };
    const exists = get().profiles.some((p) => p.id === next.id);
    set({
      profiles: exists
        ? get().profiles.map((p) => (p.id === next.id ? next : p))
        : [...get().profiles, next],
    });
    await profileWrites(async () => {
      const latest = get().profiles.find((p) => p.id === next.id) ?? next;
      await (await getDb()).profiles.put(latest);
    });
  },

  patchProfile: async (id, patch) => {
    const current = get().profiles.find((p) => p.id === id);
    if (!current) return;
    await get().saveProfile({ ...current, ...patch, id });
  },

  saveWorkspace: async (workspace) => {
    const next = { ...workspace, updatedAt: nowIso() };
    const exists = get().workspaces.some((w) => w.id === next.id);
    set({
      workspaces: exists
        ? get().workspaces.map((w) => (w.id === next.id ? next : w))
        : [...get().workspaces, next],
    });
    await workspaceWrites(async () => {
      const latest = get().workspaces.find((w) => w.id === next.id) ?? next;
      await (await getDb()).workspaces.put(latest);
    });
  },

  patchWorkspace: async (id, patch) => {
    const current = get().workspaces.find((w) => w.id === id);
    if (!current) return;
    await get().saveWorkspace({ ...current, ...patch, id });
  },

  createWorkspace: async (name, templateId) => {
    const template = WORKSPACE_TEMPLATES.find((t) => t.id === templateId);
    const stamp = nowIso();
    const workspace: Workspace = {
      id: createId('wsp'),
      name: name.trim() || template?.name || 'Untitled workspace',
      description: template?.description ?? '',
      icon: template?.icon ?? '◉',
      templateId: template?.id ?? null,
      archived: false,
      providerIds: template ? [...template.providerIds] : [],
      agentIds: [],
      noteIds: [],
      promptIds: [],
      bookmarkIds: [],
      comparisonIds: [],
      taskIds: [],
      order: get().workspaces.length,
      createdAt: stamp,
      updatedAt: stamp,
    };
    await (await getDb()).workspaces.put(workspace);
    set({ workspaces: [...get().workspaces, workspace] });
    return workspace;
  },

  duplicateWorkspace: async (id) => {
    const source = get().workspaces.find((w) => w.id === id);
    if (!source) return;
    const copy: Workspace = {
      ...source,
      id: createId('wsp'),
      name: source.name.slice(0, 115) + ' copy',
      archived: false,
      order: get().workspaces.length,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    const board = localStorage.getItem('agora:board:1:' + id);
    if (board) {
      const fresh = exportableBoard.parse(JSON.parse(board));
      fresh.slots = fresh.slots.map((slot) => ({ ...slot, id: createId('slot') }));
      localStorage.setItem('agora:board:1:' + copy.id, JSON.stringify(fresh));
    }
    try {
      await (await import('../persistence/workspaces')).changeWorkspace(id, copy);
    } catch (error) {
      localStorage.removeItem('agora:board:1:' + copy.id);
      throw error;
    }
    set(await loadAll());
  },

  archiveWorkspace: async (id, archived) => {
    const source = get().workspaces.find((w) => w.id === id);
    if (!source) return;
    await get().saveWorkspace({ ...source, archived });
  },

  deleteWorkspace: async (id) => {
    await (await import('../persistence/workspaces')).changeWorkspace(id);
    localStorage.removeItem('agora:board:1:' + id);
    set(await loadAll());
  },

  reorderWorkspaces: async (ids) => {
    const map = new Map(get().workspaces.map((w) => [w.id, w]));
    const next = ids
      .map((id, order) => {
        const item = map.get(id);
        return item ? { ...item, order, updatedAt: nowIso() } : null;
      })
      .filter((w): w is Workspace => Boolean(w));
    await (await getDb()).workspaces.bulkPut(next);
    set({ workspaces: next });
  },

  saveAgent: async (agent) => {
    if (agent.link && !inspectUrl(agent.link).ok) throw new Error('Agent link must be https.');
    for (const resource of agent.resources) {
      if (resource.url && !inspectUrl(resource.url).ok) {
        throw new Error('Agent resource URLs must be https.');
      }
    }
    const next = { ...agent, updatedAt: nowIso() };
    await (await getDb()).agents.put(next);
    const exists = get().agents.some((a) => a.id === next.id);
    set({
      agents: exists
        ? get().agents.map((a) => (a.id === next.id ? next : a))
        : [...get().agents, next],
    });
  },

  deleteAgent: async (id) => {
    await (await getDb()).agents.delete(id);
    set({ agents: get().agents.filter((a) => a.id !== id) });
  },

  saveTeam: async (team) => {
    const next = { ...team, updatedAt: nowIso() };
    await (await getDb()).teams.put(next);
    set({
      teams: [...get().teams.filter((t) => t.id !== next.id), next].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    });
  },

  savePrompt: async (prompt, recordVersion = true) => {
    const existing = get().prompts.find((p) => p.id === prompt.id);
    const next: PromptRecord = {
      ...prompt,
      version: existing && recordVersion ? existing.version + 1 : prompt.version,
      updatedAt: nowIso(),
    };
    // Existing inputs stay responsive. Publish a new entry only after its local write succeeds.
    if (existing) {
      set({ prompts: get().prompts.map((p) => (p.id === next.id ? next : p)) });
    }
    await promptWrites(async () => {
      const latest = existing ? get().prompts.find((p) => p.id === next.id) : next;
      if (!latest) return;
      await (await getDb()).prompts.put(latest);
      if (!existing) {
        set({ prompts: [...get().prompts.filter((p) => p.id !== next.id), next] });
      }
      if (recordVersion) {
        const version: PromptVersion = {
          id: createId('pvr'),
          promptId: latest.id,
          version: latest.version,
          title: latest.title,
          body: latest.body,
          createdAt: nowIso(),
        };
        await (await getDb()).promptVersions.put(version);
        set({ promptVersions: [...get().promptVersions, version] });
      }
    });
  },

  patchPrompt: async (id, patch) => {
    const current = get().prompts.find((p) => p.id === id);
    if (!current) return;
    await get().savePrompt({ ...current, ...patch, id }, false);
  },

  deletePrompt: async (id) => {
    await (await getDb()).prompts.delete(id);
    set({ prompts: get().prompts.filter((p) => p.id !== id) });
  },

  saveFolder: async (folder) => {
    const next = { ...folder, updatedAt: nowIso() };
    await (await getDb()).folders.put(next);
    const exists = get().folders.some((f) => f.id === next.id);
    set({
      folders: exists
        ? get().folders.map((f) => (f.id === next.id ? next : f))
        : [...get().folders, next],
    });
  },

  saveNote: async (note) => {
    const next = { ...note, updatedAt: nowIso() };
    const exists = get().notes.some((n) => n.id === next.id);
    set({
      notes: exists
        ? get().notes.map((n) => (n.id === next.id ? next : n))
        : [...get().notes, next],
    });
    await noteWrites(async () => {
      const latest = get().notes.find((n) => n.id === next.id) ?? next;
      await (await getDb()).notes.put(latest);
    });
  },

  patchNote: async (id, patch) => {
    const current = get().notes.find((n) => n.id === id);
    if (!current) return;
    await get().saveNote({ ...current, ...patch, id });
  },

  deleteNote: async (id) => {
    await (await getDb()).notes.delete(id);
    await (await getDb()).drafts.delete(id);
    set({ notes: get().notes.filter((n) => n.id !== id) });
  },

  saveDraft: async (noteId, title, body) => {
    await (await getDb()).drafts.put({ id: noteId, noteId, title, body, updatedAt: nowIso() });
  },

  clearDraft: async (noteId) => {
    await (await getDb()).drafts.delete(noteId);
  },

  saveBookmark: async (bookmark) => {
    if (!inspectUrl(bookmark.url).ok) throw new Error('Bookmark URL must be https.');
    await (await getDb()).bookmarks.put(bookmark);
    const exists = get().bookmarks.some((b) => b.id === bookmark.id);
    set({
      bookmarks: exists
        ? get().bookmarks.map((b) => (b.id === bookmark.id ? bookmark : b))
        : [...get().bookmarks, bookmark],
    });
  },

  deleteBookmark: async (id) => {
    await (await getDb()).bookmarks.delete(id);
    set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) });
  },

  saveTask: async (task) => {
    const next = { ...task, updatedAt: nowIso() };
    await (await getDb()).tasks.put(next);
    const exists = get().tasks.some((t) => t.id === next.id);
    set({
      tasks: exists
        ? get().tasks.map((t) => (t.id === next.id ? next : t))
        : [...get().tasks, next],
    });
  },

  deleteTask: async (id) => {
    await (await getDb()).tasks.delete(id);
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
  },

  saveComparison: async (comparison) => {
    const next = { ...comparison, updatedAt: nowIso() };
    await (await getDb()).comparisons.put(next);
    const exists = get().comparisons.some((c) => c.id === next.id);
    set({
      comparisons: exists
        ? get().comparisons.map((c) => (c.id === next.id ? next : c))
        : [...get().comparisons, next],
    });
  },

  deleteComparison: async (id) => {
    await (await getDb()).comparisons.delete(id);
    set({ comparisons: get().comparisons.filter((c) => c.id !== id) });
  },

  resetLocalData: async () => {
    for (const key of Object.keys(localStorage))
      if (key.startsWith('agora:board:1:')) localStorage.removeItem(key);
    await (await getDb()).delete();
    await (await getDb()).open();
    await ensureSeeded();
    const data = await loadAll();
    set({ ...data });
  },
}));
