import type { SupabaseClient } from "@supabase/supabase-js";
import { itensDasConversoes, type ItemLancamento } from "./conversao";
import { mensagemDe } from "./erro";
import type { ClienteShopee, ConversaoShopee } from "./shopee";

export type ResultadoBusca = { conversoes: number; itens: number; erro?: string };

export type BancoBusca = {
  haAfiliados(): Promise<boolean>;
  iniciar(): Promise<number>;
  registrar(itens: ItemLancamento[]): Promise<number>;
  terminar(id: number, r: ResultadoBusca): Promise<void>;
  apagarVencidos(): Promise<number>;
};

const JANELA_DIAS = 90;
const LOTE = 200;

export function bancoSupabase(sb: SupabaseClient): BancoBusca {
  return {
    async haAfiliados() {
      const { count, error } = await sb.from("afiliados").select("id", { count: "exact", head: true });
      if (error) throw error;
      return (count ?? 0) > 0;
    },
    async iniciar() {
      const { data, error } = await sb.from("afiliados_buscas").insert({}).select("id").single();
      if (error) throw error;
      return (data as { id: number }).id;
    },
    async registrar(itens) {
      const { data, error } = await sb.rpc("afiliados_registrar_itens", { p_itens: itens });
      if (error) throw error;
      return Number(data) || 0;
    },
    async terminar(id, r) {
      const { error } = await sb
        .from("afiliados_buscas")
        .update({ fim: new Date().toISOString(), conversoes: r.conversoes, itens: r.itens, erro: r.erro?.slice(0, 500) ?? null })
        .eq("id", id);
      if (error) throw error;
    },
    async apagarVencidos() {
      const { data, error } = await sb.rpc("afiliados_apagar_dados_vencidos");
      if (error) throw error;
      return Number(data) || 0;
    },
  };
}

/** Busca as vendas dos últimos 90 dias, grava em lotes e, no fim, apaga os dados fiscais vencidos. */
export async function sincronizarVendas(d: { banco: BancoBusca; shopee: ClienteShopee | null; agora: Date }): Promise<ResultadoBusca> {
  const { banco, shopee, agora } = d;
  let resultado: ResultadoBusca = { conversoes: 0, itens: 0 };
  if (await banco.haAfiliados()) {
    const id = await banco.iniciar();
    if (!shopee) {
      resultado = { conversoes: 0, itens: 0, erro: "Credenciais da Shopee ausentes." };
    } else {
      try {
        // Todas as páginas antes de gravar: o scrollId da Shopee vence em 30 segundos.
        const conversoes: ConversaoShopee[] = await shopee.conversoes(new Date(agora.getTime() - JANELA_DIAS * 86400000), agora);
        const { itens, ilegiveis } = itensDasConversoes(conversoes);
        for (let i = 0; i < itens.length; i += LOTE) await banco.registrar(itens.slice(i, i + LOTE));
        resultado = { conversoes: conversoes.length, itens: itens.length };
        if (ilegiveis) resultado.erro = ilegiveis === 1 ? "1 venda com comissão ilegível ficou de fora." : `${ilegiveis} vendas com comissão ilegível ficaram de fora.`;
      } catch (e) {
        resultado = { conversoes: 0, itens: 0, erro: mensagemDe(e) };
      }
    }
    await banco.terminar(id, resultado);
  }
  await banco.apagarVencidos();
  return resultado;
}
