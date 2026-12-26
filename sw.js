const CACHE = "fablive-v2";
const scope = new URL(self.registration.scope).pathname;

self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const hashed = url.pathname.startsWith(`${scope}assets/`);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const kept = await cache.match(e.request, { ignoreVary: true });
    if (hashed && kept) return kept;
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) void cache.put(e.request, fresh.clone());
      return fresh;
    } catch (error) {
      if (kept) return kept;
      const home = e.request.mode === "navigate" ? await cache.match(scope) : undefined;
      if (home) return home;
      throw error;
    }
  })());
});
