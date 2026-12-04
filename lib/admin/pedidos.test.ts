import { beforeEach, describe, expect, it, vi } from "vitest";

const exigirAdmin = vi.fn();
const revalidatePath = vi.fn();
vi.mock("@/lib/sessao", () => ({ exigirAdmin: () => exigirAdmin() }));
vi.mock("next/cache", () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { resolverPedido } from "./pedidos";

const ID = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";

function sessao() {
  const is = vi.fn().mockResolvedValue({ error: null });
  const eq = vi.fn(() => ({ is }));
  const update = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ update }));
  exigirAdmin.mockResolvedValue({ supabase: { from }, user: { id: "admin-1" } });
  return { from, update, eq, is };
}

describe("resolverPedido", () => {
  beforeEach(() => vi.clearAllMocks());

  it("exige admin antes de tocar no banco", async () => {
    exigirAdmin.mockRejectedValue(new Error("redirect"));
    await expect(resolverPedido(ID)).rejects.toThrow("redirect");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("marca como resolvido e apaga contato e mensagem", async () => {
    const m = sessao();
    await resolverPedido(ID);
    expect(m.from).toHaveBeenCalledWith("recuperacao_pedidos");
    const dados = (m.update.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(dados).toMatchObject({ resolvido_por: "admin-1", contato: null, mensagem: null });
    expect(typeof dados.resolvido_em).toBe("string");
    expect(m.eq).toHaveBeenCalledWith("id", ID);
    expect(m.is).toHaveBeenCalledWith("resolvido_em", null);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/membros");
  });

  it("ignora id inválido", async () => {
    const m = sessao();
    await resolverPedido("nao-e-uuid");
    expect(m.from).not.toHaveBeenCalled();
  });
});
