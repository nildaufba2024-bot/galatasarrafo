const CACHE = 'galatassarrafo-shell-v34';
const SHELL = ['./styles.css?v=poster-exact-1', './poster.css?v=mobile-fullscreen-1', './app.js?v=roster-8', './data/client-config.js?v=roster-9', './manifest.webmanifest', './public/crest.png', './public/stadium-atmosphere.svg', './public/reference-atmosphere.png', './public/recruitment-poster.png', './public/titles-poster.png', './public/matchday-poster.png', './public/lineup-poster.png', './public/lucas-neto.png', './public/gabriel-gnr7.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok) caches.open(CACHE).then(cache => cache.put(event.request, response.clone()));
      return response;
    }).catch(() => caches.match(event.request).then(cached => cached || caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok && event.request.destination !== 'document') caches.open(CACHE).then(cache => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
