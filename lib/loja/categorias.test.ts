import { describe, expect, it } from "vitest";
import { CATEGORIAS_CONHECIDAS, categoriasDaVitrine, chaveCategoria } from "./categorias";
import type { Produto } from "./produto";

let n = 0;
const p = (categoria: string): Produto => ({ id: String(++n), nome: "x", categoria, descricao: "", link: "https://s.shopee.com.br/x", botao: "Ver", imagem: null, galeria: [], preco: null, vendedor: null });

describe("chaveCategoria", () => {
  it("ignora caixa, acento, espaços e plural", () => {
    expect(chaveCategoria(" Cristais ")).toBe(chaveCategoria("cristal"));
    expect(chaveCategoria("INCENSO")).toBe(chaveCategoria("Incensos"));
    expect(chaveCategoria("Elixires")).toBe(chaveCategoria("elixir"));
    expect(chaveCategoria("Óleos")).toBe(chaveCategoria("oleo"));
    expect(chaveCategoria("Livros")).toBe(chaveCategoria("livro"));
    expect(chaveCategoria("Baralhos")).toBe(chaveCategoria("BARALHO"));
    expect(chaveCategoria("Amuletos")).toBe(chaveCategoria("amuleto"));
  });

  it("não junta categorias diferentes", () => {
    expect(chaveCategoria("Cristais")).not.toBe(chaveCategoria("Velas"));
    expect(chaveCategoria("Livros")).not.toBe(chaveCategoria("Baralhos"));
  });
});

describe("CATEGORIAS_CONHECIDAS", () => {
  it("tem as seis do mockup, cada uma com arte", () => {
    expect(CATEGORIAS_CONHECIDAS.map((c) => c.nome)).toEqual(["Livros", "Baralhos", "Amuletos", "Cristais", "Incensos", "Elixires"]);
    for (const c of CATEGORIAS_CONHECIDAS) expect(c.arte).toMatch(/^\/arte\/cartoes\/[a-z]+\.webp$/);
  });
});

describe("categoriasDaVitrine", () => {
  it("uma por categoria, na ordem dos produtos, contando os produtos", () => {
    const cs = categoriasDaVitrine([p("Cristal"), p("Velas"), p("cristais"), p("Velas")]);
    expect(cs.map((c) => [c.nome, c.total, c.arte !== null])).toEqual([
      ["Cristais", 2, true],
      ["Velas", 2, false],
    ]);
  });

  it("categoria desconhecida usa o nome escrito e o número de produtos como subtítulo", () => {
    expect(categoriasDaVitrine([p(" Velas ")])[0]).toMatchObject({ nome: "Velas", arte: null, subtitulo: "1 produto" });
    expect(categoriasDaVitrine([p("Velas"), p("vela")])[0]!.subtitulo).toBe("2 produtos");
  });

  it("apelido usa a arte da categoria conhecida, mas mantém o nome escrito", () => {
    const [oraculos, aromas] = categoriasDaVitrine([p("Oráculos"), p("aroma"), p("Aromas")]);
    expect(oraculos).toMatchObject({ nome: "Oráculos", arte: "/arte/cartoes/baralhos.webp", subtitulo: "Tarôs e oráculos autorais", total: 1 });
    expect(aromas).toMatchObject({ nome: "aroma", arte: "/arte/cartoes/elixires.webp", total: 2 });
  });

  it("ignora produto sem categoria", () => {
    expect(categoriasDaVitrine([p("  "), p("Livros")]).map((c) => c.nome)).toEqual(["Livros"]);
  });

  it("vitrine vazia não tem categorias", () => {
    expect(categoriasDaVitrine([])).toEqual([]);
  });
});
