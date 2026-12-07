import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/lib/sessao", () => ({ exigirMembro: vi.fn(async () => ({ supabase: { rpc }, user: { id: "u1" } })) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";
import { cancelarConviteMembro, gerarConviteMembro } from "./acoes";

const form = (nota: string) => {
  const f = new FormData();
  f.set("nota", nota);
  return f;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T15:00:00Z"));
  rpc.mockReset();
  vi.mocked(revalidatePath).mockClear();
});
afterEach(() => vi.useRealTimers());

describe("gerarConviteMembro", () => {
  it("cria pela função do banco e devolve o código", async () => {
    rpc.mockResolvedValue({ data: "ANUBIS-AAAAAAAAAAAA", error: null });
    expect(await gerarConviteMembro({}, form("Ana"))).toEqual({ codigo: "ANUBIS-AAAAAAAAAAAA" });
    expect(rpc).toHaveBeenCalledWith("convite_criar", { nota: "Ana" });
    expect(revalidatePath).toHaveBeenCalledWith("/convites");
  });

  it("sem saldo: diz o ano de São Paulo e quando volta", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "convite_sem_saldo" } });
    expect(await gerarConviteMembro({}, form(""))).toEqual({ erro: "Seus 12 convites de 2026 estão em uso. Um convite que expirar ou for cancelado sem uso volta para você, e os 12 renovam em 1º de janeiro." });
    vi.setSystemTime(new Date("2027-01-01T02:00:00Z"));
    expect(await gerarConviteMembro({}, form(""))).toEqual({ erro: "Seus 12 convites de 2026 estão em uso. Um convite que expirar ou for cancelado sem uso volta para você, e os 12 renovam em 1º de janeiro." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("outro erro: mensagem genérica", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await gerarConviteMembro({}, form(""))).toEqual({ erro: "Não consegui gerar o convite agora. Tente de novo em instantes." });
  });
});

it("conta sem permissão de convidar: mensagem própria", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "convite_nao_autorizado" } });
  expect(await gerarConviteMembro({}, form(""))).toEqual({ erro: "Sua conta não pode convidar agora." });
});

describe("cancelarConviteMembro", () => {
  it("ignora código fora do formato", async () => {
    await cancelarConviteMembro("x");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("cancela pela função do banco", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await cancelarConviteMembro("ANUBIS-ABCDEFGHJKLM");
    expect(rpc).toHaveBeenCalledWith("convite_cancelar", { codigo: "ANUBIS-ABCDEFGHJKLM" });
    expect(revalidatePath).toHaveBeenCalledWith("/convites");
  });
});
