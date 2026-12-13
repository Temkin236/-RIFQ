/* RIFQ service worker: offline-first app shell, network-first pages, cache-first static assets. */
const VERSION = "v2"; // keep in step with PAGES_CACHE in src/lib/offline/online.ts
const PAGES = `rifq-pages-${VERSION}`;
const ASSETS = `rifq-assets-${VERSION}`;
const SHELL = [
  "/",
  "/offline",
  "/dashboard",
  "/quran",
  "/worship",
  "/worship/qibla",
  "/worship/tasbih",
  "/worship/adhkar",
  "/learn",
  "/learn/letters",
  "/learn/harakat",
  "/learn/reading",
  "/learn/tajweed",
  "/companion",
  "/community",
  "/accessibility",
  "/profile",
  "/about",
  "/daily",
  "/garden",
  "/hadith",
  "/quiz",
  "/ramadan",
  "/ramadan/about",
  "/noor",
  "/manifest.webmanifest",
  "/icons/rifq.svg",
];
const ASSET_RE = /\/_next\/static\/[^"'\s)\\]+/g;

async function cachePage(url) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const pages = await caches.open(PAGES);
  await pages.put(url, res.clone());
  const type = res.headers.get("content-type") || "";
  if (type.includes("text/html")) {
    // Also store the hashed scripts and styles this page needs, so it can render offline.
    const html = await res.text();
    const assets = [...new Set(html.match(ASSET_RE) || [])];
    const cache = await caches.open(ASSETS);
    await Promise.all(
      assets.map(async (a) => {
        if (await cache.match(a)) return;
        try {
          const r = await fetch(a);
          if (r.ok) await cache.put(a, r);
        } catch {}
      }),
    );
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.allSettled(SHELL.map(cachePage)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rifq-") && k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "cache-pages" && Array.isArray(data.urls)) {
    const port = event.ports[0];
    event.waitUntil(
      (async () => {
        let ok = 0;
        for (const url of data.urls) {
          if (typeof url !== "string" || !url.startsWith("/")) continue;
          try {
            await cachePage(url);
            ok++;
          } catch {}
          if (port) port.postMessage({ type: "progress", done: ok, url });
        }
        if (port) port.postMessage({ type: "done", done: ok });
      })(),
    );
  }
});

async function networkFirst(request) {
  const pages = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok && request.method === "GET") pages.put(stripSearch(request.url), res.clone());
    return res;
  } catch {
    const hit = (await pages.match(stripSearch(request.url))) || (await pages.match(request));
    if (hit) return hit;
    const offline = await pages.match("/offline");
    return offline || new Response("Offline", { status: 503, headers: { "content-type": "text/plain" } });
  }
}

function stripSearch(url) {
  const u = new URL(url);
  // ?ayah= deep links share the cached surah page.
  u.search = "";
  return u.pathname;
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // audio CDN, Supabase and fonts go straight to the network
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.endsWith(".woff2")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
  }
});
