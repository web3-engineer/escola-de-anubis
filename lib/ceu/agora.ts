import * as A from "astronomy-engine";
import { longitudeEm } from "@/lib/astro/mapa";
import { GLIFO_CORPO } from "@/lib/astro/nomes";
import type { Corpo, Mapa } from "@/lib/astro/tipos";
import type { Momento } from "./momento";
import { marcasDoMapa, type Viagem } from "./roteiroDoSelo";

/**
 * O céu de agora: o que está sobre a pessoa neste minuto e onde ela está nele. Tudo é calculado aqui (astronomy-engine),
 * sem serviço de fora e sem pedir a localização do aparelho: o fuso do relógio já diz de que lugar se olha.
 */
export type CeuDeAgora = { momento: Momento; viagem: Viagem; dia: boolean; /** Quando o Sol nasce ou se põe de novo: até lá, este céu já foi visto. */ ate: number };

type Lugar = { lat: number; lon: number };
type Nascimento = Lugar & { fuso: string };

/** Uma cidade para cada fuso onde mais há gente da Escola. */
const LUGAR: Record<string, [number, number]> = {
  "America/Sao_Paulo": [-23.55, -46.63], "America/Fortaleza": [-3.73, -38.52], "America/Recife": [-8.05, -34.9], "America/Bahia": [-12.97, -38.5], "America/Maceio": [-9.65, -35.73], "America/Belem": [-1.46, -48.5],
  "America/Araguaina": [-10.18, -48.33], "America/Santarem": [-2.44, -54.7], "America/Manaus": [-3.1, -60.02], "America/Cuiaba": [-15.6, -56.1], "America/Campo_Grande": [-20.45, -54.6], "America/Porto_Velho": [-8.76, -63.9],
  "America/Boa_Vista": [2.82, -60.67], "America/Rio_Branco": [-9.97, -67.81], "America/Eirunepe": [-6.66, -69.87], "America/Noronha": [-3.85, -32.42],
  "Europe/Lisbon": [38.72, -9.14], "Europe/Madrid": [40.42, -3.7], "Europe/Paris": [48.85, 2.35], "Europe/London": [51.51, -0.13], "Europe/Dublin": [53.35, -6.26], "Europe/Rome": [41.9, 12.5], "Europe/Berlin": [52.52, 13.4], "Europe/Zurich": [47.37, 8.54], "Europe/Brussels": [50.85, 4.35], "Europe/Amsterdam": [52.37, 4.9],
  "America/New_York": [40.71, -74], "America/Chicago": [41.88, -87.63], "America/Denver": [39.74, -104.99], "America/Los_Angeles": [34.05, -118.24], "America/Toronto": [43.65, -79.38],
  "America/Argentina/Buenos_Aires": [-34.6, -58.38], "America/Montevideo": [-34.9, -56.16], "America/Asuncion": [-25.28, -57.63], "America/Santiago": [-33.45, -70.67], "America/La_Paz": [-16.5, -68.15], "America/Lima": [-12.05, -77.04], "America/Bogota": [4.71, -74.07], "America/Mexico_City": [19.43, -99.13],
  "Africa/Luanda": [-8.84, 13.23], "Africa/Maputo": [-25.97, 32.58], "Asia/Tokyo": [35.68, 139.69], "Australia/Sydney": [-33.87, 151.21],
};

/** De onde a pessoa olha: a cidade em que nasceu, se o relógio ainda é o de lá; senão, a do fuso do aparelho. null: fuso sem lugar conhecido. */
export function lugarDe(fuso: string, nascimento: Nascimento | null): Lugar | null {
  if (nascimento?.fuso === fuso) return { lat: nascimento.lat, lon: nascimento.lon };
  const l = LUGAR[fuso];
  return l ? { lat: l[0], lon: l[1] } : null;
}

const NO_CEU: readonly Corpo[] = ["sol", "lua", "mercurio", "venus", "marte", "jupiter", "saturno"];

export function montarAgora(agora: Date, fuso: string, lugar: Lugar, mapa: Mapa): CeuDeAgora {
  const parte = (o: Intl.DateTimeFormatOptions, idioma: string) => new Intl.DateTimeFormat(idioma, { timeZone: fuso, ...o }).format(agora);
  const obs = new A.Observer(lugar.lat, lugar.lon, 0);
  const t = A.MakeTime(agora);
  const { ra, dec } = A.Equator(A.Body.Sun, t, obs, true, true);
  const dia = A.Horizon(t, obs, ra, dec, "normal").altitude > -0.3;
  const virada = A.SearchRiseSet(A.Body.Sun, obs, dia ? -1 : 1, t, 1);
  const lon = Object.fromEntries(NO_CEU.map((c) => [c, longitudeEm(c, agora)])) as Record<(typeof NO_CEU)[number], number>;
  return {
    momento: { data: parte({ year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA"), hora: parte({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, "en-GB"), ...lugar, fuso },
    viagem: { paradas: [], marcas: marcasDoMapa(mapa), agora: NO_CEU.map((c) => ({ glifo: GLIFO_CORPO[c], lon: lon[c] })), luaAoSol: (lon.lua! - lon.sol! + 360) % 360 },
    dia,
    // Perto dos polos o Sol pode não nascer nem se pôr: meio dia de intervalo.
    ate: virada?.date.getTime() ?? agora.getTime() + 12 * 3_600_000,
  };
}
