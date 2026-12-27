// Dynamic cache version updated by scripts/update-sw-version.js on prebuild
const CACHE_VERSION = "git-035585a";
const STATIC_CACHE = `currency-tracker-static-${CACHE_VERSION}`;
const API_CACHE = `currency-tracker-api-${CACHE_VERSION}`;
const MAX_STATIC_ENTRIES = 80;
const MAX_API_ENTRIES = 30;

const PRECACHE_URLS = [
  "/manifest.json",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
];

function shouldHandleRequest(request) {
  const url = new URL(request.url);
  if (!url.protocol.startsWith("http")) return false;
  if (request.method !== "GET") return false;
  if (url.origin !== location.origin) return false;
  return true;
}

async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;
  if (excess <= 0) return;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

function tagOfflineResponse(response) {
  const headers = new Headers(response.headers);
  headers.set("X-Offline-Cache", "true");
  return response.blob().then(
    (body) =>
      new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      })
  );
}

function offlineApiResponse() {
  return new Response(JSON.stringify({ error: "Offline", stale: true }), {
    status: 503,
    statusText: "Service Unavailable",
    headers: {
      "Content-Type": "application/json",
      "X-Offline-Cache": "true",
      "Cache-Control": "no-store",
    },
  });
}

function offlineDocumentResponse() {
  return new Response(
    "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Offline — Cheghad</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:1.5rem;background:#eceef2;color:#0e1629;text-align:center}main{max-width:24rem}button{margin-top:1rem;padding:.6rem 1.2rem;border:0;border-radius:999px;background:#0e1629;color:#fff;font:inherit;cursor:pointer}</style></head><body><main><h1>You are offline</h1><p>Check your connection and try again to load the latest rates.</p><button onclick='location.reload()'>Retry</button></main></body></html>",
    {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}

function isCacheablePageAsset(rawUrl) {
  try {
    const url = new URL(rawUrl, location.origin);
    if (url.origin !== location.origin) return false;
    return (
      url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icons/")
    );
  } catch {
    return false;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      await cache.addAll(PRECACHE_URLS);
      // Warm the app shell without failing install if SSR is temporarily unavailable.
      await cache.add("/").catch(() => undefined);
    })
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (event.data?.type === "CACHE_ASSETS" && Array.isArray(event.data.urls)) {
    const urls = [...new Set(event.data.urls.filter(isCacheablePageAsset))].slice(
      0,
      MAX_STATIC_ENTRIES
    );
    if (urls.length === 0) return;
    event.waitUntil(
      caches.open(STATIC_CACHE).then(async (cache) => {
        await Promise.allSettled(
          urls.map(async (url) => {
            const existing = await cache.match(url);
            if (!existing) await cache.add(url);
          })
        );
        await trimCache(cache, MAX_STATIC_ENTRIES);
      })
    );
  }
});

self.addEventListener("fetch", (event) => {
  if (!shouldHandleRequest(event.request)) return;

  const url = new URL(event.request.url);

  // API requests -> NetworkFirst, tag cached offline fallbacks as stale.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.status === 200) {
            const cloned = response.clone();
            caches.open(API_CACHE).then(async (cache) => {
              await cache.put(event.request, cloned);
              await trimCache(cache, MAX_API_ENTRIES);
            }).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return tagOfflineResponse(cached);
          return offlineApiResponse();
        })
    );
    return;
  }

  // HTML documents -> NetworkFirst with cached shell / offline HTML fallback.
  if (event.request.destination === "document") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const cloned = response.clone();
            caches.open(STATIC_CACHE).then(async (cache) => {
              await cache.put(event.request, cloned);
              await trimCache(cache, MAX_STATIC_ENTRIES);
            }).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(event.request)) || (await caches.match("/"));
          return cached || offlineDocumentResponse();
        })
    );
    return;
  }

  // Static assets -> StaleWhileRevalidate with bounded cache and non-undefined fallback.
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const cloned = networkResponse.clone();
            caches.open(STATIC_CACHE).then(async (cache) => {
              await cache.put(event.request, cloned);
              await trimCache(cache, MAX_STATIC_ENTRIES);
            }).catch(() => undefined);
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || new Response("", { status: 503, statusText: "Offline" }));

      return cachedResponse || fetchPromise;
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== STATIC_CACHE && name !== API_CACHE)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});
