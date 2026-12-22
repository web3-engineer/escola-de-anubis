import { criarClienteShopee, credenciaisShopee } from "../lib/afiliados/shopee.ts";
import { bancoSupabase, sincronizarVendas } from "../lib/afiliados/sincronizar.ts";
import { criarClienteAdmin } from "../lib/supabase/admin.ts";

/**
 * Vendas dos afiliados, uma vez por dia (o agendador a embrulha em `umaVezPorDia`). Repetir é seguro: cada busca relê
 * os últimos 90 dias e o banco reconhece a venda já gravada. Um erro da Shopee fica registrado na busca, para o admin ver.
 */
export async function vendasAfiliados(agora: Date) {
  const cred = credenciaisShopee();
  const resultado = await sincronizarVendas({ banco: bancoSupabase(criarClienteAdmin()), shopee: cred ? criarClienteShopee(cred) : null, agora });
  if (resultado.erro) console.error("Busca de vendas dos afiliados com erro:", resultado.erro);
  else console.info("Busca de vendas dos afiliados concluída", resultado);
}
