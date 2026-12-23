// Recorta as peças da página de entrada a partir das pinturas da Escola: o fundo sai e a peça fica solta, em relevo.
// Uso: node scripts/gerar-arte-landing.mjs
import sharp from "sharp";

const SAIDA = "public/arte/landing";

/** Tira o preto ligado à borda (o preto de dentro da peça fica) e devolve RGBA. */
async function semFundo(origem, { corte, limite = 26, vao = 700 }) {
  const { data, info } = await sharp(origem).extract(corte).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const claro = (i) => Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const fora = new Uint8Array(w * h);
  const fila = [];
  const visitar = (i) => { if (!fora[i] && claro(i) < limite) { fora[i] = 1; fila.push(i); } };
  for (let x = 0; x < w; x++) { visitar(x); visitar((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visitar(y * w); visitar(y * w + w - 1); }
  while (fila.length) {
    const i = fila.pop();
    const x = i % w;
    if (x > 0) visitar(i - 1);
    if (x < w - 1) visitar(i + 1);
    if (i >= w) visitar(i - w);
    if (i < w * (h - 1)) visitar(i + w);
  }
  // Os vãos fechados (entre as pernas, atrás dos pratos) também são fundo: manchas grandes e bem pretas.
  const visto = new Uint8Array(fora);
  for (let s0 = 0; s0 < w * h; s0++) {
    if (visto[s0] || claro(s0) >= 9) continue;
    const mancha = [s0];
    visto[s0] = 1;
    for (let k = 0; k < mancha.length; k++) {
      const i = mancha[k];
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && !visto[j] && claro(j) < 9) { visto[j] = 1; mancha.push(j); }
      }
    }
    if (mancha.length > vao) for (const i of mancha) fora[i] = 1;
  }
  const mascara = await sharp(Buffer.from(fora.map((f) => (f ? 0 : 255))), { raw: { width: w, height: h, channels: 1 } }).blur(0.7).raw().toBuffer();
  const canais = mascara.length / (w * h);
  for (let i = 0; i < w * h; i++) data[i * 4 + 3] = mascara[i * canais];
  return sharp(data, { raw: { width: w, height: h, channels: 4 } });
}

await sharp("public/arte/anubis-guardiao.webp").extract({ left: 6, top: 0, width: 266, height: 560 }).webp({ quality: 88 }).toFile(`${SAIDA}/cajado.webp`);
await (await semFundo("public/arte/pesagem-do-coracao.webp", { corte: { left: 60, top: 150, width: 870, height: 930 } })).trim().webp({ quality: 88 }).toFile(`${SAIDA}/julgamento.webp`);
