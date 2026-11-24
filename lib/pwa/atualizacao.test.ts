import { describe, expect, it, vi } from "vitest";
import { existeAtualizacao } from "./atualizacao";

describe("verificação de atualização", () => {
  it("identifica um deployment novo e evita cache", async () => {
    const buscar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ versao: "nova" }), { status: 200 }));
    expect(await existeAtualizacao("antiga", buscar)).toBe(true);
    expect(buscar).toHaveBeenCalledWith("/api/versao", { cache: "no-store" });
  });
  it("não mostra atualização para a versão atual ou uma resposta inválida", async () => {
    for (const corpo of [{ versao: "atual" }, { versao: "" }, {}, null]) {
      expect(await existeAtualizacao("atual", vi.fn().mockResolvedValue(new Response(JSON.stringify(corpo))))).toBe(false);
    }
  });
  it("ignora falhas de rede e respostas de erro", async () => {
    expect(await existeAtualizacao("atual", vi.fn().mockRejectedValue(new Error("offline")))).toBe(false);
    expect(await existeAtualizacao("atual", vi.fn().mockResolvedValue(new Response("erro", { status: 503 })))).toBe(false);
  });
});
