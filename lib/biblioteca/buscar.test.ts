import path from "node:path";
import { describe, expect, it } from "vitest";
import { acharLivrosPostos, buscarBiblioteca, listarPorFiltros, normalizar } from "./buscar";

const RAIZ = path.join(__dirname, "__fixtures__");

describe("buscarBiblioteca", () => {
  it("acha o verbete pelo título e o versículo pelo original, com href de âncora", () => {
    const r = buscarBiblioteca("vontade", 5, RAIZ);
    expect(r[0]).toMatchObject({ tipo: "verbete", slug: "verdadeira-vontade", href: "/biblioteca/v/verdadeira-vontade" });
    const t = buscarBiblioteca("do what thou wilt", 5, RAIZ);
    expect(t[0]).toMatchObject({ tipo: "texto", slug: "liber-al", ancora: "I-40", href: "/biblioteca/textos/liber-al/1#I-40" });
    expect(t[0]!.trecho).toContain("Faze o que tu queres");
  });

  it("ignora acento e caixa", () => {
    expect(buscarBiblioteca("HERMES trismegísto", 5, RAIZ)[0]!.titulo).toBe("Hermes Trismegisto");
    expect(normalizar("Manifestação")).toBe("manifestacao");
  });

  it("limita a busca às obras e aos trechos da estante selecionada", () => {
    const resultados = buscarBiblioteca("de", 20, RAIZ, { estante: "magia" });
    expect(resultados.map((r) => r.tipo)).toEqual(["texto", "texto"]);
    expect(buscarBiblioteca("liber al", 1, RAIZ, { estante: "magia" })[0]).toMatchObject({ tipo: "livro", slug: "liber-al" });
    expect(buscarBiblioteca("de", 20, RAIZ, { estante: "egito" })).toEqual([]);
    expect(buscarBiblioteca("liber al", 1, RAIZ, { estante: "egito" })).toEqual([]);
  });

  it("consulta vazia ou curta → []; respeita o limite", () => {
    expect(buscarBiblioteca("", 5, RAIZ)).toEqual([]);
    expect(buscarBiblioteca(" a ", 5, RAIZ)).toEqual([]);
    expect(buscarBiblioteca("de", 1, RAIZ)).toHaveLength(1);
  });

  it("todo resultado traz a natureza; trecho herda a do livro", () => {
    expect(buscarBiblioteca("vontade", 50, RAIZ).find((r) => r.tipo === "verbete")!.natureza).toBe("tradicional");
    expect(buscarBiblioteca("wilt", 50, RAIZ, { tipo: "texto" })[0]!.natureza).toBe("tradicional");
  });

  it("filtro de tipo deixa só aquele tipo", () => {
    const r = buscarBiblioteca("vontade", 50, RAIZ, { tipo: "verbete" });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => x.tipo === "verbete")).toBe(true);
    expect(buscarBiblioteca("wilt", 50, RAIZ, { tipo: "verbete" })).toEqual([]);
  });

  it("filtro de natureza", () => {
    expect(buscarBiblioteca("hermes", 50, RAIZ, { natureza: "historico" }).map((x) => x.slug)).toEqual(["hermes-trismegisto"]);
    expect(buscarBiblioteca("hermes", 50, RAIZ, { natureza: "pratico" })).toEqual([]);
  });

  it("filtro de tradição tira livros e trechos", () => {
    const r = buscarBiblioteca("vontade", 50, RAIZ, { tradicao: "thelema" });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => x.tipo === "verbete")).toBe(true);
    expect(buscarBiblioteca("liber", 50, RAIZ, { tradicao: "thelema" }).some((x) => x.tipo === "livro")).toBe(false);
  });

  it("sem termo: só verbetes e livros que batem, em ordem alfabética", () => {
    const r = listarPorFiltros({ natureza: "tradicional" }, RAIZ);
    expect(r.map((x) => x.slug)).toEqual(["liber-al", "verdadeira-vontade"]);
    expect(r.some((x) => x.tipo === "texto")).toBe(false);
    expect(listarPorFiltros({ tradicao: "hermetismo" }, RAIZ).map((x) => x.slug)).toEqual(["hermes-trismegisto"]);
  });

  it("sem termo e tipo=texto: lista vazia", () => {
    expect(listarPorFiltros({ tipo: "texto" }, RAIZ)).toEqual([]);
  });
});

it("os livros que o admin pôs são achados pelo título ou autor, sem acento, e respeitam os filtros", () => {
  const livros = [{ obra: "meu-1", titulo: "A Doutrina Secreta", autor: "Blavátsky", estante: "hermetismo" }, { obra: "meu-2", titulo: "Tao Te Ching", autor: "Lao-Tsé", estante: "oriente" }];
  const achar = (...a: [string, Parameters<typeof acharLivrosPostos>[2]?]) => acharLivrosPostos(a[0], livros, a[1]).map((r) => r.slug);
  expect(achar("blavatsky doutrina")).toEqual(["meu-1"]);
  expect(achar("cabala")).toEqual([]);
  expect(achar("")).toEqual(["meu-1", "meu-2"]);
  expect(achar("", { estante: "oriente" })).toEqual(["meu-2"]);
  expect(achar("tao", { tipo: "verbete" })).toEqual([]);
});
