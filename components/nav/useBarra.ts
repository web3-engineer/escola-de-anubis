"use client";

import { useSyncExternalStore } from "react";
import { CHAVE_BARRA } from "@/lib/tema/barra";

const EVENTO = "anubis:barra-alterada";
const estaFina = () => document.documentElement.dataset.barra === "fina";
function aplicar(fina: boolean) {
  if (fina) document.documentElement.dataset.barra = "fina";
  else delete document.documentElement.dataset.barra;
}
function inscrever(atualizar: () => void) {
  const outraAba = (e: StorageEvent) => {
    if (e.key !== CHAVE_BARRA) return;
    aplicar(e.newValue === "fina");
    atualizar();
  };
  window.addEventListener(EVENTO, atualizar);
  window.addEventListener("storage", outraAba);
  return () => {
    window.removeEventListener(EVENTO, atualizar);
    window.removeEventListener("storage", outraAba);
  };
}

/** A barra lateral do computador: aberta ou só com os ícones. A escolha fica guardada no aparelho. */
export function useBarra(): { fina: boolean; alternar: () => void } {
  const fina = useSyncExternalStore(inscrever, estaFina, () => false);
  function alternar() {
    aplicar(!fina);
    try {
      localStorage.setItem(CHAVE_BARRA, fina ? "aberta" : "fina");
    } catch {
      /* Vale nesta sessão. */
    }
    window.dispatchEvent(new Event(EVENTO));
  }
  return { fina, alternar };
}
