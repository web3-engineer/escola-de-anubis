// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { palavrasDoDia } from "./palavras";
import { contarVisita } from "./visita";

beforeEach(() => localStorage.clear());
const frases = Array.from({ length: 27 }, (_, i) => ({ texto: `f${i}`, autor: "a", obra: "o", link: `/l/${i}` }));

it("a primeira do dia é o pergaminho, e nenhuma se repete", () => {
  const p = palavrasDoDia({ frases, doDia: 26, praticas: ["x", "y", "z"], fase: "Lua Crescente", leitura: null });
  expect(p[0]).toMatchObject({ rotulo: "Pergaminho do dia", texto: "f26" });
  expect(new Set(p.map((x) => x.texto)).size).toBe(p.length);
  expect(p.length).toBe(7);
});
it("sem conteúdo nenhum, a lista é vazia", () => {
  expect(palavrasDoDia({ frases: [], doDia: -1, praticas: [], fase: "", leitura: null })).toEqual([]);
});
it("cada visita anda um passo e o dia novo recomeça", () => {
  expect([contarVisita("d1"), contarVisita("d1"), contarVisita("d1"), contarVisita("d2")]).toEqual([0, 1, 2, 0]);
  localStorage.setItem("anubis:templo", "lixo");
  expect(contarVisita("d2")).toBe(0);
});
