import { describe, expect, it, vi } from "vitest";
import { gerarESalvarLink, gerarLinksPendentes, type BancoLinks } from "./linkCurto";

const link = { codigo: "ABCDEFGH", ref: "JKLMNPQR", produtoLink: "https://s.shopee.com.br/abc" };

function partes(salvou = true) {
  const banco: BancoLinks = { pendentes: vi.fn(async () => [link, { ...link, ref: "JKLMNPQS" }]), salvar: vi.fn(async () => salvou) };
  const shopee = { gerarLinkCurto: vi.fn(async (_origem: string, ids: string[]) => `https://s.shopee.com.br/${ids[1]}`) };
  const resolver = vi.fn(async (): Promise<string | null> => "https://shopee.com.br/product/1/2");
  return { banco, shopee, resolver };
}

describe("gerarESalvarLink", () => {
  it("gera com o endereço do produto e grava junto do link que estava na Loja", async () => {
    const p = partes();
    await gerarESalvarLink(p, link);
    expect(p.shopee.gerarLinkCurto).toHaveBeenCalledWith("https://shopee.com.br/product/1/2", ["ABCDEFGH", "JKLMNPQR"]);
    expect(p.banco.salvar).toHaveBeenCalledWith("JKLMNPQR", "https://s.shopee.com.br/JKLMNPQR", link.produtoLink);
  });
  it("sem o endereço do produto não usa o link da Escola: falha", async () => {
    const p = partes();
    p.resolver.mockResolvedValue(null);
    await expect(gerarESalvarLink(p, link)).rejects.toThrow("não leva a um produto");
    expect(p.shopee.gerarLinkCurto).not.toHaveBeenCalled();
  });
  it("produto trocado no meio do caminho falha", async () => {
    await expect(gerarESalvarLink(partes(false), link)).rejects.toThrow("mudou");
  });
});

describe("gerarLinksPendentes", () => {
  it("uma falha não impede os outros", async () => {
    const p = partes();
    p.shopee.gerarLinkCurto.mockRejectedValueOnce(new Error("limite"));
    expect(await gerarLinksPendentes(p)).toEqual({ gerados: 1, falhas: ["limite"] });
    expect(p.banco.salvar).toHaveBeenCalledTimes(1);
  });
});
