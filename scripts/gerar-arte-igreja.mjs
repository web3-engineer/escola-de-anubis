// Gera a arte do cartão da Igreja (public/arte/cartoes/igreja.webp) a partir do desenho da Cruz Viva.
// Uso: node --experimental-strip-types scripts/gerar-arte-igreja.mjs
import sharp from "sharp";
import { COGUMELOS, FIO_CENTRAL, FIOS, FOLHAS, RAIOS, SEMENTE, TERRA, TRONCO, VEIOS } from "../lib/igreja/cruzViva.ts";

const p = (d, l, o = 1) => `<path d="${d}" stroke-width="${l}" opacity="${o}"/>`;
const dois = (lista, l, o) => `${lista.map((d) => p(d, l, o)).join("")}<g transform="matrix(-1 0 0 1 320 0)">${lista.map((d) => p(d, l, o)).join("")}</g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="-68 6 456 304">
<defs><radialGradient id="l"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".75"/><stop offset=".35" stop-color="#d0ac6d" stop-opacity=".28"/><stop offset="1" stop-color="#d0ac6d" stop-opacity="0"/></radialGradient>
<radialGradient id="t"><stop offset="0" stop-color="#5c4a28" stop-opacity=".55"/><stop offset="1" stop-color="#5c4a28" stop-opacity="0"/></radialGradient><linearGradient id="s" x2="0" y2="1"><stop offset=".78" stop-color="#0c0d0f" stop-opacity="0"/><stop offset="1" stop-color="#0c0d0f"/></linearGradient></defs>
<rect x="-68" y="6" width="456" height="304" fill="#0c0d0f"/><ellipse cx="160" cy="290" rx="240" ry="90" fill="url(#t)"/><circle cx="160" cy="128" r="175" fill="url(#l)"/>
<g fill="none" stroke="#e7cb8d" stroke-linecap="round" stroke-linejoin="round">
<circle cx="160" cy="128" r="100" stroke-width="1.2" opacity=".7"/>${p(RAIOS, 1.2, 0.7)}${p(FIO_CENTRAL, 1.4, 0.8)}${dois(FIOS, 1.4, 0.8)}${p(TERRA, 1.5)}${p(TRONCO, 3)}${p(VEIOS, 1, 0.6)}${dois(FOLHAS, 2)}${COGUMELOS.map((d) => p(d, 2)).join("")}</g>
<path d="${SEMENTE}" fill="#fff0c9"/><rect x="-68" y="6" width="456" height="304" fill="url(#s)"/></svg>`;
await sharp(Buffer.from(svg), { density: 144 }).resize(600, 400).webp({ quality: 88 }).toFile("public/arte/cartoes/igreja.webp");
console.log("public/arte/cartoes/igreja.webp");
