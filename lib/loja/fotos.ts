/** Endereço público das fotos que o painel envia para o bucket "loja". */
export const prefixoFotosLoja = (base: string) => `${base.replace(/\/+$/, "")}/storage/v1/object/public/loja/`;

/** Caminho dentro do bucket "loja" de uma foto enviada pelo painel; null para fotos de fora (Shopee etc.). */
export function caminhoNoBucket(url: string, base: string): string | null {
  const prefixo = prefixoFotosLoja(base);
  if (!url.startsWith(prefixo)) return null;
  let caminho: string;
  try {
    caminho = decodeURIComponent(url.slice(prefixo.length).split("?")[0] ?? "");
  } catch {
    return null;
  }
  return /^(produtos|vendedores\/[0-9a-f-]{36})\/[A-Za-z0-9-]+\.(jpe?g|webp|png)$/.test(caminho) ? caminho : null;
}

/** Fotos do bucket que saíram do produto (para apagar do armazenamento ao salvar ou apagar). */
export function fotosRemovidas(antes: string[], depois: string[], base: string): string[] {
  const ficam = new Set(depois);
  return antes.filter((u) => !ficam.has(u)).map((u) => caminhoNoBucket(u, base)).filter((c): c is string => c !== null);
}

export const TIPOS_FOTO = ["image/jpeg", "image/webp", "image/png"] as const;
export const MAX_BYTES_FOTO = 5 * 1024 * 1024;

/** Confere a foto escolhida no painel antes de enviar; devolve a mensagem de erro ou null. */
export function conferirArquivo(f: { type: string; size: number; name: string }): string | null {
  if (!(TIPOS_FOTO as readonly string[]).includes(f.type)) return `${f.name}: use foto JPG, WebP ou PNG.`;
  if (f.size > MAX_BYTES_FOTO) return `${f.name}: a foto passa de 5 MB.`;
  return null;
}

export const extensaoDe = (tipo: string) => (tipo === "image/png" ? "png" : tipo === "image/webp" ? "webp" : "jpg");
