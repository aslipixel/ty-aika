const scope = self.registration.scope;
const cachePrefix = 'reelx-shell:' + scope + ':';
const cacheName = cachePrefix + 'v3';
const shell = [
  'index.html',
  'manifest.json', 'icon.svg'
].map(file => new URL(file, scope).href);
const entry = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name === 'reelx-v1' || (name.startsWith(cachePrefix) && name !== cacheName)) {
        await caches.delete(name);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  const isEntry = request.mode === 'navigate' && (path === scope || path === entry);
  if (!isEntry && !shell.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(isEntry ? entry : url.href) || fetch(request);
  })());
});
