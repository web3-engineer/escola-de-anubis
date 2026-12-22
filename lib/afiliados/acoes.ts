"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirMembro } from "@/lib/sessao";
import { lerEstadoPrograma } from "./estado";
import { VERSAO_TERMOS } from "./termos";
import { camposDe, validarDadosFiscais, type EstadoForm } from "./validar";

const FECHADO = "O Programa de Afiliados não está recebendo cadastros agora.";

function erroDoBanco(mensagem: string | undefined, padrao: string): string {
  if (mensagem?.includes("afiliados_fechado")) return FECHADO;
  if (mensagem?.includes("afiliado_nao_autorizado")) return "Sua conta não pode entrar no programa agora.";
  if (mensagem?.includes("afiliado_cpf_em_uso")) return "Este CPF já está cadastrado em outra conta.";
  if (mensagem?.includes("afiliado_dados_invalidos")) return "Confira os dados: algum campo não está no formato esperado.";
  return padrao;
}

/** Cadastro (ou volta) ao programa: Termos aceitos, guarda dos dados autorizada e dados fiscais válidos. */
export async function entrarNoPrograma(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await exigirMembro();
  const campos = camposDe(form);
  if (form.get("termos") !== "on" || form.get("dados") !== "on") {
    return { erro: "Para entrar, aceite os Termos e autorize a guarda dos dados.", campos };
  }
  const v = validarDadosFiscais(form);
  if (!v.ok) return { erro: v.erro, campos };
  const estado = await lerEstadoPrograma(s.supabase);
  if (!estado.aberto) return { erro: FECHADO, campos };
  const { error } = await s.supabase.rpc("afiliado_entrar", {
    p_nome: v.dados.nome,
    p_cpf: v.dados.cpf,
    p_pix_tipo: v.dados.pixTipo,
    p_pix_chave: v.dados.pixChave,
    p_termos_versao: VERSAO_TERMOS,
  });
  if (error) return { erro: erroDoBanco(error.message, "Não consegui concluir o cadastro agora. Tente de novo em instantes."), campos };
  revalidatePath("/", "layout");
  redirect("/afiliados");
}

export async function atualizarDadosAfiliado(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await exigirMembro();
  const campos = camposDe(form);
  const v = validarDadosFiscais(form);
  if (!v.ok) return { erro: v.erro, campos };
  const { error } = await s.supabase.rpc("afiliado_atualizar_dados", {
    p_nome: v.dados.nome,
    p_cpf: v.dados.cpf,
    p_pix_tipo: v.dados.pixTipo,
    p_pix_chave: v.dados.pixChave,
  });
  if (error) return { erro: erroDoBanco(error.message, "Não consegui salvar os dados agora. Tente de novo em instantes."), campos };
  revalidatePath("/perfil/afiliado");
  return {
    ok: "Dados atualizados. Valem para os próximos pagamentos.",
    campos: { nome: v.dados.nome, cpf: v.dados.cpf, pix_tipo: v.dados.pixTipo, pix_chave: v.dados.pixChave },
  };
}

export async function aceitarTermos(): Promise<void> {
  const s = await exigirMembro();
  await s.supabase.rpc("afiliado_aceitar_termos", { p_versao: VERSAO_TERMOS });
  revalidatePath("/afiliados", "layout");
  redirect("/afiliados");
}

export async function sairDoPrograma(): Promise<void> {
  const s = await exigirMembro();
  await s.supabase.rpc("afiliado_sair");
  revalidatePath("/", "layout");
  redirect("/perfil");
}
