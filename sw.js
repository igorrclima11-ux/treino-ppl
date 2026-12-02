const scope = self.registration.scope;
const cacheName = 'forge-offline-d4dbe1960749:' + scope;
const shell = new URL('index.html', scope).href;
const assets = [shell, ...['manifest.webmanifest', 'forge-icon.png', 'forge-icon-512.png', 'forge-fb.js', 'privacidade.html', 'termos.html'].map(path => new URL(path, scope).href)];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    assets.map(url => new Request(url, { cache: 'reload' }))
  )).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('forge-offline-') && key.endsWith(':' + scope) && key !== cacheName)
    .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate' && [scope, shell].includes(url.origin + url.pathname)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(shell)).then(response => response || fetch(event.request)));
  } else if (assets.includes(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(event.request))
      .then(response => response || fetch(event.request)));
  }
});

self.addEventListener('message', event => {
  if (event.data?.type !== 'SCHEDULE_NOTIF') return;
  const { delay, title, body } = event.data;
  // A service worker is not a reliable scheduler after the app closes.
  if (Number.isFinite(delay) && delay >= 0 && delay <= 10000) {
    event.waitUntil(new Promise(resolve => setTimeout(resolve, delay))
      .then(() => self.registration.showNotification(title, { body, icon: './forge-icon.png' })));
  }
});
