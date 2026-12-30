const PREFIX = 'agora-shell:' + self.registration.scope + ':';
const VERSION = PREFIX + '10b332d15e4c271bd6f6';
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const response = await fetch('./precache.json', { cache: 'no-store' });
      if (!response.ok) throw Error('Missing asset manifest');
      const paths = await response.json();
      const cache = await caches.open(VERSION);
      await cache.addAll(
        paths.map((path) => {
          const url = new URL(path, self.registration.scope);
          if (!url.href.startsWith(self.registration.scope)) throw Error('Outside app scope');
          return new Request(url, { cache: 'reload' });
        }),
      );
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(PREFIX) && key !== VERSION) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const match = await cache.match(req.mode === 'navigate' ? './index.html' : req, {
        ignoreVary: true,
      });
      if (match) return match;
      const response = await fetch(req);
      if (response.ok && new URL(req.url).pathname.endsWith('.wasm') && !req.headers.has('range')) {
        await cache.put(req, response.clone()).catch(() => {});
      }
      return response;
    })(),
  );
});
