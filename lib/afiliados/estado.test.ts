import { describe, expect, it } from "vitest";
import { lerEstadoPrograma, lerMeuAfiliado, podeGerarLinks, podeVerPrograma, type EstadoPrograma, type MeuAfiliado } from "./estado";

const aberto: EstadoPrograma = { aberto: true, porcentagem: 50, minimoCentavos: 5000, conexaoOk: true, credenciais: true };
const fechado: EstadoPrograma = { ...aberto, aberto: false };
const ativo = { ativo: true, suspenso: false, termosVersao: 1 } as MeuAfiliado;

describe("podeVerPrograma", () => {
  it("membro só vê com o programa aberto ou se já é afiliado", () => {
    expect(podeVerPrograma(aberto, null, "membro")).toBe(true);
    expect(podeVerPrograma(fechado, null, "membro")).toBe(false);
    expect(podeVerPrograma(fechado, ativo, "membro")).toBe(true);
  });
  it("admin vê a prévia com o programa fechado", () => {
    expect(podeVerPrograma(fechado, null, "admin")).toBe(true);
  });
});

describe("podeGerarLinks", () => {
  it("exige programa aberto, participação, Termos em dia e nenhuma suspensão", () => {
    expect(podeGerarLinks(aberto, ativo, false)).toBe(true);
    expect(podeGerarLinks(fechado, ativo, false)).toBe(false);
    expect(podeGerarLinks(aberto, { ...ativo, termosVersao: 0 }, false)).toBe(false);
    expect(podeGerarLinks(aberto, ativo, true)).toBe(false);
    expect(podeGerarLinks(aberto, { ...ativo, suspenso: true }, false)).toBe(false);
    expect(podeGerarLinks(aberto, { ...ativo, ativo: false }, false)).toBe(false);
    expect(podeGerarLinks(aberto, null, false)).toBe(false);
  });
});

type Rpc = (nome: string) => Promise<{ data: unknown; error: null }>;
const sbFalso = (respostas: Record<string, unknown>) =>
  ({ rpc: (async (nome: string) => ({ data: respostas[nome], error: null })) as Rpc }) as never;

describe("lerEstadoPrograma", () => {
  it("sem credenciais o programa não está aberto de fato", async () => {
    const sb = sbFalso({ afiliados_estado: [{ aberto: true, porcentagem: 40, minimo_centavos: 2000, conexao_ok: true }] });
    expect(await lerEstadoPrograma(sb, {})).toEqual({ aberto: false, porcentagem: 40, minimoCentavos: 2000, conexaoOk: true, credenciais: false });
  });
  it("com credenciais vale o que o banco diz", async () => {
    const sb = sbFalso({ afiliados_estado: [{ aberto: true, porcentagem: 50, minimo_centavos: 5000, conexao_ok: true }] });
    expect((await lerEstadoPrograma(sb, { SHOPEE_APP_ID: "1", SHOPEE_SECRET: "s" })).aberto).toBe(true);
  });
});

describe("lerMeuAfiliado", () => {
  it("não afiliado é null", async () => {
    expect(await lerMeuAfiliado(sbFalso({ meu_afiliado: [], meu_saldo: [{ liberado: 0, a_confirmar: 0 }] }))).toBeNull();
  });
  it("junta cadastro e saldo", async () => {
    const sb = sbFalso({
      meu_afiliado: [{ id: "x", codigo: "ABCDEFGH", nome_completo: "Ana Souza", cpf: "52998224725", pix_tipo: "email", pix_chave: "a@b.co", termos_versao: 1, ativo: true, suspenso: false, entrou_em: "2026-12-01T00:00:00Z" }],
      meu_saldo: [{ liberado: 1200, a_confirmar: 300 }],
    });
    expect(await lerMeuAfiliado(sb)).toEqual({
      id: "x", codigo: "ABCDEFGH", nomeCompleto: "Ana Souza", cpf: "52998224725", pixTipo: "email", pixChave: "a@b.co",
      termosVersao: 1, ativo: true, suspenso: false, entrouEm: "2026-12-01T00:00:00Z", liberado: 1200, aConfirmar: 300,
    });
  });
});
