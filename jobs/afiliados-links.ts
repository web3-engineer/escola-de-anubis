import { bancoLinks, gerarLinksPendentes } from "../lib/afiliados/linkCurto.ts";
import { criarClienteShopee, credenciaisShopee } from "../lib/afiliados/shopee.ts";
import { criarClienteAdmin } from "../lib/supabase/admin.ts";

/** A cada rodada: refaz os links de afiliado sem endereço curto. Até lá, a página do link leva ao link normal da Escola. */
export async function linksAfiliados() {
  const cred = credenciaisShopee();
  if (!cred) return;
  const { gerados, falhas } = await gerarLinksPendentes({ banco: bancoLinks(criarClienteAdmin()), shopee: criarClienteShopee(cred) });
  if (gerados) console.info("Links de afiliados refeitos:", gerados);
  if (falhas.length) console.error("Links de afiliados com falha:", falhas.length, [...new Set(falhas)].slice(0, 5));
}
