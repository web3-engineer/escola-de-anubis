"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { diaLocal } from "@/lib/ritual/dia";
import { exigirMembro } from "@/lib/sessao";

export type Resposta = { n: number; peso: "leve" | "pesa"; linha: string | null };
export type Pesagem = { id: string; dia: string; ciclo_pos: number; respostas: Resposta[]; leitura: string | null; leituras_no_dia: number };
export type ResultadoPesagem = { ok: true; pesagem: Pesagem } | { ok: false; erro: string };

const GENERICO = "Não consegui pôr na balança agora. Tente de novo em instantes.";
const RESPOSTAS_INVALIDAS = "Responda às três declarações (cada linha com até 280 caracteres).";
const FUSO_INVALIDO = "Não reconheci o fuso horário do seu aparelho.";

/** Mensagem em português para cada exceção da RPC; o texto do banco nunca vai para a tela. */
function mensagemDoBanco(msg: string): string {
  if (msg.includes("balanca_intervalo")) return "Você pesou o coração há pouco. A próxima pesagem abre 12 horas depois da anterior.";
  if (msg.includes("balanca_dia_invalido")) return "O relógio do seu aparelho parece fora do lugar. Acerte a data e tente de novo.";
  if (msg.includes("balanca_fuso_invalido")) return FUSO_INVALIDO;
  if (msg.includes("balanca_respostas_invalidas")) return RESPOSTAS_INVALIDAS;
  if (msg.includes("balanca_nao_autorizado")) return "Termine o rito de entrada para usar a Balança.";
  return GENERICO;
}

const Respostas = z
  .array(
    z.object({
      n: z.number().int(),
      peso: z.enum(["leve", "pesa"]),
      linha: z
        .string()
        .max(2000)
        .nullable()
        .transform((l) => l?.trim() || null)
        .refine((l) => l === null || l.length <= 280),
    }),
  )
  .length(3);

/** Grava (ou atualiza, no mesmo dia) a pesagem do coração. O ciclo e o intervalo são do banco. */
export async function gravarPesagem(diaDaPagina: string, fuso: string, respostas: Resposta[]): Promise<ResultadoPesagem> {
  const s = await exigirMembro();
  const v = Respostas.safeParse(respostas);
  if (!v.success) return { ok: false, erro: RESPOSTAS_INVALIDAS };

  let hoje: string;
  try {
    hoje = diaLocal(new Date(), fuso);
  } catch {
    return { ok: false, erro: FUSO_INVALIDO };
  }
  if (hoje !== diaDaPagina) return { ok: false, erro: "Virou o dia. Recarregue a página para a pesagem de hoje." };

  const { data, error } = await s.supabase.rpc("pesagem_gravar", { p_dia: hoje, p_fuso: fuso, p_respostas: v.data });
  const linha = Array.isArray(data) ? data[0] : data;
  if (error || !linha) return { ok: false, erro: error ? mensagemDoBanco(error.message) : GENERICO };

  const pesagem: Pesagem = { id: linha.id, dia: linha.dia, ciclo_pos: linha.ciclo_pos, respostas: linha.respostas, leitura: linha.leitura, leituras_no_dia: linha.leituras_no_dia };
  revalidatePath("/balanca");
  revalidatePath("/templo");
  return { ok: true, pesagem };
}

/**
 * Apaga uma pesagem de um dia anterior (privacidade), como o diário de cartas. O RLS só deixa apagar as próprias e
 * recusa a de hoje (apagá-la reabriria a pesagem e a leitura do dia). O ciclo não volta: o contador é do banco.
 */
export async function apagarPesagem(id: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  const v = z.string().uuid().safeParse(id);
  if (!v.success) return { ok: false, erro: "Pesagem inválida." };
  const { data, error } = await s.supabase.from("pesagens").delete().eq("id", v.data).select("id");
  if (error) return { ok: false, erro: "Não consegui apagar agora. Tente de novo em instantes." };
  if (!data?.length) return { ok: false, erro: "A pesagem de hoje fica na balança até o dia virar." };
  revalidatePath("/balanca/historico");
  revalidatePath("/balanca");
  return { ok: true };
}
