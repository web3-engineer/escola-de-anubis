"use client";

import { useEffect, type RefObject } from "react";

/**
 * Uma cena em tela cheia sobre o rito (o céu do nascimento, a viagem do Selo): enquanto dura, o cartão de baixo se dissolve
 * e fica fora de alcance, a página não rola e o Tab só passa pelos botões da cena e pelo da música. Não se pula: é parte do rito.
 * Quem pede menos movimento não passa por aqui.
 */
export function usePalco(ativo: boolean, cena: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!ativo) return;
    const pagina = document.querySelector("main");
    cena.current?.focus({ preventScroll: true });
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    pagina?.setAttribute("data-ceu", "");
    pagina?.setAttribute("inert", "");
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      e.preventDefault();
      const botoes = [...(cena.current?.querySelectorAll<HTMLElement>("button") ?? []), document.getElementById("som")].filter((b) => b !== null);
      const i = botoes.indexOf(document.activeElement as HTMLElement);
      botoes[(i + (e.shiftKey ? -1 : 1) + botoes.length) % botoes.length]?.focus();
    };
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = rolagem;
      pagina?.removeAttribute("data-ceu");
      pagina?.removeAttribute("inert");
      window.removeEventListener("keydown", tecla);
      pagina?.querySelector<HTMLElement>("[data-foco], :is(.rito-cartao, .totem-dentro) h1")?.focus({ preventScroll: true });
    };
  }, [ativo, cena]);
}
