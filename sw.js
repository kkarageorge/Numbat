/* Numbat service worker: lets the app open fast and install. Pages and code come from the network first, so updates show at once;
   the cache is only a fallback when offline. Data and sign-in never go through here (other sites are not touched). */
const CACHE = "numbat-v30";
const SHELL = ["./", "index.html", "numbat-web.js", "vendor/msal-browser-3.27.0.min.js", "vendor/powerbi-client-2.23.1.min.js", "manifest.webmanifest", "numbat-half.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/portal-logo.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // 22-Dec-2026: "no-cache" makes the browser check GitHub for a newer copy every time; without it the browser reused
  // its own copy for up to 10 minutes, so KK still saw a removed bar after a release.
  e.respondWith(fetch(e.request, {cache: "no-cache"}).then(r => { if (r.ok){ const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
});
