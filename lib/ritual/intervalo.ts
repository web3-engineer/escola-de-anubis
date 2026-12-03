import { DateTime } from "luxon";

/** Intervalo entre tiragens, igual à regra do banco (ritual_tirar). */
export const INTERVALO_TIRAGENS_MS = 18 * 3600 * 1000;

/** Quando o baralho reabre (ISO, UTC) se a última tiragem foi há menos de 18 horas; senão, null. */
export function baralhoReabreEm(ultimaCriadaEm: string | undefined, agora: Date): string | null {
  const criada = ultimaCriadaEm ? Date.parse(ultimaCriadaEm) : NaN;
  if (Number.isNaN(criada)) return null;
  const reabre = criada + INTERVALO_TIRAGENS_MS;
  return reabre > agora.getTime() ? new Date(reabre).toISOString() : null;
}

const DESCANSANDO = "O baralho está descansando: o próximo ritual abre em breve.";

/**
 * Mensagem para a recusa por intervalo (18 horas entre tiragens), com a hora em que o baralho reabre no fuso da pessoa.
 * `reabreISO` vem do DETAIL da exceção do banco; sem ele (ou ilegível) a mensagem não inventa uma hora.
 */
export function mensagemDeIntervalo(reabreISO: string | undefined, agora: Date, fuso: string): string {
  const reabre = reabreISO ? DateTime.fromISO(reabreISO, { zone: "utc" }).setZone(fuso) : null;
  if (!reabre?.isValid) return DESCANSANDO;
  const dias = Math.round(reabre.startOf("day").diff(DateTime.fromJSDate(agora).setZone(fuso).startOf("day"), "days").days);
  return `O baralho reabre ${dias <= 0 ? "hoje" : "amanhã"} às ${reabre.toFormat("HH:mm")}.`;
}
