// Personal Planner — Service Worker
// Caches the app so it works offline once installed.

const CACHE_NAME = 'planner-v37';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // The app page itself always comes from the network with the browser's HTTP cache
  // bypassed (GitHub Pages lets browsers keep a copy for ~10 min, which hid updates).
  const isPage = req.mode === 'navigate' || /\/(index\.html)?(\?.*)?$/.test(new URL(req.url).pathname + new URL(req.url).search);
  const network = isPage ? fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }) : fetch(req);
  // Network-first, fall back to cache when offline.
  event.respondWith(
    network
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(req, { ignoreSearch: isPage }).then(r => r || (isPage ? caches.match('./index.html') : r)))
  );
});
