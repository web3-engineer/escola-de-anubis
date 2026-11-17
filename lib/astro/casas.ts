import { norm360 } from "./signos";

const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const tan = (d: number) => Math.tan(d * RAD);
const atan2 = (y: number, x: number) => Math.atan2(y, x) / RAD;
const asin = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) / RAD;

/** Ascendente e MC a partir da ascensão reta do meio do céu (RAMC), obliquidade e latitude, tudo em graus. */
export function ascMc(ramc: number, eps: number, lat: number) {
  const mc = norm360(atan2(sin(ramc), cos(ramc) * cos(eps)));
  const asc = norm360(atan2(cos(ramc), -(sin(ramc) * cos(eps) + tan(lat) * sin(eps))));
  return { asc, mc };
}

/** Longitude eclíptica de um ponto da eclíptica com ascensão reta `ra`. */
const lonDeRa = (ra: number, eps: number) => norm360(atan2(sin(ra), cos(ra) * cos(eps)));
/** Declinação de um ponto da eclíptica com longitude `lon`. */
const declinacao = (lon: number, eps: number) => asin(sin(eps) * sin(lon));

/**
 * Cúspide Placidus por iteração do semi-arco.
 * acima=true: casas 11/12 (fração do semi-arco diurno a partir do MC);
 * acima=false: casas 2/3 (fração do semi-arco noturno contada a partir do IC).
 */
function cuspidePlacidus(ramc: number, eps: number, lat: number, f: number, acima: boolean): number {
  let lon = lonDeRa(ramc + (acima ? 90 * f : 180 - 90 * f), eps);
  for (let i = 0; i < 50; i++) {
    const dec = declinacao(lon, eps);
    const ad = asin(tan(lat) * tan(dec)); // diferença ascensional
    const dsa = 90 + ad;
    const nsa = 90 - ad;
    const ra = acima ? ramc + f * dsa : ramc + 180 - f * nsa;
    const novo = lonDeRa(ra, eps);
    if (Math.abs(((novo - lon + 540) % 360) - 180) < 1e-7) return novo;
    lon = novo;
  }
  return lon;
}

export function casasPlacidus(ramc: number, eps: number, lat: number): number[] {
  const { asc, mc } = ascMc(ramc, eps, lat);
  const c11 = cuspidePlacidus(ramc, eps, lat, 1 / 3, true);
  const c12 = cuspidePlacidus(ramc, eps, lat, 2 / 3, true);
  const c2 = cuspidePlacidus(ramc, eps, lat, 2 / 3, false);
  const c3 = cuspidePlacidus(ramc, eps, lat, 1 / 3, false);
  const metade = [asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180)];
  return [...metade, ...metade.map((c) => norm360(c + 180))];
}

export function casasIguais(asc: number): number[] {
  return Array.from({ length: 12 }, (_, i) => norm360(asc + 30 * i));
}

/** Em qual casa (1–12) cai uma longitude, dadas as 12 cúspides. */
export function casaDe(lon: number, cuspides: number[]): number {
  const l = norm360(lon);
  for (let i = 0; i < 12; i++) {
    const ini = cuspides[i];
    const fim = cuspides[(i + 1) % 12];
    const tam = norm360(fim - ini);
    if (norm360(l - ini) < tam) return i + 1;
  }
  return 12;
}
