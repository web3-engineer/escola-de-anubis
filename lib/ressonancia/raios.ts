import { File as Hdf5 } from "jsfive";
import type { Raio } from "./tipos";

/** Os raios de um arquivo GLM (20 segundos vistos por um satélite GOES). Só os que o satélite deu como bons. */
export function lerGlm(buf: Buffer): Raio[] {
  const f = new Hdf5(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer, "glm.nc");
  const ler = (nome: string) => Array.from(f.get(nome).value as ArrayLike<number>);
  const [lat, lon, energia, ruim] = [ler("flash_lat"), ler("flash_lon"), ler("flash_energy"), ler("flash_quality_flag")];
  const raios: Raio[] = [];
  lat.forEach((la, i) => {
    const lo = lon[i]!;
    if (ruim[i] || !(Math.abs(la) <= 60) || !(Math.abs(lo) <= 180)) return;
    // A energia vem num inteiro sem sinal guardado como se tivesse; varia por centenas de vezes: a escala é logarítmica.
    const e = Math.log10(1 + (energia[i]! & 0xffff)) / 3.5;
    raios.push([Math.round(la * 10) / 10, Math.round(lo * 10) / 10, Math.round(Math.min(1, e) * 100) / 100]);
  });
  return raios;
}

/** Os dois satélites veem o oeste da América ao mesmo tempo: cada um fica com o seu lado, e nenhum raio conta duas vezes. */
export const DIVISA = -106;
export const doLeste = (r: Raio) => r[1] > DIVISA && r[1] < 20;
export const doOeste = (r: Raio) => r[1] <= DIVISA || r[1] > 140;

/** Regiões de tempestade, da mais precisa à mais larga: [nome com preposição, latitudes, longitudes]. */
const REGIOES: [string, number, number, number, number][] = [
  ["no Sudeste do Brasil", -25, -18, -53, -39],
  ["no Pantanal e no Cerrado", -23, -13, -60, -46],
  ["no Sul do Brasil", -34, -23, -58, -48],
  ["nos pampas do Prata", -42, -23, -66, -55],
  ["na Amazônia", -13, 6, -75, -48],
  ["no Nordeste do Brasil", -18, -1, -48, -34],
  ["nos Andes", -50, 6, -82, -66],
  ["na foz do Orinoco e nas Guianas", 1, 11, -66, -50],
  ["no lago de Maracaibo e na Colômbia", 3, 13, -80, -66],
  ["na América Central", 7, 18, -93, -77],
  ["no Caribe", 11, 24, -88, -59],
  ["no golfo do México", 18, 31, -98, -81],
  ["no México", 14, 32, -118, -94],
  ["nas planícies da América do Norte", 30, 50, -106, -82],
  ["no leste da América do Norte", 25, 50, -82, -66],
  ["nas montanhas do oeste", 30, 58, -126, -106],
  ["no Atlântico Norte", 5, 60, -82, 20],
  ["no Atlântico Sul", -60, 5, -50, 20],
];
export function regiaoDe([lat, lon]: Raio): string {
  return REGIOES.find(([, s, n, o, l]) => lat >= s && lat <= n && lon >= o && lon <= l)?.[0] ?? "no Pacífico";
}

/** Onde mais se ouviu o céu agora. */
export function regiaoPrincipal(raios: Raio[]): string | null {
  const conta = new Map<string, number>();
  for (const r of raios) conta.set(regiaoDe(r), (conta.get(regiaoDe(r)) ?? 0) + 1);
  return [...conta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
