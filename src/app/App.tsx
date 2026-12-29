import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Landing } from '../features/landing/Landing';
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

const NAV = [
  ['home', 'Home'],
  ['providers', 'Providers'],
  ['workspaces', 'Workspaces'],
  ['agents', 'Agents'],
  ['prompts', 'Prompts'],
  ['notes', 'Notes'],
  ['compare', 'Compare'],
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
  const [online, setOnline] = useState(navigator.onLine);
  const [updateReg, setUpdateReg] = useState<ServiceWorkerRegistration | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (route.id === 'landing') return;
    void hydrate();
  }, [hydrate, route.id]);

  useEffect(() => {
    const sync = () => setRoute(parseHash());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [setRoute]);

  useEffect(() => {
    if (!settings) return;
    applyTheme(settings.theme, settings.accent, settings.density, settings.animations);
  }, [settings]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(!commandOpen);
      }
      if (mod && event.key === '/') {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen, setSearchOpen]);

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

  if (error && route.id !== 'landing') {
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

  if (route.id === 'landing' || route.id === 'about' || route.id === 'privacy') {
    if (route.id === 'landing') return <Landing />;
    return (
      <div className="landing">
        <header className="app-header">
          <a className="brand-lockup" href="#/">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={36} height={36} />
            <strong>AGORA</strong>
          </a>
          <button className="btn" type="button" onClick={() => navigate({ id: 'home' })}>
            Enter workspace
          </button>
        </header>
        <main className="section">
          <Suspense fallback={<PageFallback />}>{page}</Suspense>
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
    <div className={`app-shell ${settings?.sidebarCollapsed ? 'collapsed' : ''}`}>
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
              activateWaitingWorker(updateReg);
              window.location.reload();
            }}
          >
            Reload
          </button>
        </div>
      ) : null}
      <header className="app-header">
        <a className="brand-lockup" href="#/home">
          <img
            src={`${import.meta.env.BASE_URL}brand/logo-mono.svg`}
            alt=""
            width={32}
            height={32}
          />
          <strong>AGORA</strong>
        </a>
        <div className="row">
          <button className="btn" type="button" onClick={() => setSearchOpen(true)}>
            Search
          </button>
          <button className="btn" type="button" onClick={() => setCommandOpen(true)}>
            Command
          </button>
          {installEvent ? (
            <button
              className="btn"
              type="button"
              onClick={() => {
                void installEvent.prompt();
                setInstallEvent(null);
              }}
            >
              Install
            </button>
          ) : null}
        </div>
      </header>
      <nav className="sidebar" aria-label="Primary">
        {NAV.map(([id, label]) => (
          <button
            key={id}
            className="nav-btn"
            type="button"
            aria-current={route.id === id ? 'page' : undefined}
            onClick={() => navigate({ id })}
          >
            {label}
          </button>
        ))}
      </nav>
      <main id="main" className="main" tabIndex={-1}>
        {!settings?.onboardingComplete ? (
          <section className="panel stack" style={{ marginBottom: '1rem' }}>
            <h2>Optional orientation</h2>
            <p>
              AGORA keeps work on this device. Open providers through official links. Use Ctrl/Cmd+K
              for the command center.
            </p>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => void patchSettings({ onboardingComplete: true })}
            >
              Begin
            </button>
          </section>
        ) : null}
        <Suspense fallback={<PageFallback />}>{page}</Suspense>
      </main>
      <nav className="mobile-nav" aria-label="Mobile">
        {NAV.slice(0, 5).map(([id, label]) => (
          <button key={id} type="button" onClick={() => navigate({ id })}>
            {label}
          </button>
        ))}
      </nav>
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
            You are about to open {leavePrompt.name} at its official site. AGORA cannot see or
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
              Continue to official site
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
