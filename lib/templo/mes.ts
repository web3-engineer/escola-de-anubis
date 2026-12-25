import * as A from "astronomy-engine";
import { NOME_SIGNO } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import { diasSantosEm } from "@/lib/igreja/diasSantos";
import { alinhamentoDoDia } from "./alinhamento";
import { isoDoDia, meioDia, noiteDeLua, viradas, type NoiteDeLua } from "./ciclo";
import { dataEmSaoPaulo, regenteDoDia, type Regente } from "./dia";

export type Marco = { tipo: "sol" | "estacao" | "igreja"; nome: string; texto: string };
export type DiaEsoterico = { dia: number; /** 0 = domingo. */ semana: number; regente: Regente; lua: NoiteDeLua; sol: string; titulo: string; frase: string; marcos: Marco[] };
export type MesEsoterico = { ano: number; mes: number; dias: DiaEsoterico[] };

/** Quantos meses para trás e para a frente o calendário abre. */
export const ALCANCE = 12;

/** Lê "2027-01". Fora do formato ou do alcance, devolve o mês de hoje. */
export function lerMes(bruto: string | undefined, agora: Date): { ano: number; mes: number } {
  const hoje = dataEmSaoPaulo(agora);
  const m = /^(\d{4})-(\d{2})$/.exec(bruto ?? "");
  const ano = Number(m?.[1]), mes = Number(m?.[2]);
  const longe = (ano - hoje.ano) * 12 + mes - hoje.mes;
  return m && mes >= 1 && mes <= 12 && Math.abs(longe) <= ALCANCE ? { ano, mes } : { ano: hoje.ano, mes: hoje.mes };
}

/** O endereço do mês que fica `passo` meses adiante, ou null quando sai do alcance. */
export function mesVizinho(ano: number, mes: number, passo: number, agora: Date): string | null {
  const total = ano * 12 + mes - 1 + passo, hoje = dataEmSaoPaulo(agora);
  if (Math.abs(total - (hoje.ano * 12 + hoje.mes - 1)) > ALCANCE) return null;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** As estações como são vividas no Brasil. */
const ESTACOES = [
  ["mar_equinox", "Equinócio de outono", "O dia e a noite têm o mesmo tamanho. A luz começa a se recolher."],
  ["jun_solstice", "Solstício de inverno", "A noite mais longa do ano. Daqui em diante a luz volta."],
  ["sep_equinox", "Equinócio de primavera", "O dia e a noite se igualam outra vez. A terra desperta."],
  ["dec_solstice", "Solstício de verão", "O dia mais longo do ano. O Sol chega à sua altura maior."],
] as const;

function marcosDoSol(ano: number, mes: number): Map<string, Marco[]> {
  const inicio = new Date(Date.UTC(ano, mes - 1, 1, 3)), porDia = new Map<string, Marco[]>();
  const por = (d: Date, m: Marco) => porDia.set(isoDoDia(d), [...(porDia.get(isoDoDia(d)) ?? []), m]);
  const estacoes = A.Seasons(ano);
  for (const [chave, nome, texto] of ESTACOES) por(estacoes[chave].date, { tipo: "estacao", nome, texto });
  // O Sol troca de signo uma vez por mês, ou quase: procura a próxima entrada a partir do dia 1.
  const alvo = (Math.floor(A.SunPosition(inicio).elon / 30) + 1) * 30 % 360;
  const entrada = A.SearchSunLongitude(alvo, inicio, 33)?.date;
  if (entrada) {
    const signo = NOME_SIGNO[signoDe(alvo + 0.01).signo];
    por(entrada, { tipo: "sol", nome: `O Sol entra em ${signo}`, texto: `Por cerca de trinta dias, a luz do mundo passa por ${signo}.` });
  }
  return porDia;
}

/** O mês inteiro: cada dia com o regente, o arcanjo, a Lua, o Sol, o encontro mais forte do céu e o que se celebra. Hoje mostra a Lua desta hora; os outros dias, a do meio-dia. */
export function mesEsoterico(ano: number, mes: number, agora?: Date): MesEsoterico {
  const quantos = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const luas = viradas(new Date(Date.UTC(ano, mes - 1, 1, 3)), quantos), sol = marcosDoSol(ano, mes), santos = diasSantosEm(ano);
  const hoje = agora && isoDoDia(agora);
  const dias = Array.from({ length: quantos }, (_, i): DiaEsoterico => {
    const quando = meioDia(ano, mes, i + 1), iso = isoDoDia(quando), { astros, titulo, frase } = alinhamentoDoDia(quando);
    const igreja = santos.filter((s) => s.iso === iso).map((s): Marco => ({ tipo: "igreja", nome: s.nome, texto: s.texto }));
    return {
      dia: i + 1,
      semana: quando.getUTCDay(),
      regente: regenteDoDia(quando),
      lua: agora && iso === hoje ? { ...noiteDeLua(agora), exata: luas.get(iso)?.hora ?? null } : noiteDeLua(quando, luas.get(iso)),
      sol: NOME_SIGNO[astros.find((a) => a.corpo === "sol")!.signo],
      titulo,
      frase: frase.replace(/^Hoje /, "Neste dia, ").replace("de hoje", "deste dia"),
      marcos: [...igreja, ...(sol.get(iso) ?? [])],
    };
  });
  return { ano, mes, dias };
}
