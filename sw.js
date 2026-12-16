// Offline cache: aplikace se načte z cache hned a na pozadí si stáhne novou verzi.
const CACHE = 'kalkulatom-v5';
const PRE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone());
      return res;
    }).catch(() => hit);
    // Odpověď uložená po přesměrování nesmí jít přímo do navigace, prohlížeč by ji odmítl.
    if (hit && hit.redirected) {
      return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: hit.headers });
    }
    return hit || net;
  }));
});
