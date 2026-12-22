import { describe, expect, it } from "vitest";
import type { ItemLancamento } from "./conversao";
import type { ClienteShopee, ConversaoShopee } from "./shopee";
import { ErroShopee } from "./shopee";
import { sincronizarVendas, type BancoBusca } from "./sincronizar";

function bancoFalso(haAfiliados = true) {
  const registros: ItemLancamento[][] = [];
  const terminos: { id: number; r: { conversoes: number; itens: number; erro?: string } }[] = [];
  let iniciou = 0;
  let apagou = 0;
  const banco: BancoBusca = {
    haAfiliados: async () => haAfiliados,
    iniciar: async () => {
      iniciou++;
      return 7;
    },
    registrar: async (itens) => {
      registros.push(itens);
      return itens.length;
    },
    terminar: async (id, r) => {
      terminos.push({ id, r });
    },
    apagarVencidos: async () => {
      apagou++;
      return 0;
    },
  };
  return { banco, registros, terminos, iniciou: () => iniciou, apagou: () => apagou };
}

const conversao = (n: number, utm: string | null = "ABCDEFGH-JKLMNPQR"): ConversaoShopee => ({
  conversionId: String(n),
  purchaseTime: 1765000000,
  utmContent: utm,
  totalCommission: "1.00",
  netCommission: "1.00",
  orders: [{ orderId: `P${n}`, orderStatus: "PENDING", items: [{ itemId: `I${n}`, itemName: "x", itemTotalCommission: "1.00", refundAmount: "0", fraudStatus: "UNVERIFIED" }] }],
});

function shopeeFalsa(lista: ConversaoShopee[] | Error) {
  const pedidos: { inicio: Date; fim: Date }[] = [];
  const cliente: ClienteShopee = {
    gerarLinkCurto: async () => "https://s.shopee.com.br/x",
    conversoes: async (inicio, fim) => {
      pedidos.push({ inicio, fim });
      if (lista instanceof Error) throw lista;
      return lista;
    },
  };
  return { cliente, pedidos };
}

const agora = new Date("2026-12-08T07:00:00Z");

describe("sincronizarVendas", () => {
  it("sem afiliados só apaga os dados vencidos", async () => {
    const b = bancoFalso(false);
    await sincronizarVendas({ banco: b.banco, shopee: shopeeFalsa([]).cliente, agora });
    expect(b.iniciou()).toBe(0);
    expect(b.apagou()).toBe(1);
  });

  it("sem credenciais registra o erro", async () => {
    const b = bancoFalso();
    const r = await sincronizarVendas({ banco: b.banco, shopee: null, agora });
    expect(b.terminos).toEqual([{ id: 7, r: { conversoes: 0, itens: 0, erro: "Credenciais da Shopee ausentes." } }]);
    expect(r.erro).toBe("Credenciais da Shopee ausentes.");
    expect(b.apagou()).toBe(1);
  });

  it("busca os últimos 90 dias e grava em lotes de 200", async () => {
    const b = bancoFalso();
    const s = shopeeFalsa([...Array.from({ length: 450 }, (_, i) => conversao(i)), conversao(999, null)]);
    const r = await sincronizarVendas({ banco: b.banco, shopee: s.cliente, agora });
    expect(s.pedidos[0].fim).toEqual(agora);
    expect(s.pedidos[0].inicio).toEqual(new Date(agora.getTime() - 90 * 86400000));
    expect(b.registros.map((l) => l.length)).toEqual([200, 200, 50]);
    expect(b.registros.flat().some((i) => i.conversao_id === "999")).toBe(false);
    expect(b.terminos).toEqual([{ id: 7, r: { conversoes: 451, itens: 450 } }]);
    expect(r).toEqual({ conversoes: 451, itens: 450 });
  });

  it("erro da Shopee fica registrado e a limpeza segue", async () => {
    const b = bancoFalso();
    const r = await sincronizarVendas({ banco: b.banco, shopee: shopeeFalsa(new ErroShopee("limite")).cliente, agora });
    expect(b.registros).toHaveLength(0);
    expect(b.terminos).toEqual([{ id: 7, r: { conversoes: 0, itens: 0, erro: "limite" } }]);
    expect(r.erro).toBe("limite");
    expect(b.apagou()).toBe(1);
  });

  it("comissão ilegível aparece no erro da busca, sem segurar as outras vendas", async () => {
    const b = bancoFalso();
    const ruim = conversao(2);
    ruim.orders[0].items[0].itemTotalCommission = "";
    const r = await sincronizarVendas({ banco: b.banco, shopee: shopeeFalsa([conversao(1), ruim]).cliente, agora });
    expect(b.registros.flat().map((i) => i.conversao_id)).toEqual(["1"]);
    expect(r).toEqual({ conversoes: 2, itens: 1, erro: "1 venda com comissão ilegível ficou de fora." });
  });

  it("erro do banco (objeto simples) aparece com a mensagem", async () => {
    const b = bancoFalso();
    b.banco.registrar = async () => { throw { message: "tabela travada", code: "55P03" }; };
    const r = await sincronizarVendas({ banco: b.banco, shopee: shopeeFalsa([conversao(1)]).cliente, agora });
    expect(r.erro).toBe("tabela travada");
  });
});
