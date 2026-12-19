/* Guarda la estructura del panel para que abra rápido. Los datos nunca se guardan aquí: siempre se piden a Supabase con tu sesión. */
const CACHE = 'contactos-v3';
const BASE = ['./', 'index.html', 'supabase.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'leaflet.js', 'leaflet.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
