// version and files are injected by offline.mjs. Keep old versions until all
// tabs that depend on them close, so a running race survives a new deployment.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(files)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('bnb-dash-') && k !== version).map((k) => caches.delete(k)),
        ),
      ),
  )
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (!files.includes(path)) return
  event.respondWith(
    caches.open(version).then(async (cache) => {
      const saved = await cache.match(path)
      return saved || fetch(event.request)
    }),
  )
})
