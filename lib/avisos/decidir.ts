import { DateTime } from "luxon";

/** Largura da janela, em minutos, em que o cron (que roda a cada 15 min) pode disparar o lembrete. */
export const JANELA_MIN = 15;

export type Prefs = {
  lembreteAtivo: boolean;
  /** "HH:mm" (ou "HH:mm:ss", como o banco devolve) */
  lembreteHora: string;
  silencioInicio: string;
  silencioFim: string;
  ceuAtivo: boolean;
  /** Fuso do aparelho (IANA), não o do nascimento. */
  fusoIana: string;
};

export type EventoCeu = { tipo: "lua-nova" | "lua-cheia" | "eclipse"; texto: string };

export type EntradaDecisao = {
  agora: Date;
  prefs: Prefs;
  temTiragemHoje: boolean;
  temPesagemHoje: boolean;
  temPush: boolean;
  jaAvisadoHoje: { ritual: boolean; ceu: boolean; balanca: boolean; pushHoje: boolean };
  eventoCeuHoje: EventoCeu | null;
};

export type Aviso = { tipo: "ritual" | "ceu" | "balanca"; titulo: string; corpo: string; href: string; push: boolean; dia: string };

const minutos = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
};

/** O horário cai na janela de silêncio? A janela pode cruzar a meia-noite (22:00–08:00); início = fim significa sem silêncio. */
export function emSilencio(hhmm: string, inicio: string, fim: string): boolean {
  const m = minutos(hhmm);
  const a = minutos(inicio);
  const b = minutos(fim);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

/** Um lembrete só pode ser marcado fora do silêncio. */
export function horaPermitida(hhmm: string, inicio: string, fim: string): boolean {
  return !emSilencio(hhmm, inicio, fim);
}

/**
 * Quais avisos esta pessoa recebe agora. Regras: opt-in, janela de 15 min a partir da hora escolhida, nunca no silêncio,
 * nada se a carta e a pesagem do dia estão feitas (o ritual lembra da carta; a balança, da pesagem), um aviso de cada tipo por dia local e no máximo um push por dia (o céu tem prioridade;
 * o outro vira só aviso na caixa). Os textos são genéricos: nunca nome de carta nem dado do mapa.
 */
export function decidirAvisos(e: EntradaDecisao): Aviso[] {
  const local = DateTime.fromJSDate(e.agora).setZone(e.prefs.fusoIana);
  const hhmm = local.toFormat("HH:mm");
  const dia = local.toISODate()!;
  const inicioJanela = minutos(e.prefs.lembreteHora);
  const naJanela = minutos(hhmm) >= inicioJanela && minutos(hhmm) < inicioJanela + JANELA_MIN;
  if (!naJanela || emSilencio(hhmm, e.prefs.silencioInicio, e.prefs.silencioFim)) return [];

  const avisos: Omit<Aviso, "push">[] = [];
  if (e.prefs.ceuAtivo && e.eventoCeuHoje && !e.jaAvisadoHoje.ceu) {
    avisos.push({ tipo: "ceu", titulo: "Escola de Anúbis", corpo: e.eventoCeuHoje.texto, href: "/ritual", dia });
  }
  if (e.prefs.lembreteAtivo && !e.temTiragemHoje && !e.jaAvisadoHoje.ritual) {
    const corpo = e.temPesagemHoje ? "Seu ritual de hoje está pronto." : "Seu ritual e sua pesagem de hoje estão prontos.";
    avisos.push({ tipo: "ritual", titulo: "Escola de Anúbis", corpo, href: "/ritual", dia });
  }
  // A balança só ganha aviso próprio quando a carta já foi tirada; se as duas faltam, o aviso do ritual já cobre as duas.
  if (e.prefs.lembreteAtivo && e.temTiragemHoje && !e.temPesagemHoje && !e.jaAvisadoHoje.balanca) {
    avisos.push({ tipo: "balanca", titulo: "Escola de Anúbis", corpo: "A balança espera o seu coração.", href: "/balanca", dia });
  }

  let pushLivre = e.temPush && !e.jaAvisadoHoje.pushHoje;
  return avisos.map((a) => {
    const push = pushLivre;
    pushLivre = false;
    return { ...a, push };
  });
}
