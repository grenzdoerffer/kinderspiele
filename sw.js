const CACHE_NAME = 'kinderspiele-test-0.1';
const DATEIEN = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) { return cache.addAll(DATEIEN); })
      .then(function() { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(
        names.filter(function(name) { return name !== CACHE_NAME; })
             .map(function(name) { return caches.delete(name); })
      );
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event) {
  event.respondWith(
    caches.match(event.request).then(function(cached) {
      const netz = fetch(event.request).then(function(antwort) {
        caches.open(CACHE_NAME).then(function(cache) { cache.put(event.request, antwort.clone()); });
        return antwort;
      }).catch(function() { return cached; });
      return cached || netz;
    })
  );
});
