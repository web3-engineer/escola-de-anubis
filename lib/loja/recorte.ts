import { extensaoDe, MAX_BYTES_FOTO } from "./fotos";

/**
 * Recorte: a foto do produto sem fundo (PNG ou WebP com transparência). Ela ganha o altar, com volume e giro; as outras seguem
 * como foto comum. Quem diz que é recorte é o nome do arquivo, conferido na hora do envio.
 */
export const ehRecorte = (url: string | null | undefined): url is string => /-recorte\.(png|webp)(\?|$)/.test(url ?? "");

export const nomeDaFoto = (id: string, tipo: string, recorte: boolean) => `${id}${recorte ? "-recorte" : ""}.${extensaoDe(tipo)}`;

export type Caixa = { x: number; y: number; largura: number; altura: number };

/** Onde está o produto, em pixels de `rgba`. null quando a imagem não tem fundo transparente de verdade. */
export function analisar(rgba: Uint8ClampedArray, largura: number, altura: number): Caixa | null {
  let [x0, y0, x1, y1, vazios] = [largura, altura, -1, -1, 0];
  for (let y = 0, i = 3; y < altura; y++) {
    for (let x = 0; x < largura; x++, i += 4) {
      const a = rgba[i]!;
      if (a < 128) vazios++;
      if (a <= 16) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  // Menos de 3% é só canto arredondado.
  if (x1 < 0 || vazios < largura * altura * 0.03) return null;
  return { x: x0, y: y0, largura: x1 - x0 + 1, altura: y1 - y0 + 1 };
}

/** PNG de câmera ou de estúdio costuma passar de 5 MB. Aqui ele encolhe antes de subir. */
export const MAX_BYTES_RECORTE = 30 * 1024 * 1024;
const LADO = 2000;

const tela = (l: number, a: number) => {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = a;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("sem canvas");
  return [c, ctx] as const;
};

/** Tira a sobra em volta do produto e deixa leve, sem perder a transparência. null: não é recorte, suba a foto como veio. */
export async function prepararRecorte(arquivo: File): Promise<Blob | null> {
  if (arquivo.type === "image/jpeg") return null;
  const foto = await createImageBitmap(arquivo);
  try {
    const k = Math.min(1, 1000 / Math.max(foto.width, foto.height));
    const [l, a] = [Math.max(1, Math.round(foto.width * k)), Math.max(1, Math.round(foto.height * k))];
    const [, lendo] = tela(l, a);
    lendo.drawImage(foto, 0, 0, l, a);
    const caixa = analisar(lendo.getImageData(0, 0, l, a).data, l, a);
    if (!caixa) return null;
    // Volta para o tamanho original, com um fio de folga. Embaixo não: o produto precisa tocar o chão.
    const x = Math.max(0, Math.floor((caixa.x - 1) / k));
    const y = Math.max(0, Math.floor((caixa.y - 1) / k));
    const largura = Math.min(foto.width, Math.ceil((caixa.x + caixa.largura + 1) / k)) - x;
    const altura = Math.min(foto.height, Math.ceil((caixa.y + caixa.altura) / k)) - y;
    for (let lado = LADO; lado >= 500; lado = Math.round(lado * 0.75)) {
      const e = Math.min(1, lado / Math.max(largura, altura));
      const [c, ctx] = tela(Math.max(1, Math.round(largura * e)), Math.max(1, Math.round(altura * e)));
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(foto, x, y, largura, altura, 0, 0, c.width, c.height);
      // O Safari não grava WebP e devolve PNG; os dois guardam a transparência.
      const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.92));
      if (b && b.size <= MAX_BYTES_FOTO) return b;
    }
    throw new Error("grande demais");
  } finally {
    foto.close();
  }
}
