import "server-only";
import { diaLocal, fusoValido } from "@/lib/ritual/dia";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { excluirSuspensos, montarCandidato, type DepsCiclo, type LinhaAviso, type LinhaInscricao, type LinhaPesagem, type LinhaPrefs, type LinhaTiragem } from "./ciclo";
import { enviadorWebPush } from "./enviar";

/** Implementação do ciclo sobre o banco real, com o cliente admin (service role): o cron não tem sessão de usuário. */
export function criarDepsSupabase(): DepsCiclo {
  const sb = criarClienteAdmin();
  const agoraISO = () => new Date().toISOString();

  return {
    async listarCandidatos(agora) {
      const { data, error } = await sb
        .from("notificacao_preferencias")
        .select("user_id, fuso_iana, lembrete_ativo, lembrete_hora, silencio_inicio, silencio_fim, ceu_ativo")
        .or("lembrete_ativo.eq.true,ceu_ativo.eq.true");
      if (error) throw error;
      // Uma linha com fuso corrompido não pode derrubar o ciclo inteiro.
      const validas = ((data ?? []) as LinhaPrefs[]).filter((p) => fusoValido(p.fuso_iana));
      if (validas.length === 0) return [];
      // Quem foi suspenso depois de ligar o lembrete não pode continuar recebendo.
      const { data: suspensos, error: erroSusp } = await sb.from("profiles").select("id").in("id", validas.map((p) => p.user_id)).eq("suspenso", true);
      if (erroSusp) throw erroSusp;
      const prefs = excluirSuspensos(validas, ((suspensos ?? []) as { id: string }[]).map((l) => l.id));
      if (prefs.length === 0) return [];

      const ids = prefs.map((p) => p.user_id);
      const dias = [...new Set(prefs.map((p) => diaLocal(agora, p.fuso_iana)))];
      const [insc, avisos, tiragens, pesagens] = await Promise.all([
        sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas").in("user_id", ids),
        sb.from("notificacoes").select("user_id, tipo, dia, push_em").in("user_id", ids).in("dia", dias),
        // Últimas 48 h: cobre o "dia de hoje" de qualquer fuso e as 12 horas da balança.
        sb.from("ritual_tiragens").select("user_id, dia, criado_em").in("user_id", ids).gte("criado_em", new Date(agora.getTime() - 48 * 3600 * 1000).toISOString()),
        sb.from("pesagens").select("user_id, dia, criado_em").in("user_id", ids).gte("criado_em", new Date(agora.getTime() - 48 * 3600 * 1000).toISOString()),
      ]);
      for (const r of [insc, avisos, tiragens, pesagens]) if (r.error) throw r.error;

      return prefs.map((p) => montarCandidato(agora, p, (insc.data ?? []) as LinhaInscricao[], (avisos.data ?? []) as LinhaAviso[], (tiragens.data ?? []) as LinhaTiragem[], (pesagens.data ?? []) as LinhaPesagem[]));
    },

    async gravarAviso(userId, a) {
      const { error } = await sb.from("notificacoes").insert({ user_id: userId, tipo: a.tipo, titulo: a.titulo, corpo: a.corpo, href: a.href, dia: a.dia });
      if (!error) return true;
      if (error.code === "23505") return false; // índice único: já havia aviso deste tipo neste dia
      throw error;
    },

    async marcarPush(userId, a) {
      await sb.from("notificacoes").update({ push_em: agoraISO() }).eq("user_id", userId).eq("tipo", a.tipo).eq("dia", a.dia);
    },

    async aplicarEnvio(r) {
      if (r.removidas.length) await sb.from("push_inscricoes").delete().in("id", r.removidas);
      if (r.ok.length) await sb.from("push_inscricoes").update({ falhas: 0, ultimo_envio_em: agoraISO() }).in("id", r.ok);
      if (r.falhou.length) {
        const { data } = await sb.from("push_inscricoes").select("id, falhas").in("id", r.falhou);
        for (const l of (data ?? []) as { id: string; falhas: number }[]) await sb.from("push_inscricoes").update({ falhas: l.falhas + 1 }).eq("id", l.id);
      }
    },

    // Criado sob demanda: um ciclo sem nenhuma inscrição não exige as chaves VAPID.
    enviar: (i, payload) => enviadorWebPush()(i, payload),
  };
}
