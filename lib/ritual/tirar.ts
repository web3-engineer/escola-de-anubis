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

export { INTERVALO_TIRAGENS_MS, baralhoReabreEm, mensagemDeIntervalo } from "./intervalo";
