// Service worker: po pierwszym wejściu aplikacja działa bez internetu.
// Po zmianie któregokolwiek pliku aplikacji podbij VERSION, żeby telefony pobrały nową wersję.
const VERSION = 'lunaria-v1';
const FILES = [
  './', 'index.html', 'app.js', 'model.js', 'scenarios.js', 'data.js', 'manifest.webmanifest', 'fonts/fonts.css',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'fonts/figtree-latin-400-normal.woff2', 'fonts/figtree-latin-500-normal.woff2', 'fonts/figtree-latin-600-normal.woff2',
  'fonts/figtree-latin-ext-400-normal.woff2', 'fonts/figtree-latin-ext-500-normal.woff2', 'fonts/figtree-latin-ext-600-normal.woff2',
  'fonts/syne-latin-600-normal.woff2', 'fonts/syne-latin-700-normal.woff2',
  'fonts/syne-latin-ext-600-normal.woff2', 'fonts/syne-latin-ext-700-normal.woff2'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // nic spoza aplikacji
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
