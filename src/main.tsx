import './styles/global.css';
import './styles/app.css';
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
  document.querySelectorAll('[data-enter-workspace]').forEach((element) => {
    element.addEventListener('click', () => {
      window.location.hash = '#/home';
    });
  });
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
