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
  ritual: [{ id: "r1", user_id: EU, carta: 3 }, { id: "r2", user_id: "outro", carta: 5 }],
  preferencias: { user_id: EU, lembrete_hora: "09:00:00" },
  inscricoes: [
    { id: "i1", user_id: EU, endpoint: "https://fcm.googleapis.com/fcm/send/TOKEN-SECRETO", p256dh: "CHAVE-SECRETA", auth: "AUTH-SECRETO", criado_em: "2026-11-19T12:00:00Z", falhas: 0 },
    { id: "i2", user_id: "outro", endpoint: "https://web.push.apple.com/x", p256dh: "p", auth: "a", criado_em: "2026-11-19T12:00:00Z" },
  ],
  avisos: [{ id: "a1", user_id: EU, corpo: "x" }, { id: "a2", user_id: "outro", corpo: "y" }],
  caderno: [{ id: "k1", user_id: EU, texto: "meu" }, { id: "k2", user_id: "outro", texto: "alheio" }],
  provas: [{ user_id: EU, capitulo: 1, prova: "ritual" }, { user_id: "outro", capitulo: 1, prova: "ritual" }],
  travessias: [{ user_id: EU, capitulo: 1, respostas: ["a", "b", "c"] }, { user_id: "outro", capitulo: 1, respostas: ["x", "y", "z"] }],
  pesagens: [{ id: "w1", user_id: EU, dia: "2026-12-01" }, { id: "w2", user_id: "outro", dia: "2026-12-01" }],
};

describe("montarExportacao", () => {
  it("traz as chaves esperadas, com os dados da pessoa", () => {
    const e = montarExportacao(dados, EU, new Date("2026-11-17T12:00:00Z"));
    expect(Object.keys(e)).toEqual(["gerado_em", "aviso", "perfil", "nascimento", "mapa", "oraculo", "forum", "alquimia", "ritual", "caderno", "caminho", "pesagens"]);
    expect(e.caderno.map((p) => p.id)).toEqual(["k1"]);
    expect(e.caminho.provas).toHaveLength(1);
    expect(e.caminho.travessias).toHaveLength(1);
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

  it("traz as tiragens, as preferências e os avisos do dono", () => {
    const e = montarExportacao(dados, EU);
    expect(e.ritual.tiragens.map((t) => t.id)).toEqual(["r1"]);
    expect(e.ritual.preferencias).toMatchObject({ user_id: EU });
    expect(e.ritual.avisos.map((a) => a.id)).toEqual(["a1"]);
  });
  it("das inscrições de push só saem id, criado_em e o domínio do serviço", () => {
    const e = montarExportacao(dados, EU);
    expect(e.ritual.inscricoes).toEqual([{ id: "i1", criado_em: "2026-11-19T12:00:00Z", servico: "fcm.googleapis.com" }]);
    const tudo = JSON.stringify(e);
    for (const segredo of ["CHAVE-SECRETA", "AUTH-SECRETO", "TOKEN-SECRETO"]) expect(tudo).not.toContain(segredo);
  });
  it("traz só as pesagens do dono", () => {
    expect(montarExportacao(dados, EU).pesagens.map((w) => w.id)).toEqual(["w1"]);
  });
  it("preferências de outra pessoa são descartadas", () => {
    expect(montarExportacao({ ...dados, preferencias: { user_id: "outro" } }, EU).ritual.preferencias).toBeNull();
  });
  it("endpoint ilegível não derruba a exportação", () => {
    const e = montarExportacao({ ...dados, inscricoes: [{ id: "i3", user_id: EU, endpoint: "não é url", criado_em: "2026-11-19T12:00:00Z" }] }, EU);
    expect(e.ritual.inscricoes).toEqual([{ id: "i3", criado_em: "2026-11-19T12:00:00Z", servico: null }]);
  });
});
