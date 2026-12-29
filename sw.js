const CACHE = 'banks-index-v1';
const ASSETS = ['./index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
const BASE = self.registration.scope;
const INDEX = new URL('index.html', BASE).href;
const ROOT = new URL('./', BASE).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Only the landing page itself is served from cache; every bank under ./<slug>/ is
// left to its own service worker, so a first visit to a bank never gets the menu.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isLanding = (url.href === INDEX || url.href === ROOT || url.pathname === new URL(BASE).pathname);
  const isAsset = ASSETS.some((a) => url.href === new URL(a, BASE).href);
  if (!isLanding && !isAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const page = await cache.match('./index.html');
      if (page) return page;
      throw err;
    }
  })());
});
