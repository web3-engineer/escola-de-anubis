import type { ConversaoShopee } from "./shopee";

export const CODIGO_AFILIADO = /^[A-HJ-NP-Z2-9]{8}$/;

/** O utmContent chega com os subIds unidos por hífen: "<codigo>-<ref>---". */
export function lerUtm(utm: string | null): { codigo: string; ref: string } | null {
  if (!utm) return null;
  const partes = utm.split("-").filter(Boolean);
  const [codigo, ref] = partes;
  if (!codigo || !ref || !CODIGO_AFILIADO.test(codigo) || !CODIGO_AFILIADO.test(ref)) return null;
  return { codigo, ref };
}

/** Valor em reais (texto ou número) para centavos exatos; a 3ª casa arredonda para cima a partir de 5. */
export function paraCentavos(v: string | number | null | undefined): number {
  if (v === null || v === undefined) return 0;
  const s = String(v).trim();
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return 0;
  const [, sinal, inteiro, frac = ""] = m;
  const casas = frac.padEnd(3, "0");
  let centavos = Number(inteiro) * 100 + Number(casas.slice(0, 2));
  if (Number(casas[2]) >= 5) centavos += 1;
  return sinal ? -centavos : centavos;
}

export type EstadoVenda = "a_confirmar" | "liberada" | "cancelada";

export function estadoDoItem(orderStatus: string, fraudStatus: string): EstadoVenda {
  if (fraudStatus === "FRAUD" || orderStatus === "CANCELLED") return "cancelada";
  if (orderStatus === "COMPLETED") return "liberada";
  return "a_confirmar";
}

export type ItemLancamento = {
  conversao_id: string;
  pedido_id: string;
  item_id: string;
  item_nome: string;
  compra_em: string;
  codigo: string;
  ref: string;
  estado: EstadoVenda;
  motivo: "fraude" | "cancelado" | null;
  comissao_escola_centavos: number;
  reembolso: boolean;
};

export function itensDaConversao(c: ConversaoShopee): ItemLancamento[] {
  const utm = lerUtm(c.utmContent);
  if (!utm) return [];
  const total = paraCentavos(c.totalCommission);
  const liquida = paraCentavos(c.netCommission);
  // A comissão do item vem cheia; a Escola recebe a parte líquida (descontada a taxa da Shopee).
  const fator = total > 0 ? Math.min(1, Math.max(0, liquida / total)) : 1;
  const compra = new Date(c.purchaseTime * 1000).toISOString();
  return c.orders.flatMap((o) =>
    o.items.map((i) => {
      const estado = estadoDoItem(o.orderStatus, i.fraudStatus);
      return {
        conversao_id: c.conversionId,
        pedido_id: o.orderId,
        item_id: i.itemId,
        item_nome: i.itemName,
        compra_em: compra,
        codigo: utm.codigo,
        ref: utm.ref,
        estado,
        motivo: i.fraudStatus === "FRAUD" ? "fraude" : o.orderStatus === "CANCELLED" ? "cancelado" : null,
        comissao_escola_centavos: Math.max(0, Math.round(paraCentavos(i.itemTotalCommission) * fator)),
        reembolso: paraCentavos(i.refundAmount) > 0,
      };
    }),
  );
}
