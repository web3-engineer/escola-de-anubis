import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { lerTiragem, PASTA_DO_JOGO } from "./tarot";

const carta = (posicao: string, n: number, invertida = false) => ({ posicao, n, nome: "x", invertida });

describe("lerTiragem", () => {
  it("devolve as três cartas na ordem passado, presente, futuro", () => {
    expect(lerTiragem({ cartas: [carta("futuro", 21, true), carta("passado", 0), carta("presente", 8)] })).toEqual([
      { posicao: "passado", n: 0, invertida: false },
      { posicao: "presente", n: 8, invertida: false },
      { posicao: "futuro", n: 21, invertida: true },
    ]);
  });
  it.each([
    ["nada", undefined],
    ["nulo", null],
    ["sem cartas", {}],
    ["duas cartas", { cartas: [carta("passado", 1), carta("presente", 2)] }],
    ["arcano que não existe", { cartas: [carta("passado", 22), carta("presente", 2), carta("futuro", 3)] }],
    ["posição repetida", { cartas: [carta("passado", 1), carta("passado", 2), carta("futuro", 3)] }],
    ["carta repetida", { cartas: [carta("passado", 1), carta("presente", 1), carta("futuro", 3)] }],
    ["item nulo", { cartas: [null, carta("presente", 1), carta("futuro", 3)] }],
  ])("recusa %s", (_, detalhe) => expect(lerTiragem(detalhe)).toBeNull());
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
