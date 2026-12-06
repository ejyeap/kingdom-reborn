// Offline cache for Kingdom Reborn. Bump VERSION when files change.
const VERSION = 'kr-v20';
const FILES = ['./', './index.html', './app1.js', './app2.js', './app3.js', './app4.js', './keeper.js', './boss1.js', './boss2.js', './boss3.js', './juice.js', './sync.js', './voice.js', './hero.js', './realm.js', './love.js', './edit.js', './undo.js', './audio.js', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network-first for the page (so updates arrive when online), cache fallback when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
