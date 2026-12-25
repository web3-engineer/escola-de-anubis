import "server-only";
import { cache } from "react";
import type { exigirMembro } from "@/lib/sessao";
import { comAvatar } from "@/lib/forum/fotos";
import { LEVA_MENSAGENS, type Conversa, type Mensagem } from "./tipos";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;
type Linha = { id: string; outro: string; nome_exibicao: string; avatar_url: string | null; estado: Conversa["estado"]; comecei: boolean; bloqueada: boolean; ultima_em: string; ultimo_texto: string | null; ultima_minha: boolean | null; nao_lidas: number; vista_pelo_outro: string | null };

async function ler(s: Sessao, filtro: { p_conversa?: string; p_com?: string } = {}): Promise<Conversa[]> {
  const { data } = await s.supabase.rpc("minhas_conversas", filtro);
  return (await comAvatar(s.supabase, (data ?? []) as Linha[])).map((l) => ({
    id: l.id,
    outro: { id: l.outro, nome_exibicao: l.nome_exibicao, avatar_url: l.avatar_url },
    estado: l.estado,
    comecei: l.comecei,
    bloqueada: l.bloqueada,
    ultimaEm: l.ultima_em,
    ultimoTexto: l.ultimo_texto,
    ultimaMinha: l.ultima_minha ?? false,
    naoLidas: l.nao_lidas,
    vista: l.vista_pelo_outro,
  }));
}

/** Uma leitura por visita: a moldura e a página de Mensagens usam a mesma. */
export const minhasConversas = cache((s: Sessao) => ler(s));
export const lerConversa = async (s: Sessao, id: string) => (await ler(s, { p_conversa: id }))[0] ?? null;
export const conversaCom = async (s: Sessao, pessoa: string) => (await ler(s, { p_com: pessoa }))[0] ?? null;

/** As últimas mensagens (ou as anteriores a `antes`), na ordem em que foram escritas. */
export async function lerMensagens(s: Sessao, conversa: string, antes?: string): Promise<Mensagem[]> {
  let q = s.supabase.from("mensagens").select("id, conversa_id, autor, texto, criada_em").eq("conversa_id", conversa).order("criada_em", { ascending: false }).limit(LEVA_MENSAGENS);
  if (antes) q = q.lt("criada_em", antes);
  const { data } = await q;
  return ((data ?? []) as Mensagem[]).reverse();
}
