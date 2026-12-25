import type { SupabaseClient } from "@supabase/supabase-js";
import { mensagemDe } from "./erro";
import type { ClienteShopee } from "./shopee";
import { resolverUrlProduto } from "./urlProduto";

export type LinkPendente = { codigo: string; ref: string; produtoLink: string };

export type BancoLinks = {
  pendentes(): Promise<LinkPendente[]>;
  /** Falso quando o produto trocou de link enquanto o curto era gerado. */
  salvar(ref: string, curto: string, produtoLink: string): Promise<boolean>;
};

type Partes = { banco: BancoLinks; shopee: Pick<ClienteShopee, "gerarLinkCurto">; resolver?: (link: string) => Promise<string | null> };

/** Precisa do cliente de serviço: o membro não grava link curto. */
export function bancoLinks(sb: SupabaseClient): BancoLinks {
  return {
    async pendentes() {
      const { data, error } = await sb.rpc("afiliados_links_pendentes");
      if (error) throw error;
      return ((data ?? []) as { codigo: string; ref: string; produto_link: string }[]).map((l) => ({ codigo: l.codigo, ref: l.ref, produtoLink: l.produto_link }));
    },
    async salvar(ref, curto, produtoLink) {
      const { data, error } = await sb.rpc("afiliado_link_salvar", { p_ref: ref, p_link_curto: curto, p_produto_link: produtoLink });
      if (error) throw error;
      return data === true;
    },
  };
}

/**
 * Gera na Shopee o link curto do afiliado e grava. Exige o endereço do produto: mandar o link curto da Escola
 * no lugar dele poderia creditar a venda à Escola sem o código do membro.
 */
export async function gerarESalvarLink({ banco, shopee, resolver = resolverUrlProduto }: Partes, l: LinkPendente): Promise<void> {
  const origem = await resolver(l.produtoLink);
  if (!origem) throw new Error(`O link do produto não leva a um produto da Shopee: ${l.produtoLink}`);
  const curto = await shopee.gerarLinkCurto(origem, [l.codigo, l.ref]);
  if (!(await banco.salvar(l.ref, curto, l.produtoLink))) throw new Error("O link do produto mudou durante a geração.");
}

/** Refaz os links que ficaram sem o endereço curto (produto trocado na Loja ou falha na hora de gerar). */
export async function gerarLinksPendentes(p: Partes): Promise<{ gerados: number; falhas: string[] }> {
  let gerados = 0;
  const falhas: string[] = [];
  for (const l of await p.banco.pendentes()) {
    try {
      await gerarESalvarLink(p, l);
      gerados++;
    } catch (e) {
      falhas.push(mensagemDe(e));
    }
  }
  return { gerados, falhas };
}
