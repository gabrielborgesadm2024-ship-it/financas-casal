/* guarda o app no aparelho para abrir sem internet */
const C = 'financas-4', BASE = ['./', 'index.html', 'config.js', 'nuvem.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', ...['base', 'acesa', 'acesa4', 'cachorro1', 'cachorro2', 'cachorro3', 'frajola1', 'frajola2', 'frajola3', 'siames1', 'siames2', 'siames3'].map(n => 'img/' + n + '.png')];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const meu = u.origin === location.origin, fixo = (u.host === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.host === 'fonts.gstatic.com' || u.host === 'fonts.googleapis.com';
  if (e.request.method !== 'GET' || !(meu || fixo)) return;
  const rede = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(meu ? rede().catch(() => caches.match(e.request, { ignoreSearch: true })) : caches.match(e.request).then(r => r || rede()));
});
