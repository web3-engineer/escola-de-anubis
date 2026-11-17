import { describe, expect, it } from "vitest";
import { montarExportacao } from "./exportar";

const EU = "u1";
const dados = {
  perfil: { id: EU, nome_exibicao: "Iara" },
  nascimento: { user_id: EU, data: "1985-01-15" },
  mapa: { user_id: EU, dados: { versao: 1 } },
  conversas: [{ id: "t1", user_id: EU }, { id: "t2", user_id: "outro" }],
  mensagens: [{ id: "m1", user_id: EU, texto: "oi" }, { id: "m2", user_id: "outro", texto: "x" }],
  posts: [{ id: "p1", autor: EU }, { id: "p2", autor: "outro" }],
  comentarios: [{ id: "c1", autor: EU }, { id: "c2", autor: "outro" }],
  candidatura: null,
};

describe("montarExportacao", () => {
  it("traz as chaves esperadas, com os dados da pessoa", () => {
    const e = montarExportacao(dados, EU, new Date("2026-11-17T12:00:00Z"));
    expect(Object.keys(e)).toEqual(["gerado_em", "aviso", "perfil", "nascimento", "mapa", "oraculo", "forum", "alquimia"]);
    expect(e.gerado_em).toBe("2026-11-17T12:00:00.000Z");
    expect(e.oraculo.mensagens.map((m) => m.id)).toEqual(["m1"]);
  });
  it("nunca inclui dados de outra pessoa, mesmo se vierem na consulta", () => {
    const e = montarExportacao(dados, EU);
    const tudo = JSON.stringify(e);
    expect(tudo).not.toContain("outro");
    expect(e.forum.posts).toHaveLength(1);
    expect(e.forum.comentarios).toHaveLength(1);
    expect(e.oraculo.conversas).toHaveLength(1);
  });
  it("perfil de outra pessoa é descartado", () => {
    expect(montarExportacao({ ...dados, perfil: { id: "outro" } }, EU).perfil).toBeNull();
  });
});
