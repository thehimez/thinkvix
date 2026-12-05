const cacheName = 'thinkvix-shell-BUILD_VERSION';
const assets = /* BUILD_ASSETS */ [];
const assetPaths = new Set(assets);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const shell = await fetch('/', { cache: 'reload', credentials: 'omit' });
    if (!shell.ok || !shell.headers.get('content-type')?.includes('text/html')) throw new Error('Shell unavailable');
    const html = await shell.clone().text();
    const referenced = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)/g)].map(match => match[1]);
    if (!referenced.length || referenced.some(path => !assetPaths.has(path))) throw new Error('Shell build mismatch');
    await cache.addAll(assets.map(path => new Request(path, { credentials: 'omit' })));
    await cache.put('/', shell);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('thinkvix-shell-') && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(fetch(request).catch(async () => (await (await caches.open(cacheName)).match('/')) ?? Response.error()));
  } else if (assetPaths.has(url.pathname)) {
    event.respondWith((async () => (await (await caches.open(cacheName)).match(url.pathname)) || fetch(request))());
  }
});
