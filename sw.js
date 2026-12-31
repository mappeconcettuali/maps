/* Conserva l'app sul dispositivo. Le pagine si aggiornano dalla rete quando c'è, altrimenti dalla copia. */
const C = 'mappe-v3';
const FILES = ['./', 'config.js', 'cloud.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'vendor/firebase-app-compat.js', 'vendor/firebase-auth-compat.js', 'vendor/firebase-firestore-compat.js', 'vendor/jspdf.umd.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js',
  'font/pdf.ttf', 'font/literata-latin-opsz-normal.woff2', 'font/literata-latin-ext-opsz-normal.woff2', 'font/literata-greek-opsz-normal.woff2',
  'font/instrument-sans-latin-wght-normal.woff2', 'font/instrument-sans-latin-ext-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  const cached = () => caches.match(key, { ignoreSearch: true });
  if (/\/(vendor|font)\//.test(u.pathname)) { e.respondWith(cached().then(r => r || fetch(e.request))); return; }
  const net = fetch(page ? new Request(u.href, { cache: 'no-cache' }) : new Request(e.request, { cache: 'no-cache' })).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(key, k)); } return r; });
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 3500))]).catch(() => cached().then(r => r || net)));
});
