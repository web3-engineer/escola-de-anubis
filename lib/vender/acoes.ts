"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { enviarAvisosPendentes } from "@/lib/avisos/pendentes";
import { ehNomeDaCasa, NOME_RESERVADO } from "@/lib/forum/casa";
import { exigirAdmin, exigirMembro } from "@/lib/sessao";
import { cnpjValido, limparCnpj } from "./cnpj";
import { erroDeCuradoria, type EstadoVendedor } from "./tipos";

/** Chama os aparelhos na hora; quem está no horário de silêncio recebe depois, pelo agendador. */
const chamar = (so?: string[]) => after(() => enviarAvisosPendentes(new Date(), so).catch((e) => console.error("Aviso da curadoria:", e instanceof Error ? e.message : "falha no envio")));

const Entrada = z.object({
  tipo: z.enum(["pessoa", "empresa"], "Diga se você vende como pessoa ou como empresa."),
  nome: z.string().trim().min(2, "Escreva o nome que vai aparecer nos produtos.").max(60, "O nome cabe em até 60 letras."),
  cnpj: z.string(),
  texto: z.string().trim().max(2000, "Conte em até 2000 letras."),
});
export type EstadoPedido = { erro?: string; valores?: Record<string, string> };

/** O primeiro envio abre a conversa com a curadoria; os seguintes mudam o cadastro (de pessoa para empresa, por exemplo). */
export async function pedirParaVender(_: EstadoPedido, form: FormData): Promise<EstadoPedido> {
  const s = await exigirMembro();
  const valores = Object.fromEntries(["tipo", "nome", "cnpj", "texto"].map((k) => [k, String(form.get(k) ?? "")]));
  const novo = form.get("novo") === "1";
  const v = Entrada.safeParse(valores);
  if (!v.success) return { erro: v.error.issues[0]?.message, valores };
  const { tipo, nome, texto } = v.data;
  if (ehNomeDaCasa(nome)) return { erro: NOME_RESERVADO, valores };
  if (tipo === "empresa" && !cnpjValido(v.data.cnpj)) return { erro: "Confira o CNPJ da empresa.", valores };
  if (novo && texto.length < 10) return { erro: "Conte o que você quer vender.", valores };
  const { error } = await s.supabase.rpc("vender_cadastro", { p_tipo: tipo, p_nome: nome, p_cnpj: tipo === "empresa" ? limparCnpj(v.data.cnpj) : null, p_texto: texto });
  if (error) return { erro: error.code === "23514" ? "Este nome não pode ser usado. Escolha outro." : erroDeCuradoria(error.message), valores };
  chamar();
  revalidatePath("/recomendacoes", "layout");
  redirect(novo ? "/recomendacoes/vender/conversa" : "/recomendacoes/vender");
}

const Recado = z.object({ vendedor: z.uuid(), texto: z.string().trim().min(1).max(4000) });
export async function escreverNaCuradoria(vendedor: string, texto: string): Promise<{ erro?: string }> {
  const s = await exigirMembro();
  const v = Recado.safeParse({ vendedor, texto });
  if (!v.success) return { erro: "A mensagem precisa ter entre 1 e 4000 letras." };
  const { error } = await s.supabase.rpc("curadoria_escrever", { p_vendedor: v.data.vendedor, p_texto: v.data.texto });
  if (error) return { erro: erroDeCuradoria(error.message) };
  chamar(v.data.vendedor === s.user.id ? undefined : [v.data.vendedor]);
  return {};
}

export async function decidirCuradoria(vendedor: string, estado: EstadoVendedor): Promise<{ erro?: string }> {
  const s = await exigirAdmin();
  if (!z.uuid().safeParse(vendedor).success) return { erro: erroDeCuradoria("indisponivel") };
  const { error } = await s.supabase.rpc("curadoria_decidir", { p_vendedor: vendedor, p_estado: estado });
  if (error) return { erro: erroDeCuradoria(error.message) };
  chamar([vendedor]);
  revalidatePath("/recomendacoes", "layout");
  revalidatePath("/admin/curadoria", "layout");
  return {};
}
