const release = '8';
const cacheName = `roundcall-offline-v${release}`;
const bundled = true;
if (!bundled) importScripts('game-data.js');

const scope = self.registration.scope;
const shell = new URL('./index.html', scope).href;
const iconFolder = bundled ? '' : 'assets/';
const icons = [180, 192, 512].map(size => `${iconFolder}icon-${size}.png`);
const sourceAssets = bundled ? [] : [
  'style.css',
  'game-data.js',
  'tactical-positions.js',
  'coach.js',
  'coach-ui.js',
  'strategy-view.js',
  'tactics.js',
  'app.js',
  ...Object.values(mapArt).flatMap(({ image, splash }) => [image, splash]),
  ...Object.values(agentArt)
];
const assets = ['index.html', 'manifest.webmanifest', ...icons, ...sourceAssets]
  .map(path => new URL(path, scope).href);
const appAssets = new Set(assets);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const releaseUrl = new URL(shell);
    releaseUrl.searchParams.set('roundcall-release', release);
    const page = await fetch(releaseUrl, { cache: 'reload' });
    const marker = `<meta name="roundcall-release" content="${release}">`;
    if (!page.ok || !(await page.clone().text()).includes(marker)) {
      throw new Error('La nouvelle version de Roundcall est encore en cours de publication.');
    }
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.filter(url => url !== shell).map(url => new Request(url, { cache: 'reload' })));
    await cache.put(shell, page);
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
  const url = new URL(request.url);
  const scopeUrl = new URL(scope);
  const navigation = request.mode === 'navigate' && url.origin === scopeUrl.origin &&
    [scopeUrl.pathname, new URL(shell).pathname].includes(url.pathname);
  if (request.method !== 'GET' || (!navigation && !appAssets.has(request.url))) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(navigation ? shell : request);
    return cached || fetch(request);
  })());
});
