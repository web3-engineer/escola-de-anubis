import { describe, expect, it } from "vitest";
import { etapasDe, montarEstudos, mostrarEtapa, validarEtapas, type Etapa } from "./etapas";

const acervo = { obras: [{ slug: "kybalion", titulo: "O Caibalion (1908)" }], verbetes: [{ slug: "o-caibalion", titulo: "O Caibalion" }] };
const e = (p: Partial<Etapa>): Etapa => ({ id: "e-1", tipo: "livro", alvo: "kybalion", texto: "", ...p });

describe("validarEtapas", () => {
  it("aceita um livro que está na Biblioteca", () => expect(validarEtapas([e({})], acervo)).toEqual({ etapas: [e({})] }));
  it("recusa livro fora da Biblioteca, dizendo a etapa", () => expect(validarEtapas([e({}), e({ id: "e-2", alvo: "outro" })], acervo)).toEqual({ erro: "Escolha o livro da etapa 2." }));
  it("recusa lugar que não é da Escola", () => expect(validarEtapas([e({ tipo: "acao", alvo: "https://fora.com" })], acervo)).toHaveProperty("erro"));
  it("tarefa livre precisa de texto", () => expect(validarEtapas([e({ tipo: "livre", alvo: "", texto: "  " })], acervo)).toHaveProperty("erro"));
  it("recusa ids repetidos e lixo", () => {
    expect(validarEtapas([e({}), e({})], acervo)).toHaveProperty("erro");
    expect(validarEtapas("nada", acervo)).toHaveProperty("erro");
  });
});

describe("mostrarEtapa", () => {
  it("leva ao livro, com o nome sem o parêntese", () => expect(mostrarEtapa(e({}), acervo)).toEqual({ texto: "Leia o livro O Caibalion.", onde: { tipo: "link", href: "/biblioteca/textos/kybalion", rotulo: "Abrir O Caibalion" } }));
  it("a orientação do admin tem prioridade", () => expect(mostrarEtapa(e({ texto: "Leia até o capítulo 3." }), acervo).texto).toBe("Leia até o capítulo 3."));
  it("livro que saiu da Biblioteca fica sem link, sem quebrar", () => expect(mostrarEtapa(e({ alvo: "sumiu" }), acervo).onde).toBeNull());
});

it("conta só etapas que ainda existem e aponta a próxima", () => {
  const [r] = montarEstudos([{ id: "s", etapas: [e({}), e({ id: "e-2" })] }], [{ estudo_id: "s", etapa: "e-1" }, { estudo_id: "s", etapa: "removida" }, { estudo_id: "x", etapa: "e-2" }]);
  expect(r).toMatchObject({ total: 2, feitas: ["e-1"], proxima: { id: "e-2" } });
});
it("estudo sem etapas tem uma só: estudar", () => {
  expect(etapasDe({ etapas: [] })).toHaveLength(1);
  expect(montarEstudos([{ id: "s", etapas: [] }], [{ estudo_id: "s", etapa: "estudar" }])[0]!.proxima).toBeNull();
});
