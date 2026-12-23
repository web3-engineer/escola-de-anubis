import * as A from "astronomy-engine";
import { paraUTC } from "@/lib/astro/tempo";
import { ESTRELAS } from "./catalogo";
import type { M3, V3 } from "./projecao";
import { direcao } from "./projecao";

export type Momento = { data: string; hora: string | null; lat: number; lon: number; fuso: string };
export type Estrela = { v: V3; mag: number; cor: number };
/** `luz`: fração iluminada; `peso`: quanto chama o olhar. */
export type Corpo = { nome: string; v: V3; luz: number; peso: number };
export type Ceu = { horizonte: M3; corpos: Corpo[] };

let lidas: Estrela[] | undefined;
export function estrelas(): Estrela[] {
  if (lidas) return lidas;
  const b = Uint8Array.from(atob(ESTRELAS), (c) => c.charCodeAt(0));
  const d = new DataView(b.buffer);
  return (lidas = Array.from({ length: b.length / 6 }, (_, i) => ({
    v: direcao(d.getInt16(i * 6, true) / 180, d.getInt16(i * 6 + 2, true) / 360),
    mag: d.getInt8(i * 6 + 4) / 20,
    cor: d.getInt8(i * 6 + 5) / 50,
  })));
}

const CORPOS: [string, A.Body, number][] = [
  ["Sol", A.Body.Sun, 4], ["Lua", A.Body.Moon, 9], ["Mercúrio", A.Body.Mercury, 2], ["Vênus", A.Body.Venus, 5],
  ["Marte", A.Body.Mars, 3], ["Júpiter", A.Body.Jupiter, 5], ["Saturno", A.Body.Saturn, 3],
];

/** O céu como estava naquele lugar e minuto. Sem a hora, o daquela noite, às nove. */
export function ceuDe(m: Momento): Ceu {
  const t = A.MakeTime(paraUTC(m.data, m.hora ?? "21:00", m.fuso));
  const obs = new A.Observer(m.lat, m.lon, 0);
  const r = A.Rotation_EQJ_HOR(t, obs).rot as number[][];
  const horizonte = [0, 1, 2].map((l) => [r[0]![l], r[1]![l], r[2]![l]]) as unknown as M3;
  const corpos = CORPOS.map(([nome, corpo, peso]) => {
    const { x, y, z } = A.Equator(corpo, t, obs, false, true).vec;
    const n = Math.hypot(x, y, z);
    return { nome, peso, v: [x / n, y / n, z / n] as V3, luz: corpo === A.Body.Sun ? 1 : A.Illumination(corpo, t).phase_fraction };
  });
  return { horizonte, corpos };
}
