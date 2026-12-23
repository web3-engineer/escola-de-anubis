/**
 * Monta lib/ceu/catalogo.ts a partir dos dados do d3-celestial (BSD-3, ver lib/ceu/LICENCA-d3-celestial.txt).
 * Uso: node scripts/montar-ceu.mjs <pasta com stars.6.json e constellations.lines.json>
 */
import fs from "node:fs";
import path from "node:path";

const pasta = process.argv[2];
const ler = (n) => JSON.parse(fs.readFileSync(path.join(pasta, n), "utf8")).features;

const estrelas = ler("stars.6.json")
  .map((f) => [f.geometry.coordinates[0], f.geometry.coordinates[1], f.properties.mag, Number(f.properties.bv) || 0.5])
  .sort((a, b) => a[2] - b[2]);
const e = Buffer.alloc(estrelas.length * 6);
estrelas.forEach(([ra, dec, mag, bv], i) => {
  e.writeInt16LE(Math.round(ra * 180), i * 6);
  e.writeInt16LE(Math.round(dec * 360), i * 6 + 2);
  e.writeInt8(Math.round(mag * 20), i * 6 + 4);
  e.writeInt8(Math.round(Math.max(-1.2, Math.min(2.5, bv)) * 50), i * 6 + 5);
});

const linhas = {};
for (const f of ler("constellations.lines.json"))
  linhas[f.id] = [...(linhas[f.id] ?? []), ...f.geometry.coordinates.map((l) => l.flatMap(([ra, dec]) => [Number(ra.toFixed(2)), Number(dec.toFixed(2))]))];

fs.writeFileSync(
  "lib/ceu/catalogo.ts",
  `// Gerado por scripts/montar-ceu.mjs. Não edite à mão.
// Estrelas e linhas das constelações: d3-celestial, © 2015 Olaf Frohn, BSD-3 (ver LICENCA-d3-celestial.txt).

/** ${estrelas.length} estrelas visíveis a olho nu (J2000), da mais clara à mais fraca: ra×180, dec×360 (int16) e mag×20, cor B−V×50 (int8). */
export const ESTRELAS = "${e.toString("base64")}";

/** Linhas das constelações: sigla → traços [ra, dec, ra, dec, …] em graus. */
export const LINHAS: Record<string, number[][]> = ${JSON.stringify(linhas)};
`,
);
console.log(estrelas.length, "estrelas,", Object.keys(linhas).length, "constelações");
