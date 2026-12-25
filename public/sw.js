/* Service worker da Escola de Anúbis. Escrito à mão (sem plugin de build).
 * - Casca (ícones, /offline) pré-cacheada; estáticos do Next com cache-first.
 * - Páginas: rede primeiro; /selo e /biblioteca/* ficam guardadas para ler sem internet; o resto cai em /offline.
 * - Nunca guarda /api, /auth, /rito, /admin nem nada de outro domínio (Supabase, Anthropic).
 * - Interruptor: se /sw-desligar responder 200, o SW limpa os caches e se desregistra.
 * - Push: mostra o aviso do ritual (título e texto genéricos, sem dado pessoal) e, ao tocar, abre /ritual.
 */
const VERSAO = "anubis-v10";
const CASCA = ["/offline", "/manifest.webmanifest", "/icones/icone-192.png", "/icones/icone-512.png", "/arte/julgamento.webp"];
const GUARDAR = [/^\/selo$/, /^\/biblioteca(\/.*)?$/, /^\/templo$/, /^\/ritual(\/codice)?$/];
const NUNCA = [/^\/api\//, /^\/auth\//, /^\/rito/, /^\/admin/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

/** Interruptor de emergência: se /sw-desligar responder 200, limpa tudo e se desregistra. */
async function desligarSePedido() {
  const r = await fetch("/sw-desligar", { cache: "no-store" }).catch(() => null);
  if (!r || !r.ok) return false;
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  return true;
}
let ultimaChecagem = 0;

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      if (await desligarSePedido()) return;
      for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "ativar") self.skipWaiting();
  if (e.data === "limpar") e.waitUntil((async () => { for (const k of await caches.keys()) await caches.delete(k); })());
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
    // O interruptor também é conferido na navegação (no máximo a cada 10 min): o activate só roda quando o sw.js muda.
    if (Date.now() - ultimaChecagem > 10 * 60 * 1000) {
      ultimaChecagem = Date.now();
      e.waitUntil(desligarSePedido());
    }
    e.respondWith(
      (async () => {
        try {
          // Uma falha de sinal costuma durar um instante: tenta de novo antes de dizer que não há conexão.
          const res = await fetch(req).catch(() => new Promise((r) => setTimeout(r, 800)).then(() => fetch(req)));
          if (res.ok && !res.redirected && GUARDAR.some((r) => r.test(url.pathname))) (await caches.open(VERSAO)).put(req, res.clone());
          return res;
        } catch {
          return (await caches.match(req)) || (await caches.match("/offline")) || Response.error();
        }
      })(),
    );
  }
});

/** Só caminhos relativos da própria Escola: um payload nunca leva o clique para outro site. */
function caminhoSeguro(href) {
  return typeof href === "string" && href.startsWith("/") && !href.startsWith("//") ? href : "/ritual";
}

self.addEventListener("push", (e) => {
  let dados = {};
  try {
    dados = e.data ? e.data.json() : {};
  } catch {
    dados = {};
  }
  const titulo = typeof dados.titulo === "string" && dados.titulo ? dados.titulo : "Escola de Anúbis";
  const corpo = typeof dados.corpo === "string" && dados.corpo ? dados.corpo : "Seu ritual de hoje está pronto.";
  e.waitUntil(
    self.registration.showNotification(titulo, {
      body: corpo,
      icon: "/icones/icone-192.png",
      badge: "/icones/icone-192.png",
      tag: caminhoSeguro(dados.href).startsWith("/recomendacoes?") ? "loja" : "ritual",
      data: { href: caminhoSeguro(dados.href) },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const destino = new URL(caminhoSeguro(e.notification.data && e.notification.data.href), self.location.origin).href;
  e.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const j of janelas) {
        if (new URL(j.url).origin === self.location.origin && "focus" in j) {
          if ("navigate" in j) await j.navigate(destino).catch(() => {});
          return j.focus();
        }
      }
      return self.clients.openWindow(destino);
    })(),
  );
});
