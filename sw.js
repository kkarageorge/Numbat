/* Numbat service worker: lets the app open fast and install. Pages and code come from the network first, so updates show at once;
   the cache is only a fallback when offline. Data and sign-in never go through here (other sites are not touched). */
const CACHE = "numbat-v23";
const SHELL = ["./", "index.html", "numbat-web.js", "vendor/msal-browser-3.27.0.min.js", "vendor/powerbi-client-2.23.1.min.js", "manifest.webmanifest", "numbat-half.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/portal-logo.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok){ const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
});
