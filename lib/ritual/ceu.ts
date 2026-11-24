import { luaDoDia, type FaseLua } from "@/lib/astro/luaDoDia";
import { longitudeEm } from "@/lib/astro/mapa";
import type { Corpo, Mapa, Signo } from "@/lib/astro/tipos";

export type Aspecto = "conjuncao" | "sextil" | "quadratura" | "trigono" | "oposicao";
export type Transito = { corpo: Corpo; aspecto: Aspecto; alvo: "sol" | "lua" | "asc"; orbe: number };
export type CeuDoDia = { lua: { signo: Signo; fase: FaseLua }; transito: Transito | null };

/** Orbes fixos, em graus: conjunção e oposição 3°, quadratura e trígono 2,5°, sextil 2°. */
const ASPECTOS: { aspecto: Aspecto; angulo: number; orbe: number }[] = [
  { aspecto: "conjuncao", angulo: 0, orbe: 3 },
  { aspecto: "sextil", angulo: 60, orbe: 2 },
  { aspecto: "quadratura", angulo: 90, orbe: 2.5 },
  { aspecto: "trigono", angulo: 120, orbe: 2.5 },
  { aspecto: "oposicao", angulo: 180, orbe: 3 },
];

/** Em ordem de desempate: o primeiro vence quando dois trânsitos têm o mesmo orbe. */
const TRANSITANTES: Corpo[] = ["sol", "lua", "mercurio", "venus", "marte", "saturno"];

/** Aspecto formado entre duas longitudes (0–360), com o desvio exato em graus; null fora do orbe. */
export function aspectoEntre(lonA: number, lonB: number): { aspecto: Aspecto; orbe: number } | null {
  let separacao = Math.abs((((lonA - lonB) % 360) + 360) % 360);
  if (separacao > 180) separacao = 360 - separacao;
  let melhor: { aspecto: Aspecto; orbe: number } | null = null;
  for (const a of ASPECTOS) {
    const orbe = Math.abs(separacao - a.angulo);
    if (orbe <= a.orbe && (!melhor || orbe < melhor.orbe)) melhor = { aspecto: a.aspecto, orbe };
  }
  return melhor;
}

/**
 * Camada do céu do dia: a Lua (signo e fase) e, quando há mapa, o trânsito mais exato sobre o Sol, a Lua
 * ou o Ascendente natais. Sem hora conhecida, posições e trânsitos natais não são tratados como exatos.
 */
export function calcularCeu(agora: Date, mapa: Mapa | null): CeuDoDia {
  const l = luaDoDia(agora);
  const lua = { signo: l.signo, fase: l.fase };
  if (!mapa || !mapa.horaConhecida) return { lua, transito: null };

  const alvos: ["sol" | "lua" | "asc", number][] = [
    ["sol", mapa.corpos.sol.lon],
    ["lua", mapa.corpos.lua.lon],
  ];
  if (mapa.asc !== null) alvos.push(["asc", mapa.asc]);

  let transito: Transito | null = null;
  for (const corpo of TRANSITANTES) {
    const lon = longitudeEm(corpo, agora);
    for (const [alvo, lonAlvo] of alvos) {
      const a = aspectoEntre(lon, lonAlvo);
      if (a && (!transito || a.orbe < transito.orbe)) transito = { corpo, alvo, aspecto: a.aspecto, orbe: a.orbe };
    }
  }
  return { lua, transito };
}
