"use client";

import { useEffect } from "react";

/** Vindo da lupa do cabeçalho (`?buscar=1`): leva o campo de busca para a vista e o foca. */
export function FocarBusca() {
  useEffect(() => {
    const campo = document.getElementById("busca");
    if (!(campo instanceof HTMLInputElement)) return;
    const reduzir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    campo.scrollIntoView({ block: "center", behavior: reduzir ? "auto" : "smooth" });
    campo.focus({ preventScroll: true });
  }, []);
  return null;
}
