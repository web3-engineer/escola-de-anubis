import { handleSchedule } from "@vercel/schedules";
import { createClient } from "@supabase/supabase-js";
import { criarClienteShopee, credenciaisShopee } from "../lib/afiliados/shopee.ts";
import { bancoSupabase, sincronizarVendas } from "../lib/afiliados/sincronizar.ts";

export const POST = handleSchedule(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Banco não configurado");
  const sb = createClient(url, chave, { auth: { persistSession: false } });
  const cred = credenciaisShopee();
  const resultado = await sincronizarVendas({
    banco: bancoSupabase(sb),
    shopee: cred ? criarClienteShopee(cred) : null,
    agora: new Date(),
  });
  if (resultado.erro) console.error("Busca de vendas dos afiliados com erro:", resultado.erro);
  else console.info("Busca de vendas dos afiliados concluída", resultado);
});
