const CACHE_NAME = 'sol-catalogos-v4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './admin.html',
  './data/settings.json',
  './manifest.json',
  './sol-logo.png',
];

const NETWORK_FIRST_PATHS = [
  '/index.html',
  '/admin.html',
  '/data/settings.json',
  '/js/onesignal-config.js',
  '/js/admin-core.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  const isSameOrigin = requestUrl.origin === self.location.origin;

  if (!isSameOrigin) {
    event.respondWith(fetch(event.request));
    return;
  }

  const relativePath = requestUrl.pathname.replace(/^.*\/revistas-digitales-lab/, '');
  const isNetworkFirst = event.request.mode === 'navigate' ||
    NETWORK_FIRST_PATHS.some((path) => relativePath === path);

  if (isNetworkFirst) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && !requestUrl.search) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return (await caches.match('./index.html')) ||
              (await caches.match('./admin.html')) ||
              Response.error();
          }
          return Response.error();
        })
    );
    return;
  }

  if (requestUrl.search) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(async () => {
        return (await caches.match(event.request)) || Response.error();
      })
  );
});
