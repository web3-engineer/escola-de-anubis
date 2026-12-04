import { wordlist } from "@scure/bip39/wordlists/portuguese.js";

/** Frase de recuperação: 6 palavras da lista portuguesa do BIP-39 (2048 palavras, 11 bits cada). Vale no servidor e no navegador. */
export const PALAVRAS_FRASE = 6;

const NA_LISTA = new Set<string>(wordlist);
const POR_PREFIXO = new Map<string, string>(wordlist.map((p) => [p.slice(0, 4), p]));

/** Sorteia a frase sem viés: 2048 é potência de 2, então 11 bits por palavra bastam. */
export function gerarFrase(): string {
  const sorteio = crypto.getRandomValues(new Uint16Array(PALAVRAS_FRASE));
  return [...sorteio].map((n) => wordlist[n & 0x7ff]).join(" ");
}

/**
 * Minúsculas, sem acento, espaços colapsados; palavra incompleta (4 letras ou mais) vira a única da lista que começa assim.
 * Caracteres invisíveis (\p{Cf}, como o espaço de largura zero) somem; números e pontuação ("1. abacate, 2) abaixo") viram espaço.
 */
export function normalizarFrase(bruta: string): string {
  return bruta
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\p{Cf}/gu, "")
    .replace(/[^\p{L}\s]+/gu, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => (NA_LISTA.has(p) ? p : (p.length >= 4 ? POR_PREFIXO.get(p.slice(0, 4)) : undefined) ?? p))
    .join(" ");
}

/** Frase já normalizada: exatamente 6 palavras, todas da lista. */
export function fraseValida(normalizada: string): boolean {
  const palavras = normalizada.split(" ");
  return palavras.length === PALAVRAS_FRASE && palavras.every((p) => NA_LISTA.has(p));
}

/** O que o banco guarda no lugar da frase: sha256 hex da frase normalizada. */
export async function hashFrase(normalizada: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalizada)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
