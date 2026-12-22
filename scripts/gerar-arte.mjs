// Gera a logo, os ícones do PWA e as ilustrações das páginas a partir dos mockups em docs/design/mockups/.
// Rodar: node scripts/gerar-arte.mjs
// Se o dono mandar originais em alta resolução, basta trocar os mockups (ou os recortes abaixo) e rodar de novo.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const MOCKUPS = "docs/design/mockups";
const NOITE = "#0c0d0f"; // --color-noite em app/globals.css

// ---------- Logo: o preto vira transparência, o dourado fica opaco, sem halo escuro ----------

async function logoComAlfa() {
  const { data, info } = await sharp(`${MOCKUPS}/logo.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const saida = Buffer.alloc(width * height * 4);
  // Alfa = brilho do pixel (canal mais forte), com um piso para apagar o ruído do fundo e um ganho para o ouro ficar opaco.
  const PISO = 18;
  const CHEIO = 150;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let i = 0, p = 0; i < width * height; i++, p += 3) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const brilho = Math.max(r, g, b);
    const a = Math.min(1, Math.max(0, (brilho - PISO) / (CHEIO - PISO)));
    const o = i * 4;
    if (a > 0) {
      // A cor de origem é cor × alfa sobre o preto: desfazemos a multiplicação para a borda não escurecer.
      const k = brilho > 0 ? Math.min(255 / brilho, 1 / Math.max(a, 0.001)) : 0;
      saida[o] = Math.min(255, Math.round(r * k));
      saida[o + 1] = Math.min(255, Math.round(g * k));
      saida[o + 2] = Math.min(255, Math.round(b * k));
      saida[o + 3] = Math.round(a * 255);
      if (a > 0.08) {
        const x = i % width, y = (i / width) | 0;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const larg = maxX - minX + 1;
  const alt = maxY - minY + 1;
  const margem = Math.round(Math.max(larg, alt) * 0.04);
  const left = Math.max(0, minX - margem);
  const top = Math.max(0, minY - margem);
  const recorte = {
    left,
    top,
    width: Math.min(width - left, larg + 2 * margem),
    height: Math.min(height - top, alt + 2 * margem),
  };
  return sharp(saida, { raw: { width, height, channels: 4 } }).extract(recorte).png().toBuffer();
}

async function gerarLogo() {
  await mkdir("public/marca", { recursive: true });
  const logo = await logoComAlfa();
  await sharp(logo).resize({ height: 512 }).webp({ quality: 90, alphaQuality: 100 }).toFile("public/marca/logo.webp");
  await sharp(logo).resize({ height: 160 }).webp({ quality: 90, alphaQuality: 100 }).toFile("public/marca/logo-pequena.webp");
  return logo;
}

// ---------- Ícones do PWA: a logo sobre a noite ----------

async function icone(logo, lado, fracao, arquivo) {
  const caixa = Math.round(lado * fracao);
  const marca = await sharp(logo).resize(caixa, caixa, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: lado, height: lado, channels: 4, background: NOITE } })
    .composite([{ input: marca, gravity: "center" }])
    .png()
    .toFile(arquivo);
}

async function gerarIcones(logo) {
  await icone(logo, 192, 0.8, "public/icones/icone-192.png");
  await icone(logo, 512, 0.8, "public/icones/icone-512.png");
  await icone(logo, 512, 0.6, "public/icones/maskable-512.png"); // zona segura do maskable: 60% central
  await icone(logo, 180, 0.72, "public/icones/apple-touch-icon.png");
}

// ---------- Ilustrações: só a pintura, sem texto, borda de cartão, barra de status ou rótulo ----------
// Coordenadas em pixels dos mockups (740 × 1600).

const RECORTES = [
  ["templo.webp", "public/arte/paginas/templo.webp", { left: 0, top: 300, width: 740, height: 250 }],
  ["biblioteca.webp", "public/arte/paginas/biblioteca.webp", { left: 30, top: 366, width: 680, height: 336 }],
  ["loja.webp", "public/arte/paginas/loja.webp", { left: 0, top: 318, width: 740, height: 330 }],
  // Cartões do Templo: a arte à esquerda do filete vertical de cada cartão.
  ["templo.webp", "public/arte/cartoes/mapa.webp", { left: 40, top: 563, width: 248, height: 196 }],
  ["templo.webp", "public/arte/cartoes/lua.webp", { left: 40, top: 787, width: 248, height: 156 }],
  ["templo.webp", "public/arte/cartoes/calendario.webp", { left: 40, top: 973, width: 248, height: 138 }],
  // Cartões da Loja: a arte acima do nome de cada categoria.
  ["loja.webp", "public/arte/cartoes/livros.webp", { left: 62, top: 690, width: 262, height: 128 }],
  ["loja.webp", "public/arte/cartoes/baralhos.webp", { left: 416, top: 690, width: 262, height: 128 }],
  ["loja.webp", "public/arte/cartoes/amuletos.webp", { left: 62, top: 914, width: 262, height: 128 }],
  ["loja.webp", "public/arte/cartoes/cristais.webp", { left: 416, top: 914, width: 262, height: 128 }],
  ["loja.webp", "public/arte/cartoes/incensos.webp", { left: 62, top: 1142, width: 262, height: 134 }],
  ["loja.webp", "public/arte/cartoes/elixires.webp", { left: 416, top: 1142, width: 262, height: 134 }],
  // Programa de Afiliados: Anúbis do topo e a arte de cada cartão (os três ícones viraram SVG, nítidos em qualquer tela).
  ["afiliados.webp", "public/arte/paginas/afiliados.webp", { left: 0, top: 160, width: 300, height: 268 }],
  ["afiliados.webp", "public/arte/cartoes/como-funciona.webp", { left: 30, top: 672, width: 248, height: 140 }],
  ["afiliados.webp", "public/arte/cartoes/produtos-fisicos.webp", { left: 508, top: 934, width: 200, height: 122 }],
  ["afiliados.webp", "public/arte/cartoes/resultados.webp", { left: 40, top: 1248, width: 196, height: 130 }],
];

async function gerarRecortes() {
  await mkdir("public/arte/paginas", { recursive: true });
  await mkdir("public/arte/cartoes", { recursive: true });
  for (const [origem, destino, regiao] of RECORTES) {
    await sharp(`${MOCKUPS}/${origem}`).extract(regiao).webp({ quality: 82 }).toFile(destino);
  }
}

const logo = await gerarLogo();
await gerarIcones(logo);
await gerarRecortes();
console.log("arte gerada: public/marca, public/icones, public/arte/paginas, public/arte/cartoes");
