// 斑斓课堂：在线测试的录音本机存一份（IndexedDB）、后台存一份；这里让 <audio src="/test-audio?..."> 能直接播放，本机没有就从后台取
// ★ 没网也能打开：页面和脚本「先上网取最新，取不到用上次存的」。有网时永远是最新版
const SHELL = 'kt-shell-v1';
const SHELL_FILES = ['/', '/index.html', '/online.js', '/connector.js', '/classroom-tools.js', '/classroom-tools.css', '/records.js', '/records.css', '/tests.js', '/tests.css',
  '/scoring.js', '/cover.js', '/cover-night.jpg', '/cover-night-phone.jpg', '/pdf-paper.js', '/pdf.min.js', '/pdf.worker.min.js', '/draw.js', '/import.js', '/qrcode.js', '/pinyin-pro.js', '/hsk_data.js', '/guide.html',
  '/manifest.webmanifest', '/kt-icon-192.png', '/kt-apple-touch-180.png', '/discipline-1.wav', '/discipline-2.wav', '/discipline-3.wav', '/discipline-quiet.wav', '/showtime-applause.wav',
  '/group-boy.png', '/group-panda.png', '/group-portraits.jpg'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(SHELL_FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => { })))).catch(() => { })); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('kt-shell-') && k !== SHELL) await caches.delete(k); await self.clients.claim(); })()));
async function shellFetch(req) {
  const u = new URL(req.url), key = req.mode === 'navigate' ? '/' : u.pathname;
  try {
    const net = await Promise.race([fetch(req), new Promise((_, bad) => setTimeout(() => bad(Error('timeout')), 6000))]);
    if (net && net.ok && net.type === 'basic') { const copy = net.clone(); caches.open(SHELL).then(c => c.put(key, copy)).catch(() => { }); }
    return net;
  } catch (err) {
    const hit = await caches.match(key, { ignoreSearch: true }) || (req.mode === 'navigate' && await caches.match('/index.html'));
    if (hit) return hit;
    throw err;
  }
}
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
  if (u.origin !== self.location.origin) return;
  if (u.pathname !== '/test-audio') {
    if (e.request.method !== 'GET' || u.pathname.startsWith('/api/') || u.pathname === '/hsk.json' || u.pathname === '/kt-template.xlsx') return;
    e.respondWith(shellFetch(e.request)); return;
  }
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
