import { describe, expect, it } from "vitest";
import { limparLinks, urlsPermitidas } from "./links";

describe("urlsPermitidas", () => {
  it("junta as URLs dos resultados da busca web e das citações", () => {
    const blocos = [
      { type: "web_search_tool_result", content: [{ type: "web_search_result", url: "https://nasa.gov/a", title: "A" }] },
      { type: "web_search_tool_result", content: { type: "web_search_tool_result_error", error_code: "max_uses_exceeded" } },
      { type: "text", text: "x", citations: [{ type: "web_search_result_location", url: "https://inpe.br/b", cited_text: "…" }] },
      { type: "text", text: "y", citations: null },
    ];
    expect([...urlsPermitidas(blocos)].sort()).toEqual(["https://inpe.br/b", "https://nasa.gov/a"]);
  });
});

describe("limparLinks", () => {
  const ok = new Set(["https://nasa.gov/a"]);
  it("remove link inventado (mantém o rótulo) e mantém o que veio da busca", () => {
    expect(limparLinks("[x](https://fake.com) e https://nasa.gov/a", ok)).toBe("x e https://nasa.gov/a");
    expect(limparLinks("veja [a NASA](https://nasa.gov/a).", ok)).toBe("veja [a NASA](https://nasa.gov/a).");
  });
  it("remove URL solta que não veio da busca", () => {
    expect(limparLinks("fonte: https://inventado.org/x, e pronto", ok)).toBe("fonte: , e pronto");
  });
  it("mantém [[slug]] e links internos da Biblioteca", () => {
    const md = "Leia [[liber-al]] e [o versículo](/biblioteca/textos/liber-al#I-40).";
    expect(limparLinks(md, new Set())).toBe(md);
  });
  it("ignora barra final e fragmento ao comparar", () => {
    expect(limparLinks("[n](https://nasa.gov/a/)", ok)).toBe("[n](https://nasa.gov/a/)");
  });
  it("furos achados na revisão: www sem esquema, HTTPS maiúsculo, //host, imagem e definição de referência", () => {
    expect(limparLinks("veja www.inventado.org/relato agora", ok)).toBe("veja  agora");
    expect(limparLinks("HTTPS://fake.com/x e Https://nasa.gov/a", ok)).toBe(" e Https://nasa.gov/a");
    expect(limparLinks("[x](//fake.com) e [y](/\\fake.com)", ok)).toBe("x e y");
    expect(limparLinks("![p](//fake.com/p.png) ![q](/biblioteca/a.png)", ok)).toBe("p q");
    expect(limparLinks("[r][1]\n\n[1]: //fake.com/x", ok)).toBe("[r][1]\n\n");
    expect(limparLinks("[n](https://nasa.gov/a \"título\")", ok)).toBe("[n](https://nasa.gov/a \"título\")");
  });
});
