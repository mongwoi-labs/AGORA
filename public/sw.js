const VERSION = 'agora-v1.0.1';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './favicon.svg'];
const MATCH = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then(async (cache) => {
        await cache.addAll(PRECACHE);
        try {
          const response = await fetch('./precache.json', { cache: 'no-store' });
          if (response.ok) {
            const urls = await response.json();
            if (Array.isArray(urls) && urls.length > 0) {
              await Promise.all(urls.map((url) => cache.add(url).catch(() => undefined)));
            }
          }
        } catch {
          // Runtime caching still fills hashed assets after the first visit.
        }
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(request, MATCH)
            .then((cached) => cached || caches.match('./index.html', MATCH)),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request, MATCH).then((cached) => {
      const fetched = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetched;
    }),
  );
});
