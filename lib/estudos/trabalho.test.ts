import { expect, it } from "vitest";
import type { Etapa } from "./etapas";
import { livroDoTrabalho } from "./trabalho";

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
