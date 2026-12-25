import { expect, it } from "vitest";
import { montarPendencias } from "./areas";

it("soma cada aviso na sua área e guarda a página que o apaga", () => {
  const p = montarPendencias(["/caminho/estudo/a", "/caminho/estudo/b", "/recomendacoes?produto=x", "/avisos", null], 2);
  expect(p.total).toBe(7);
  expect(p.areas).toEqual({ "/caminho": 2, "/recomendacoes": 1, "/forum": 2 });
  expect(p.paginas).toEqual(["/caminho/estudo/a", "/caminho/estudo/b", "/recomendacoes", "/forum/aulas"]);
});

it("um nome parecido não acende a área errada", () => {
  expect(montarPendencias(["/caminhos", "/recomendacoesx"], 0).areas).toEqual({});
});

it("mensagem acende a própria área, mas não conta no sino", () => {
  const p = montarPendencias(["/mensagens/x", "/forum/p/y"], 0);
  expect([p.total, p.areas, p.paginas]).toEqual([1, { "/mensagens": 1, "/forum": 1 }, ["/mensagens/x", "/forum/p/y"]]);
});
