import { redirect } from "next/navigation";
import { Resultados, type VendaExibida } from "@/components/afiliados/Resultados";
import { VoltarAfiliados } from "@/components/afiliados/Voltar";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { exigirPrograma } from "@/lib/afiliados/estado";

export const metadata = { title: "Meus resultados · Afiliados" };

type Venda = { id: string; compra_em: string | null; criada_em: string; item_nome: string | null; item_id: string; estado: string; comissao_centavos: number; pagamento_id: string | null; link_id: string | null };

export default async function MeusResultados() {
  const { s, afiliado } = await exigirPrograma();
  if (!afiliado) redirect("/afiliados");
  const sb = s.supabase;
  // Filtros por afiliado_id em tudo: o RLS deixa o administrador ver os lançamentos de todos.
  const [cliques, links, vendas, ajustes, pagamentos, produtos] = await Promise.all([
    sb.rpc("meus_cliques"),
    sb.from("afiliados_links").select("id, produto_id").eq("afiliado_id", afiliado.id),
    sb.from("afiliados_vendas").select("id, compra_em, criada_em, item_nome, item_id, estado, comissao_centavos, pagamento_id, link_id").eq("afiliado_id", afiliado.id).order("compra_em", { ascending: false }).limit(300),
    sb.from("afiliados_ajustes").select("id, criado_em, motivo, valor_centavos").eq("afiliado_id", afiliado.id).order("criado_em", { ascending: false }).limit(300),
    sb.from("afiliados_pagamentos").select("id, pago_em, valor_centavos").eq("afiliado_id", afiliado.id).order("pago_em", { ascending: false }),
    sb.from("loja_produtos").select("id, nome, legado_id"),
  ]);
  const porProduto = new Map(((produtos.data ?? []) as { id: string; nome: string; legado_id: string | null }[]).map((p) => [p.id, p]));
  const produtoDoLink = new Map(((links.data ?? []) as { id: string; produto_id: string | null }[]).map((l) => [l.id, l.produto_id]));
  const nomeDe = (produtoId: string | null | undefined) => (produtoId && porProduto.get(produtoId)?.nome) || "Produto que saiu das Recomendações";

  const somaCliques = new Map<string, number>();
  for (const c of (cliques.data ?? []) as { produto_id: string | null; cliques: number }[]) {
    if (Number(c.cliques) === 0) continue;
    const nome = nomeDe(c.produto_id);
    somaCliques.set(nome, (somaCliques.get(nome) ?? 0) + Number(c.cliques));
  }

  const listaVendas: VendaExibida[] = ((vendas.data ?? []) as Venda[]).map((v) => {
    const produtoId = v.link_id ? produtoDoLink.get(v.link_id) : null;
    const produto = produtoId ? porProduto.get(produtoId) : undefined;
    return {
      id: v.id,
      compraEm: v.compra_em ?? v.criada_em,
      item: v.item_nome || "Item da Shopee",
      produtoDoLink: produtoId ? nomeDe(produtoId) : null,
      itemDoLink: Boolean(produto?.legado_id && produto.legado_id === v.item_id),
      valor: Number(v.comissao_centavos),
      estado: v.estado,
      pagamentoId: v.pagamento_id,
    };
  });

  return (
    <div className="space-y-8">
      <VoltarAfiliados />
      <TopoPagina titulo="Meus resultados" subtitulo="Cliques, vendas e comissões dos seus links." />
      <Resultados
        saldo={{ liberado: afiliado.liberado, aConfirmar: afiliado.aConfirmar }}
        cliques={[...somaCliques].map(([produto, n]) => ({ produto, cliques: n })).sort((a, b) => b.cliques - a.cliques)}
        vendas={listaVendas}
        ajustes={((ajustes.data ?? []) as { id: string; criado_em: string; motivo: string; valor_centavos: number }[]).map((a) => ({ id: a.id, criadoEm: a.criado_em, motivo: a.motivo, valor: Number(a.valor_centavos) }))}
        pagamentos={((pagamentos.data ?? []) as { id: string; pago_em: string; valor_centavos: number }[]).map((p) => ({ id: p.id, pagoEm: p.pago_em, valor: Number(p.valor_centavos) }))}
      />
      <p className="border-t border-bronze/20 pt-5 text-sm leading-relaxed text-cinza">
        As vendas são consultadas na Shopee uma vez por dia. A comissão fica a confirmar até o pedido ser concluído.
      </p>
    </div>
  );
}
