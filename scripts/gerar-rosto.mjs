// O rosto de Anúbis que surge dentro do portal do Oráculo: um recorte da arte do guardião, apagado nas bordas.
// node scripts/gerar-rosto.mjs
import sharp from "sharp";

const L = 760;
const veu = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}"><defs><radialGradient id="g" cx=".5" cy=".46" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff"/><stop offset=".8" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${L}" height="${L}" fill="url(#g)"/></svg>`);
const recorte = await sharp("public/arte/anubis-guardiao.webp").extract({ left: 230, top: 0, width: L, height: L }).ensureAlpha().composite([{ input: veu, blend: "dest-in" }]).png().toBuffer();
const { size } = await sharp(recorte).resize(560).webp({ quality: 84 }).toFile("public/arte/anubis-rosto.webp");
console.log(`anubis-rosto.webp ${Math.round(size / 1024)} KB`);
