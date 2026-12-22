import * as A from "astronomy-engine";
import { ascMc, casaDe, casasIguais, casasPlacidus } from "./casas";
import { norm360, raioDoSigno, signoDe } from "./signos";
import { paraUTC } from "./tempo";
import { CORPOS, type Corpo, type EntradaMapa, type Mapa, type PosicaoCorpo, type Signo } from "./tipos";

const CORPO_A: Record<Corpo, A.Body> = {
  sol: A.Body.Sun, lua: A.Body.Moon, mercurio: A.Body.Mercury, venus: A.Body.Venus, marte: A.Body.Mars,
  jupiter: A.Body.Jupiter, saturno: A.Body.Saturn, urano: A.Body.Uranus, netuno: A.Body.Neptune, plutao: A.Body.Pluto,
};

/** Longitude eclíptica geocêntrica tropical (equinócio da data), em graus. */
function longitude(corpo: Corpo, t: A.AstroTime): number {
  if (corpo === "lua") return norm360(A.EclipticGeoMoon(t).lon);
  if (corpo === "sol") return norm360(A.SunPosition(t).elon);
  return norm360(A.Ecliptic(A.GeoVector(CORPO_A[corpo], t, true)).elon);
}

/** Longitude eclíptica geocêntrica tropical de um corpo em um instante qualquer (usada nos trânsitos). */
export function longitudeEm(corpo: Corpo, data: Date): number {
  return longitude(corpo, A.MakeTime(data));
}

/** Obliquidade média da eclíptica (Meeus 22.2), em graus. */
function obliquidade(t: A.AstroTime): number {
  const T = t.tt / 36525;
  return 23.439291111 - 0.013004167 * T - 1.639e-7 * T * T + 5.036e-7 * T * T * T;
}

/** Nodo Norte médio da Lua (Meeus 47.7), em graus. */
function nodoMedio(t: A.AstroTime): number {
  const T = t.tt / 36525;
  return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
}

/** Os corpos que trocaram de signo entre o começo e o fim do dia local, com os signos na ordem em que passaram. */
function trocasDoDia(e: EntradaMapa): Partial<Record<Corpo, Signo[]>> {
  const instantes = ["00:00", "12:00", "23:59"].map((h) => A.MakeTime(paraUTC(e.data, h, e.fusoIana)));
  const trocas: Partial<Record<Corpo, Signo[]>> = {};
  for (const c of CORPOS) {
    const signos = [...new Set(instantes.map((t) => signoDe(longitude(c, t)).signo))];
    if (signos.length > 1) trocas[c] = signos;
  }
  return trocas;
}

export function calcularMapa(e: EntradaMapa): Mapa {
  const utc = paraUTC(e.data, e.hora, e.fusoIana);
  const t = A.MakeTime(utc);
  const umaHora = 1 / 24;

  let asc: number | null = null;
  let mc: number | null = null;
  let cuspides: number[] | null = null;
  let sistemaCasas: Mapa["sistemaCasas"] = null;

  if (e.hora) {
    const eps = obliquidade(t);
    const ramc = norm360(A.SiderealTime(t) * 15 + e.lon);
    ({ asc, mc } = ascMc(ramc, eps, e.lat));
    if (Math.abs(e.lat) > 66) {
      sistemaCasas = "iguais";
      cuspides = casasIguais(asc);
    } else {
      sistemaCasas = "placidus";
      cuspides = casasPlacidus(ramc, eps, e.lat);
    }
  }

  const casa = (lon: number) => (cuspides ? casaDe(lon, cuspides) : null);

  const corpos = {} as Record<Corpo, PosicaoCorpo>;
  for (const c of CORPOS) {
    const lon = longitude(c, t);
    const antes = longitude(c, t.AddDays(-umaHora));
    const depois = longitude(c, t.AddDays(umaHora));
    const movimento = ((depois - antes + 540) % 360) - 180;
    corpos[c] = { lon, ...signoDe(lon), casa: casa(lon), retrogrado: movimento < 0 };
  }

  const no = nodoMedio(t);

  const personalidade = raioDoSigno(corpos.sol.signo);
  const alma = asc === null ? null : raioDoSigno(signoDe(asc).signo);
  // Candidatos: Sol, Lua, Asc e o regente esotérico do Asc. Como o raio do signo já é o raio do
  // seu regente esotérico, o Asc conta duas vezes. Empate → raio da alma (ou da personalidade sem hora).
  const candidatos = [personalidade, raioDoSigno(corpos.lua.signo), ...(alma === null ? [] : [alma, alma])];
  const contagem = new Map<number, number>();
  for (const r of candidatos) contagem.set(r, (contagem.get(r) ?? 0) + 1);
  const max = Math.max(...contagem.values());
  const empatados = [...contagem.entries()].filter(([, n]) => n === max).map(([r]) => r);
  const preferido = alma ?? personalidade;
  const dominante = empatados.includes(preferido) ? preferido : empatados[0];

  return {
    versao: 1,
    horaConhecida: e.hora !== null,
    corpos,
    asc,
    mc,
    cuspides,
    sistemaCasas,
    nodoNorte: { lon: no, ...signoDe(no), casa: casa(no) },
    raios: { alma, personalidade, dominante },
    ...(e.hora === null ? { signosDoDia: trocasDoDia(e) } : {}),
  };
}
