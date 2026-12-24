import { expect, it } from "vitest";
import { filtrosDe, lugarDaNota, organizarNotas } from "./organizar";
import type { ContextoPagina, PaginaCaderno } from "./tipos";

const nota = (id: string, dia: number, texto: string, contexto: ContextoPagina | null): PaginaCaderno => ({ id, texto, contexto, criado_em: `2026-12-${String(dia).padStart(2, "0")}T12:00:00Z`, atualizado_em: "" });
const trecho: ContextoPagina = { tipo: "trecho", slug: "liber-al", cap: 1, ancora: "I-40", titulo: "Liber AL vel Legis I:40", href: "/biblioteca/textos/liber-al/1#I-40" };
const cap: ContextoPagina = { tipo: "capitulo", slug: "liber-al", cap: 2, titulo: "Liber AL vel Legis · cap. 2", href: "/biblioteca/textos/liber-al/2" };
const meu: ContextoPagina = { tipo: "trecho", slug: "meu-1", cap: 3, ancora: "p3-12", titulo: "Meu livro · cap. 3, § 12", href: "/biblioteca/textos/meu-1/3#p3-12" };
const carta: ContextoPagina = { tipo: "carta", slug: "16", titulo: "A Torre, invertida", href: "/ritual/diario#x" };
const notas = [nota("a", 1, "a palavra", trecho), nota("b", 5, "outra coisa", carta), nota("c", 3, "solta", null), nota("d", 4, "de novo", cap), nota("e", 2, "no meu", meu)];

it("agrupa pela origem, do mais novo ao mais antigo", () => {
  expect(organizarNotas(notas).map((g) => [g.nome, g.notas.map((n) => n.id).join("")])).toEqual([["Cartas do ritual", "b"], ["Liber AL vel Legis", "da"], ["Notas soltas", "c"], ["Meu livro", "e"]]);
});
it("o livro que está aberto vem primeiro", () => {
  const g = organizarNotas(notas, { caminho: "/biblioteca/textos/liber-al/1" });
  expect([g[0]!.nome, g[0]!.aqui, g[1]!.aqui]).toEqual(["Liber AL vel Legis", true, false]);
});
it("filtra por tipo, por trecho e por palavra, sem ligar para acento", () => {
  const ids = (p: Parameters<typeof organizarNotas>[1]) => organizarNotas(notas, p).flatMap((g) => g.notas.map((n) => n.id));
  expect(ids({ filtro: "cartas" })).toEqual(["b"]);
  expect(ids({ filtro: "soltas" })).toEqual(["c"]);
  expect(ids({ endereco: trecho.href })).toEqual(["a"]);
  expect(ids({ busca: "TORRE outra" })).toEqual(["b"]);
  expect(ids({ busca: "nada disso" })).toEqual([]);
  expect(ids({ busca: "nada disso", manter: "c" })).toEqual(["c"]);
});
it("diz o lugar de cada nota", () => {
  expect([trecho, cap, meu, carta, null].map(lugarDaNota)).toEqual(["I:40", "cap. 2", "cap. 3, § 12", "A Torre, invertida", ""]);
});
it("só há filtros quando há o que separar", () => {
  expect(filtrosDe(notas)).toEqual(["tudo", "livros", "cartas", "soltas"]);
  expect(filtrosDe([notas[2]!])).toEqual([]);
});
