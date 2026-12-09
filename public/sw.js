// SADEN service worker: app shell offline, API always from network.
const VERSION = 'saden-v16';
const SHELL = ['/', '/index.html', '/js/icons.js', '/js/app.js', '/js/geo-admin.js', '/js/pricing.js', '/js/scan.js', '/js/barcode.js', '/js/manifests.js', '/js/stock.js', '/js/ops.js', '/js/parcels.js', '/js/fleet.js', '/js/driver-app.js', '/js/guide.js', '/js/insights.js', '/fonts/inter-latin.woff2', '/fonts/space-grotesk-latin.woff2', '/js/shop.js', '/js/partners.js', '/js/cash.js', '/js/stats.js', '/js/stats-adv.js', '/js/search.js', '/js/journal.js', '/js/claims.js', '/js/notifications.js', '/manifest.webmanifest', '/brand/brand.js', '/brand/logo.png', '/brand/logo-print.png', '/brand/favicon-64.png', '/icons/icon-192.png', '/icons/icon-512.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) return; // never cache data
  if (url.hostname.endsWith('tile.openstreetmap.org')) return;                  // tiles: browser cache only

  // pages: network first, fall back to cached shell
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('/', copy)); return r; })
      .catch(() => caches.match('/')));
    return;
  }
  // own scripts/assets: network first so a new deployment is picked up immediately, cache when offline
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // CDN libraries & fonts: stale-while-revalidate
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
