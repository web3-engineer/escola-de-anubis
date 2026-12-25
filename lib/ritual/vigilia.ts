import * as A from "astronomy-engine";
import { DateTime } from "luxon";

/** Um dia do mês na Vigília: se houve ritual e a fase da Lua (0 = nova, 0,5 = cheia, volta a 1 na nova seguinte). */
export type DiaVigilia = { dia: number; feito: boolean; fase: number };

/**
 * Os dias de um mês ("YYYY-MM") com a marca de quem fez o ritual ("YYYY-MM-DD") e a fase da Lua ao meio-dia UTC.
 * Não há contagem de sequência: dia sem ritual só fica apagado.
 */
export function diasDoMes(mes: string, diasFeitos: string[]): DiaVigilia[] {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error(`Mês inválido: ${mes} (use YYYY-MM)`);
  const [ano, m] = mes.split("-").map(Number) as [number, number];
  const total = DateTime.utc(ano, m, 1).daysInMonth!;
  const feitos = new Set(diasFeitos);
  return Array.from({ length: total }, (_, i) => {
    const dia = i + 1;
    const iso = `${mes}-${String(dia).padStart(2, "0")}`;
    const fase = A.MoonPhase(new Date(`${iso}T12:00:00Z`)) / 360;
    return { dia, feito: feitos.has(iso), fase };
  });
}
