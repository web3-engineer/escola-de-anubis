/* Service worker da Escola de Anúbis. Escrito à mão (sem plugin de build).
 * - Casca (ícones, /offline) pré-cacheada; estáticos do Next com cache-first.
 * - Páginas: rede primeiro; /selo e /biblioteca/* ficam guardadas para ler sem internet; o resto cai em /offline.
 * - Nunca guarda /api, /auth, /rito, /admin nem nada de outro domínio (Supabase, Anthropic).
 * - Interruptor: se /sw-desligar responder 200, o SW limpa os caches e se desregistra.
 */
const VERSAO = "anubis-v1";
const CASCA = ["/offline", "/manifest.webmanifest", "/icones/icone-192.png", "/icones/icone-512.png", "/arte/anubis.webp"];
const GUARDAR = [/^\/selo$/, /^\/biblioteca(\/.*)?$/, /^\/templo$/];
const NUNCA = [/^\/api\//, /^\/auth\//, /^\/rito/, /^\/admin/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const r = await fetch("/sw-desligar", { cache: "no-store" }).catch(() => null);
      if (r && r.ok) {
        for (const k of await caches.keys()) await caches.delete(k);
        await self.registration.unregister();
        return;
      }
      for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", async (e) => {
  if (e.data === "limpar") for (const k of await caches.keys()) await caches.delete(k);
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || NUNCA.some((r) => r.test(url.pathname))) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icones/") || url.pathname.startsWith("/arte/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(VERSAO).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok && !res.redirected && GUARDAR.some((r) => r.test(url.pathname))) (await caches.open(VERSAO)).put(req, res.clone());
          return res;
        } catch {
          return (await caches.match(req)) || (await caches.match("/offline")) || Response.error();
        }
      })(),
    );
  }
});
