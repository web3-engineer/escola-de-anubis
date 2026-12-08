"use server";

import { headers } from "next/headers";
import { origemDe } from "@/lib/origem";
import { exigirMembro } from "@/lib/sessao";
import { lerEstadoPrograma, lerMeuAfiliado, podeGerarLinks } from "./estado";
import { criarClienteShopee, credenciaisShopee } from "./shopee";
import { resolverUrlProduto } from "./urlProduto";

const FALHA = "Não foi possível gerar o link agora. Tente de novo em instantes.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O link público do afiliado para um produto: /a/<codigo>/<ref>. Na primeira vez, gera o link curto na Shopee. */
export async function gerarLinkAfiliado(produtoId: string): Promise<{ url: string } | { erro: string }> {
  if (typeof produtoId !== "string" || !UUID.test(produtoId)) return { erro: FALHA };
  const s = await exigirMembro();
  const [estado, afiliado] = await Promise.all([lerEstadoPrograma(s.supabase), lerMeuAfiliado(s.supabase)]);
  if (!podeGerarLinks(estado, afiliado, s.perfil.suspenso)) return { erro: "Seu cadastro não pode gerar links agora." };
  const cred = credenciaisShopee();
  if (!cred) return { erro: FALHA };
  try {
    const { data, error } = await s.supabase.rpc("afiliado_link", { p_produto: produtoId });
    if (error) throw error;
    const link = ((data ?? []) as { codigo: string; ref: string; link_curto: string | null }[])[0];
    if (!link) throw new Error("afiliado_link sem linha");
    if (!link.link_curto) {
      const { data: produto, error: erroProduto } = await s.supabase.from("loja_produtos").select("link").eq("id", produtoId).single<{ link: string }>();
      if (erroProduto || !produto) throw erroProduto ?? new Error("produto sumiu");
      const origem = (await resolverUrlProduto(produto.link)) ?? produto.link;
      const curto = await criarClienteShopee(cred).gerarLinkCurto(origem, [link.codigo, link.ref]);
      const salvo = await s.supabase.rpc("afiliado_link_salvar", { p_ref: link.ref, p_link_curto: curto });
      if (salvo.error) throw salvo.error;
    }
    return { url: `${origemDe(await headers())}/a/${link.codigo}/${link.ref}` };
  } catch (e) {
    console.error("Falha ao gerar link de afiliado:", e instanceof Error ? e.message : String(e));
    return { erro: FALHA };
  }
}
