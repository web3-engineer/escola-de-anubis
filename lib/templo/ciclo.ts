import * as A from "astronomy-engine";
import { luaDoDia, NOME_FASE, type FaseLua } from "@/lib/astro/luaDoDia";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import { dataEmSaoPaulo, dataPorExtenso, diaDaSemana, faseDoCiclo, proximasFases } from "./dia";

const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
const UM_DIA = 86_400_000;

/** "2026-12-24", no dia de São Paulo. */
export function isoDoDia(d: Date): string {
  const { ano, mes, dia } = dataEmSaoPaulo(d);
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** O meio-dia de São Paulo de uma data. */
export const meioDia = (ano: number, mes: number, dia: number) => new Date(Date.UTC(ano, mes - 1, dia, 15));

export type NoiteDeLua = { iso: string; semana: string; data: string; angulo: number; fase: FaseLua; nome: string; /** A hora do instante exato, quando a fase vira neste dia. */ exata: string | null; signo: string; luz: number };

/** Os instantes exatos das fases, por dia de São Paulo. */
export function viradas(desde: Date, dias: number): Map<string, { fase: FaseLua; hora: string }> {
  return new Map(proximasFases(desde, dias).map((f) => [isoDoDia(f.quando), { fase: f.fase, hora: hora.format(f.quando) }]));
}

export function noiteDeLua(quando: Date, virada?: { fase: FaseLua; hora: string }): NoiteDeLua {
  const { signo, iluminacao } = luaDoDia(quando);
  // No dia em que a fase vira, o dia leva o nome dela, como nos calendários.
  const fase = virada?.fase ?? faseDoCiclo(quando);
  return { iso: isoDoDia(quando), semana: diaDaSemana(quando), data: dataPorExtenso(quando), angulo: Math.round(A.MoonPhase(quando) * 10) / 10, fase, nome: NOME_FASE[fase], exata: virada?.hora ?? null, signo: NOME_SIGNO[signo], luz: Math.round(iluminacao * 100) };
}

/** A Lua de agora e a dos próximos dias, até ela voltar ao mesmo ponto do ciclo. */
export function cicloDaLua(agora: Date, dias = 30): NoiteDeLua[] {
  const { ano, mes, dia } = dataEmSaoPaulo(agora);
  // Uma virada que já passou hoje também conta para o dia de hoje.
  const v = viradas(new Date(Date.UTC(ano, mes - 1, dia, 3)), dias + 1);
  return Array.from({ length: dias }, (_, i) => {
    if (i === 0) return { ...noiteDeLua(agora), exata: v.get(isoDoDia(agora))?.hora ?? null };
    const quando = new Date(meioDia(ano, mes, dia).getTime() + i * UM_DIA);
    return noiteDeLua(quando, v.get(isoDoDia(quando)));
  });
}
