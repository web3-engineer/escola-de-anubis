import "server-only";
import { cache } from "react";
import { botaoPadrao } from "@/lib/loja/produto";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { CODIGO_AFILIADO } from "./conversao";

/** O link do membro só quando a compra agora creditaria; senão, o link normal da Escola. */
export function destinoDoLink(d: { produtoLink: string; linkCurto: string | null; creditavel: boolean }): string {
  return d.creditavel && d.linkCurto ? d.linkCurto : d.produtoLink;
}

export type LinkPublico = {
  linkId: string;
  produto: { nome: string; descricao: string; imagem: string | null; botao: string } | null;
  destino: string | null;
};

/** Lê pelo cliente de serviço (o visitante não tem sessão). Página e metadados compartilham a mesma leitura. */
export const carregarLinkPublico = cache(async (codigo: string, ref: string): Promise<LinkPublico | null> => {
  if (!CODIGO_AFILIADO.test(codigo) || !CODIGO_AFILIADO.test(ref)) return null;
  const sb = criarClienteAdmin();
  const { data: link } = await sb.from("afiliados_links").select("id, afiliado_id, produto_id, link_curto").eq("ref", ref).maybeSingle<{ id: string; afiliado_id: string; produto_id: string | null; link_curto: string | null }>();
  if (!link) return null;
  const { data: afiliado } = await sb.from("afiliados").select("codigo").eq("id", link.afiliado_id).maybeSingle<{ codigo: string }>();
  if (!afiliado || afiliado.codigo !== codigo) return null;
  if (!link.produto_id) return { linkId: link.id, produto: null, destino: null };
  const { data: p } = await sb
    .from("loja_produtos")
    .select("nome, descricao, link, botao, imagens, publicado")
    .eq("id", link.produto_id)
    .is("vendedor", null)
    .maybeSingle<{ nome: string; descricao: string; link: string; botao: string | null; imagens: string[]; publicado: boolean }>();
  if (!p || !p.publicado) return { linkId: link.id, produto: null, destino: null };
  const { data: creditavel } = await sb.rpc("afiliado_creditavel", { p_afiliado: link.afiliado_id, p_em: new Date().toISOString() });
  return {
    linkId: link.id,
    produto: { nome: p.nome, descricao: p.descricao, imagem: p.imagens[0] ?? null, botao: p.botao ?? botaoPadrao(p.link) },
    destino: destinoDoLink({ produtoLink: p.link, linkCurto: link.link_curto, creditavel: creditavel === true }),
  };
});
