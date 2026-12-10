// 斑斓课堂：在线测试的录音存在这台设备上（IndexedDB），这里让 <audio src="/test-audio?..."> 能直接播放
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
function idbGet(key) {
  return new Promise((ok, bad) => {
    const req = indexedDB.open('kt-audio', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('files');
    req.onerror = () => bad(req.error);
    req.onsuccess = () => { const tx = req.result.transaction('files', 'readonly').objectStore('files').get(key); tx.onsuccess = () => ok(tx.result || null); tx.onerror = () => bad(tx.error); };
  });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || u.pathname !== '/test-audio') return;
  e.respondWith((async () => {
    const blob = await idbGet(u.searchParams.get('id') + '/' + u.searchParams.get('name')).catch(() => null);
    if (!blob) return new Response('找不到该录音（录音只保存在上传它的那台设备上）', { status: 404 });
    const range = e.request.headers.get('Range'), size = blob.size, type = blob.type || 'audio/mpeg';
    const m = range && /bytes=(\d*)-(\d*)/.exec(range);
    if (m) {
      let start = m[1] ? +m[1] : Math.max(0, size - +m[2]), end = m[1] && m[2] ? Math.min(size - 1, +m[2]) : size - 1;
      if (!m[1] && m[2]) end = size - 1;
      return new Response(blob.slice(start, end + 1), { status: 206, headers: { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1) } });
    }
    return new Response(blob, { headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(size) } });
  })());
});
