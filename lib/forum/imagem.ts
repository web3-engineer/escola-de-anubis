export function dimensoes(largura: number, altura: number, maxLado = 1600) {
  const escala = Math.min(1, maxLado / Math.max(largura, altura));
  return { largura: Math.round(largura * escala), altura: Math.round(altura * escala) };
}

/**
 * Redesenha a foto num canvas e exporta JPEG 0,85. O canvas só carrega os pixels, então EXIF (inclusive GPS)
 * fica para trás. `createImageBitmap` já aplica a orientação do EXIF antes de descartá-lo.
 */
export async function reencodarSemExif(arquivo: File, maxLado = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const { largura, altura } = dimensoes(bitmap.width, bitmap.height, maxLado);
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu preparar a foto.");
  ctx.drawImage(bitmap as unknown as CanvasImageSource, 0, 0, largura, altura);
  bitmap.close?.();
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Não consegui comprimir a foto."))), "image/jpeg", 0.85),
  );
}
