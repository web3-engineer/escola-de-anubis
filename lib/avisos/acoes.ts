"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fusoValido } from "@/lib/ritual/dia";
import { exigirMembro } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { PAGINA_AULAS, paginaDe } from "./areas";
import { horaPermitida } from "./decidir";
import { EsquemaInscricao, type InscricaoCliente } from "./validar";

/** Aparelhos com lembrete por pessoa (limite de taxa do registro de inscrições). */
const MAX_INSCRICOES = 5;

export type ResultadoLigar = { ok: boolean; canal: "push" | "caixa"; erro?: string };

/**
 * Liga o lembrete do ritual. Com `inscricao` (push do aparelho) o aviso chega por push e na caixa; sem ela (iPhone sem
 * instalar, permissão negada) chega só na caixa. O fuso é o do aparelho, validado.
 */
export async function ligarLembrete(fuso: string, inscricao: InscricaoCliente | null): Promise<ResultadoLigar> {
  const s = await exigirMembro();
  if (!fusoValido(fuso)) return { ok: false, canal: "caixa", erro: "Não reconheci o fuso horário do seu aparelho." };

  let valida: InscricaoCliente | null = null;
  if (inscricao) {
    const v = EsquemaInscricao.safeParse(inscricao);
    if (!v.success) return { ok: false, canal: "caixa", erro: "A inscrição de push deste aparelho não é válida." };
    valida = v.data;
    const { data } = await s.supabase.from("push_inscricoes").select("endpoint");
    const minhas = (data ?? []) as { endpoint: string }[];
    if (!minhas.some((m) => m.endpoint === valida!.endpoint) && minhas.length >= MAX_INSCRICOES) {
      return { ok: false, canal: "caixa", erro: `Você já tem ${MAX_INSCRICOES} aparelhos com lembrete. Desligue um em Perfil antes de ligar outro.` };
    }
  }

  const { error } = await s.supabase
    .from("notificacao_preferencias")
    .upsert({ user_id: s.user.id, fuso_iana: fuso, lembrete_ativo: true, atualizado_em: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { ok: false, canal: "caixa", erro: "Não consegui ligar o lembrete agora." };

  if (valida) {
    // O endpoint é único no banco: se este aparelho estava ligado a outra conta, passa a ser desta. Só o servidor faz
    // isso (service role) e o user_id vem sempre da sessão, nunca do cliente.
    const { error: e2 } = await criarClienteAdmin()
      .from("push_inscricoes")
      .upsert({ user_id: s.user.id, endpoint: valida.endpoint, p256dh: valida.p256dh, auth: valida.auth, falhas: 0 }, { onConflict: "endpoint" });
    if (e2) return { ok: true, canal: "caixa", erro: "O lembrete ficou só no sino: não consegui registrar este aparelho." };
  }
  revalidatePath("/perfil");
  return { ok: true, canal: valida ? "push" : "caixa" };
}

/** Sem argumento, desliga tudo (lembrete, céu, Fórum) e remove todas as inscrições; com `endpoint`, só aquele aparelho. */
export async function desligarAvisos(endpoint?: string): Promise<{ ok: boolean }> {
  const s = await exigirMembro();
  if (endpoint) {
    const { error } = await s.supabase.from("push_inscricoes").delete().eq("endpoint", endpoint);
    return { ok: !error };
  }
  const { error } = await s.supabase
    .from("notificacao_preferencias")
    .update({ lembrete_ativo: false, ceu_ativo: false, forum_ativo: false, loja_ativo: false, atualizado_em: new Date().toISOString() })
    .eq("user_id", s.user.id);
  await s.supabase.from("push_inscricoes").delete().eq("user_id", s.user.id);
  revalidatePath("/perfil");
  return { ok: !error };
}

const Hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** Campos do formulário: lembrete_ativo, lembrete_hora ("HH:mm") e ceu_ativo. Recusa hora dentro do silêncio. */
export async function salvarPreferencias(form: FormData): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  const hora = Hora.safeParse(String(form.get("lembrete_hora") ?? ""));
  if (!hora.success) return { ok: false, erro: "Escolha uma hora válida." };

  const { data: atual } = await s.supabase.from("notificacao_preferencias").select("silencio_inicio, silencio_fim").maybeSingle();
  if (!atual) return { ok: false, erro: "Faça o primeiro ritual, ou ligue o lembrete, antes de ajustar os avisos." };
  const inicio = String(atual.silencio_inicio).slice(0, 5);
  const fim = String(atual.silencio_fim).slice(0, 5);
  if (!horaPermitida(hora.data, inicio, fim)) return { ok: false, erro: `Essa hora cai no seu silêncio (${inicio} às ${fim}). Escolha outra.` };

  const { error } = await s.supabase
    .from("notificacao_preferencias")
    .update({ lembrete_hora: hora.data, lembrete_ativo: form.get("lembrete_ativo") === "on", ceu_ativo: form.get("ceu_ativo") === "on", atualizado_em: new Date().toISOString() })
    .eq("user_id", s.user.id);
  if (error) return { ok: false, erro: "Não consegui salvar agora." };
  revalidatePath("/perfil");
  return { ok: true };
}

// ── caixa de avisos ──

/** Atualiza a lista, a página e o contador do sino (que vive no layout). */
function atualizarAvisos() {
  revalidatePath("/avisos");
  revalidatePath("/", "layout");
}

export async function marcarLida(id: string): Promise<{ ok: boolean }> {
  const s = await exigirMembro();
  const v = z.string().uuid().safeParse(id);
  if (!v.success) return { ok: false };
  const { error } = await s.supabase.from("notificacoes").update({ lida_em: new Date().toISOString() }).eq("id", v.data).is("lida_em", null);
  atualizarAvisos();
  return { ok: !error };
}

/** Abrir a página de que o aviso falava vale como lê-lo: a bolinha da área se apaga. */
export async function marcarVistos(pagina: string): Promise<void> {
  const s = await exigirMembro();
  if (typeof pagina !== "string" || !pagina.startsWith("/") || pagina === "/avisos") return;
  const { data } = await s.supabase.from("notificacoes").select("id, href").is("lida_em", null).like("href", `${pagina.replace(/[\\%_]/g, "\\$&")}%`);
  const ids = ((data ?? []) as { id: string; href: string }[]).filter((n) => paginaDe(n.href) === pagina).map((n) => n.id);
  if (ids.length) await s.supabase.from("notificacoes").update({ lida_em: new Date().toISOString() }).in("id", ids);
  if (pagina === PAGINA_AULAS) await marcarVideos(s);
  atualizarAvisos();
}

async function marcarVideos(s: Awaited<ReturnType<typeof exigirMembro>>) {
  const { videosCanal } = await import("@/lib/estudos/consultas");
  const videos = await videosCanal();
  return videos.length ? await s.supabase.from("youtube_videos_lidos").upsert(videos.map((v) => ({ user_id: s.user.id, video_id: v.id })), { onConflict: "user_id,video_id", ignoreDuplicates: true }) : { error: null };
}

export async function marcarTodasLidas(): Promise<{ ok: boolean }> {
  const s = await exigirMembro();
  const { error } = await s.supabase.from("notificacoes").update({ lida_em: new Date().toISOString() }).eq("user_id", s.user.id).neq("tipo", "mensagem").is("lida_em", null);
  const marcados = await marcarVideos(s);
  atualizarAvisos();
  return { ok: !error && !marcados.error };
}

/** Abre um aviso: marca como lido e leva ao destino (só caminho interno da Escola). Campos do formulário: id e href. */
export async function abrirAviso(form: FormData): Promise<void> {
  await marcarLida(String(form.get("id") ?? ""));
  const href = String(form.get("href") ?? "");
  redirect(href.startsWith("/") && !href.startsWith("//") ? href : "/avisos");
}

/** Ofertas só são ativadas por escolha explícita no Perfil. */
export async function definirAvisosLoja(ativo: boolean, fuso: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  if (typeof ativo !== "boolean" || !fusoValido(fuso)) return { ok: false, erro: "Não reconheci o fuso do aparelho." };
  const { error } = await s.supabase.from("notificacao_preferencias").upsert(
    { user_id: s.user.id, fuso_iana: fuso, loja_ativo: ativo, atualizado_em: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  if (error) return { ok: false, erro: "Não consegui atualizar as sugestões da loja." };
  revalidatePath("/perfil");
  return { ok: true };
}

/** Cria as preferências só se ainda não existirem; jamais altera uma escolha anterior. */
export async function inicializarAvisosPadrao(fuso: string): Promise<void> {
  const s = await exigirMembro();
  if (!fusoValido(fuso)) return;
  const { error } = await s.supabase.from("notificacao_preferencias").upsert(
    { user_id: s.user.id, fuso_iana: fuso },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (error) console.error("Não foi possível inicializar as preferências de aviso.");
}

/** Chamar o aparelho quando alguém escreve, comenta ou começa a seguir. */
export async function definirAvisosForum(ativo: boolean, fuso: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  if (typeof ativo !== "boolean" || !fusoValido(fuso)) return { ok: false, erro: "Não reconheci o fuso do aparelho." };
  const { error } = await s.supabase.from("notificacao_preferencias").upsert(
    { user_id: s.user.id, fuso_iana: fuso, forum_ativo: ativo, atualizado_em: new Date().toISOString() },
    { onConflict: "user_id" },
  );
  return error ? { ok: false, erro: "Não consegui salvar agora." } : { ok: true };
}
