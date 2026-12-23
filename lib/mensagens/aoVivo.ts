import type { Mensagem } from "./tipos";

/** O que chega pelo canal da pessoa e é repassado às telas abertas (lista e conversa). */
export type NovidadeDeMensagem = { tipo: "chegou"; mensagem: Mensagem } | { tipo: "desfeita"; id: string };
const EVENTO = "anubis:mensagem";

export const repassar = (n: NovidadeDeMensagem) => window.dispatchEvent(new CustomEvent<NovidadeDeMensagem>(EVENTO, { detail: n }));
export function aoReceber(fn: (n: NovidadeDeMensagem) => void): () => void {
  const ouvir = (e: Event) => fn((e as CustomEvent<NovidadeDeMensagem>).detail);
  window.addEventListener(EVENTO, ouvir);
  return () => window.removeEventListener(EVENTO, ouvir);
}
