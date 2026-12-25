/**
 * Desenha a Terra em pontos para a página da ressonância: 12000 pontos espalhados por igual na esfera e, para cada um,
 * um bit que diz se ali é terra. Dados: Natural Earth (domínio público), pelo pacote npm world-atlas.
 * Uso, numa pasta com `npm i world-atlas topojson-client`: node montar-terra.mjs <essa pasta> > lib/ressonancia/terra.ts
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const req = createRequire(path.join(path.resolve(process.argv[2]), "x.js"));
const { feature } = req("topojson-client");
const mundo = JSON.parse(readFileSync(req.resolve("world-atlas/land-110m.json"), "utf8"));
const aneis = feature(mundo, mundo.objects.land).features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).flat()
  // Fiji cruza a linha da data. A conta abaixo pula o salto, o anel fica aberto e inverte terra e mar na faixa inteira dos 16 graus sul.
  .filter((a) => !(a.every(([, lat]) => lat > -20 && lat < -14) && a.some(([lon], j) => j && Math.abs(lon - a[j - 1][0]) > 180)));
const N = 12000;
const bits = new Uint8Array(N / 8);
for (let i = 0; i < N; i++) {
  const lat = (Math.asin(1 - (2 * (i + 0.5)) / N) * 180) / Math.PI;
  const lon = ((((i * 137.50776405003785) % 360) + 540) % 360) - 180;
  let dentro = lat < -84;
  for (const a of aneis) for (let j = 0, k = a.length - 1; j < a.length; k = j++) if (Math.abs(a[k][0] - a[j][0]) < 180 && a[j][1] > lat !== a[k][1] > lat && lon < ((a[k][0] - a[j][0]) * (lat - a[j][1])) / (a[k][1] - a[j][1]) + a[j][0]) dentro = !dentro;
  if (dentro) bits[i >> 3] |= 1 << (i & 7);
}
console.log(`/** Feito por scripts/montar-terra.mjs: em quais dos ${N} pontos da esfera há terra firme (Natural Earth, domínio público). */
const BITS = "${Buffer.from(bits).toString("base64")}";

/** [x, y, z] de cada ponto de terra: x aponta para 0° de latitude e longitude, y para o leste, z para o norte. */
export function pontosDaTerra(): [number, number, number][] {
  const bits = atob(BITS);
  const pontos: [number, number, number][] = [];
  for (let i = 0; i < ${N}; i++) {
    if (!((bits.charCodeAt(i >> 3) >> (i & 7)) & 1)) continue;
    const z = 1 - (2 * (i + 0.5)) / ${N};
    const r = Math.sqrt(1 - z * z);
    const lon = (((i * 137.50776405003785) % 360) * Math.PI) / 180;
    pontos.push([r * Math.cos(lon), r * Math.sin(lon), z]);
  }
  return pontos;
}`);
