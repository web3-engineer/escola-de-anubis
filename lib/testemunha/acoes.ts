"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { escreverReservado, reservarRascunho } from "./gerar";

export type Resposta = { erro?: string };
const PAGINA = "/admin/testemunha";
const JA_DECIDIDO = "Este rascunho já foi decidido. Recarregue a página.";

export async function pedirRascunho(): Promise<Resposta> {
  await exigirAdmin();
  if (!process.env.ANTHROPIC_API_KEY) return { erro: "Falta a chave da IA no servidor." };
  try {
    const r = await reservarRascunho(false);
    if (r.limite) return { erro: "Já foram muitos rascunhos hoje. Amanhã tem mais." };
    if (r.id) after(() => escreverReservado(r.id!, new Date()).catch((e) => console.error("A Testemunha:", e instanceof Error ? e.message : "falha ao escrever")));
  } catch {
    return { erro: "Não consegui começar agora. Tente de novo." };
  }
  revalidatePath(PAGINA);
  return {};
}

const Publicar = z.object({ id: z.uuid(), texto: z.string().trim().min(1, "Escreva o texto.").max(8000, "O texto passou de 8000 letras."), fontes: z.array(z.string()).min(1, "Deixe ao menos uma fonte.") });

/** Publica no feed principal, em nome da Testemunha, com o texto como ficou na tela e as fontes que ficaram marcadas. */
export async function publicarRascunho(id: string, texto: string, fontes: string[]): Promise<Resposta> {
  const s = await exigirAdmin();
  const v = Publicar.safeParse({ id, texto, fontes });
  if (!v.success) return { erro: v.error.issues[0]!.message };
  const sb = criarClienteAdmin();
  const { data } = await sb.from("testemunha_rascunhos").select("fontes").eq("id", id).maybeSingle<{ fontes: { url: string }[] }>();
  const ficam = (data?.fontes ?? []).filter((f) => v.data.fontes.includes(f.url));
  if (!ficam.length) return { erro: "Deixe ao menos uma fonte." };
  const { error } = await sb.rpc("publicar_rascunho", { p_id: id, p_texto: v.data.texto, p_fontes: ficam, p_quem: s.user.id });
  if (error) return { erro: error.code === "P0002" ? JA_DECIDIDO : "Não consegui publicar. Tente de novo." };
  revalidatePath("/", "layout");
  return {};
}

export async function descartarRascunho(id: string): Promise<Resposta> {
  const s = await exigirAdmin();
  if (!z.uuid().safeParse(id).success) return { erro: JA_DECIDIDO };
  const { data, error } = await criarClienteAdmin().rpc("descartar_rascunho", { p_id: id, p_quem: s.user.id });
  if (error) return { erro: "Não consegui descartar. Tente de novo." };
  revalidatePath(PAGINA);
  return data ? {} : { erro: JA_DECIDIDO };
}

/** A conta de quem está no painel passa a ser A Testemunha. */
export async function serTestemunha(): Promise<Resposta> {
  const s = await exigirAdmin();
  if (s.perfil.voz) return { erro: "Esta é a conta Anúbis. Entre com outra conta de admin." };
  const { error } = await criarClienteAdmin().rpc("definir_testemunha", { p_id: s.user.id });
  if (error) return { erro: error.code === "P0002" ? "Termine o rito desta conta antes." : "Não consegui agora. Tente de novo." };
  revalidatePath("/", "layout");
  return {};
}
