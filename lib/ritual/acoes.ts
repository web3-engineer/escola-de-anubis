"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Mapa } from "@/lib/astro/tipos";
import { podeSerHoje } from "@/lib/cuidados/cuidados";
import { exigirMembro } from "@/lib/sessao";
import type { CeuDoDia } from "./ceu";
import { montarLeitura, type LeituraDoDia } from "./leitura";
import { MENSAGEM_LIMITE } from "./limite";
import { montarChamada, RitualErro } from "./tirar";

export type Tiragem = { id: string; dia: string; carta: number; invertida: boolean; ceu: CeuDoDia; nota: string | null; pratica_concluida: boolean; criado_em: string };
export type ResultadoTirar = { ok: true; tiragem: Tiragem; leitura: LeituraDoDia; /** Quantas cartas já saíram no dia, com esta. */ feitas: number } | { ok: false; erro: string };

const GENERICO = "Não consegui abrir o baralho agora. Tente de novo em instantes.";

/** Mensagem em português para cada exceção que a RPC levanta; o texto do banco nunca vai para a tela. */
function mensagemDoBanco(msg: string): string {
  if (msg.includes("ritual_limite")) return MENSAGEM_LIMITE;
  if (msg.includes("ritual_nao_autorizado")) return "Termine o rito de entrada para abrir o baralho.";
  if (msg.includes("ritual_fuso_invalido")) return "Não reconheci o fuso horário do seu aparelho.";
  if (msg.includes("ritual_dia_invalido")) return "O relógio do seu aparelho parece fora do lugar. Acerte a data e tente de novo.";
  return GENERICO;
}

/** Tira uma carta do dia (até TIRAGENS_POR_DIA). O sorteio é do banco; o gesto só contribui com entropia. */
export async function tirarCartaDoDia(entropia: string, fuso: string): Promise<ResultadoTirar> {
  const s = await exigirMembro();
  const { data: chart } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).maybeSingle<{ dados: Mapa }>();

  let chamada;
  try {
    chamada = montarChamada({ agora: new Date(), fuso, entropia, mapa: chart?.dados ?? null });
  } catch (e) {
    if (e instanceof RitualErro) return { ok: false, erro: e.codigo === "fuso_invalido" ? mensagemDoBanco("ritual_fuso_invalido") : "Toque no baralho para começar." };
    throw e;
  }

  const { data, error } = await s.supabase.rpc("ritual_tirar", chamada);
  const linha = Array.isArray(data) ? data[0] : null;
  if (error || !linha) return { ok: false, erro: error ? mensagemDoBanco(error.message) : GENERICO };

  // A RPC pode devolver a mesma tiragem após um toque duplo; a conclusão já salva continua valendo.
  const { data: marca } = linha.nova === false
    ? await s.supabase.from("ritual_tiragens").select("pratica_concluida").eq("id", linha.id).maybeSingle<{ pratica_concluida: boolean }>()
    : { data: null };
  const tiragem: Tiragem = { id: linha.id, dia: linha.dia, carta: linha.carta, invertida: linha.invertida, ceu: linha.ceu, nota: linha.nota, pratica_concluida: marca?.pratica_concluida ?? false, criado_em: linha.criado_em };
  const { count } = await s.supabase.from("ritual_tiragens").select("id", { count: "exact", head: true }).eq("dia", tiragem.dia);
  revalidatePath("/templo");
  return { ok: true, tiragem, leitura: montarLeitura(tiragem), feitas: count ?? 1 };
}

const Nota = z.object({ id: z.string().uuid(), nota: z.string().max(2000) });

/** Grava (ou limpa, com texto vazio) a nota de uma tiragem. O RLS garante que só o dono altera. */
export async function anotarTiragem(id: string, nota: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  const v = Nota.safeParse({ id, nota });
  if (!v.success) return { ok: false, erro: "A nota pode ter até 2.000 caracteres." };
  const texto = v.data.nota.trim();
  const { data, error } = await s.supabase.from("ritual_tiragens").update({ nota: texto || null }).eq("id", v.data.id).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui guardar a nota." };
  // A nota aparece no diário, na carta do dia e no caderno.
  for (const p of ["/ritual", "/ritual/diario", "/selo/caderno"]) revalidatePath(p);
  return { ok: true };
}

/** Apaga uma tiragem de dias anteriores. A de menos de 24 horas fica (o RLS barra) para não devolver cartas ao dia. */
export async function apagarTiragem(id: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  const v = z.string().uuid().safeParse(id);
  if (!v.success) return { ok: false, erro: "Tiragem inválida." };
  const { data, error } = await s.supabase.from("ritual_tiragens").delete().eq("id", v.data).select("id");
  if (error) return { ok: false, erro: "Não consegui apagar agora." };
  if (!data?.length) return { ok: false, erro: "A tiragem de hoje fica no diário." };
  revalidatePath("/ritual/diario");
  revalidatePath("/ritual/codice");
  return { ok: true };
}

/** A prática só existe para uma carta sorteada e pertence ao dia dela. */
export async function marcarPratica(id: string, dia: string, concluida: boolean): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  if (!z.string().uuid().safeParse(id).success || typeof concluida !== "boolean" || !podeSerHoje(dia, new Date())) return { ok: false, erro: "O dia mudou. Recarregue para ver seus objetivos." };
  const { data, error } = await s.supabase.from("ritual_tiragens").update({ pratica_concluida: concluida }).eq("id", id).eq("dia", dia).select("id");
  if (error || !data?.length) return { ok: false, erro: "Não consegui guardar o objetivo. Tente novamente." };
  revalidatePath("/templo");
  revalidatePath("/ritual");
  return { ok: true };
}
