"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { mensagemDe } from "./erro";
import { reaisParaCentavos } from "./formato";
import { criarClienteShopee, credenciaisShopee, ErroShopee } from "./shopee";
import { resolverUrlProduto } from "./urlProduto";
import type { EstadoForm } from "./validar";

const FALHA = "Não foi possível concluir agora. Tente de novo em instantes.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Teto do mínimo para pagar, igual ao do banco (R$ 100.000,00). */
const MINIMO_MAXIMO = 10_000_000;

function revalidar() {
  revalidatePath("/admin/afiliados");
  revalidatePath("/admin/afiliados/pagamentos");
  revalidatePath("/afiliados", "layout");
}

/** Porcentagem da comissão e mínimo para pagar. Valem para vendas registradas daqui em diante. */
export async function salvarConfigAfiliados(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await exigirAdmin();
  const pctTexto = String(form.get("porcentagem") ?? "").trim();
  const pct = /^\d{1,3}$/.test(pctTexto) ? Number(pctTexto) : NaN;
  if (!(pct >= 1 && pct <= 100)) return { erro: "Porcentagem entre 1 e 100." };
  const minimo = reaisParaCentavos(String(form.get("minimo") ?? ""));
  if (minimo === null || minimo > MINIMO_MAXIMO) return { erro: "Mínimo inválido." };
  const { error } = await s.supabase.rpc("afiliados_config_salvar", { p_porcentagem: pct, p_minimo_centavos: minimo });
  if (error) {
    console.error("Falha ao salvar config de afiliados:", error.message);
    return { erro: FALHA };
  }
  revalidar();
  return { ok: "Configurações salvas. Valem para vendas novas." };
}

/** Gera um link curto de teste na Shopee com o primeiro produto publicado; se der certo, registra a conexão. */
export async function testarConexao(): Promise<{ ok: string } | { erro: string }> {
  const s = await exigirAdmin();
  const cred = credenciaisShopee();
  if (!cred) return { erro: "As credenciais da Shopee não estão no servidor." };
  const { data: produto, error } = await s.supabase
    .from("loja_produtos")
    .select("nome, link")
    .eq("publicado", true)
    .is("vendedor", null)
    .like("link", "https://%shopee.com.br/%")
    .order("ordem")
    .limit(1)
    .maybeSingle<{ nome: string; link: string }>();
  if (error) {
    console.error("Falha ao ler produto para o teste:", error.message);
    return { erro: FALHA };
  }
  if (!produto) return { erro: "Publique ao menos um produto da Shopee em Recomendações para testar." };
  try {
    const origem = await resolverUrlProduto(produto.link);
    if (!origem) return { erro: `O link do produto “${produto.nome}” não abriu uma página de produto na Shopee. Confira o link dele em Recomendações e tente de novo.` };
    await criarClienteShopee(cred).gerarLinkCurto(origem, ["ESCOLATESTE"]);
  } catch (e) {
    if (e instanceof ErroShopee) return { erro: `A Shopee recusou: ${e.message}` };
    console.error("Falha no teste da Shopee:", mensagemDe(e));
    return { erro: "A Shopee não respondeu. Tente de novo em instantes." };
  }
  const { error: erroRegistro } = await criarClienteAdmin().rpc("afiliados_registrar_conexao");
  if (erroRegistro) {
    console.error("Falha ao registrar a conexão:", erroRegistro.message);
    return { erro: FALHA };
  }
  revalidar();
  return { ok: "Conexão funcionando: a Shopee gerou um link de teste." };
}

/** Abre ou fecha o programa para novos cadastros e links. */
export async function alternarPrograma(abrir: boolean): Promise<{ erro?: string }> {
  const s = await exigirAdmin();
  if (abrir && !credenciaisShopee()) return { erro: "As credenciais da Shopee não estão no servidor." };
  const { error } = await s.supabase.rpc("afiliados_abrir", { p_abrir: abrir === true });
  if (error) {
    if (error.message.includes("afiliados_sem_conexao")) return { erro: "Teste a conexão antes de abrir o programa." };
    console.error("Falha ao alternar o programa:", error.message);
    return { erro: FALHA };
  }
  revalidar();
  return {};
}

/**
 * Registra um pagamento feito pelo banco. O valor precisa ser o saldo exato mostrado na lista; se o saldo mudou depois
 * do Pix, `jaEnviado` registra o valor que saiu e deixa a diferença para o próximo saldo. `pagamentos` é a contagem da lista.
 */
export async function marcarComoPago(afiliadoId: string, valorCentavos: number, pagamentos: number, jaEnviado = false): Promise<{ erro?: string; mudou?: true }> {
  const s = await exigirAdmin();
  if (typeof afiliadoId !== "string" || !UUID.test(afiliadoId) || !Number.isSafeInteger(valorCentavos) || valorCentavos <= 0 || !Number.isSafeInteger(pagamentos) || pagamentos < 0) {
    return { erro: FALHA };
  }
  const { error } = await s.supabase.rpc("afiliados_marcar_pago", { p_afiliado: afiliadoId, p_valor: valorCentavos, p_pagamentos: pagamentos, p_ja_enviado: jaEnviado === true });
  if (error) {
    if (error.message.includes("afiliados_valor_mudou")) {
      return { erro: "O saldo mudou desde que a lista foi aberta. Nada foi registrado.", mudou: true };
    }
    if (error.message.includes("afiliados_ja_registrado")) {
      return { erro: "Já existe um pagamento registrado depois que esta lista foi aberta. Recarregue a página." };
    }
    console.error("Falha ao marcar pagamento:", error.message);
    return { erro: FALHA };
  }
  revalidar();
  return {};
}
