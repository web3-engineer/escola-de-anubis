import { signoDe } from "./signos";
import type { Corpo, Mapa, Signo } from "./tipos";

/** Quanto cada corpo anda, no máximo, em meio dia (graus, arredondado para cima): mapas antigos sem hora só guardam o meio-dia. */
const MEIO_DIA_MAX: Record<Corpo, number> = {
  sol: 0.55, lua: 8.3, mercurio: 1.25, venus: 0.7, marte: 0.45, jupiter: 0.15, saturno: 0.08, urano: 0.04, netuno: 0.03, plutao: 0.03,
};

/**
 * Os signos em que o corpo pode estar, na ordem do dia. Com a hora, um só. Sem ela, mais de um quando ele trocou de signo
 * naquele dia (ou, em mapa antigo, quando pode ter trocado: na dúvida, avisa).
 */
export function signosPossiveis(mapa: Mapa, corpo: Corpo): Signo[] {
  const { lon, signo } = mapa.corpos[corpo];
  if (mapa.horaConhecida) return [signo];
  if (mapa.signosDoDia) return mapa.signosDoDia[corpo] ?? [signo];
  const folga = MEIO_DIA_MAX[corpo];
  return [...new Set([signoDe(lon - folga).signo, signo, signoDe(lon + folga).signo])];
}
