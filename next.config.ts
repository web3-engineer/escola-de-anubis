import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera .next/standalone: só o necessário para rodar no servidor (ver Dockerfile).
  output: "standalone",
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
    ];
  },
};

export default nextConfig;
