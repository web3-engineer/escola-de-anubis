import { diaLocal } from "@/lib/ritual/dia";
import { decidirAvisos, type Aviso, type Prefs } from "./decidir";
import { enviarPush, type EnviadorPush, type InscricaoPush, type ResultadoEnvio } from "./enviar";

export type Candidato = {
  userId: string;
  prefs: Prefs;
  temTiragemHoje: boolean;
  temPesagemHoje: boolean;
  jaAvisadoHoje: { ritual: boolean; ceu: boolean; balanca: boolean; pushHoje: boolean };
  inscricoes: InscricaoPush[];
};

/** Tudo o que o ciclo precisa do mundo de fora; o banco real fica em ciclo.supabase.ts. */
export type DepsCiclo = {
  listarCandidatos(agora: Date): Promise<Candidato[]>;
  /** false quando o índice único do banco barrou (aviso do mesmo tipo no mesmo dia: o cron rodou de novo). */
  gravarAviso(userId: string, aviso: Aviso): Promise<boolean>;
  marcarPush(userId: string, aviso: Aviso): Promise<void>;
  /** Apaga as inscrições removidas, soma falha às que falharam e zera as que deram certo. */
  aplicarEnvio(resultado: ResultadoEnvio): Promise<void>;
  enviar: EnviadorPush;
};

/**
 * Um ciclo do agendador (roda a cada 15 minutos): decide, grava na caixa e só então envia o push. Se a gravação
 * é barrada como duplicata, nada é enviado. O erro de uma pessoa não interrompe as outras.
 * Eventos do céu (Lua nova/cheia/eclipses) entram na Fase 2; por ora `eventoCeuHoje` é sempre null.
 */
export async function executarCiclo(agora: Date, deps: DepsCiclo): Promise<{ avisos: number; pushes: number }> {
  let avisos = 0;
  let pushes = 0;
  for (const c of await deps.listarCandidatos(agora)) {
    try {
      const decididos = decidirAvisos({
        agora,
        prefs: c.prefs,
        temTiragemHoje: c.temTiragemHoje,
        temPesagemHoje: c.temPesagemHoje,
        temPush: c.inscricoes.length > 0,
        jaAvisadoHoje: c.jaAvisadoHoje,
        eventoCeuHoje: null,
      });
      for (const a of decididos) {
        if (!(await deps.gravarAviso(c.userId, a))) continue;
        avisos += 1;
        if (!a.push) continue;
        const r = await enviarPush(c.inscricoes, a, deps.enviar);
        await deps.aplicarEnvio(r);
        if (r.ok.length > 0) {
          await deps.marcarPush(c.userId, a);
          pushes += 1;
        }
      }
    } catch (e) {
      console.error("ciclo de avisos: falha ao processar uma pessoa:", e instanceof Error ? e.message : e);
    }
  }
  return { avisos, pushes };
}

// ── linhas do banco (colunas em snake_case) ──
export type LinhaPrefs = { user_id: string; fuso_iana: string; lembrete_ativo: boolean; lembrete_hora: string; silencio_inicio: string; silencio_fim: string; ceu_ativo: boolean };
export type LinhaInscricao = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; falhas: number };
export type LinhaAviso = { user_id: string; tipo: string; dia: string; push_em: string | null };
export type LinhaPesagem = { user_id: string; dia: string; criado_em: string };
export type LinhaTiragem = { user_id: string; dia: string; criado_em: string };

/** Pessoas suspensas não recebem lembrete. */
export function excluirSuspensos(prefs: LinhaPrefs[], suspensos: string[]): LinhaPrefs[] {
  const fora = new Set(suspensos);
  return prefs.filter((p) => !fora.has(p.user_id));
}

/** O baralho só reabre 18 horas depois da última tiragem (regra do banco); até lá, lembrar do ritual seria um convite recusado. */
const INTERVALO_MS = 18 * 3600 * 1000;
/** Uma pesagem nova só abre 12 horas depois da anterior (regra de `pesagem_gravar`). */
const INTERVALO_PESAGEM_MS = 12 * 3600 * 1000;

/** Junta as linhas do banco de UMA pessoa. "Hoje" é o dia local dela (fuso do aparelho), não o UTC. */
export function montarCandidato(agora: Date, p: LinhaPrefs, inscricoes: LinhaInscricao[], avisos: LinhaAviso[], tiragens: LinhaTiragem[], pesagens: LinhaPesagem[]): Candidato {
  const hoje = diaLocal(agora, p.fuso_iana);
  const meus = avisos.filter((a) => a.user_id === p.user_id && a.dia === hoje);
  return {
    userId: p.user_id,
    prefs: {
      lembreteAtivo: p.lembrete_ativo,
      lembreteHora: p.lembrete_hora,
      silencioInicio: p.silencio_inicio,
      silencioFim: p.silencio_fim,
      ceuAtivo: p.ceu_ativo,
      fusoIana: p.fuso_iana,
    },
    // "Sem ritual disponível": já tirou hoje OU ainda está dentro das 18 horas (a tiragem de 23:00 não pode ser lembrada às 09:00).
    temTiragemHoje: tiragens.some((t) => t.user_id === p.user_id && (t.dia === hoje || agora.getTime() - new Date(t.criado_em).getTime() < INTERVALO_MS)),
    // `dia` da pesagem já é a data local de quem pesou. Dentro das 12 horas a balança ainda está fechada: quem pesou
    // às 23:00 não é chamado às 09:00 para uma pesagem que o banco recusaria.
    temPesagemHoje: pesagens.some((x) => x.user_id === p.user_id && (x.dia === hoje || agora.getTime() - Date.parse(x.criado_em) < INTERVALO_PESAGEM_MS)),
    jaAvisadoHoje: {
      ritual: meus.some((a) => a.tipo === "ritual"),
      ceu: meus.some((a) => a.tipo === "ceu"),
      balanca: meus.some((a) => a.tipo === "balanca"),
      pushHoje: meus.some((a) => a.push_em !== null),
    },
    inscricoes: inscricoes.filter((i) => i.user_id === p.user_id).map(({ id, endpoint, p256dh, auth, falhas }) => ({ id, endpoint, p256dh, auth, falhas })),
  };
}
