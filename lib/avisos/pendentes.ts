import { DateTime } from "luxon";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarDepsSupabase } from "./ciclo.supabase";
import { emSilencio } from "./decidir";
import { enviarPush, type InscricaoPush } from "./enviar";

export type AvisoPendente = { id: string; user_id: string; tipo: string; titulo: string; corpo: string; href: string };
export type Horario = { fuso_iana: string; silencio_inicio: string; silencio_fim: string; forum_ativo?: boolean };

/** Depois de dois dias a novidade já não é novidade: o aviso continua na caixa, mas não chama mais o aparelho. */
const VALIDADE_MS = 48 * 3_600_000;

/** Quem pode ser chamado agora: tem aparelho ligado, não está suspenso e não está no horário de silêncio. */
export function prontosParaChamar(agora: Date, avisos: AvisoPendente[], horarios: Map<string, Horario>, comAparelho: Set<string>, suspensos: Set<string>): AvisoPendente[] {
  return avisos.filter((a) => {
    if (!comAparelho.has(a.user_id) || suspensos.has(a.user_id)) return false;
    const h = horarios.get(a.user_id);
    if (DA_TRIBO.includes(a.tipo) && h?.forum_ativo === false) return false;
    const local = DateTime.fromJSDate(agora).setZone(h?.fuso_iana ?? "America/Sao_Paulo");
    if (!local.isValid) return false;
    return !emSilencio(local.toFormat("HH:mm"), (h?.silencio_inicio ?? "22:00").slice(0, 5), (h?.silencio_fim ?? "08:00").slice(0, 5));
  });
}

type Aparelho = InscricaoPush & { user_id: string };
const LEVA = 200;

/** O que chama o aparelho assim que acontece. Os da tribo respeitam a opção "Fórum e mensagens" do perfil. */
const DA_TRIBO = ["forum", "mensagem", "comentario", "seguidor", "live"];
const TIPOS = ["estudo", "rascunho", "curadoria", ...DA_TRIBO];

/** Os aparelhos ligados, juntos por pessoa: quem tem dois recebe nos dois. */
async function aparelhosPorPessoa(sb: ReturnType<typeof criarClienteAdmin>, so?: string[]): Promise<Map<string, Aparelho[]>> {
  const mapa = new Map<string, Aparelho[]>();
  for (let de = 0; ; de += LEVA) {
    const q = sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas");
    const { data, error } = await (so ? q.in("user_id", so) : q).order("id").range(de, de + LEVA - 1);
    if (error) throw error;
    for (const a of (data ?? []) as Aparelho[]) mapa.set(a.user_id, [...(mapa.get(a.user_id) ?? []), a]);
    if ((data ?? []).length < LEVA) return mapa;
  }
}

/** Chama os aparelhos para o que acabou de acontecer. Roda na hora (com `so`, só para essas pessoas) e, para quem dormia, a cada 15 minutos. */
export async function enviarAvisosPendentes(agora: Date, so?: string[]): Promise<number> {
  const sb = criarClienteAdmin();
  const deps = criarDepsSupabase();
  // Parte de quem tem aparelho ligado: é quase sempre bem menos gente do que recebeu o aviso na caixa.
  const aparelhos = await aparelhosPorPessoa(sb, so);
  const pessoas = [...aparelhos.keys()];
  let enviados = 0;
  for (let de = 0; de < pessoas.length; de += LEVA) {
    const ids = pessoas.slice(de, de + LEVA);
    const [avisos, prefs, fora] = await Promise.all([
      sb.from("notificacoes").select("id, user_id, tipo, titulo, corpo, href").in("tipo", TIPOS).is("push_em", null).is("lida_em", null).in("user_id", ids).gte("criada_em", new Date(agora.getTime() - VALIDADE_MS).toISOString()),
      sb.from("notificacao_preferencias").select("user_id, fuso_iana, silencio_inicio, silencio_fim, forum_ativo").in("user_id", ids),
      sb.from("profiles").select("id").in("id", ids).eq("suspenso", true),
    ]);
    for (const r of [avisos, prefs, fora]) if (r.error) throw r.error;
    const horarios = new Map(((prefs.data ?? []) as (Horario & { user_id: string })[]).map((p) => [p.user_id, p]));
    for (const a of prontosParaChamar(agora, (avisos.data ?? []) as AvisoPendente[], horarios, new Set(ids), new Set(((fora.data ?? []) as { id: string }[]).map((x) => x.id)))) {
      // Reserva antes de enviar: o envio da publicação e o do agendador podem se cruzar.
      const reserva = await sb.from("notificacoes").update({ push_em: agora.toISOString() }).eq("id", a.id).is("push_em", null).select("id");
      if (reserva.error || !reserva.data?.length) continue;
      const soltar = () => sb.from("notificacoes").update({ push_em: null }).eq("id", a.id);
      try {
        const r = await enviarPush(aparelhos.get(a.user_id)!, a, deps.enviar);
        await deps.aplicarEnvio(r);
        if (r.ok.length) enviados += 1;
        else if (r.falhou.length) await soltar();
      } catch (e) {
        await soltar();
        throw e;
      }
    }
  }
  return enviados;
}
