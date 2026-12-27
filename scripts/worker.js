// The production build prepends the complete asset list and content version.
const prefix = `candy-snake:${self.registration.scope}:`
const current = prefix + version
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(current).then((cache) => cache.addAll(files)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== current) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const r = event.request
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      // Match the same URL-only request used by addAll. Some static hosts
      // send Vary: Origin, and module requests carry an extra Origin header.
      return (await cache.match(r.mode === 'navigate' ? './index.html' : r.url)) || fetch(r)
    })(),
  )
})
