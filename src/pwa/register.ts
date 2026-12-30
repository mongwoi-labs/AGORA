export type UpdateHandler = (registration: ServiceWorkerRegistration) => void;

function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    const start = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => resolve(), { timeout: 1800 });
      } else {
        window.setTimeout(() => resolve(), 1);
      }
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  });
}

export async function registerServiceWorker(onUpdate: UpdateHandler): Promise<void> {
  if (location.protocol === 'agora:' || location.hostname === 'appassets.androidplatform.net')
    return;
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  await whenIdle();
  const swUrl = `${import.meta.env.BASE_URL}sw.js`;
  const registration = await navigator.serviceWorker.register(swUrl, {
    scope: import.meta.env.BASE_URL,
  });

  if (registration.waiting) onUpdate(registration);

  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        onUpdate(registration);
      }
    });
  });
}

export function activateWaitingWorker(registration: ServiceWorkerRegistration): void {
  registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
}
