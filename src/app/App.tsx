import {
  LayoutDashboard,
  Blocks,
  LibraryBig,
  Search,
  Command,
  MonitorDown,
  Layers,
  Users,
  SquareTerminal,
  NotebookPen,
  Contact,
  Settings,
  Menu,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Board } from '../features/board/Board';
import { Dialog } from '../design-system/Dialog';
import { SkipLink } from '../design-system/SkipLink';
import { activateWaitingWorker, registerServiceWorker } from '../pwa/register';
import { openExternal } from '../security/url';
import { navigate, parseHash } from './router';
import { useAgora } from './store';

const AboutPage = lazy(() =>
  import('../features/about/AboutPage').then((mod) => ({ default: mod.AboutPage })),
);
const PrivacyPage = lazy(() =>
  import('../features/about/AboutPage').then((mod) => ({ default: mod.PrivacyPage })),
);
const AgentsPage = lazy(() =>
  import('../features/agents/AgentsPage').then((mod) => ({ default: mod.AgentsPage })),
);
const CommandPalette = lazy(() =>
  import('../features/command/CommandPalette').then((mod) => ({ default: mod.CommandPalette })),
);
const SearchDialog = lazy(() =>
  import('../features/command/SearchDialog').then((mod) => ({ default: mod.SearchDialog })),
);
const ComparePage = lazy(() =>
  import('../features/compare/ComparePage').then((mod) => ({ default: mod.ComparePage })),
);
const Home = lazy(() => import('../features/home/Home').then((mod) => ({ default: mod.Home })));
const NotesPage = lazy(() =>
  import('../features/notes/NotesPage').then((mod) => ({ default: mod.NotesPage })),
);
const ProfilesPage = lazy(() =>
  import('../features/profiles/ProfilesPage').then((mod) => ({ default: mod.ProfilesPage })),
);
const PromptsPage = lazy(() =>
  import('../features/prompts/PromptsPage').then((mod) => ({ default: mod.PromptsPage })),
);
const ProvidersPage = lazy(() =>
  import('../features/providers/ProvidersPage').then((mod) => ({ default: mod.ProvidersPage })),
);
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((mod) => ({ default: mod.SettingsPage })),
);
const WorkspaceDetail = lazy(() =>
  import('../features/workspaces/WorkspaceDetail').then((mod) => ({
    default: mod.WorkspaceDetail,
  })),
);
const WorkspacesPage = lazy(() =>
  import('../features/workspaces/WorkspacesPage').then((mod) => ({ default: mod.WorkspacesPage })),
);

const icons = {
  home: LibraryBig,
  providers: Blocks,
  workspaces: Layers,
  agents: Users,
  prompts: SquareTerminal,
  notes: NotebookPen,
  landing: LayoutDashboard,
  profiles: Contact,
  settings: Settings,
};
const NAV = [
  ['landing', 'Team dashboard'],
  ['home', 'Library home'],
  ['providers', 'Providers'],
  ['workspaces', 'Workspaces'],
  ['agents', 'Agents'],
  ['prompts', 'Prompts'],
  ['notes', 'Notes'],
  ['profiles', 'Profiles'],
  ['settings', 'Settings'],
] as const;

function applyTheme(
  theme: 'dark' | 'light' | 'system',
  accent: string,
  density: string,
  motion: boolean,
) {
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : theme;
  document.documentElement.dataset.theme = resolved;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolved === 'dark' ? '#0b0e0d' : '#f3f6f4');
  document.documentElement.dataset.accent = accent;
  document.documentElement.dataset.density = density;
  document.documentElement.dataset.motion = motion ? 'on' : 'off';
}

function PageFallback() {
  return <p className="muted">Loading…</p>;
}

export function App() {
  const ready = useAgora((s) => s.ready);
  const error = useAgora((s) => s.error);
  const hydrate = useAgora((s) => s.hydrate);
  const route = useAgora((s) => s.route);
  const setRoute = useAgora((s) => s.setRoute);
  const settings = useAgora((s) => s.settings);
  const commandOpen = useAgora((s) => s.commandOpen);
  const searchOpen = useAgora((s) => s.searchOpen);
  const setCommandOpen = useAgora((s) => s.setCommandOpen);
  const setSearchOpen = useAgora((s) => s.setSearchOpen);
  const leavePrompt = useAgora((s) => s.leavePrompt);
  const clearLeave = useAgora((s) => s.clearLeave);
  const toasts = useAgora((s) => s.toasts);
  const dismissToast = useAgora((s) => s.dismissToast);
  const patchSettings = useAgora((s) => s.patchSettings);
  const [more, setMore] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [updateReg, setUpdateReg] = useState<ServiceWorkerRegistration | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (useAgora.getState().ready) return;
    void hydrate();
  }, [hydrate, route.id]);

  useEffect(() => {
    const sync = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [setRoute]);

  useEffect(() => {
    if (!settings) return;
    applyTheme(
      settings.theme,
      settings.accent,
      settings.density,
      settings.animations && !settings.reducedMotionOverride,
    );
  }, [settings]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey;
      const chord = 'mod+' + (event.shiftKey ? 'shift+' : '') + event.key.toLowerCase();
      if (
        mod &&
        !event.altKey &&
        (chord === 'mod+k' || chord === settings?.shortcuts.commandPalette.toLowerCase().trim())
      ) {
        event.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (mod && chord === settings?.shortcuts.search) {
        event.preventDefault();
        setSearchOpen(true);
      } else if (
        mod &&
        (chord === settings?.shortcuts.newNote || chord === settings?.shortcuts.newPrompt)
      ) {
        event.preventDefault();
        navigate({ id: chord === settings?.shortcuts.newNote ? 'notes' : 'prompts', param: 'new' });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen, setSearchOpen, settings]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    void registerServiceWorker((registration) => setUpdateReg(registration)).catch(() => undefined);
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onInstall);
    return () => window.removeEventListener('beforeinstallprompt', onInstall);
  }, []);

  const page = useMemo(() => {
    switch (route.id) {
      case 'home':
        return <Home />;
      case 'providers':
        return <ProvidersPage />;
      case 'workspaces':
        return <WorkspacesPage />;
      case 'workspace':
        return <WorkspaceDetail id={route.param ?? ''} />;
      case 'agents':
        return <AgentsPage />;
      case 'prompts':
        return <PromptsPage />;
      case 'notes':
        return <NotesPage />;
      case 'compare':
        return <ComparePage />;
      case 'profiles':
        return <ProfilesPage />;
      case 'settings':
        return <SettingsPage />;
      case 'privacy':
        return <PrivacyPage />;
      case 'about':
        return <AboutPage />;
      default:
        return <Home />;
    }
  }, [route]);

  if (error) {
    return (
      <main className="hero">
        <h1>Storage unavailable</h1>
        <p>{error}</p>
        <button className="btn btn-primary" type="button" onClick={() => void hydrate()}>
          Retry
        </button>
      </main>
    );
  }

  if (route.id === 'about' || route.id === 'privacy') {
    return (
      <div className="landing">
        <header className="app-header">
          <a className="brand-lockup" href="#/">
            <img
              src={`${import.meta.env.BASE_URL}brand/symbol.svg`}
              alt=""
              width={36}
              height={36}
            />
            <strong>AGORA</strong>
          </a>
          <button className="btn" type="button" onClick={() => navigate({ id: 'landing' })}>
            Enter workspace
          </button>
        </header>
        <main className="section">
          <Suspense key={route.id + ':' + route.param} fallback={<PageFallback />}>
            {page}
          </Suspense>
        </main>
      </div>
    );
  }

  if (!ready) {
    return (
      <main className="hero">
        <p>Opening local workspace…</p>
      </main>
    );
  }

  return (
    <div
      className={
        route.id === 'landing'
          ? 'board-shell'
          : `app-shell ${settings?.sidebarCollapsed ? 'collapsed' : ''}`
      }
    >
      <SkipLink />
      {!online ? (
        <div className="offline-banner">
          You are offline. Local work continues. Provider sites need a network.
        </div>
      ) : null}
      {updateReg ? (
        <div className="update-banner">
          An update is ready.{' '}
          <button
            className="btn"
            type="button"
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                'controllerchange',
                () => window.location.reload(),
                { once: true },
              );
              activateWaitingWorker(updateReg);
            }}
          >
            Reload
          </button>
        </div>
      ) : null}
      {route.id === 'landing' ? (
        <Board
          install={
            installEvent
              ? () => {
                  void installEvent.prompt();
                  setInstallEvent(null);
                }
              : undefined
          }
        />
      ) : (
        <>
          <header className="app-header">
            <a className="brand-lockup" href="#/" aria-label="AGORA · Back to team dashboard">
              <img
                src={`${import.meta.env.BASE_URL}brand/symbol.svg`}
                alt=""
                width={32}
                height={32}
              />
              <strong>AGORA</strong>
            </a>
            <div className="row">
              <button
                className="btn"
                type="button"
                aria-label="Search"
                title="Search"
                onClick={() => setSearchOpen(true)}
              >
                <Search size={17} />
                <span>Search</span>
              </button>
              <button
                className="btn"
                type="button"
                aria-label="Command"
                title="Command"
                onClick={() => setCommandOpen(true)}
              >
                <Command size={17} />
                <span>Command</span>
              </button>
              {installEvent ? (
                <button
                  className="btn"
                  type="button"
                  aria-label="Install"
                  title="Install"
                  onClick={() => {
                    void installEvent.prompt();
                    setInstallEvent(null);
                  }}
                >
                  <MonitorDown size={17} />
                  <span>Install</span>
                </button>
              ) : null}
            </div>
          </header>
          <nav className="sidebar" aria-label="Primary">
            {NAV.map(([id, label]) => {
              const Icon = icons[id];
              return (
                <button
                  key={id}
                  className="nav-btn"
                  aria-label={label}
                  title={label}
                  type="button"
                  aria-current={
                    route.id === id || (id === 'workspaces' && route.id === 'workspace')
                      ? 'page'
                      : undefined
                  }
                  onClick={() => navigate({ id })}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
          <main id="main" className="main" tabIndex={-1}>
            {!settings?.onboardingComplete ? (
              <aside className="row tip">
                <span>
                  Saved on this device
                  <span className="keyboard-tip"> · Press Ctrl or ⌘ + K for commands</span>
                </span>
                <button
                  className="btn"
                  onClick={() => void patchSettings({ onboardingComplete: true })}
                >
                  Dismiss
                </button>
              </aside>
            ) : null}
            <Suspense key={route.id + ':' + route.param} fallback={<PageFallback />}>
              {page}
            </Suspense>
          </main>
          <nav className="mobile-nav" aria-label="Mobile">
            {NAV.filter(([id]) => ['landing', 'prompts', 'notes', 'agents'].includes(id)).map(
              ([id, label]) => {
                const Icon = icons[id];
                return (
                  <button
                    key={id}
                    aria-label={label}
                    aria-current={
                      route.id === id || (id === 'workspaces' && route.id === 'workspace')
                        ? 'page'
                        : undefined
                    }
                    onClick={() => navigate({ id })}
                  >
                    <Icon size={19} />
                    {id === 'landing' ? 'Team' : label}
                  </button>
                );
              },
            )}
            <button onClick={() => setMore(true)}>
              <Menu size={19} />
              More
            </button>
          </nav>
          {more ? (
            <Dialog title="Navigation" onClose={() => setMore(false)}>
              {NAV.map(([id, label]) => (
                <button
                  key={id}
                  className="nav-btn"
                  onClick={() => {
                    setMore(false);
                    navigate({ id });
                  }}
                >
                  {label}
                </button>
              ))}
            </Dialog>
          ) : null}
        </>
      )}
      {commandOpen ? (
        <Suspense fallback={null}>
          <CommandPalette />
        </Suspense>
      ) : null}
      {searchOpen ? (
        <Suspense fallback={null}>
          <SearchDialog />
        </Suspense>
      ) : null}
      {leavePrompt ? (
        <Dialog title="Leaving AGORA" onClose={clearLeave}>
          <p>
            You are about to open {leavePrompt.name} at the address below. AGORA cannot see or
            protect activity there. The provider’s terms and privacy policy apply.
          </p>
          <p className="muted">{leavePrompt.url}</p>
          <div className="row">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => {
                openExternal(leavePrompt.url);
                clearLeave();
              }}
            >
              Continue to site
            </button>
            <button className="btn" type="button" onClick={clearLeave}>
              Stay in AGORA
            </button>
          </div>
        </Dialog>
      ) : null}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => (
          <div className="toast" key={toast.id}>
            <span>{toast.message}</span>
            {toast.undo ? (
              <button
                className="btn"
                type="button"
                onClick={() => {
                  void toast.undo?.();
                  dismissToast(toast.id);
                }}
              >
                Undo
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
