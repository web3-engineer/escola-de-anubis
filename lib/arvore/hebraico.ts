import * as A from "astronomy-engine";
import { DateTime } from "luxon";
import { paraUTC } from "@/lib/astro/tempo";
import type { Signo } from "@/lib/astro/tipos";

export type Nascimento = { data: string; hora: string | null; lat: number; lon: number; fusoIana: string };
export type DataHebraica = { dia: number; mes: string; ano: number; signo: Signo };

/** Nome do mês no calendário do JavaScript → como a Escola o escreve e o signo que o Sefer Yetzirah lhe dá (cap. 5). */
const MESES: Record<string, { mes: string; signo: Signo }> = {
  Nisan: { mes: "Nisan", signo: "aries" },
  Iyar: { mes: "Iyar", signo: "touro" },
  Sivan: { mes: "Sivan", signo: "gemeos" },
  Tamuz: { mes: "Tamuz", signo: "cancer" },
  Av: { mes: "Av", signo: "leao" },
  Elul: { mes: "Elul", signo: "virgem" },
  Tishri: { mes: "Tishrei", signo: "libra" },
  Heshvan: { mes: "Cheshvan", signo: "escorpiao" },
  Kislev: { mes: "Kislev", signo: "sagitario" },
  Tevet: { mes: "Tevet", signo: "capricornio" },
  Shevat: { mes: "Shevat", signo: "aquario" },
  Adar: { mes: "Adar", signo: "peixes" },
  // O livro não fala do mês extra dos anos de treze luas; dar Peixes aos dois é convenção da Escola.
  "Adar I": { mes: "Adar I", signo: "peixes" },
  "Adar II": { mes: "Adar II", signo: "peixes" },
};

const FORMATO = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Data civil (AAAA-MM-DD) → data hebraica do período de luz daquele dia. */
export function dataHebraica(data: string): DataHebraica {
  const p = Object.fromEntries(FORMATO.formatToParts(new Date(`${data}T12:00:00Z`)).map((x) => [x.type, x.value]));
  const m = MESES[p.month ?? ""];
  if (!m) throw new Error(`Mês hebraico desconhecido: ${p.month}`);
  return { dia: Number(p.day), ano: Number.parseInt(p.year!, 10), ...m };
}

const diaSeguinte = (data: string) => DateTime.fromISO(data, { zone: "utc" }).plus({ days: 1 }).toISODate()!;

/** O Sol já tinha se posto (borda superior abaixo do horizonte) no lugar e na hora do nascimento? */
function depoisDoPorDoSol(n: Nascimento & { hora: string }): boolean {
  if (Number(n.hora.slice(0, 2)) < 12) return false; // antes do meio-dia, a noite ainda é a do dia hebraico que corre
  const t = A.MakeTime(paraUTC(n.data, n.hora, n.fusoIana));
  const observador = new A.Observer(n.lat, n.lon, 0);
  const e = A.Equator(A.Body.Sun, t, observador, true, true);
  return A.Horizon(t, observador, e.ra, e.dec).altitude < -0.833;
}

/**
 * O dia hebraico começa ao pôr do sol. Com a hora, uma data só; sem ela, duas quando o mês virava naquela noite
 * (senão só a do dia, e o número do dia fica em aberto: `diaCerto` falso).
 */
export function nascimentoHebraico(n: Nascimento): { datas: DataHebraica[]; diaCerto: boolean } {
  const doDia = dataHebraica(n.data);
  const daNoite = dataHebraica(diaSeguinte(n.data));
  if (n.hora) return { datas: [depoisDoPorDoSol({ ...n, hora: n.hora }) ? daNoite : doDia], diaCerto: true };
  return { datas: doDia.mes === daNoite.mes ? [doDia] : [doDia, daNoite], diaCerto: false };
}
