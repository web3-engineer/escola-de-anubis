"use client";

import { useSyncExternalStore } from "react";

const CHAVE = "anubis:tema";
const evento = "anubis:tema-alterado";
function temaAtual(): "claro" | "escuro" { return document.documentElement.dataset.tema === "claro" ? "claro" : "escuro"; }
function inscrever(atualizar: () => void) {
  window.addEventListener(evento, atualizar);
  const sincronizar = (e: StorageEvent) => {
    if (e.key === CHAVE && (e.newValue === "claro" || e.newValue === "escuro")) {
      document.documentElement.dataset.tema = e.newValue;
      atualizar();
    }
  };
  window.addEventListener("storage", sincronizar);
  return () => { window.removeEventListener(evento, atualizar); window.removeEventListener("storage", sincronizar); };
}

/** O tema atual (claro/escuro) e a troca, guardada no aparelho e sincronizada entre abas. */
export function useTema(): { tema: "claro" | "escuro"; alternar: () => void } {
  const tema = useSyncExternalStore(inscrever, temaAtual, () => "escuro" as const);
  function alternar() {
    const proximo = tema === "escuro" ? "claro" : "escuro";
    document.documentElement.dataset.tema = proximo;
    try { localStorage.setItem(CHAVE, proximo); } catch { /* A preferência vale nesta sessão. */ }
    window.dispatchEvent(new Event(evento));
  }
  return { tema, alternar };
}

/** Botão flutuante do tema. Dentro da área do membro, no celular, ele some: o tema fica no menu ☰. */
export function AlternarTema() {
  const { tema, alternar } = useTema();
  return (
    <button type="button" onClick={alternar} aria-label={tema === "escuro" ? "Ativar modo claro" : "Ativar modo escuro"} title={tema === "escuro" ? "Ativar modo claro" : "Ativar modo escuro"} className="alternar-tema fixed top-[calc(.5rem+env(safe-area-inset-top))] left-[calc(.75rem+env(safe-area-inset-left))] z-50 flex h-9 w-9 items-center justify-center rounded-full md:top-[calc(1rem+env(safe-area-inset-top))] md:right-[calc(4.5rem+env(safe-area-inset-right))] md:left-auto md:h-10 md:w-10">
      {tema === "escuro" ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5"><circle cx="12" cy="12" r="4"/><path strokeLinecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42"/></svg> : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"/></svg>}
    </button>
  );
}
