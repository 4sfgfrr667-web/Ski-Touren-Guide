// Skitouren-Finder – Service Worker: macht die App installierbar und offline startbar.
// Netzwerk zuerst (damit Updates ankommen), sonst Cache. Nur Dateien der App selbst.
const CACHE = 'skitouren-v15';
const CORE = [
  './', './index.html', './manifest.webmanifest', './css/styles.css?v=12', './js/app.js',
  './data/tours.json', './data/startorte.json',
  './assets/startseite.jpg', './assets/tourengeher.png', './assets/ski-weiss.png', './assets/art-spuren.png', './assets/art-anreise.png', './assets/art-bedingungen.png', './assets/art-merkliste.png', './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return; // Lawinen-/Wetterdaten und Karten nie cachen

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
  );
});
