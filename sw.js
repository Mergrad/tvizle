// Tvizle service worker — app shell cache (sayfa + listeler)
const CACHE = 'tvizle-v3-test6';
const ASSETS = ['v3.css','v3.js','design.css','design.js','./','index.html','style.css','app.js','channels-data.js','channels.json','radios-data.js','radios.json','epg-worker.js','vendor/hls.min.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
ASSETS.push('vendor/lamejs.iife.js');
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('tvizle-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // video/logo/proxy SW'den geçmez
  if (url.pathname.endsWith('channels.json') || url.pathname.endsWith('radios.json')) {
    // Stale-while-revalidate: önce cache, arkada güncelle
    e.respondWith(
      caches.open(CACHE).then(async cache => {
        const cached = await cache.match(e.request);
        const network = fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }
  // Sayfa (navigation) için network-first: güncellemeler anında görünsün
  if (e.request.mode === 'navigate' || /\.(html|js|css)$/.test(url.pathname) || url.pathname === '/'){
    e.respondWith(
      fetch(e.request).then(res => { if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; })
        .catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || caches.match('index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, {ignoreSearch:true}).then(cached =>
      cached || fetch(e.request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => Response.error())
    )
  );
});
