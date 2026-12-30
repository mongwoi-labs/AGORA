import './styles/global.css';
import './styles/app.css';
import './styles/refine.css';
import { registerServiceWorker } from './pwa/register';

function isAppRoute(hash = window.location.hash): boolean {
  const raw = hash.replace(/^#/, '');
  return raw !== '' && raw !== '/';
}

let booting: Promise<void> | null = null;

function bootApp(): Promise<void> {
  booting ??= import('./mountApp').then((mod) => {
    mod.mountApp();
  });
  return booting;
}

function wireLanding(): void {
  document.querySelector('.skip-link')?.addEventListener('click', (event) => {
    event.preventDefault();
    document.getElementById('main')?.focus();
  });
  const canvas = document.querySelector<HTMLCanvasElement>('.sky canvas');
  if (canvas)
    void import('./features/landing/sky').then((m) => {
      if (canvas.isConnected) {
        const stop = m.sky(canvas);
        if (stop) window.addEventListener('hashchange', stop, { once: true });
      }
    });
  document.querySelectorAll('[data-enter-workspace]').forEach((el) =>
    el.addEventListener('click', () => {
      location.hash = '#/home';
    }),
  );
  window.addEventListener('hashchange', () => {
    if (isAppRoute()) void bootApp();
  });
}

if (isAppRoute()) {
  void bootApp();
} else {
  wireLanding();
  void registerServiceWorker(() => undefined).catch(() => undefined);
}
