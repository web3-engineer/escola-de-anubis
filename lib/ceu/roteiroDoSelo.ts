import { CORPOS, type Mapa, type Signo } from "@/lib/astro/tipos";
import { luaAoSol } from "@/lib/desperto/porta";

/** Uma parada da viagem pelo Selo (ver viagem.ts). */
export type Parada = { tipo: "sol" | "lua" | "asc" | "nodo"; signos: Signo[] } | { tipo: "raio" | "capitulo"; n: number };
export type Marca = { glifo: string; lon: number };
export type Viagem = { paradas: Parada[]; marcas: Marca[]; /** Onde estão hoje o Sol, a Lua e os planetas, em volta das marcas da pessoa. */ agora?: Marca[]; /** Ângulo da Lua à frente do Sol, em graus: a fase. */ luaAoSol: number };

/** Sol, Lua, Ascendente e Nodo Norte da pessoa: os pontos que o Selo liga. */
export const marcasDoMapa = (mapa: Mapa): Marca[] => [
  ...CORPOS.slice(0, 2).map((c) => ({ glifo: c === "sol" ? "☉" : "☽", lon: mapa.corpos[c].lon })),
  ...(mapa.asc === null ? [] : [{ glifo: "↑", lon: mapa.asc }]),
  { glifo: "☊", lon: mapa.nodoNorte.lon },
];

/** Do céu guardado da pessoa para o roteiro da câmera. */
export function roteiroDoSelo(mapa: Mapa, revelacoes: { chave: string; signos?: Signo[] }[], capitulo: number): Viagem {
  return {
    paradas: revelacoes.map((r): Parada => {
      if (r.chave === "raio") return { tipo: "raio", n: mapa.raios.dominante };
      if (r.chave === "capitulo") return { tipo: "capitulo", n: capitulo };
      return { tipo: r.chave as "sol", signos: r.signos ?? [] };
    }),
    marcas: marcasDoMapa(mapa),
    luaAoSol: luaAoSol(mapa),
  };
}
