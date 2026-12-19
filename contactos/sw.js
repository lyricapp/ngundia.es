/* Guarda la estructura del panel para que abra rápido. Los datos nunca se guardan aquí: siempre se piden a Supabase con tu sesión. */
const CACHE = 'contactos-v6';
const BASE = ['./', 'index.html', 'supabase.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'leaflet.js', 'leaflet.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* Avisos push: solicitud de revisión nueva */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const titulo = d.title || 'Nueva solicitud de revisión';
  e.waitUntil(self.registration.showNotification(titulo, {
    body: d.body || '',
    icon: 'icono-192.png',
    badge: 'icono-192.png',
    tag: 'solicitud-revision',
    data: { url: d.url || './#bandeja' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const destino = (e.notification.data && e.notification.data.url) || './#bandeja';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) {
      if ('focus' in c) { if (c.navigate) c.navigate(destino); return c.focus(); }
    }
    return clients.openWindow(destino);
  }));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
