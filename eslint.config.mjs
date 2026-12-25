import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Agendador gerado pelo esbuild a partir de jobs/agendador.ts (npm run build:agendador).
    "dist/**",
    // O jogo em Unity, já minificado.
    "public/jogos/**",
  ]),
]);

export default eslintConfig;
