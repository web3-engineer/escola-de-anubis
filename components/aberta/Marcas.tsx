"use client";

import { useEffect } from "react";
import { LIVRO_ESPERANDO } from "@/lib/guia";
import { marcarGuiaVisto } from "@/lib/guiaAcoes";

/** Guarda por uma semana o livro que trouxe a pessoa: depois do rito, a Escola se abre nele (ver proxy.ts). */
export function LembrarLivro({ obra }: { obra: string }) {
  useEffect(() => {
    document.cookie = `${LIVRO_ESPERANDO}=${obra}; path=/; max-age=${7 * 86400}; samesite=lax`;
  }, [obra]);
  return null;
}

/** Nas boas-vindas de quem ainda não as tinha visto. */
export function MarcarGuia() {
  useEffect(() => {
    // Sem rede, a página volta a aparecer na próxima visita: nada a dizer.
    void marcarGuiaVisto().catch(() => {});
  }, []);
  return null;
}
