"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { enviarAvisosPendentes } from "@/lib/avisos/pendentes";
import { exigirAdmin, exigirMembro } from "@/lib/sessao";
import { acervo, estudosDaPessoa, videosCanal } from "./consultas";
import { etapasDe, validarEtapas, type Etapa } from "./etapas";
import { idYoutube } from "./youtube";

const Esquema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  titulo: z.string().trim().min(1, "Dê um título ao estudo.").max(120, "O título passa de 120 letras."),
  descricao: z.string().trim().max(400, "A apresentação passa de 400 letras."),
  conteudo: z.string().trim().max(30000, "O conteúdo passa de 30.000 letras."),
  tipo: z.enum(["curso", "leitura", "video", "transmissao"]),
  youtube: z.string().trim().max(300),
  ordem: z.number().int("A ordem precisa ser um número inteiro.").min(-10000).max(10000),
  publicado: z.boolean(),
  avisar: z.boolean(),
});
export type EntradaEstudo = z.input<typeof Esquema> & { etapas: Etapa[] };
export type ResultadoEstudo = { ok: true; avisados: number } | { ok: false; erro: string };

/** Guarda o estudo e, se for para publicar e avisar, põe um aviso na caixa de cada aluno e chama os aparelhos. */
export async function salvarEstudo(entrada: EntradaEstudo): Promise<ResultadoEstudo> {
  const s = await exigirAdmin();
  const v = Esquema.safeParse(entrada);
  if (!v.success) return { ok: false, erro: v.error.issues[0]?.message ?? "Confira os campos." };
  const etapas = validarEtapas(entrada.etapas, await acervo(s.supabase));
  if ("erro" in etapas) return { ok: false, erro: etapas.erro };
  const { id, youtube, avisar, ...dados } = v.data;
  const video = youtube ? idYoutube(youtube) : null;
  if (youtube && !video) return { ok: false, erro: "Não reconheci esse link do YouTube." };
  if ((dados.tipo === "video" || dados.tipo === "transmissao") && !video) return { ok: false, erro: "Vídeo e transmissão precisam do link do YouTube." };
  if (dados.publicado && !dados.conteudo && !video && etapas.etapas.length === 0) return { ok: false, erro: "Acrescente uma etapa, um texto ou um vídeo antes de publicar." };

  const linha = { ...dados, youtube_id: video, etapas: etapas.etapas, atualizado_em: new Date().toISOString() };
  const tabela = s.supabase.from("estudo_modulos");
  const r = id ? await tabela.update(linha).eq("id", id).select("id").maybeSingle<{ id: string }>() : await tabela.insert(linha).select("id").single<{ id: string }>();
  if (r.error || !r.data) return { ok: false, erro: "Não consegui guardar agora. Tente de novo." };

  let avisados = 0;
  if (dados.publicado && avisar) {
    const a = await s.supabase.rpc("avisar_estudo", { p_id: r.data.id });
    revalidatePath("/", "layout");
    if (a.error) return { ok: false, erro: "O estudo foi publicado, mas o aviso não saiu. Salve de novo para avisar." };
    avisados = Number(a.data);
    // Quem estiver no horário de silêncio recebe depois, pelo agendador.
    if (avisados > 0) after(() => enviarAvisosPendentes(new Date()).catch((e) => console.error("Aviso de estudo:", e instanceof Error ? e.message : "falha no envio")));
  }
  revalidatePath("/", "layout");
  return { ok: true, avisados };
}

/** Marca ou desmarca uma etapa. É a própria pessoa quem diz que cumpriu. */
export async function marcarEtapa(estudo: string, etapa: string, feito: boolean): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  const alvo = (await estudosDaPessoa(s.supabase)).find((e) => e.estudo.id === estudo);
  if (!alvo || !etapasDe(alvo.estudo).some((e) => e.id === etapa)) return { ok: false, erro: "Esta etapa saiu do estudo. Atualize a página." };
  const tabela = s.supabase.from("estudo_etapas_feitas");
  const { error } = feito
    ? await tabela.upsert({ user_id: s.user.id, estudo_id: estudo, etapa }, { onConflict: "user_id,estudo_id,etapa", ignoreDuplicates: true })
    : await tabela.delete().eq("user_id", s.user.id).eq("estudo_id", estudo).eq("etapa", etapa);
  if (error) return { ok: false, erro: "Não consegui guardar agora. Tente de novo." };
  revalidatePath("/caminho", "layout");
  revalidatePath("/templo");
  return { ok: true };
}

export async function abrirVideo(form: FormData): Promise<void> {
  const s = await exigirMembro();
  const id = String(form.get("id") ?? "");
  const videos = await videosCanal();
  if (!videos.some((v) => v.id === id)) redirect("/forum/aulas#videos");
  await s.supabase.from("youtube_videos_lidos").upsert({ user_id: s.user.id, video_id: id }, { onConflict: "user_id,video_id", ignoreDuplicates: true });
  revalidatePath("/", "layout");
  redirect(`/forum/aulas?video=${id}#videos`);
}
