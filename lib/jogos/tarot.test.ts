import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listarCartas } from "@/lib/conteudo/tarot";
import nextConfig from "../../next.config";
import { cartaParaOJogo, PASTA_DO_JOGO } from "./tarot";

describe("cartaParaOJogo", () => {
  it("leva número, posição, título e resumo, e nada da leitura pessoal", () => {
    const carta = listarCartas()[16]!;
    const frases = { lua: "Lua cheia em Touro.", transito: "Hoje Marte tensiona o seu Sol." };
    expect(JSON.parse(cartaParaOJogo({ carta, invertida: true, frases }))).toEqual({ n: 16, invertida: true, titulo: "A Torre", resumo: "O que cai porque já não se sustentava." });
  });
  it("todo resumo cabe na tela do jogo", () => {
    for (const c of listarCartas()) expect(c.resumo.length, c.titulo).toBeLessThanOrEqual(45);
  });
});

describe("arquivos do jogo", () => {
  const pasta = path.join(process.cwd(), "public", PASTA_DO_JOGO);
  it("estão todos no lugar", () => {
    expect(fs.readdirSync(pasta).sort()).toEqual(["jogo.data.br", "jogo.framework.js.br", "jogo.loader.js", "jogo.wasm.br"]);
  });
  it("cada .br sai com o tipo certo e como Brotli", async () => {
    const regras = await nextConfig.headers!();
    const tipos = { "jogo.wasm.br": "application/wasm", "jogo.framework.js.br": "application/javascript", "jogo.data.br": "application/octet-stream" };
    for (const [arquivo, tipo] of Object.entries(tipos)) {
      const regra = regras.find((r) => r.source.startsWith("/jogos/") && r.source.endsWith(arquivo.replace("jogo", "")));
      expect(regra?.headers).toContainEqual({ key: "Content-Type", value: tipo });
      expect(regra?.headers).toContainEqual({ key: "Content-Encoding", value: "br" });
    }
  });
});
