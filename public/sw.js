// Passive opt-in Service Worker for Elsewhere.
// Never precaches on install and never calls cache.put() on fetch.
// Offline assets are downloaded explicitly by the user via the Offline switch (elsewhere-offline-pack-<buildId>).

const LEGACY_PREFIX = 'elsewhere-offline-';
const PACK_PREFIX = 'elsewhere-offline-pack-';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(LEGACY_PREFIX) && !key.startsWith(PACK_PREFIX))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;
  // Let explicit network-fresh fetches from offlinePack.ts (manifest checks & pack downloads) bypass cache
  if (req.headers.has('x-elsewhere-network')) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const indexUrl = new URL('./index.html', self.registration.scope).href;
        return caches.match(indexUrl, { ignoreSearch: true }).then((indexResp) => indexResp || fetch(req));
      }
      return fetch(req);
    })
  );
});
