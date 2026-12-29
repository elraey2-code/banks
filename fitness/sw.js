const CACHE = 'fitness-v1';
const ASSETS = ["./index.html", "./manifest.webmanifest", "../icons/icon-180.png", "../icons/icon-192.png", "../icons/icon-512.png", "./bank-0.bin", "./bank-1.bin", "./bank-2.bin"];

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

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    if (req.mode === 'navigate') {
      const page = await cache.match('./index.html');
      if (page) return page;
    }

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
