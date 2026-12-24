/** A arte do cartão "O coração da Terra" no Templo: a mesma Terra de pontos da página, em ouro. Uso: node scripts/gerar-arte-terra.mjs */
import { readFileSync } from "node:fs";
import sharp from "sharp";

const fonte = readFileSync("lib/ressonancia/terra.ts", "utf8");
const bits = Buffer.from(/BITS = "([^"]+)"/.exec(fonte)[1], "base64");
const N = bits.length * 8;
const [CX, CY, R, LON] = [372, 234, 168, (-58 * Math.PI) / 180];
let pontos = "";
for (let i = 0; i < N; i++) {
  if (!((bits[i >> 3] >> (i & 7)) & 1)) continue;
  const z = 1 - (2 * (i + 0.5)) / N;
  const r = Math.sqrt(1 - z * z);
  const a = (((i * 137.50776405003785) % 360) * Math.PI) / 180 - LON;
  const frente = r * Math.cos(a);
  if (frente > 0.03) pontos += `<circle cx="${(CX + R * r * Math.sin(a)).toFixed(1)}" cy="${(CY - R * z).toFixed(1)}" r="2" opacity="${(0.25 + 0.75 * frente).toFixed(2)}"/>`;
}
const anel = (r, alto, n) => `<path d="M${Array.from({ length: 181 }, (_, k) => { const a = (k * Math.PI) / 90; const q = r + alto * Math.cos(n * a); return `${(CX + q * Math.sin(a)).toFixed(1)} ${(CY - q * Math.cos(a)).toFixed(1)}`; }).join("L")}Z"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="744" height="468"><defs>
<radialGradient id="m" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#3a2a14"/><stop offset=".6" stop-color="#17100a"/><stop offset="1" stop-color="#050403"/></radialGradient>
<radialGradient id="b"><stop offset=".7" stop-color="#e0a24a" stop-opacity=".55"/><stop offset="1" stop-color="#e0a24a" stop-opacity="0"/></radialGradient></defs>
<rect width="744" height="468" fill="#080706"/><circle cx="${CX}" cy="${CY}" r="${R * 1.3}" fill="url(#b)"/><circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#m)"/>
<g fill="#f0c678">${pontos}</g><g fill="none" stroke="#e9bd6e" stroke-width="2.4">${anel(188, 5, 3)}${anel(204, 5, 4)}</g></svg>`;
await sharp(Buffer.from(svg)).resize(496, 312).webp({ quality: 82 }).toFile("public/arte/cartoes/terra.webp");
