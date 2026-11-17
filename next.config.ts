import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Biblioteca, leituras do Selo e fichas são lidas do disco em tempo de execução: garante que vão junto nas funções da Vercel.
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
};

export default nextConfig;
