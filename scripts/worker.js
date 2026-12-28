// offline.mjs injects version and files. Cache the shell during installation
// and the selected viewport artwork on demand.
const artwork = ['/grid.webp', '/portrait.webp']
const shell = files.filter(
  (path) => path === '/index.html' || path.endsWith('.svg') || path.startsWith('/assets/'),
)

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(version).then((cache) =>
      cache.addAll(
        shell.map(
          (path) =>
            new Request(path, {
              cache: path === '/index.html' ? 'no-cache' : 'force-cache',
              credentials: path.endsWith('.woff2') ? 'omit' : 'same-origin',
            }),
        ),
      ),
    ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('bnb-dash-') && key !== version)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

async function page(request) {
  try {
    const response = await fetch(request, { cache: 'no-cache' })
    if (!response.ok) return (await caches.match('/index.html', { cacheName: version })) || response
    const cache = await caches.open(version)
    await cache.put('/index.html', response.clone()).catch(() => {})
    return response
  } catch {
    return (await caches.match('/index.html', { cacheName: version })) || Response.error()
  }
}

async function asset(path) {
  const cache = await caches.open(version)
  const saved = await cache.match(path)
  if (saved) return saved
  try {
    const response = await fetch(path, { cache: 'force-cache' })
    if (response.ok) await cache.put(path, response.clone()).catch(() => {})
    return response
  } catch {
    // A first visit in portrait must still work after an offline rotation.
    const other = artwork.find((url) => url !== path)
    if (artwork.includes(path) && other) return (await cache.match(other)) || Response.error()
    return Response.error()
  }
}

self.addEventListener('message', (event) => {
  const path = event.data?.artwork
  if (artwork.includes(path)) event.waitUntil(asset(path))
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return
  const path = url.pathname
  if (path === '/' || path === '/index.html') {
    event.respondWith(page(event.request))
  } else if (files.includes(path)) {
    event.respondWith(asset(path))
  }
})
