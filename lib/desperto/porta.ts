import type { Mapa } from "@/lib/astro/tipos";
import type { NumeroCapitulo } from "./capitulos";

/** Quantos graus a Lua ia à frente do Sol quando a pessoa nasceu: 0 é a Lua nova, 180 é a cheia. */
export const luaAoSol = (mapa: Mapa) => (((mapa.corpos.lua.lon - mapa.corpos.sol.lon) % 360) + 360) % 360;

/**
 * A porta do Caminho em que a pessoa entra: a volta da Lua em sete partes iguais, da nova (O Chamado, a luz que começa)
 * à minguante que se recolhe (O Retorno). Sai só do céu do nascimento, e todas as portas têm a mesma chance.
 */
export const portaDoCeu = (mapa: Mapa) => (Math.min(6, Math.floor(luaAoSol(mapa) / (360 / 7))) + 1) as NumeroCapitulo;

/** Como a Lua estava, em palavras. */
export function luaDoNascimento(mapa: Mapa): "nova" | "crescente" | "cheia" | "minguante" {
  const a = luaAoSol(mapa);
  if (a < 22.5 || a >= 337.5) return "nova";
  if (a < 157.5) return "crescente";
  return a < 202.5 ? "cheia" : "minguante";
}
