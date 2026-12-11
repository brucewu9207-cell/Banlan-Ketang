// 斑斓便签：离线时也能打开页面（先上网取最新，取不到再用上次存下的）
const CACHE = 'banlan-note-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || new Response('离线中，且这台设备上还没有存过这个页面。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});
