import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
/** delete().eq().select() do Supabase: registra o id e devolve o resultado dado. */
const apagar = { id: null as string | null, resultado: { data: [] as unknown[] | null, error: null as { message: string } | null } };
const from = vi.fn(() => ({
  delete: () => ({
    eq: (_col: string, id: string) => {
      apagar.id = id;
      return { select: async () => apagar.resultado };
    },
  }),
}));
vi.mock("@/lib/sessao", () => ({ exigirMembro: vi.fn(async () => ({ supabase: { rpc, from }, user: { id: "u1" } })) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";
import { apagarPesagem, gravarPesagem, type Resposta } from "./acoes";

const respostas: Resposta[] = [
  { n: 1, peso: "leve", linha: "  oi  " },
  { n: 2, peso: "pesa", linha: "   " },
  { n: 3, peso: "leve", linha: null },
];
const FUSO = "America/Sao_Paulo";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-03T15:00:00Z"));
  rpc.mockReset();
  from.mockClear();
  apagar.id = null;
  apagar.resultado = { data: [], error: null };
  vi.mocked(revalidatePath).mockClear();
});

describe("gravarPesagem", () => {
  it("dia da página diferente do dia local: avisa sem chamar a RPC", async () => {
    const r = await gravarPesagem("2026-12-02", FUSO, respostas);
    expect(r).toEqual({ ok: false, erro: "Virou o dia. Recarregue a página para a pesagem de hoje." });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("apara a linha, vazia vira null, e grava via RPC", async () => {
    rpc.mockResolvedValue({ data: { id: "x", dia: "2026-12-03", ciclo_pos: 0, respostas: [], leitura: null, leituras_no_dia: 0 }, error: null });
    const r = await gravarPesagem("2026-12-03", FUSO, respostas);
    expect(r.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("pesagem_gravar", {
      p_dia: "2026-12-03",
      p_fuso: FUSO,
      p_respostas: [
        { n: 1, peso: "leve", linha: "oi" },
        { n: 2, peso: "pesa", linha: null },
        { n: 3, peso: "leve", linha: null },
      ],
    });
    expect(revalidatePath).toHaveBeenCalledWith("/balanca");
    expect(revalidatePath).toHaveBeenCalledWith("/templo");
  });

  it("recusa entrada inválida sem chamar a RPC", async () => {
    const longa = [{ ...respostas[0], linha: "a".repeat(281) }, respostas[1], respostas[2]];
    for (const ruim of [longa, respostas.slice(0, 2)]) {
      const r = await gravarPesagem("2026-12-03", FUSO, ruim);
      expect(r).toEqual({ ok: false, erro: "Responda às três declarações (cada linha com até 280 caracteres)." });
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["balanca_intervalo", "Você pesou o coração há pouco. A próxima pesagem abre 12 horas depois da anterior."],
    ["balanca_dia_invalido", "O relógio do seu aparelho parece fora do lugar. Acerte a data e tente de novo."],
    ["balanca_fuso_invalido", "Não reconheci o fuso horário do seu aparelho."],
    ["balanca_respostas_invalidas", "Responda às três declarações (cada linha com até 280 caracteres)."],
    ["balanca_nao_autorizado", "Termine o rito de entrada para usar a Balança."],
    ["relation \"pesagens\" does not exist", "Não consegui pôr na balança agora. Tente de novo em instantes."],
  ])("exceção %s vira português, nunca o texto do banco", async (msg, esperado) => {
    rpc.mockResolvedValue({ data: null, error: { message: msg } });
    const r = await gravarPesagem("2026-12-03", FUSO, respostas);
    expect(r).toEqual({ ok: false, erro: esperado });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("fuso inválido no cliente não estoura", async () => {
    const r = await gravarPesagem("2026-12-03", "Marte/Fobos", respostas);
    expect(r).toEqual({ ok: false, erro: "Não reconheci o fuso horário do seu aparelho." });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("apagarPesagem", () => {
  const ID = "123e4567-e89b-12d3-a456-426614174000";

  it("id inválido não chega ao banco", async () => {
    expect(await apagarPesagem("nao-e-uuid")).toEqual({ ok: false, erro: "Pesagem inválida." });
    expect(from).not.toHaveBeenCalled();
  });

  it("apaga pelo RLS e revalida o histórico e a balança", async () => {
    apagar.resultado = { data: [{ id: ID }], error: null };
    expect(await apagarPesagem(ID)).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith("pesagens");
    expect(apagar.id).toBe(ID);
    expect(revalidatePath).toHaveBeenCalledWith("/balanca/historico");
    expect(revalidatePath).toHaveBeenCalledWith("/balanca");
  });

  it("nada apagado (a de hoje, ou de outra pessoa): avisa sem revalidar", async () => {
    apagar.resultado = { data: [], error: null };
    expect(await apagarPesagem(ID)).toEqual({ ok: false, erro: "A pesagem de hoje fica na balança até o dia virar." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("erro do banco vira português, nunca o texto do banco", async () => {
    apagar.resultado = { data: null, error: { message: "permission denied for table pesagens" } };
    const r = await apagarPesagem(ID);
    expect(r).toEqual({ ok: false, erro: "Não consegui apagar agora. Tente de novo em instantes." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
