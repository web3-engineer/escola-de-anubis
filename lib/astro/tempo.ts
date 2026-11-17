import { DateTime } from "luxon";

/** Converte data/hora local de nascimento (fuso IANA, com horário de verão histórico) em instante UTC. */
export function paraUTC(data: string, hora: string | null, fusoIana: string): Date {
  const dt = DateTime.fromISO(`${data}T${hora ?? "12:00"}`, { zone: fusoIana });
  if (!dt.isValid) throw new Error(`Data/hora inválida: ${data} ${hora} (${fusoIana})`);
  return dt.toUTC().toJSDate();
}
