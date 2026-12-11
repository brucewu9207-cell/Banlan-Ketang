// 斑斓课堂：在线测试的录音本机存一份（IndexedDB）、后台存一份；这里让 <audio src="/test-audio?..."> 能直接播放，本机没有就从后台取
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
const API = 'https://banlan-api.bruce-wu9207.workers.dev';
async function fromServer(key) {
  const token = await idbGet('__token'); if (!token) return null;
  const i = key.indexOf('/');
  const r = await fetch(API + '/api/ketang/test-audio?id=' + encodeURIComponent(key.slice(0, i)) + '&name=' + encodeURIComponent(key.slice(i + 1)), { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const blob = await r.blob();
  await new Promise(ok => { const req = indexedDB.open('kt-audio', 1); req.onsuccess = () => { const tx = req.result.transaction('files', 'readwrite'); tx.objectStore('files').put(blob, key); tx.oncomplete = ok; tx.onerror = ok; }; req.onerror = ok; });
  return blob;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || u.pathname !== '/test-audio') return;
  e.respondWith((async () => {
    const key = u.searchParams.get('id') + '/' + u.searchParams.get('name');
    let blob = await idbGet(key).catch(() => null);
    if (!blob) blob = await fromServer(key).catch(() => null);  // ★ 本机没有：从后台取（页面把登录口令存在 __token）
    if (!blob) return new Response('找不到该录音，请在听力部分重新上传。', { status: 404 });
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
