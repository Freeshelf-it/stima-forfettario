// Stima Forfettario: funziona anche senza internet dopo la prima visita
const CACHE = "stima-forfettario-v1";
const FILE = ["./", "index.html", "calcolo.js", "icona.svg", "manifest.webmanifest", "vendor/font/public-sans-latin-400-normal.woff2", "vendor/font/public-sans-latin-600-normal.woff2", "vendor/font/public-sans-latin-800-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
// prima la rete (così i valori aggiornati arrivano subito), poi la copia salvata
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
