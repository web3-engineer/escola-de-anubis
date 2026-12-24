import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizar } from "@/lib/biblioteca/buscar";
import { ultimaPergunta } from "./pergunta";

type Linha = { thread_id: string; papel: string; texto: string | null; criado_em: string };
export type TrocaLembrada = { conversa: string; dia: string; pergunta: string; resposta: string };

const MAX_MENSAGENS = 300;
const PREVIA = 700;

/** As trocas da própria pessoa (o RLS só devolve as dela), da mais nova para a mais antiga, fora a conversa atual. */
export async function trocasAnteriores(sb: SupabaseClient, atual?: string): Promise<TrocaLembrada[]> {
  let q = sb.from("oracle_messages").select("thread_id, papel, texto, criado_em").eq("no_historico", true);
  if (atual) q = q.neq("thread_id", atual);
  // Pergunta e resposta são gravadas no mesmo instante: "assistant" vem antes de "user", e lemos de trás para a frente.
  const { data, error } = await q.order("criado_em", { ascending: false }).order("papel").limit(MAX_MENSAGENS);
  if (error) throw error;
  const trocas: TrocaLembrada[] = [];
  const respostas = new Map<string, Linha>();
  for (const l of (data ?? []) as Linha[]) {
    if (l.papel === "assistant") respostas.set(l.thread_id, l);
    else {
      const r = respostas.get(l.thread_id);
      respostas.delete(l.thread_id);
      if (r?.texto && l.texto) trocas.push({ conversa: l.thread_id, dia: l.criado_em.slice(0, 10), pergunta: l.texto, resposta: r.texto });
    }
  }
  return trocas;
}

export function procurarTrocas(trocas: TrocaLembrada[], busca: string | null, limite: number): TrocaLembrada[] {
  const termos = busca ? normalizar(busca).split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 2) : [];
  const pontos = (t: TrocaLembrada) => { const texto = normalizar(`${t.pergunta} ${t.resposta}`); return termos.filter((x) => texto.includes(x)).length; };
  const achadas = termos.length ? trocas.map((t) => ({ t, n: pontos(t) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.t) : trocas;
  return achadas.slice(0, limite).map((t) => ({ ...t, pergunta: t.pergunta.slice(0, PREVIA), resposta: t.resposta.length > PREVIA ? `…${t.resposta.slice(1 - PREVIA)}` : t.resposta }));
}

/** O fio que ficou solto: a pergunta com que Anúbis encerrou a última conversa. */
export type Fio = { conversa: string; dia: string; pergunta: string };
export function fiosSoltos(trocas: TrocaLembrada[], limite = 3): Fio[] {
  const vistas = new Set<string>();
  const fios: Fio[] = [];
  for (const t of trocas) {
    if (vistas.has(t.conversa)) continue;
    vistas.add(t.conversa);
    const p = ultimaPergunta(t.resposta);
    if (p) fios.push({ conversa: t.conversa, dia: t.dia, pergunta: p });
    if (fios.length === limite) break;
  }
  return fios;
}

/** Entra no começo de uma conversa nova, depois do ponto de cache. */
export const contextoFios = (fios: Fio[], agora: Date) =>
  fios.length ? `\n\n## Onde paramos\nPerguntas minhas que encerraram as últimas conversas com esta pessoa (posso retomar uma, se couber no que ela traz agora; se era dor, só se ela trouxer):\n${fios.map((f) => `- ${f.dia}: ${f.pergunta}`).join("\n")}\nA página acabou de mostrar a primeira a esta pessoa; a mensagem dela pode ser a resposta.` : `\n\n## Como abri a conversa\nA página mostrou a esta pessoa uma pergunta minha: ${aberturaDoDia(agora)} A mensagem dela pode ser a resposta.`;

/** A pergunta de abertura de quem ainda não tem fio para retomar: uma por dia, a mesma para toda a tribo. */
const ABERTURAS = [
  "O que você sabe há muito tempo e ainda não disse em voz alta?",
  "O que em você está terminando, e quem está cuidando desse fim?",
  "Que pergunta você anda evitando?",
  "O que você carrega que já não é seu?",
  "Em que momento de hoje você esteve inteiro?",
  "O que você faria se ninguém fosse saber?",
  "Quem lhe ensinou o que é certo, e o que você mudou nisso?",
  "O que o seu cansaço está tentando dizer?",
  "Que porta você fechou sem se despedir?",
  "O que pesaria mais hoje: o que você fez ou o que deixou de fazer?",
  "De que bondade sua ninguém ficou sabendo?",
  "O que você procura quando não consegue dormir?",
  "Que palavra você deve a alguém?",
  "O que em você continua vivo, apesar de tudo?",
];
export const aberturaDoDia = (agora: Date) => {
  const [a, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora).split("-").map(Number);
  return ABERTURAS[Math.floor(Date.UTC(a!, m! - 1, d!) / 86_400_000) % ABERTURAS.length]!;
};
