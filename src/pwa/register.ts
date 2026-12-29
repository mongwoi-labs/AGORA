export type UpdateHandler = (registration: ServiceWorkerRegistration) => void;

export async function registerServiceWorker(onUpdate: UpdateHandler): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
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
