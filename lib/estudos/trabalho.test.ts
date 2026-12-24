import { expect, it } from "vitest";
import type { Etapa } from "./etapas";
import { etapasDoLivro, livroDoTrabalho, livroUnico } from "./trabalho";

const acervo = { obras: [{ slug: "kybalion", titulo: "O Caibalion", autor: "Três Iniciados" }, { slug: "genesis", titulo: "Gênesis" }], verbetes: [] };
const livro = (id: string, alvo: string): Etapa => ({ id, tipo: "livro", alvo, texto: "" });
const estudo = (id: string, etapas: Etapa[], feitas: string[] = []) => ({ estudo: { id, titulo: `Estudo ${id}`, etapas }, feitas, total: etapas.length, proxima: etapas[0] ?? null });

it("escolhe o primeiro livro ainda não lido, pulando o que já foi e o que saiu da Biblioteca", () => {
  const lista = [estudo("a", [{ id: "x", tipo: "livre", alvo: "", texto: "Respire." }, livro("l1", "kybalion")], ["l1"]), estudo("b", [livro("l0", "sumiu"), livro("l2", "genesis")])];
  expect(livroDoTrabalho(lista, new Set(["b"]), acervo)).toMatchObject({ titulo: "Gênesis", href: "/biblioteca/textos/genesis", estudo: "Estudo b", novo: true });
});
it("sem livro pendente não há destaque", () => {
  expect(livroDoTrabalho([estudo("a", [livro("l1", "kybalion")], ["l1"])], new Set(), acervo)).toBeNull();
  expect(livroDoTrabalho([], new Set(), acervo)).toBeNull();
});
it("um livro só abre direto; duas coisas para fazer pedem escolha", () => {
  const caderno: Etapa = { id: "c", tipo: "caderno", alvo: "", texto: "Escreva." };
  const link = "/biblioteca/textos/kybalion";
  expect(livroUnico([estudo("a", [livro("l1", "kybalion")])], acervo)).toBe(link);
  expect(livroUnico([estudo("a", [caderno, livro("l1", "kybalion")], ["c"])], acervo)).toBe(link);
  expect(livroUnico([estudo("a", [livro("l1", "kybalion")]), estudo("b", [livro("l2", "kybalion")])], acervo)).toBe(link);
  expect(livroUnico([estudo("a", [livro("l1", "kybalion"), caderno])], acervo)).toBeNull();
  expect(livroUnico([estudo("a", [livro("l1", "kybalion")]), estudo("b", [livro("l2", "genesis")])], acervo)).toBeNull();
  expect(livroUnico([estudo("a", [livro("l1", "sumiu")])], acervo)).toBeNull();
  expect(livroUnico([estudo("a", [])], acervo)).toBeNull();
  expect(livroUnico([], acervo)).toBeNull();
});
it("no livro aparecem só as etapas que pedem aquele livro", () => {
  const lista = [estudo("a", [livro("l1", "kybalion"), livro("l2", "genesis")], ["l1"])];
  expect(etapasDoLivro(lista, "kybalion", acervo)).toEqual([{ estudo: "a", etapa: "l1", texto: "Leia o livro O Caibalion.", feita: true }]);
  expect(etapasDoLivro(lista, "outro", acervo)).toEqual([]);
});
