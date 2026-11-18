import { diaLocal, fusoValido } from "./dia";

/**
 * A tiragem é "de hoje" só se o seu dia (no fuso em que foi sorteada) é o dia de hoje nesse fuso. Menos de 24 horas
 * não basta: a carta de ontem à noite não vale como a de hoje de manhã. Usado pelo Oráculo e pela pergunta pré-preenchida.
 */
export function tiragemDeHoje<T extends { dia: string; fuso_iana: string }>(t: T | null | undefined, agora: Date): T | null {
  if (!t || !fusoValido(t.fuso_iana)) return null;
  return t.dia === diaLocal(agora, t.fuso_iana) ? t : null;
}
