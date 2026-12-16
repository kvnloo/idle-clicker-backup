// ASSETS and VERSION are supplied by the standalone game server.
const prefix = 'dirt-to-ai-shell-';
const current = prefix + VERSION;
const paths = new Set(ASSETS);

self.addEventListener('install', event => {
  // Publish a complete shell or keep the previous working version.
  event.waitUntil(caches.open(current).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== current)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (request.method !== 'GET' || url.origin !== self.location.origin || !paths.has(path)) return;

  // Check the server first so a returning player picks up a release immediately.
  const cached = async () => (await caches.open(current)).match(path);
  event.respondWith(fetch(request).then(
    async response => response.status >= 500 ? (await cached()) ?? response : response,
    async error => {
      const fallback = await cached();
      if (!fallback) throw error;
      return fallback;
    }
  ));
});
