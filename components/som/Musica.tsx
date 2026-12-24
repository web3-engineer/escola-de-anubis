"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { acordarSom } from "@/lib/som/efeitos";
import { alternarMusica, silenciarMusica, tocarMusica, useMusica } from "@/lib/som/musica";

/** Quem já é da casa entra em silêncio. */
const SEM_MUSICA = ["/rito/entrar", "/rito/recuperar"];

/**
 * A música acompanha o rito inteiro e se despede quando ele acaba. Na entrada ela só começa com "Iniciar meus estudos";
 * quem chega ao rito por um link ou recarrega a página a ouve no primeiro toque. O botão fica acima até das cenas em tela cheia.
 */
export function Musica() {
  const caminho = usePathname();
  const tocando = useMusica();
  const noRito = /^\/(rito|dev\/(rito|selo))/.test(caminho) && !SEM_MUSICA.includes(caminho);

  useEffect(() => {
    if (!noRito) return silenciarMusica();
    const primeiro = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.("#som")) tocarMusica();
    };
    document.addEventListener("click", primeiro, { capture: true });
    // Os sons dos totens também só nascem de um toque ou de uma tecla.
    const toques = ["pointerup", "click", "keydown"] as const;
    toques.forEach((t) => document.addEventListener(t, acordarSom, { capture: true }));
    return () => {
      document.removeEventListener("click", primeiro, { capture: true });
      toques.forEach((t) => document.removeEventListener(t, acordarSom, { capture: true }));
    };
  }, [noRito]);

  if (!noRito && !tocando) return null;
  const rotulo = tocando ? "Desligar o som" : "Ligar o som";
  return (
    <button id="som" type="button" onClick={alternarMusica} aria-label={rotulo} title={rotulo} className="som-botao fixed top-[calc(.5rem+env(safe-area-inset-top))] left-[calc(3.5rem+env(safe-area-inset-left))] z-[110] flex h-9 w-9 items-center justify-center rounded-full md:top-[calc(1rem+env(safe-area-inset-top))] md:right-[calc(7.5rem+env(safe-area-inset-right))] md:left-auto md:h-10 md:w-10">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5Z" />
        {tocando ? <path d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" /> : <path d="m15.5 9.8 4.6 4.6m0-4.6-4.6 4.6" />}
      </svg>
    </button>
  );
}
