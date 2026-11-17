import { SIGNOS, type Signo } from "./tipos";

export const norm360 = (x: number) => ((x % 360) + 360) % 360;

export function signoDe(lon: number): { signo: Signo; grau: number } {
  const l = norm360(lon);
  const i = Math.floor(l / 30);
  return { signo: SIGNOS[i], grau: Math.round((l - i * 30) * 1e6) / 1e6 };
}

/**
 * Raio de cada signo = raio do seu regente esotérico (Alice Bailey).
 * Áries→Mercúrio 4, Touro→Vulcano 1, Gêmeos→Vênus 5, Câncer→Netuno 6, Leão→Sol 2, Virgem→Lua 4,
 * Libra→Urano 7, Escorpião→Marte 6, Sagitário→Terra 3, Capricórnio→Saturno 3, Aquário→Júpiter 2, Peixes→Plutão 1.
 */
const RAIO: Record<Signo, number> = {
  aries: 4, touro: 1, gemeos: 5, cancer: 6, leao: 2, virgem: 4,
  libra: 7, escorpiao: 6, sagitario: 3, capricornio: 3, aquario: 2, peixes: 1,
};

export const raioDoSigno = (s: Signo) => RAIO[s];
