/** Âncora do endereço (#I-40 → "I-40"). Hash malformado é ignorado em vez de travar o caderno. */
export function ancoraDoHash(hash: string): string | null {
  try {
    return decodeURIComponent(hash.replace(/^#/, "")) || null;
  } catch {
    return null;
  }
}
