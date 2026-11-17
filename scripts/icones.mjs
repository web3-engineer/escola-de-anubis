// Gera os ícones do PWA a partir de um SVG próprio (ankh dourado no círculo, sobre a noite). Rodar: node scripts/icones.mjs
import sharp from "sharp";

const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0b0707"/>
  <radialGradient id="g" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#7e1a17" stop-opacity=".55"/><stop offset="1" stop-color="#0b0707" stop-opacity="0"/></radialGradient>
  <rect width="512" height="512" fill="url(#g)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <circle cx="256" cy="256" r="196" fill="none" stroke="#c9a45c" stroke-width="10" opacity=".85"/>
    <circle cx="256" cy="256" r="176" fill="none" stroke="#8a6a3b" stroke-width="3" opacity=".7"/>
    <path transform="translate(186 120) scale(7)" fill="#c9a45c"
      d="M10 1.5c-3.6 0-6 3-6 6.6 0 3.2 2.2 6.4 4.6 8.4H1.5v3.2h7V30.5h3V19.7h7v-3.2h-7.1c2.4-2 4.6-5.2 4.6-8.4 0-3.6-2.4-6.6-6-6.6Zm0 3c1.9 0 3 1.6 3 3.6 0 2.4-1.6 4.9-3 6.4-1.4-1.5-3-4-3-6.4 0-2 1.1-3.6 3-3.6Z"/>
  </g>
</svg>`;

const saidas = [
  ["public/icones/icone-192.png", 192, 0],
  ["public/icones/icone-512.png", 512, 0],
  ["public/icones/maskable-512.png", 512, 64],
  ["public/icones/apple-touch-icon.png", 180, 24],
];
for (const [arq, lado, pad] of saidas) await sharp(Buffer.from(svg(pad))).resize(lado, lado).png().toFile(arq);
console.log("ícones gerados:", saidas.map((s) => s[0]).join(", "));
