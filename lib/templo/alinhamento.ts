import { aspectoNatal, type AspectoNatal } from "@/lib/astro/aspectos";
import { longitudeEm } from "@/lib/astro/mapa";
import { GLIFO_CORPO, NOME_CORPO, NOME_SIGNO } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Signo } from "@/lib/astro/tipos";
import { dataEmSaoPaulo, type Planeta } from "./dia";

/** Os sete céus, do mais baixo ao mais alto (ordem caldeia). */
export const SETE_CEUS: readonly Planeta[] = ["lua", "mercurio", "venus", "sol", "marte", "jupiter", "saturno"];

export type Astro = { corpo: Planeta; nome: string; glifo: string; lon: number; signo: Signo };
export type Encontro = { a: Planeta; b: Planeta; aspecto: AspectoNatal["aspecto"]; orbe: number };
export type Alinhamento = { astros: Astro[]; encontros: Encontro[]; titulo: string; frase: string };

/** O que cada astro move na pessoa. */
const MOVE: Record<Planeta, string> = { sol: "a vontade", lua: "o sentir", mercurio: "a mente", venus: "o amor", marte: "a coragem", jupiter: "a fé", saturno: "o tempo" };
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const TITULO: Record<Encontro["aspecto"], (a: string, b: string) => string> = {
  conjunção: (a, b) => `${a} e ${b} se encontram`,
  sextil: (a, b) => `${a} e ${b} se dão as mãos`,
  quadratura: (a, b) => `${a} e ${b} se cruzam`,
  trígono: (a, b) => `${a} e ${b} em harmonia`,
  oposição: (a, b) => `${a} e ${b} frente a frente`,
};
const FRASE: Record<Encontro["aspecto"], (a: string, b: string) => string> = {
  conjunção: (a, b) => `Hoje ${a} e ${b} falam com uma voz só. Escute antes de agir.`,
  sextil: (a, b) => `${maiuscula(a)} abre uma porta para ${b}. Um gesto pequeno basta para atravessar.`,
  quadratura: (a, b) => `${maiuscula(a)} e ${b} puxam para lados diferentes. O atrito de hoje também lapida.`,
  trígono: (a, b) => `${maiuscula(a)} e ${b} correm no mesmo rio. Deixe fluir.`,
  oposição: (a, b) => `${maiuscula(a)} e ${b} se olham de longe. O equilíbrio mora no meio.`,
};

/** Onde estão os sete astros hoje (ao meio-dia de São Paulo, para o dia inteiro ver o mesmo céu) e o encontro mais exato entre eles. */
export function alinhamentoDoDia(agora: Date): Alinhamento {
  const { ano, mes, dia } = dataEmSaoPaulo(agora);
  const meioDia = new Date(Date.UTC(ano, mes - 1, dia, 15));
  const astros = SETE_CEUS.map((corpo) => {
    const lon = longitudeEm(corpo, meioDia);
    return { corpo, nome: NOME_CORPO[corpo], glifo: `${GLIFO_CORPO[corpo]}︎`, lon, signo: signoDe(lon).signo };
  });
  const encontros: Encontro[] = [];
  astros.forEach((a, i) => astros.slice(i + 1).forEach((b) => {
    const r = aspectoNatal(a.lon, b.lon);
    if (r) encontros.push({ a: a.corpo, b: b.corpo, ...r });
  }));
  encontros.sort((x, y) => x.orbe - y.orbe);
  const forte = encontros[0];
  if (!forte) {
    const lua = astros[0]!;
    return { astros, encontros, titulo: `A Lua caminha por ${NOME_SIGNO[lua.signo]}`, frase: "Os astros seguem cada um o seu passo. É um bom dia para seguir o seu." };
  }
  return { astros, encontros, titulo: TITULO[forte.aspecto](NOME_CORPO[forte.a], NOME_CORPO[forte.b]), frase: FRASE[forte.aspecto](MOVE[forte.a], MOVE[forte.b]) };
}
