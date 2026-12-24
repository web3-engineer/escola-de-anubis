"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export type Conversa = { id: string; titulo: string; atualizado_em: string };

/** As conversas guardadas. `discreta`: no topo da conversa aberta, a lista cai por cima dela em vez de empurrar o texto. */
export function ListaConversas({ conversas, atual, discreta = false }: { conversas: Conversa[]; atual?: string; discreta?: boolean }) {
  const caixa = useRef<HTMLDetailsElement>(null);
  const caminho = usePathname();
  // Solta por cima da conversa, ela se fecha com um toque fora, com Esc ou ao trocar de conversa.
  useEffect(() => {
    const el = caixa.current;
    if (!discreta || !el) return;
    el.open = false;
    const fora = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", fora);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", fora);
    };
  }, [discreta, caminho]);
  if (!conversas.length) return discreta ? <span /> : null;
  return (
    <details ref={caixa} className={discreta ? "oraculo-lista" : "vidro px-4 py-3"}>
      <summary className={discreta ? "oraculo-topo-link" : "cursor-pointer font-titulo text-sm tracking-[0.05em] text-bronze"}>{discreta ? "Conversas" : "Conversas anteriores"}</summary>
      <ul className={discreta ? "vidro oraculo-lista-itens" : "mt-3 space-y-1.5"}>
        {conversas.map((c) => (
          <li key={c.id}>
            <Link href={`/oraculo/${c.id}`} aria-current={c.id === atual ? "page" : undefined} className={`line-clamp-1 py-1 font-leitura text-lg ${c.id === atual ? "text-ouro" : "text-pergaminho/95 hover:text-pergaminho"}`}>
              {c.titulo}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
