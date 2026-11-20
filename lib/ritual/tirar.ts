import { DateTime } from "luxon";
import type { Mapa } from "@/lib/astro/tipos";
import { calcularCeu, type CeuDoDia } from "./ceu";
import { diaLocal, fusoValido } from "./dia";

export type ChamadaTirar = { p_entropia: string; p_dia: string; p_fuso: string; p_ceu: CeuDoDia };

export class RitualErro extends Error {
  constructor(readonly codigo: "fuso_invalido" | "entropia_vazia") {
    super(codigo);
    this.name = "RitualErro";
  }
}

const MAX_ENTROPIA = 256;

/** Argumentos da RPC `ritual_tirar`: dia local, fuso validado, entropia do gesto e o céu do dia. */
export function montarChamada(i: { agora: Date; fuso: string; entropia: string; mapa: Mapa | null }): ChamadaTirar {
  if (!fusoValido(i.fuso)) throw new RitualErro("fuso_invalido");
  const entropia = i.entropia.trim().slice(0, MAX_ENTROPIA);
  if (!entropia) throw new RitualErro("entropia_vazia");
  return { p_entropia: entropia, p_dia: diaLocal(i.agora, i.fuso), p_fuso: i.fuso, p_ceu: calcularCeu(i.agora, i.mapa) };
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
