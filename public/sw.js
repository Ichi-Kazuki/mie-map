const APP_CACHE = "mie-map-app-v0.1.0";
const APP_SHELL = [
  "/",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/data/manifest.json",
  "/data/facility.json",
  "/data/floors.json",
  "/data/poi.json",
  "/data/route-graph.json",
  "/data/checkpoints.json",
  "/data/entrances.json",
  "/data/search-index.json",
  "/data/licenses.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("mie-map-") && key !== APP_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const url = new URL(event.request.url);
  const isManifest = url.pathname === "/data/manifest.json";
  const isNavigation = event.request.mode === "navigate";

  if (isManifest || isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/")))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request).then((response) => {
          if (url.origin === self.location.origin && response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
    )
  );
});
