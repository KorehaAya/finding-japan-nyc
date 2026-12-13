// Only the public /book HTML and this site's static build assets belong here.
// In particular, never intercept Supabase auth, location checks, RPCs or stamp rows.
const shell = "fj-book-shell-v1";

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === "/book") {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(shell);
      return await cache.match("/book", { ignoreVary: true }) ?? Response.error();
    }));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cache = await caches.open(shell);
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await fetch(request);
      if (response.ok && !response.redirected) await cache.put(request, response.clone());
      return response;
    })());
  }
});
