import { expect, it } from "vitest";
import { buscarNoAcervo, livroDoAcervo } from "./indice";
import { TEMAS } from "./temas";

it("acha por título e autor, sem ligar para acento, com o português antes", async () => {
  const r = await buscarNoAcervo({ q: "lusiadas camoes" });
  expect(r.livros[0]).toMatchObject({ id: "3333", titulo: "Os Lusíadas", autor: "Luís de Camões", idioma: "pt" });
  expect((await buscarNoAcervo({ q: "kybalion" })).livros[0]!.id).toBe("14209");
  expect((await buscarNoAcervo({ q: "lendas", idioma: "pt" })).livros.every((l) => l.idioma === "pt")).toBe(true);
});
it("todo tema tem livros; busca vazia não traz o acervo inteiro", async () => {
  for (const t of TEMAS) expect((await buscarNoAcervo({ q: "", tema: t.padrao })).total, t.nome).toBeGreaterThan(20);
  expect(await buscarNoAcervo({ q: "  " })).toEqual({ total: 0, livros: [] });
  expect(await livroDoAcervo("999999999")).toBeNull();
});
