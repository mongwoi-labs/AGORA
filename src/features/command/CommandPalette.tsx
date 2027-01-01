import { useMemo, useState } from 'react';
import { navigate } from '../../app/router';
import { matchesQuery } from '../../app/search';
import { useAgora } from '../../app/store';
import { Dialog } from '../../design-system/Dialog';
import { createId, nowIso } from '../../domain/ids';

interface Command {
  id: string;
  label: string;
  hint: string;
  run: () => void | Promise<void>;
}

export function CommandPalette() {
  const open = useAgora((s) => s.commandOpen);
  const setOpen = useAgora((s) => s.setCommandOpen);
  const providers = useAgora((s) => s.providers);
  const workspaces = useAgora((s) => s.workspaces);
  const prompts = useAgora((s) => s.prompts);
  const agents = useAgora((s) => s.agents);
  const notes = useAgora((s) => s.notes);
  const recents = useAgora((s) => s.recents);
  const requestLeave = useAgora((s) => s.requestLeave);
  const patchSettings = useAgora((s) => s.patchSettings);
  const saveNote = useAgora((s) => s.saveNote);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(() => {
    const base: Command[] = [
      {
        id: 'profiles',
        label: 'Organize profiles',
        hint: 'Navigate',
        run: () => navigate({ id: 'profiles' }),
      },
      {
        id: 'create-prompt',
        label: 'Create prompt',
        hint: 'Template',
        run: () => navigate({ id: 'prompts', param: 'new' }),
      },
      {
        id: 'home',
        label: 'Open library home',
        hint: 'Navigate',
        run: () => navigate({ id: 'home' }),
      },
      {
        id: 'providers',
        label: 'Open providers',
        hint: 'Navigate',
        run: () => navigate({ id: 'providers' }),
      },
      {
        id: 'workspaces',
        label: 'Open workspaces',
        hint: 'Navigate',
        run: () => navigate({ id: 'workspaces' }),
      },
      {
        id: 'agents',
        label: 'Discover agents',
        hint: 'Navigate',
        run: () => navigate({ id: 'agents' }),
      },
      {
        id: 'prompts',
        label: 'Open prompt studio',
        hint: 'Navigate',
        run: () => navigate({ id: 'prompts' }),
      },
      { id: 'notes', label: 'Open notes', hint: 'Navigate', run: () => navigate({ id: 'notes' }) },
      {
        id: 'team-dashboard',
        label: 'Open team dashboard',
        hint: 'Navigate',
        run: () => navigate({ id: 'landing' }),
      },
      {
        id: 'settings',
        label: 'Open settings',
        hint: 'Navigate',
        run: () => navigate({ id: 'settings' }),
      },
      {
        id: 'note',
        label: 'Create quick note',
        hint: 'Notes',
        run: async () => {
          const stamp = nowIso();
          const id = createId('nte');
          await saveNote({
            id,
            title: 'Quick note',
            body: '',
            folderId: null,
            tags: [],
            pinned: false,
            workspaceIds: useAgora.getState().settings?.activeWorkspaceId
              ? [useAgora.getState().settings!.activeWorkspaceId!]
              : [],
            agentIds: [],
            promptIds: [],
            createdAt: stamp,
            updatedAt: stamp,
          });
          navigate({ id: 'notes', param: id });
        },
      },
    ];

    const providerCmds = [...providers]
      .sort((a, b) => Number(b.favorite) - Number(a.favorite))
      .map((provider) => ({
        id: `launch-${provider.id}`,
        label: `Launch ${provider.name}`,
        hint: provider.favorite ? 'Favorite provider' : 'Provider',
        run: () => requestLeave(provider.officialUrl, provider.name),
      }));

    const workspaceCmds = workspaces
      .filter((w) => !w.archived)
      .map((workspace) => ({
        id: `ws-${workspace.id}`,
        label: `Switch to ${workspace.name}`,
        hint: 'Workspace',
        run: async () => {
          await patchSettings({ activeWorkspaceId: workspace.id });
          navigate({ id: 'workspace', param: workspace.id });
        },
      }));

    const promptCmds = prompts.map((prompt) => ({
      id: `prm-${prompt.id}`,
      label: `Retrieve prompt: ${prompt.title}`,
      hint: 'Prompt',
      run: () => navigate({ id: 'prompts', param: prompt.id }),
    }));

    const agentCmds = agents.map((agent) => ({
      id: `agt-${agent.id}`,
      label: `Open agent: ${agent.name}`,
      hint: 'Agent',
      run: () => navigate({ id: 'agents', param: agent.id }),
    }));

    const noteCmds = notes.map((note) => ({
      id: `nte-${note.id}`,
      label: `Open note: ${note.title || 'Untitled'}`,
      hint: 'Note',
      run: () => navigate({ id: 'notes', param: note.id }),
    }));

    const recentCmds = recents.slice(0, 8).map((item) => ({
      id: `recent-${item.id}`,
      label: `Recent: ${item.label}`,
      hint: item.kind,
      run: () => {
        if (item.kind === 'workspace') navigate({ id: 'workspace', param: item.targetId });
        else if (item.kind === 'provider') navigate({ id: 'providers', param: item.targetId });
        else if (item.kind === 'prompt') navigate({ id: 'prompts', param: item.targetId });
        else if (item.kind === 'note') navigate({ id: 'notes', param: item.targetId });
        else if (item.kind === 'agent') navigate({ id: 'agents', param: item.targetId });
        else navigate({ id: 'compare', param: item.targetId });
      },
    }));

    return [
      ...base,
      ...providerCmds,
      ...workspaceCmds,
      ...promptCmds,
      ...agentCmds,
      ...noteCmds,
      ...recentCmds,
    ].filter((cmd) => matchesQuery(`${cmd.label} ${cmd.hint}`, query));
  }, [
    agents,
    notes,
    patchSettings,
    prompts,
    providers,
    query,
    recents,
    requestLeave,
    saveNote,
    workspaces,
  ]);

  if (!open) return null;

  return (
    <Dialog title="Command center" onClose={() => setOpen(false)} wide>
      <label className="field">
        <span className="sr-only">Search commands</span>
        <input
          className="search-input"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          placeholder="Search commands, providers, prompts…"
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActive((n) => Math.max(0, Math.min(n + 1, 39, commands.length - 1)));
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((n) => Math.max(n - 1, 0));
            }
            if (event.key === 'Enter' && commands[active]) {
              event.preventDefault();
              void commands[active].run();
              setOpen(false);
            }
          }}
        />
      </label>
      <div className="command-list" role="listbox" aria-label="Commands">
        {commands.length === 0 ? <p className="muted">No matching commands.</p> : null}
        {commands.slice(0, 40).map((cmd, index) => (
          <button
            key={cmd.id}
            className="command-item"
            type="button"
            role="option"
            aria-selected={index === active}
            onClick={() => {
              void cmd.run();
              setOpen(false);
            }}
          >
            <span>{cmd.label}</span>
            <span className="muted">{cmd.hint}</span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
