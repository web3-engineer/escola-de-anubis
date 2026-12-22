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

/** Valor em reais (texto ou número) para centavos exatos; a 3ª casa arredonda para cima a partir de 5. Ilegível → null. */
function lerCentavos(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return null;
  const [, sinal, inteiro, frac = ""] = m;
  const casas = frac.padEnd(3, "0");
  let centavos = Number(inteiro) * 100 + Number(casas.slice(0, 2));
  if (Number(casas[2]) >= 5) centavos += 1;
  return sinal ? -centavos : centavos;
}

/** Como `lerCentavos`, com zero no lugar do ilegível. */
export const paraCentavos = (v: string | number | null | undefined): number => lerCentavos(v) ?? 0;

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

/** Item como veio, antes de juntar repetidos. Comissão null = a Shopee mandou um valor ilegível. */
type ItemLido = Omit<ItemLancamento, "comissao_escola_centavos"> & { comissao_escola_centavos: number | null };

export function itensDaConversao(c: ConversaoShopee): ItemLido[] {
  const utm = lerUtm(c.utmContent);
  if (!utm) return [];
  const total = lerCentavos(c.totalCommission);
  const liquida = lerCentavos(c.netCommission);
  // A comissão do item vem cheia; a Escola recebe a parte líquida (descontada a taxa da Shopee).
  const fator = total === null || liquida === null ? null : total > 0 ? Math.min(1, Math.max(0, liquida / total)) : 1;
  const compra = new Date(c.purchaseTime * 1000).toISOString();
  return c.orders.flatMap((o) =>
    o.items.map((i) => {
      const estado = estadoDoItem(o.orderStatus, i.fraudStatus);
      const comissao = lerCentavos(i.itemTotalCommission);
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
        comissao_escola_centavos: comissao === null || fator === null ? null : Math.max(0, Math.round(comissao * fator)),
        reembolso: paraCentavos(i.refundAmount) > 0,
      };
    }),
  );
}

/**
 * Lançamentos prontos para o banco, um por conversão, pedido e produto. Duas variações do mesmo produto chegam com o
 * mesmo item: sem somar, uma sobrescreveria a outra a cada busca. As barradas ou canceladas saem da soma das que valem.
 * Comissão ilegível deixa o lançamento de fora (gravar zero viraria desconto para o membro).
 */
export function itensDasConversoes(conversoes: ConversaoShopee[]): { itens: ItemLancamento[]; ilegiveis: number } {
  // A mesma conversão pode voltar igual em duas páginas do relatório.
  const unicas = new Map(conversoes.map((c) => [JSON.stringify(c), c]));
  const grupos = new Map<string, ItemLido[]>();
  for (const i of [...unicas.values()].flatMap(itensDaConversao)) {
    const chave = JSON.stringify([i.conversao_id, i.pedido_id, i.item_id]);
    grupos.set(chave, [...(grupos.get(chave) ?? []), i]);
  }
  const itens: ItemLancamento[] = [];
  let ilegiveis = 0;
  for (const grupo of grupos.values()) {
    if (grupo.some((i) => i.comissao_escola_centavos === null)) {
      ilegiveis++;
      continue;
    }
    const validos = grupo.filter((i) => i.estado !== "cancelada");
    const contam = validos.length ? validos : grupo;
    itens.push({
      ...contam[0],
      estado: contam.find((i) => i.estado === "a_confirmar")?.estado ?? contam[0].estado,
      motivo: contam.find((i) => i.motivo === "fraude")?.motivo ?? contam[0].motivo,
      comissao_escola_centavos: contam.reduce((s, i) => s + (i.comissao_escola_centavos ?? 0), 0),
      reembolso: grupo.some((i) => i.reembolso),
    });
  }
  return { itens, ilegiveis };
}
