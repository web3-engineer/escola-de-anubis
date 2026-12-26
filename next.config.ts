import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera .next/standalone: só o necessário para rodar no servidor (ver Dockerfile).
  output: "standalone",
  experimental: { serverActions: { bodySizeLimit: "11mb" } },
  // Biblioteca, leituras do Selo e fichas são lidas do disco em tempo de execução: garante que vão junto no pacote do servidor.
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "http", hostname: "127.0.0.1" }, { protocol: "https", hostname: "*.supabase.co" }],
  },
  // A Loja virou Recomendações: links antigos, avisos já enviados e atalhos continuam abrindo.
  async redirects() {
    return [
      { source: "/loja", destination: "/recomendacoes", permanent: false },
      { source: "/admin/loja", destination: "/admin/recomendacoes", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=()" },
        ],
      },
      // O navegador sempre confere se há versão nova do service worker.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
      // O jogo de tarot (Unity) já vem comprimido em Brotli. Cada versão tem a sua pasta, então pode ficar guardada; só no aparelho, porque é da área de membros.
      { source: "/jogos/:arquivo*", headers: [{ key: "Cache-Control", value: "private, max-age=31536000, immutable" }] },
      ...[
        [".wasm.br", "application/wasm"],
        [".framework.js.br", "application/javascript"],
        [".data.br", "application/octet-stream"],
      ].map(([fim, tipo]) => ({ source: `/jogos/:pasta*/:nome${fim}`, headers: [{ key: "Content-Type", value: tipo }, { key: "Content-Encoding", value: "br" }] })),
    ];
  },
};

export default nextConfig;
