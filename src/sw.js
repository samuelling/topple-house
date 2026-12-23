// Offline copy. The page itself is fetched fresh when there's a connection; three.js and the fonts never change.
const CACHE = 'topple-__VERSION__';
const SHELL = ['./', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('topple-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (r.mode === 'navigate' && !/\/(index\.html)?$/.test(u.pathname)) return;   // privacy.html and support.html: not the game, so never kept as its offline copy
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(x => { if (x.ok) { const c = x.clone(); caches.open(CACHE).then(k => k.put('./', c)); } return x; }).catch(() => caches.match('./'))); return; }
  if (u.origin === location.origin || /(^|\.)(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const c = x.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return x; })));
});
