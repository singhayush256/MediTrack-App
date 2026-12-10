const CACHE_NAME = "meditrack-app-v2";
const APP_ASSETS = [
  "./",
  "./onboarding.html",
  "./index.html",
  "./login.html",
  "./landing.html",
  "./medicines.html",
  "./vitals.html",
  "./ai-services.html",
  "./doctor.html",
  "./history.html",
  "./settings.html",
  "./css/style.css",
  "./js/native-bridge.js",
  "./js/app.js",
  "./js/auth.js",
  "./js/firebase-cloud.js",
  "./js/ai-ml-services.js",
  "./js/medicines.js",
  "./js/vitals.js",
  "./js/doctor.js",
  "./js/history.js",
  "./js/settings.js",
  "./manifest.json",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
