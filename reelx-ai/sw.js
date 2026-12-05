const scope = self.registration.scope;
const cachePrefix = 'reelx-shell:' + scope + ':';
const cacheName = cachePrefix + 'v54';
const shell = [
  'index.html',
  'manifest.json', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'editor.js', 'themes.css', 'studio.html', 'studio.css', 'studio-workspace.js', 'montage-themes.js', 'home.js', 'trends.js', 'split-physics.js', 'split.js', 'simplify.js', 'manual.js', 'trim.js', 'media.js'
].map(file => new URL(file, scope).href);
const entry = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' }))).then(()=>self.skipWaiting())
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
  if (!isEntry && !shell.includes(path)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try { const response = await fetch(request); if(response.ok) await cache.put(isEntry ? entry : path,response.clone()); return response; } catch { return await cache.match(isEntry ? entry : path) || Response.error(); }
  })());
});

