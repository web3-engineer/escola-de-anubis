import { describe, expect, it } from "vitest";
import pagina1 from "./__exemplos__/conversoes-pagina1.json";
import pagina2 from "./__exemplos__/conversoes-pagina2.json";
import { estadoDoItem, itensDaConversao, itensDasConversoes, lerUtm, paraCentavos } from "./conversao";
import type { ConversaoShopee } from "./shopee";

const conv = (j: typeof pagina1, i: number): ConversaoShopee => {
  const n = j.data.conversionReport.nodes[i];
  return {
    ...n,
    conversionId: String(n.conversionId),
    orders: n.orders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it, itemId: String(it.itemId) })) })),
  };
};

describe("lerUtm", () => {
  it("separa código e ref", () => {
    expect(lerUtm("ABCDEFGH-JKLMNPQR")).toEqual({ codigo: "ABCDEFGH", ref: "JKLMNPQR" });
    expect(lerUtm("ABCDEFGH-JKLMNPQR---")).toEqual({ codigo: "ABCDEFGH", ref: "JKLMNPQR" });
  });
  it("ignora o que não é nosso", () => {
    expect(lerUtm("abcdefgh-jklmnpqr")).toBeNull();
    expect(lerUtm("")).toBeNull();
    expect(lerUtm(null)).toBeNull();
    expect(lerUtm("ABCDEFGH")).toBeNull();
    expect(lerUtm("ABCDEFGI-JKLMNPQR")).toBeNull();
  });
});

describe("paraCentavos", () => {
  it("converte valores exatos", () => {
    expect(paraCentavos("12.34")).toBe(1234);
    expect(paraCentavos("12.3")).toBe(1230);
    expect(paraCentavos("0.005")).toBe(1);
    expect(paraCentavos("0.004")).toBe(0);
    expect(paraCentavos(7)).toBe(700);
    expect(paraCentavos(12.34)).toBe(1234);
  });
  it("vazio ou inválido é zero", () => {
    expect(paraCentavos("")).toBe(0);
    expect(paraCentavos(null)).toBe(0);
    expect(paraCentavos(undefined)).toBe(0);
    expect(paraCentavos("abc")).toBe(0);
  });
});

describe("estadoDoItem", () => {
  it("traduz o estado da Shopee", () => {
    expect(estadoDoItem("COMPLETED", "UNVERIFIED")).toBe("liberada");
    expect(estadoDoItem("COMPLETED", "FRAUD")).toBe("cancelada");
    expect(estadoDoItem("PENDING", "UNVERIFIED")).toBe("a_confirmar");
    expect(estadoDoItem("UNPAID", "UNVERIFIED")).toBe("a_confirmar");
    expect(estadoDoItem("CANCELLED", "UNVERIFIED")).toBe("cancelada");
  });
});

describe("itensDaConversao", () => {
  it("gera um item por produto, com a parte líquida da Escola", () => {
    const itens = itensDaConversao(conv(pagina1, 0));
    expect(itens).toHaveLength(3);
    expect(itens[0]).toEqual({
      conversao_id: "8812345678901",
      pedido_id: "251206ABCDEF12",
      item_id: "22334455667",
      item_nome: "Incenso Nirvana",
      compra_em: new Date(1764979200 * 1000).toISOString(),
      codigo: "ABCDEFGH",
      ref: "JKLMNPQR",
      estado: "liberada",
      motivo: null,
      comissao_escola_centavos: 450,
      reembolso: false,
    });
    expect(itens[1]).toMatchObject({ estado: "cancelada", motivo: "fraude", comissao_escola_centavos: 270 });
    expect(itens[2]).toMatchObject({ estado: "a_confirmar", reembolso: true, comissao_escola_centavos: 180 });
  });
  it("conversão sem utm não gera nada", () => {
    expect(itensDaConversao(conv(pagina1, 1))).toEqual([]);
  });
  it("comissão total zero usa o valor do item e o motivo do cancelamento", () => {
    expect(itensDaConversao(conv(pagina2 as typeof pagina1, 0))[0]).toMatchObject({
      estado: "cancelada",
      motivo: "cancelado",
      comissao_escola_centavos: 1,
    });
  });
});

describe("itensDasConversoes", () => {
  type Item = ConversaoShopee["orders"][number]["items"][number];
  const item = (extra: Partial<Item> = {}): Item => ({ itemId: "I1", itemName: "Vela", itemTotalCommission: "10.00", refundAmount: "0", fraudStatus: "UNVERIFIED", ...extra });
  const conversa = (items: Item[], extra: Partial<ConversaoShopee> = {}): ConversaoShopee => ({
    conversionId: "C1", purchaseTime: 1765000000, utmContent: "ABCDEFGH-JKLMNPQR", totalCommission: "14.00", netCommission: "14.00",
    orders: [{ orderId: "P1", orderStatus: "COMPLETED", items }], ...extra,
  });

  it("duas variações do mesmo produto no pedido viram um lançamento com a soma", () => {
    const { itens, ilegiveis } = itensDasConversoes([conversa([item(), item({ itemTotalCommission: "4.00" })])]);
    expect(ilegiveis).toBe(0);
    expect(itens).toHaveLength(1);
    expect(itens[0]).toMatchObject({ item_id: "I1", estado: "liberada", comissao_escola_centavos: 1400 });
  });
  it("a variação barrada sai da soma, e tudo barrado vira cancelada", () => {
    const parte = itensDasConversoes([conversa([item(), item({ itemTotalCommission: "4.00", fraudStatus: "FRAUD" })])]).itens;
    expect(parte).toHaveLength(1);
    expect(parte[0]).toMatchObject({ estado: "liberada", motivo: null, comissao_escola_centavos: 1000 });
    const tudo = itensDasConversoes([conversa([item({ fraudStatus: "FRAUD" }), item({ itemTotalCommission: "4.00", fraudStatus: "FRAUD" })])]).itens;
    expect(tudo[0]).toMatchObject({ estado: "cancelada", motivo: "fraude", comissao_escola_centavos: 1400 });
  });
  it("a mesma conversão repetida entre páginas conta uma vez; dividida entre páginas, soma", () => {
    expect(itensDasConversoes([conversa([item()]), conversa([item()])]).itens).toMatchObject([{ comissao_escola_centavos: 1000 }]);
    expect(itensDasConversoes([conversa([item()]), conversa([item({ itemTotalCommission: "4.00" })])]).itens).toMatchObject([{ comissao_escola_centavos: 1400 }]);
  });
  it("comissão ilegível não vira zero: o lançamento fica de fora e é contado", () => {
    expect(itensDasConversoes([conversa([item({ itemTotalCommission: "" })])])).toEqual({ itens: [], ilegiveis: 1 });
    expect(itensDasConversoes([conversa([item(), item({ itemTotalCommission: "1,5" })])])).toEqual({ itens: [], ilegiveis: 1 });
    expect(itensDasConversoes([conversa([item()], { netCommission: "" })])).toEqual({ itens: [], ilegiveis: 1 });
  });
});
