const cacheName = 'shopping-compare-v2:' + self.registration.scope;
const shell = ['./', './index.html', './style.css', './app.mjs', './math.mjs', './manifest.webmanifest', './icon.svg', './icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('shopping-compare-v') && key.endsWith(':' + self.registration.scope) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const asset = shell.find(path => new URL(path,self.registration.scope).href === url.origin + url.pathname);
  if (!asset && event.request.mode !== 'navigate') return;
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(asset ?? './index.html')) ?? fetch(event.request)
  ));
});