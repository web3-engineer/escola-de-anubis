import { DateTime } from "luxon";

/** Nome IANA que o Luxon reconhece (ex.: "America/Fortaleza"). */
export function fusoValido(fuso: string): boolean {
  if (!/^[A-Za-z0-9_+/-]{1,64}$/.test(fuso)) return false;
  return DateTime.now().setZone(fuso).isValid;
}

/** Data local ("YYYY-MM-DD") de um instante no fuso informado. */
export function diaLocal(agora: Date, fusoIana: string): string {
  const dt = DateTime.fromJSDate(agora).setZone(fusoIana);
  if (!dt.isValid) throw new Error(`Fuso inválido: ${fusoIana}`);
  return dt.toISODate()!;
}
