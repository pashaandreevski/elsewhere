// Both placeholders are replaced in dist/sw.js by the precache plugin in vite.config.ts.
const BUILD_ID = 'dev';
const BUILD_ASSETS = [];
const CACHE_NAME = `elsewhere-offline-${BUILD_ID}`;
const PRECACHE_URLS = [
  ...BUILD_ASSETS,
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './rooms/rainy-study.jpg',
  './rooms/alpine-cabin.jpg',
  './rooms/coastal-loft.jpg',
  './rooms/botanical-cafe.jpg',
  './rooms/cloud-library.jpg',
  './rooms/zen-courtyard.jpg',
  './audio/stem_lofi_pad.ogg',
  './audio/stem_binaural_hum.ogg',
  './voices/cue_start_sprint.ogg',
  './voices/cue_break_time.ogg',
  './voices/cue_breathing_reset.ogg',
  './voices/cue_evening_winddown.ogg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for complete offline resilience (range requests for media fall back to network if needed)
  if (req.headers.has('range')) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      });
    })
  );
});
