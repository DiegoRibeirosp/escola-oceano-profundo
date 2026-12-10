// Escola Oceano Profundo de Deus — service worker (app shell + offline).
// Nunca armazena dados de login nem do Supabase: só arquivos do próprio
// site (mesma origem) e a página inicial. Vídeos do YouTube e arquivos
// enviados ficam fora do cache e continuam carregando da rede.
const CACHE_NAME = "oceano-shell-v8";
const APP_SHELL = ["/", "/offline.html", "/manifest.webmanifest", "/logo-escola.svg", "/pwa-icon-192.svg", "/pwa-icon-512.svg"];
// Depois de gerar os PNGs (python3 scripts/generate-pwa-icons.py), inclua
// "/icon-192.png", "/icon-512.png" e "/apple-touch-icon.png" nesta lista.

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/rest/") || url.pathname.startsWith("/auth/")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put("/", response.clone()));
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match("/offline.html"))));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok && (url.pathname.startsWith("/assets/") || APP_SHELL.includes(url.pathname))) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  }).catch(() => cached || new Response(null, { status: 504 }))));
});
