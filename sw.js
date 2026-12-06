// Change this version when the app shell or bundled assets change.
const cacheName = 'roundcall-offline-v1';
const scope = self.registration.scope;
const shell = new URL('./index.html', scope).href;
const assets = [
  './index.html',
  './style.css',
  './tactics.js',
  './app.js',
  './manifest.webmanifest',
  './ascent.webp',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
].map(path => new URL(path, scope).href);
const appAssets = new Set(assets);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('roundcall-offline-') && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const navigation = request.mode === 'navigate' &&
    (request.url === scope || request.url === shell);
  if (request.method !== 'GET' || (!navigation && !appAssets.has(request.url))) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(navigation ? shell : request);
    return cached || fetch(request);
  })());
});
